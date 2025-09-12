import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';
import { PaymentMethod, PaymentStatus } from './create-payment.dto';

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
  @IsNotEmpty({ message: 'Valor do pagamento é obrigatório' })
  amount: number;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.WALLET })
  @IsEnum(PaymentMethod)
  @IsNotEmpty({ message: 'Método de pagamento é obrigatório' })
  paymentMethod: PaymentMethod;

  @ApiProperty({ required: false, example: 'Pagamento via carteira' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class WalletPaymentResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 100 })
  amount: number;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  donationId: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.WALLET })
  paymentMethod: PaymentMethod;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.COMPLETED })
  status: PaymentStatus;

  @ApiProperty({ example: 'tx_123456789' })
  transactionId: string;

  @ApiProperty({ example: { walletId: '123e4567-e89b-12d3-a456-426614174000', transactionId: '123e4567-e89b-12d3-a456-426614174000' } })
  paymentDetails: any;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  updatedAt: Date;
}