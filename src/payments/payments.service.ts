import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { ProcessWalletPaymentDto } from './dto/payment-wallet.dto';
import {
  PaymentMethodType,
  PaymentStatus,
  WalletTransactionType,
  Prisma,
} from '@prisma/client';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  // ---------- CARTEIRA (Wallet) ----------
  async processWalletPayment(paymentData: ProcessWalletPaymentDto) {
    // 1) Valida doação
    const donation = await this.prisma.donation.findUnique({
      where: { id: paymentData.donationId },
      include: { campaign: true },
    });
    if (!donation) {
      throw new NotFoundException(`Doação com ID ${paymentData.donationId} não encontrada`);
    }

    // 2) Valida carteira + usuário
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: paymentData.walletId },
      include: {
        user: { select: { id: true, email: true, displayName: true } },
      },
    });
    if (!wallet) throw new NotFoundException(`Carteira com ID ${paymentData.walletId} não encontrada`);
    if (wallet.balance < paymentData.amount) {
      throw new BadRequestException('Saldo insuficiente na carteira');
    }
    const userId = wallet.user?.id;
    if (!userId) {
      throw new BadRequestException('Carteira não está vinculada a um usuário');
    }

    // 3) Garante existir um PaymentMethod do tipo WALLET para esse usuário
    let pm = await this.prisma.paymentMethod.findFirst({
      where: { userId, type: PaymentMethodType.wallet },
    });
    if (!pm) {
      pm = await this.prisma.paymentMethod.create({
        data: {
          userId,
          type: PaymentMethodType.wallet,
          provider: 'WALLET', // provedor lógico interno
          isDefault: false,
        },
      });
    }

    // 4) Transação atômica
    return this.prisma.$transaction(async (tx) => {
      // 4.1) Lança transação de carteira (saída)
      const walletTransaction = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount: paymentData.amount * -1, // saída
          type: WalletTransactionType.PAYMENT,
          description:
            paymentData.description ?? `Pagamento para campanha: ${donation.campaign.title}`,
          balanceBefore: wallet.balance,
          balanceAfter: wallet.balance - paymentData.amount,
        },
      });

      // 4.2) Atualiza saldo da carteira
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: paymentData.amount } },
      });

      // 4.3) Cria o Payment corretamente (sem donationId/transactionId/paymentDetails)
      const payment = await tx.payment.create({
        data: {
          amount: paymentData.amount,
          currency: donation.currency ?? 'BRL',
          status: PaymentStatus.completed,
          provider: 'WALLET',
          providerPaymentId: `wallet_tx_${walletTransaction.id}`,
          providerFee: 0,
          metadata: {
            processor: 'WalletSystem',
            walletId: wallet.id,
            walletTransactionId: walletTransaction.id,
            donationId: donation.id,
            amount: paymentData.amount,
            currency: donation.currency ?? 'BRL',
            timestamp: new Date().toISOString(),
            user: wallet.user,
          } as Prisma.InputJsonValue,
          paymentMethodId: pm.id,
        },
        include: {
          donation: { include: { campaign: true } },
        },
      });

      // 4.4) Vincula a doação ao pagamento e atualiza status da doação
      await tx.donation.update({
        where: { id: donation.id },
        data: {
          status: PaymentStatus.completed, // campo correto no schema é "status"
          payment: { connect: { id: payment.id } },
        },
      });

      return { payment, walletTransaction, wallet: updatedWallet };
    });
  }

  // ---------- CRIAÇÃO (gateway simulado) ----------
  async create(dto: CreatePaymentDto) {
    // 1) Valida doação
    const donation = await this.prisma.donation.findUnique({
      where: { id: (dto as any).donationId },
      include: { user: true },
    });
    if (!donation) {
      throw new NotFoundException(`Doação com ID ${(dto as any).donationId} não encontrada`);
    }

    // 2) Gateway simulado
    const gw = await this.processPaymentWithGateway(dto);

    // 3) Resolve PaymentMethod
    const { paymentMethodId, paymentMethodType } = dto as any;
    let pmId: string | undefined = paymentMethodId;

    if (!pmId) {
      if (!paymentMethodType) {
        throw new BadRequestException('Informe paymentMethodId ou paymentMethodType');
      }
      const type = this.normalizePaymentMethodType(paymentMethodType);
      let pm = await this.prisma.paymentMethod.findFirst({
        where: { userId: donation.userId, type },
      });
      if (!pm) {
        pm = await this.prisma.paymentMethod.create({
          data: {
            userId: donation.userId,
            type,
            provider: (gw.details?.processor as string) ?? 'MockPaymentGateway',
            isDefault: false,
          },
        });
      }
      pmId = pm.id;
    }

    // 4) Mapeia status
    const mappedStatus = this.normalizePaymentStatus(gw.status);

    // 5) Cria Payment
    const payment = await this.prisma.payment.create({
      data: {
        amount: dto.amount,
        currency: 'BRL',
        status: mappedStatus,
        provider: gw.details?.processor ?? 'MockPaymentGateway',
        providerPaymentId: gw.transactionId,
        providerFee: 0,
        metadata: gw.details as Prisma.InputJsonValue,
        paymentMethodId: pmId!,
      },
      include: {
        donation: { include: { campaign: true } },
      },
    });

    // 6) Atualiza doação
    await this.prisma.donation.update({
      where: { id: (dto as any).donationId },
      data: {
        status: mappedStatus,
        payment: { connect: { id: payment.id } },
      },
    });

    return payment;
  }

  // ---------- LISTAGEM ----------
  async findAll(query: {
    donationId?: string;
    status?: string;
    skip?: number;
    take?: number;
  }) {
    const { donationId, status, skip = 0, take = 10 } = query;

    const where: Prisma.PaymentWhereInput = {};
    if (donationId) {
      // Payment não tem donationId; filtra pela relação
      where.donation = { is: { id: donationId } };
    }
    if (status) {
      where.status = this.normalizePaymentStatus(status);
    }

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        include: {
          donation: {
            include: {
              campaign: true,
              user: { select: { id: true, email: true, displayName: true } },
            },
          },
          paymentMethod: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data: payments,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async findOne(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        donation: {
          include: {
            campaign: true,
            user: { select: { id: true, email: true, displayName: true } },
          },
        },
        paymentMethod: true,
      },
    });
    if (!payment) throw new NotFoundException(`Pagamento com ID ${id} não encontrado`);
    return payment;
  }

  // ---------- UPDATE / DELETE ----------
  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    await this.findOne(id);

    // Normaliza status se vier no DTO
    let data: Prisma.PaymentUpdateInput = { ...(updatePaymentDto as any) };
    if ((updatePaymentDto as any).status) {
      data = { ...data, status: this.normalizePaymentStatus((updatePaymentDto as any).status) };
    }
    if ((updatePaymentDto as any).metadata && typeof (updatePaymentDto as any).metadata === 'object') {
      data = { ...data, metadata: (updatePaymentDto as any).metadata as Prisma.InputJsonValue };
    }

    const payment = await this.prisma.payment.update({
      where: { id },
      data,
      include: { donation: true, paymentMethod: true },
    });

    // Se alterou status, reflete na doação
    if ((updatePaymentDto as any).status && payment.donation?.id) {
      await this.prisma.donation.update({
        where: { id: payment.donation.id },
        data: { status: this.normalizePaymentStatus((updatePaymentDto as any).status) },
      });
    }

    return payment;
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.payment.delete({ where: { id } });
  }

  // ---------- GATEWAY MOCK ----------
  async processPaymentWithGateway(paymentData: CreatePaymentDto) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const ok = Math.random() > 0.1; // 90% sucesso
    const status = ok ? 'COMPLETED' : 'FAILED';

    return {
      success: ok,
      status,
      transactionId: `tx_${Date.now()}`,
      details: {
        processor: 'MockPaymentGateway',
        methodType: (paymentData as any).paymentMethodType ?? 'unknown',
        amount: paymentData.amount,
        currency: 'BRL',
        timestamp: new Date().toISOString(),
      },
    };
  }

  // ---------- VERIFICAÇÃO / REEMBOLSO ----------
  async verifyPaymentStatus(providerPaymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { providerPaymentId },
    });
    if (!payment) {
      throw new NotFoundException(`Pagamento com providerPaymentId ${providerPaymentId} não encontrado`);
    }
    return {
      providerPaymentId,
      status: payment.status,
      details: payment.metadata ?? {},
    };
  }

  async processRefund(paymentId: string, amount?: number) {
    const payment = await this.findOne(paymentId);
    if (payment.status !== PaymentStatus.completed) {
      throw new BadRequestException(`Não é possível reembolsar um pagamento com status ${payment.status}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 300));
    const refundAmount = amount ?? payment.amount;

    const updatedPayment = await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.refunded,
        metadata: {
          ...(payment.metadata as Record<string, any>),
          refund: { amount: refundAmount, timestamp: new Date().toISOString() },
        } as Prisma.InputJsonValue,
      },
      include: { donation: true },
    });

    // Atualiza doação
    if (updatedPayment.donation?.id) {
      await this.prisma.donation.update({
        where: { id: updatedPayment.donation.id },
        data: { status: PaymentStatus.refunded },
      });
    }

    return updatedPayment;
  }

  // ---------- ESTATÍSTICAS ----------
  async getPaymentStatistics() {
    const [totalPayments, totalSuccessful, totalFailed, totalRefunded, totalAmountResult] =
      await Promise.all([
        this.prisma.payment.count(),
        this.prisma.payment.count({ where: { status: PaymentStatus.completed } }),
        this.prisma.payment.count({ where: { status: PaymentStatus.failed } }),
        this.prisma.payment.count({ where: { status: PaymentStatus.refunded } }),
        this.prisma.payment.aggregate({
          where: { status: PaymentStatus.completed },
          _sum: { amount: true },
        }),
      ]);

    // Agrupa por paymentMethodId
    const byMethod = await this.prisma.payment.groupBy({
      by: ['paymentMethodId'],
      where: { status: PaymentStatus.completed },
      _count: { id: true },
      _sum: { amount: true },
    });

    const methodIds = byMethod.map((m) => m.paymentMethodId);
    const methods = methodIds.length
      ? await this.prisma.paymentMethod.findMany({ where: { id: { in: methodIds } } })
      : [];

    const paymentMethodStats = byMethod.map((m) => {
      const info = methods.find((pm) => pm.id === m.paymentMethodId);
      return {
        paymentMethodId: m.paymentMethodId,
        type: info?.type ?? null,
        provider: info?.provider ?? null,
        count: m._count.id,
        amount: m._sum.amount ?? 0,
      };
    });

    return {
      totalPayments,
      totalSuccessful,
      totalFailed,
      totalRefunded,
      successRate: totalPayments ? (totalSuccessful / totalPayments) * 100 : 0,
      totalAmount: totalAmountResult._sum.amount ?? 0,
      paymentMethodStats,
    };
  }

  // ---------- Helpers ----------
  private normalizePaymentStatus(value: string | PaymentStatus): PaymentStatus {
    if (typeof value !== 'string') return value;
    const map: Record<string, PaymentStatus> = {
      PENDING: PaymentStatus.pending,
      PROCESSING: PaymentStatus.processing,
      COMPLETED: PaymentStatus.completed,
      FAILED: PaymentStatus.failed,
      REFUNDED: PaymentStatus.refunded,
      CANCELLED: PaymentStatus.cancelled,
      pending: PaymentStatus.pending,
      processing: PaymentStatus.processing,
      completed: PaymentStatus.completed,
      failed: PaymentStatus.failed,
      refunded: PaymentStatus.refunded,
      cancelled: PaymentStatus.cancelled,
    };
    const v = map[value];
    if (!v) throw new BadRequestException(`status inválido: ${value}`);
    return v;
  }

  private normalizePaymentMethodType(value: string | PaymentMethodType): PaymentMethodType {
    if (typeof value !== 'string') return value;
    const map: Record<string, PaymentMethodType> = {
      credit_card: PaymentMethodType.credit_card,
      debit_card: PaymentMethodType.debit_card,
      bank_transfer: PaymentMethodType.bank_transfer,
      pix: PaymentMethodType.pix,
      wallet: PaymentMethodType.wallet,
      CREDIT_CARD: PaymentMethodType.credit_card,
      DEBIT_CARD: PaymentMethodType.debit_card,
      BANK_TRANSFER: PaymentMethodType.bank_transfer,
      PIX: PaymentMethodType.pix,
      WALLET: PaymentMethodType.wallet,
    };
    const v = map[value];
    if (!v) throw new BadRequestException(`paymentMethodType inválido: ${value}`);
    return v;
  }
}
