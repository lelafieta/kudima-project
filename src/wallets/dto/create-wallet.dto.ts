import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateWalletDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty({ message: 'ID do usuário é obrigatório' })
  userId: string;

  @ApiProperty({ example: 0 })
  @IsNumber()
  @Min(0, { message: 'Saldo deve ser maior ou igual a zero' })
  @IsOptional()
  balance?: number;

  @ApiProperty({ required: false, example: 'Carteira principal' })
  @IsString()
  @IsOptional()
  description?: string;
}