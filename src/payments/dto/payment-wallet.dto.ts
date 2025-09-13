// src/payments/dto/payment-wallet.dto
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { PaymentMethodType, PaymentStatus } from '@prisma/client';

export class ProcessWalletPaymentDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty({ message: 'ID da doação é obrigatório' })
  donationId: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty({ message: 'ID da carteira é obrigatório' })
  walletId: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0.01, { message: 'Valor deve ser maior que zero' })
  amount: number;

  // Opcional: só para documentação. O service sempre tratará como WALLET.
  @ApiPropertyOptional({
    enum: PaymentMethodType,
    default: PaymentMethodType.wallet,
    description: 'Opcional; será tratado como WALLET de qualquer forma.',
  })
  @IsOptional()
  paymentMethodType?: PaymentMethodType;

  @ApiPropertyOptional({ example: 'Pagamento via carteira' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class WalletPaymentResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 100 })
  amount: number;

  @ApiProperty({ example: 'BRL' })
  currency: string;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.completed })
  status: PaymentStatus;

  @ApiProperty({ example: 'WALLET' })
  provider: string;

  @ApiProperty({ example: 'wallet_tx_abc123', nullable: true })
  providerPaymentId?: string | null;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: {
      processor: 'WalletSystem',
      walletId: '123e4567-e89b-12d3-a456-426614174000',
      walletTransactionId: 'abc123',
      amount: 100,
      currency: 'BRL',
      timestamp: '2025-01-01T00:00:00.000Z',
    },
    nullable: true,
  })
  metadata?: Record<string, any> | null;

  @ApiProperty({ example: 'pm_123' })
  paymentMethodId: string;

  @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
  updatedAt: Date;
}
