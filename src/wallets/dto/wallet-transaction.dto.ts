import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export enum TransactionType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAW = 'WITHDRAW',
  TRANSFER_IN = 'TRANSFER_IN',
  TRANSFER_OUT = 'TRANSFER_OUT',
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
}

export class WalletTransactionDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty({ message: 'ID da carteira é obrigatório' })
  walletId: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @IsNotEmpty({ message: 'Valor da transação é obrigatório' })
  amount: number;

  @ApiProperty({ enum: TransactionType, example: TransactionType.DEPOSIT })
  @IsEnum(TransactionType)
  @IsNotEmpty({ message: 'Tipo de transação é obrigatório' })
  type: TransactionType;

  @ApiProperty({ example: 'Depósito via PIX' })
  @IsString()
  @IsNotEmpty({ message: 'Descrição da transação é obrigatória' })
  description: string;

  @ApiProperty({ example: 500 })
  @IsNumber()
  @Min(0, { message: 'Saldo anterior deve ser maior ou igual a zero' })
  @IsNotEmpty({ message: 'Saldo anterior é obrigatório' })
  balanceBefore: number;

  @ApiProperty({ example: 600 })
  @IsNumber()
  @Min(0, { message: 'Saldo posterior deve ser maior ou igual a zero' })
  @IsNotEmpty({ message: 'Saldo posterior é obrigatório' })
  balanceAfter: number;

  @ApiProperty({ required: false, example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsOptional()
  relatedWalletId?: string;

  @ApiProperty({ required: false, example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsOptional()
  relatedTransactionId?: string;
}

export class CreateTransactionDto {
  @ApiProperty({ example: 100 })
  @IsNumber()
  @IsNotEmpty({ message: 'Valor da transação é obrigatório' })
  amount: number;

  @ApiProperty({ example: 'Depósito via PIX' })
  @IsString()
  @IsNotEmpty({ message: 'Descrição da transação é obrigatória' })
  description: string;
}