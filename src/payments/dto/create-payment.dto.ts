import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

enum PaymentMethod {
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  PIX = 'PIX',
  BANK_TRANSFER = 'BANK_TRANSFER',
  BOLETO = 'BOLETO',
  WALLET = 'WALLET',
}

enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export class CreatePaymentDto {
  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(1, { message: 'Valor deve ser maior que zero' })
  @IsNotEmpty({ message: 'Valor é obrigatório' })
  amount: number;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty({ message: 'ID da doação é obrigatório' })
  donationId: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CREDIT_CARD })
  @IsEnum(PaymentMethod)
  @IsNotEmpty({ message: 'Método de pagamento é obrigatório' })
  paymentMethod: PaymentMethod;

  @ApiProperty({ required: false, enum: PaymentStatus, default: PaymentStatus.PENDING })
  @IsEnum(PaymentStatus)
  @IsOptional()
  status?: PaymentStatus;

  @ApiProperty({ required: false, example: 'Transação 123456' })
  @IsString()
  @IsOptional()
  transactionId?: string;

  @ApiProperty({ required: false, example: '{"cardLastFour":"1234"}' })
  @IsString()
  @IsOptional()
  paymentDetails?: string;
}