import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';
import { CreateAddressDto } from './create-address.dto';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'ONG Amigos da Natureza' })
  @IsString()
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  name: string;

  @ApiProperty({ example: 'Associação Amigos da Natureza' })
  @IsString()
  @IsNotEmpty({ message: 'Nome legal é obrigatório' })
  legalName: string;

  @ApiProperty({ example: 'Organização dedicada à preservação ambiental...' })
  @IsString()
  @IsNotEmpty({ message: 'Descrição é obrigatória' })
  about: string;

  @ApiProperty({ required: false, example: 'https://example.com/logo.jpg' })
  @IsUrl({}, { message: 'URL do logo inválida' })
  @IsOptional()
  logoUrl?: string;

  @ApiProperty({ required: false, example: 'https://example.com/cover.jpg' })
  @IsUrl({}, { message: 'URL da capa inválida' })
  @IsOptional()
  coverUrl?: string;

  @ApiProperty({ required: false, example: 'https://ongamigosdanatureza.org' })
  @IsUrl({}, { message: 'URL do site inválida' })
  @IsOptional()
  website?: string;

  @ApiProperty({ example: 'contato@ongamigosdanatureza.org' })
  @IsEmail({}, { message: 'Email inválido' })
  @IsNotEmpty({ message: 'Email é obrigatório' })
  email: string;

  @ApiProperty({ required: false, example: '+5511999999999' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ type: CreateAddressDto })
  @IsOptional()
  address?: CreateAddressDto;
}