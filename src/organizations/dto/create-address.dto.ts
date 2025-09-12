import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Length, IsNumber, Min, Max } from 'class-validator';

export class CreateAddressDto {
  @ApiProperty({ example: 'Rua das Flores, 123' })
  @IsString()
  @IsNotEmpty({ message: 'Endereço linha 1 é obrigatório' })
  line1: string;

  @ApiProperty({ required: false, example: 'Apto 101' })
  @IsString()
  @IsOptional()
  line2?: string;

  @ApiProperty({ example: 'São Paulo' })
  @IsString()
  @IsNotEmpty({ message: 'Cidade é obrigatória' })
  city: string;

  @ApiProperty({ example: 'SP' })
  @IsString()
  @IsNotEmpty({ message: 'Estado é obrigatório' })
  state: string;

  @ApiProperty({ example: '01234-567' })
  @IsString()
  @IsNotEmpty({ message: 'CEP é obrigatório' })
  postalCode: string;

  @ApiProperty({ example: 'BR' })
  @IsString()
  @Length(2, 2, { message: 'País deve ter 2 caracteres (código ISO)' })
  @IsNotEmpty({ message: 'País é obrigatório' })
  country: string;

  @ApiProperty({ required: false, example: -23.5505 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  @IsOptional()
  lat?: number;

  @ApiProperty({ required: false, example: -46.6333 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  @IsOptional()
  lng?: number;
}