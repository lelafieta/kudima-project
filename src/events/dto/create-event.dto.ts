import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsOptional,
  IsDateString,
  IsNumber,
  Min,
  IsBoolean,
} from 'class-validator';

export class CreateEventDto {
  @ApiProperty({
    description: 'Título do evento',
    example: 'Workshop de Arrecadação de Fundos',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Descrição detalhada do evento',
    example: 'Aprenda técnicas eficazes para arrecadar fundos para sua causa social.',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    description: 'ID da campanha relacionada',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID(4)
  @IsOptional()
  campaignId?: string;

  @ApiProperty({
    description: 'ID da organização relacionada',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID(4)
  @IsOptional()
  organizationId?: string;

  @ApiProperty({
    description: 'Local do evento',
    example: 'Centro de Convenções, São Paulo',
  })
  @IsString()
  @IsNotEmpty()
  location: string;

  @ApiProperty({
    description: 'Data e hora de início do evento',
    example: '2023-12-01T18:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({
    description: 'Data e hora de término do evento',
    example: '2023-12-01T21:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty({
    description: 'Capacidade máxima de participantes',
    example: 100,
    required: false,
  })
  @IsNumber()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @ApiProperty({
    description: 'URL da imagem de capa do evento',
    example: 'https://example.com/event-cover.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  coverImageUrl?: string;

  @ApiProperty({
    description: 'Indica se o evento é online',
    example: false,
    required: false,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isOnline?: boolean;

  @ApiProperty({
    description: 'Link para o evento online (se aplicável)',
    example: 'https://zoom.us/j/123456789',
    required: false,
  })
  @IsString()
  @IsOptional()
  onlineLink?: string;

  @ApiProperty({
    description: 'Indica se o evento é gratuito',
    example: true,
    required: false,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isFree?: boolean;

  @ApiProperty({
    description: 'Preço do ingresso (se não for gratuito)',
    example: 50.0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  ticketPrice?: number;
}