import { Controller, Post, Body, Param, Headers, Logger } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('payment/:provider')
  @ApiOperation({ summary: 'Receber webhooks de provedores de pagamento' })
  @ApiResponse({ status: 200, description: 'Webhook processado com sucesso' })
  @ApiParam({ name: 'provider', enum: ['stripe', 'paypal', 'mercadopago'] })
  @ApiBody({ description: 'Payload do webhook enviado pelo provedor de pagamento' })
  async handlePaymentWebhook(
    @Param('provider') provider: string,
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.log(`Recebido webhook de ${provider}`);
    this.logger.debug('Headers:', headers);

    // Aqui você pode adicionar verificação de assinatura para cada provedor
    // Por exemplo, para o Stripe:
    // if (provider === 'stripe') {
    //   const signature = headers['stripe-signature'];
    //   // Verificar assinatura
    // }

    return this.webhooksService.handlePaymentWebhook(payload, provider);
  }
}