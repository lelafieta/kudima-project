import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentStatus, PaymentMethodType } from '@prisma/client';

type NormalizedSuccess = {
  provider: string;
  providerPaymentId: string;
  amount: number;
  currency: string;
  donationId?: string;
  metadata?: any;
};

type NormalizedFailure = {
  provider: string;
  providerPaymentId: string;
  errorMessage: string;
  donationId?: string;
  metadata?: any;
};

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private prisma: PrismaService) {}

  async handlePaymentWebhook(payload: any, provider: string) {
    this.logger.log(`Recebido webhook de pagamento do provedor: ${provider}`);
    this.logger.debug('Payload do webhook:', payload);

    try {
      switch (provider) {
        case 'stripe':
          return this.handleStripeWebhook(payload);
        case 'paypal':
          return this.handlePayPalWebhook(payload);
        case 'mercadopago':
          return this.handleMercadoPagoWebhook(payload);
        default:
          this.logger.warn(`Provedor de pagamento não suportado: ${provider}`);
          return { success: false, message: 'Provedor de pagamento não suportado' };
      }
    } catch (error: any) {
      this.logger.error(`Erro ao processar webhook de ${provider}:`, error);
      return { success: false, error: error.message };
    }
  }

  // ------------------------
  // Providers
  // ------------------------

  private async handleStripeWebhook(event: any) {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const obj = event.data.object;
        const data: NormalizedSuccess = {
          provider: 'stripe',
          providerPaymentId: obj.id,
          amount: (obj.amount_received ?? obj.amount) / 100, // centavos -> unidade
          currency: (obj.currency || 'brl').toUpperCase(),
          donationId: obj.metadata?.donationId,
          metadata: obj.metadata ?? {},
        };
        return this.processSuccessfulPayment(data);
      }

      case 'payment_intent.payment_failed': {
        const obj = event.data.object;
        const data: NormalizedFailure = {
          provider: 'stripe',
          providerPaymentId: obj.id,
          errorMessage: obj.last_payment_error?.message || 'Pagamento falhou',
          donationId: obj.metadata?.donationId,
          metadata: obj.metadata ?? {},
        };
        return this.processFailedPayment(data);
      }

      default:
        this.logger.log(`Evento Stripe não processado: ${event.type}`);
        return { success: true, message: 'Evento ignorado' };
    }
  }

  private async handlePayPalWebhook(event: any) {
    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED': {
        const res = event.resource;
        const data: NormalizedSuccess = {
          provider: 'paypal',
          providerPaymentId: res.id,
          amount: parseFloat(res.amount.value),
          currency: (res.amount.currency_code || 'BRL').toUpperCase(),
          donationId: res.custom_id, // mapeia para metadata.donationId
          metadata: { raw: res },
        };
        return this.processSuccessfulPayment(data);
      }

      case 'PAYMENT.CAPTURE.DENIED':
      case 'PAYMENT.CAPTURE.DECLINED': {
        const res = event.resource;
        const data: NormalizedFailure = {
          provider: 'paypal',
          providerPaymentId: res.id,
          errorMessage: 'Pagamento negado ou recusado',
          donationId: res.custom_id,
          metadata: { raw: res },
        };
        return this.processFailedPayment(data);
      }

      default:
        this.logger.log(`Evento PayPal não processado: ${event.event_type}`);
        return { success: true, message: 'Evento ignorado' };
    }
  }

  private async handleMercadoPagoWebhook(event: any) {
    // Em produção: consultar a API do MP pelo ID enviado no webhook.
    // Aqui supomos que event.data já tem os campos necessários.
    const info = event.data || {};

    switch (event.action) {
      case 'payment.created':
      case 'payment.updated': {
        if (info.status === 'approved') {
          const data: NormalizedSuccess = {
            provider: 'mercadopago',
            providerPaymentId: String(info.id),
            amount: info.transaction_amount,
            currency: (info.currency_id || 'BRL').toUpperCase(),
            donationId: info.external_reference,
            metadata: { raw: info },
          };
          return this.processSuccessfulPayment(data);
        }

        if (['rejected', 'cancelled', 'refunded'].includes(info.status)) {
          const data: NormalizedFailure = {
            provider: 'mercadopago',
            providerPaymentId: String(info.id),
            errorMessage: `Pagamento ${info.status}`,
            donationId: info.external_reference,
            metadata: { raw: info },
          };
          return this.processFailedPayment(data);
        }

        this.logger.log(`Pagamento MP com status não tratado: ${info.status}`);
        return { success: true, message: 'Evento ignorado' };
      }

      default:
        this.logger.log(`Evento MercadoPago não processado: ${event.action}`);
        return { success: true, message: 'Evento ignorado' };
    }
  }

  // ------------------------
  // Core
  // ------------------------

  private async processSuccessfulPayment({
    provider,
    providerPaymentId,
    amount,
    currency,
    donationId,
    metadata,
  }: NormalizedSuccess) {
    // Idempotência: já existe Payment com (provider, providerPaymentId)?
    const existing = await this.prisma.payment.findFirst({
      where: { provider, providerPaymentId },
      include: { donation: true },
    });

    if (existing) {
      this.logger.log(`Pagamento já processado: ${providerPaymentId}`);
      return { success: true, message: 'Pagamento já processado', idempotent: true, payment: existing };
    }

    if (!donationId) {
      this.logger.warn(`Pagamento sem ID de doação (providerPaymentId=${providerPaymentId})`);
      return { success: false, message: 'ID de doação não encontrado nos metadados' };
    }

    const donation = await this.prisma.donation.findUnique({
      where: { id: donationId },
      include: { campaign: true, user: true },
    });

    if (!donation) {
      this.logger.warn(`Doação não encontrada: ${donationId}`);
      return { success: false, message: 'Doação não encontrada' };
    }

    // Resolver paymentMethodId: 1) metadata.paymentMethodId; 2) default do usuário + provider; 3) criar placeholder
    const paymentMethodId = await this.resolvePaymentMethodId({
      userId: donation.userId,
      provider,
      hintId: metadata?.paymentMethodId,
    });

    // Transação para consistência
    const result = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          amount,
          currency: (currency || 'BRL').toUpperCase(),
          status: PaymentStatus.completed,
          provider,
          providerPaymentId,
          metadata,
          paymentMethodId,
          // ligar depois à doação via update (donation.paymentId é unique)
        },
      });

      // ligar Payment à Donation e marcar como completed
      await tx.donation.update({
        where: { id: donation.id },
        data: {
          status: PaymentStatus.completed,
          paymentId: payment.id,
        },
      });

      // incrementar o currentAmount da campanha
      await tx.campaign.update({
        where: { id: donation.campaignId },
        data: {
          currentAmount: { increment: amount },
        },
      });

      return payment;
    });

    this.logger.log(`Pagamento processado com sucesso: ${providerPaymentId}`);
    return { success: true, message: 'Pagamento processado com sucesso', payment: result };
  }

  private async processFailedPayment({
    provider,
    providerPaymentId,
    errorMessage,
    donationId,
    metadata,
  }: NormalizedFailure) {
    // Idempotência
    const existing = await this.prisma.payment.findFirst({
      where: { provider, providerPaymentId },
    });
    if (existing) {
      this.logger.log(`Pagamento já processado: ${providerPaymentId}`);
      return { success: true, message: 'Pagamento já processado', idempotent: true, payment: existing };
    }

    let paymentMethodId: string | undefined;
    let donation: { id: string; userId: string } | null = null;

    if (donationId) {
      donation = await this.prisma.donation.findUnique({
        where: { id: donationId },
        select: { id: true, userId: true },
      });
      if (donation) {
        paymentMethodId = await this.resolvePaymentMethodId({
          userId: donation.userId,
          provider,
          hintId: metadata?.paymentMethodId,
          allowCreatePlaceholder: false, // não criar placeholder em falha
        });
      }
    }

    const payment = await this.prisma.payment.create({
      data: {
        amount: 0,
        currency: 'BRL',
        status: PaymentStatus.failed,
        provider,
        providerPaymentId,
        metadata: { ...metadata, errorMessage },
        // paymentMethodId é obrigatório no schema; se não conseguimos resolver, criamos um placeholder mínimo
        paymentMethodId:
          paymentMethodId ??
          (await this.ensurePlaceholderMethodForProvider(provider)),
      },
    });

    if (donation) {
      await this.prisma.donation.update({
        where: { id: donation.id },
        data: { status: PaymentStatus.failed, paymentId: payment.id },
      });
    }

    this.logger.log(`Pagamento falho registrado: ${providerPaymentId}`);
    return { success: true, message: 'Pagamento falho registrado', payment };
  }

  // ------------------------
  // Helpers
  // ------------------------

  /**
   * Resolve um paymentMethodId válido:
   * 1) Usa hintId se existir e pertencer ao user.
   * 2) Busca método default do user para o mesmo provider.
   * 3) (opcional) Cria um placeholder se permitido.
   */
  private async resolvePaymentMethodId(opts: {
    userId: string;
    provider: string;
    hintId?: string;
    allowCreatePlaceholder?: boolean;
  }): Promise<string> {
    const { userId, provider, hintId, allowCreatePlaceholder = true } = opts;

    if (hintId) {
      const exists = await this.prisma.paymentMethod.findFirst({
        where: { id: hintId, userId },
        select: { id: true },
      });
      if (exists) return exists.id;
    }

    const def = await this.prisma.paymentMethod.findFirst({
      where: { userId, provider, isDefault: true },
      select: { id: true },
    });
    if (def) return def.id;

    if (!allowCreatePlaceholder) {
      // Última tentativa: qualquer método do mesmo provider
      const any = await this.prisma.paymentMethod.findFirst({
        where: { userId, provider },
        select: { id: true },
      });
      if (any) return any.id;
      // sem placeholder, vai falhar; então criamos para garantir integridade
    }

    return this.ensurePlaceholderMethodForProvider(provider, userId);
  }

  /**
   * Cria (ou reutiliza) um método "placeholder" genérico para cumprir o NOT NULL.
   */
  private async ensurePlaceholderMethodForProvider(provider: string, userId?: string) {
    if (!userId) {
      // fallback global (menos ideal): cria um método "sistêmico" shared se necessário
      const sysUser = await this.prisma.user.findFirst({ select: { id: true } });
      userId = sysUser?.id ?? (await this.prisma.user.create({
        data: {
          email: `system+payments@local${Date.now()}`
            .replace(/[^a-zA-Z0-9@.+_-]/g, ''),
          password: '!', // placeholder
          displayName: 'System',
          verified: false,
        },
        select: { id: true },
      })).id;
    }

    const existing = await this.prisma.paymentMethod.findFirst({
      where: { userId, provider, holderName: 'placeholder' },
      select: { id: true },
    });
    if (existing) return existing.id;

    const created = await this.prisma.paymentMethod.create({
      data: {
        userId,
        provider,
        type: PaymentMethodType.wallet, // tipo genérico
        holderName: 'placeholder',
        isDefault: false,
      },
      select: { id: true },
    });
    return created.id;
  }
}
