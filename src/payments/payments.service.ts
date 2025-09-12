import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto, PaymentMethod } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { ProcessWalletPaymentDto } from './dto/payment-wallet.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  async processWalletPayment(paymentData: ProcessWalletPaymentDto) {
    // Verificar se a doação existe
    const donation = await this.prisma.donation.findUnique({
      where: { id: paymentData.donationId },
      include: {
        campaign: true,
      },
    });

    if (!donation) {
      throw new NotFoundException(
        `Doação com ID ${paymentData.donationId} não encontrada`,
      );
    }

    // Verificar se a carteira existe
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: paymentData.walletId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });

    if (!wallet) {
      throw new NotFoundException(
        `Carteira com ID ${paymentData.walletId} não encontrada`,
      );
    }

    // Verificar se há saldo suficiente
    if (wallet.balance < paymentData.amount) {
      throw new BadRequestException('Saldo insuficiente na carteira');
    }

    // Usar transação do Prisma para garantir atomicidade
    return this.prisma.$transaction(async (prisma) => {
      // Criar transação na carteira
      const walletTransaction = await prisma.walletTransaction.create({
        data: {
          walletId: paymentData.walletId,
          amount: -paymentData.amount, // Valor negativo para saída
          type: 'PAYMENT',
          description: paymentData.description || `Pagamento para campanha: ${donation.campaign.title}`,
          balanceBefore: wallet.balance,
          balanceAfter: wallet.balance - paymentData.amount,
        },
      });

      // Atualizar saldo da carteira
      const updatedWallet = await prisma.wallet.update({
        where: { id: paymentData.walletId },
        data: {
          balance: {
            decrement: paymentData.amount,
          },
        },
      });

      // Criar registro de pagamento
      const payment = await prisma.payment.create({
        data: {
          amount: paymentData.amount,
          donationId: paymentData.donationId,
          paymentMethod: PaymentMethod.WALLET,
          status: 'COMPLETED',
          transactionId: `wallet_tx_${walletTransaction.id}`,
          paymentDetails: JSON.stringify({
            processor: 'WalletSystem',
            walletId: paymentData.walletId,
            transactionId: walletTransaction.id,
            amount: paymentData.amount,
            currency: 'BRL',
            timestamp: new Date().toISOString(),
            user: {
              id: wallet.user.id,
              email: wallet.user.email,
              displayName: wallet.user.displayName,
            },
          }),
        },
        include: {
          donation: {
            include: {
              campaign: true,
            },
          },
        },
      });

      // Atualizar status da doação
      await prisma.donation.update({
        where: { id: paymentData.donationId },
        data: { paymentStatus: 'COMPLETED' },
      });

      return {
        payment,
        walletTransaction,
        wallet: updatedWallet,
      };
    });
  }

  async create(createPaymentDto: CreatePaymentDto) {
    // Verificar se a doação existe
    const donation = await this.prisma.donation.findUnique({
      where: { id: createPaymentDto.donationId },
    });

    if (!donation) {
      throw new NotFoundException(
        `Doação com ID ${createPaymentDto.donationId} não encontrada`,
      );
    }

    // Simular integração com gateway de pagamento
    const paymentGatewayResponse = await this.processPaymentWithGateway(
      createPaymentDto,
    );

    // Criar registro de pagamento
    const payment = await this.prisma.payment.create({
      data: {
        ...createPaymentDto,
        status: paymentGatewayResponse.status,
        transactionId: paymentGatewayResponse.transactionId,
        paymentDetails: JSON.stringify(paymentGatewayResponse.details),
      },
      include: {
        donation: {
          include: {
            campaign: true,
          },
        },
      },
    });

    // Atualizar status da doação
    await this.prisma.donation.update({
      where: { id: createPaymentDto.donationId },
      data: { paymentStatus: payment.status },
    });

    return payment;
  }

  async findAll(query: {
    donationId?: string;
    status?: string;
    skip?: number;
    take?: number;
  }) {
    const { donationId, status, skip = 0, take = 10 } = query;

    const where: any = {};

    if (donationId) {
      where.donationId = donationId;
    }

    if (status) {
      where.status = status;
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
              user: {
                select: {
                  id: true,
                  email: true,
                  displayName: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data: payments,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async findOne(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        donation: {
          include: {
            campaign: true,
            user: {
              select: {
                id: true,
                email: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException(`Pagamento com ID ${id} não encontrado`);
    }

    return payment;
  }

  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    // Verificar se o pagamento existe
    await this.findOne(id);

    const payment = await this.prisma.payment.update({
      where: { id },
      data: updatePaymentDto,
      include: {
        donation: true,
      },
    });

    // Se o status do pagamento foi atualizado, atualizar também o status da doação
    if (updatePaymentDto.status) {
      await this.prisma.donation.update({
        where: { id: payment.donationId },
        data: { paymentStatus: updatePaymentDto.status },
      });
    }

    return payment;
  }

  async remove(id: string) {
    // Verificar se o pagamento existe
    await this.findOne(id);

    return this.prisma.payment.delete({
      where: { id },
    });
  }

  async processPaymentWithGateway(paymentData: CreatePaymentDto) {
    // Simulação de integração com gateway de pagamento
    // Em um ambiente real, aqui seria feita a chamada para a API do gateway

    // Simular atraso de processamento
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Simular resposta do gateway
    const isSuccessful = Math.random() > 0.1; // 90% de chance de sucesso

    if (isSuccessful) {
      return {
        success: true,
        status: 'COMPLETED',
        transactionId: `tx_${Date.now()}`,
        details: {
          processor: 'MockPaymentGateway',
          method: paymentData.paymentMethod,
          amount: paymentData.amount,
          currency: 'BRL',
          timestamp: new Date().toISOString(),
        },
      };
    } else {
      return {
        success: false,
        status: 'FAILED',
        transactionId: `tx_${Date.now()}`,
        details: {
          processor: 'MockPaymentGateway',
          method: paymentData.paymentMethod,
          amount: paymentData.amount,
          currency: 'BRL',
          timestamp: new Date().toISOString(),
          error: 'Pagamento recusado pela operadora',
        },
      };
    }
  }

  async verifyPaymentStatus(transactionId: string) {
    // Simulação de verificação de status no gateway
    // Em um ambiente real, aqui seria feita a chamada para a API do gateway

    // Buscar pagamento pelo transactionId
    const payment = await this.prisma.payment.findFirst({
      where: { transactionId },
    });

    if (!payment) {
      throw new NotFoundException(
        `Pagamento com transactionId ${transactionId} não encontrado`,
      );
    }

    return {
      transactionId,
      status: payment.status,
      details: JSON.parse(payment.paymentDetails || '{}'),
    };
  }

  async processRefund(paymentId: string, amount?: number) {
    // Verificar se o pagamento existe
    const payment = await this.findOne(paymentId);

    if (payment.status !== 'COMPLETED') {
      throw new Error(
        `Não é possível reembolsar um pagamento com status ${payment.status}`,
      );
    }

    // Simular integração com gateway para reembolso
    // Em um ambiente real, aqui seria feita a chamada para a API do gateway

    // Simular atraso de processamento
    await new Promise((resolve) => setTimeout(resolve, 500));

    const refundAmount = amount || payment.amount;

    // Atualizar status do pagamento
    const updatedPayment = await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'REFUNDED',
        paymentDetails: JSON.stringify({
          ...JSON.parse(payment.paymentDetails || '{}'),
          refund: {
            amount: refundAmount,
            timestamp: new Date().toISOString(),
          },
        }),
      },
      include: {
        donation: true,
      },
    });

    // Atualizar status da doação
    await this.prisma.donation.update({
      where: { id: payment.donationId },
      data: { paymentStatus: 'REFUNDED' },
    });

    return updatedPayment;
  }

  async getPaymentStatistics() {
    // Estatísticas gerais de pagamentos
    const totalPayments = await this.prisma.payment.count();
    const totalSuccessful = await this.prisma.payment.count({
      where: { status: 'COMPLETED' },
    });
    const totalFailed = await this.prisma.payment.count({
      where: { status: 'FAILED' },
    });
    const totalRefunded = await this.prisma.payment.count({
      where: { status: 'REFUNDED' },
    });

    // Soma total de pagamentos bem-sucedidos
    const totalAmountResult = await this.prisma.payment.aggregate({
      where: { status: 'COMPLETED' },
      _sum: {
        amount: true,
      },
    });

    // Estatísticas por método de pagamento
    const paymentMethodStats = await this.prisma.payment.groupBy({
      by: ['paymentMethod'],
      _count: {
        id: true,
      },
      _sum: {
        amount: true,
      },
      where: { status: 'COMPLETED' },
    });

    return {
      totalPayments,
      totalSuccessful,
      totalFailed,
      totalRefunded,
      successRate: totalPayments > 0 ? (totalSuccessful / totalPayments) * 100 : 0,
      totalAmount: totalAmountResult._sum.amount || 0,
      paymentMethodStats,
    };
  }
}