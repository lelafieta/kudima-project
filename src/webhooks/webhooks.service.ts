import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private prisma: PrismaService) {}

  async handlePaymentWebhook(payload: any, provider: string) {
    this.logger.log(`Recebido webhook de pagamento do provedor: ${provider}`);
    this.logger.debug('Payload do webhook:', payload);

    try {
      // Processar com base no provedor de pagamento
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
    } catch (error) {
      this.logger.error(`Erro ao processar webhook de ${provider}:`, error);
      return { success: false, error: error.message };
    }
  }

  private async handleStripeWebhook(payload: any) {
    const event = payload;

    switch (event.type) {
      case 'payment_intent.succeeded':
        return this.processSuccessfulPayment({
          externalId: event.data.object.id,
          amount: event.data.object.amount / 100, // Stripe usa centavos
          currency: event.data.object.currency,
          metadata: event.data.object.metadata,
          provider: 'stripe',
          status: 'COMPLETED',
        });

      case 'payment_intent.payment_failed':
        return this.processFailedPayment({
          externalId: event.data.object.id,
          provider: 'stripe',
          status: 'FAILED',
          errorMessage: event.data.object.last_payment_error?.message || 'Pagamento falhou',
        });

      default:
        this.logger.log(`Evento Stripe não processado: ${event.type}`);
        return { success: true, message: 'Evento ignorado' };
    }
  }

  private async handlePayPalWebhook(payload: any) {
    const event = payload;

    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED':
        return this.processSuccessfulPayment({
          externalId: event.resource.id,
          amount: parseFloat(event.resource.amount.value),
          currency: event.resource.amount.currency_code,
          metadata: event.resource.custom_id ? { donationId: event.resource.custom_id } : {},
          provider: 'paypal',
          status: 'COMPLETED',
        });

      case 'PAYMENT.CAPTURE.DENIED':
      case 'PAYMENT.CAPTURE.DECLINED':
        return this.processFailedPayment({
          externalId: event.resource.id,
          provider: 'paypal',
          status: 'FAILED',
          errorMessage: 'Pagamento negado ou recusado',
        });

      default:
        this.logger.log(`Evento PayPal não processado: ${event.event_type}`);
        return { success: true, message: 'Evento ignorado' };
    }
  }

  private async handleMercadoPagoWebhook(payload: any) {
    const event = payload;

    // MercadoPago envia um ID que precisamos consultar via API
    // Aqui simulamos o resultado dessa consulta
    const paymentInfo = event.data || {};

    switch (event.action) {
      case 'payment.created':
      case 'payment.updated':
        if (paymentInfo.status === 'approved') {
          return this.processSuccessfulPayment({
            externalId: paymentInfo.id.toString(),
            amount: paymentInfo.transaction_amount,
            currency: paymentInfo.currency_id,
            metadata: paymentInfo.external_reference
              ? { donationId: paymentInfo.external_reference }
              : {},
            provider: 'mercadopago',
            status: 'COMPLETED',
          });
        } else if (['rejected', 'cancelled', 'refunded'].includes(paymentInfo.status)) {
          return this.processFailedPayment({
            externalId: paymentInfo.id.toString(),
            provider: 'mercadopago',
            status: 'FAILED',
            errorMessage: `Pagamento ${paymentInfo.status}`,
          });
        }
        break;

      default:
        this.logger.log(`Evento MercadoPago não processado: ${event.action}`);
        return { success: true, message: 'Evento ignorado' };
    }

    return { success: true, message: 'Evento processado' };
  }

  private async processSuccessfulPayment(paymentData: {
    externalId: string;
    amount: number;
    currency: string;
    metadata: any;
    provider: string;
    status: string;
  }) {
    const { externalId, amount, currency, metadata, provider, status } = paymentData;

    // Verificar se o pagamento já foi processado
    const existingPayment = await this.prisma.payment.findFirst({
      where: { externalId, provider },
    });

    if (existingPayment) {
      this.logger.log(`Pagamento já processado: ${externalId}`);
      return { success: true, message: 'Pagamento já processado', idempotent: true };
    }

    // Buscar a doação associada ao pagamento
    const donationId = metadata?.donationId;
    if (!donationId) {
      this.logger.warn(`Pagamento sem ID de doação: ${externalId}`);
      return { success: false, message: 'ID de doação não encontrado nos metadados' };
    }

    const donation = await this.prisma.donation.findUnique({
      where: { id: donationId },
      include: { campaign: true },
    });

    if (!donation) {
      this.logger.warn(`Doação não encontrada: ${donationId}`);
      return { success: false, message: 'Doação não encontrada' };
    }

    // Iniciar transação para garantir consistência
    return this.prisma.$transaction(async (prisma) => {
      // Registrar o pagamento
      const payment = await prisma.payment.create({
        data: {
          externalId,
          amount,
          currency,
          provider,
          status,
          donationId,
          metadata: metadata,
        },
      });

      // Atualizar o status da doação
      await prisma.donation.update({
        where: { id: donationId },
        data: { status: 'COMPLETED' },
      });

      // Atualizar o valor arrecadado na campanha
      await prisma.campaign.update({
        where: { id: donation.campaignId },
        data: {
          raisedAmount: {
            increment: amount,
          },
        },
      });

      this.logger.log(`Pagamento processado com sucesso: ${externalId}`);
      return {
        success: true,
        message: 'Pagamento processado com sucesso',
        payment,
      };
    });
  }

  private async processFailedPayment(paymentData: {
    externalId: string;
    provider: string;
    status: string;
    errorMessage: string;
  }) {
    const { externalId, provider, status, errorMessage } = paymentData;

    // Verificar se o pagamento já foi processado
    const existingPayment = await this.prisma.payment.findFirst({
      where: { externalId, provider },
    });

    if (existingPayment) {
      this.logger.log(`Pagamento já processado: ${externalId}`);
      return { success: true, message: 'Pagamento já processado', idempotent: true };
    }

    // Como não temos o ID da doação no caso de falha, registramos apenas o pagamento falho
    const payment = await this.prisma.payment.create({
      data: {
        externalId,
        provider,
        status,
        errorMessage,
        amount: 0, // Valor desconhecido em caso de falha
        currency: 'BRL', // Moeda padrão
      },
    });

    this.logger.log(`Pagamento falho registrado: ${externalId}`);
    return {
      success: true,
      message: 'Pagamento falho registrado',
      payment,
    };
  }
}