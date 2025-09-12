import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsDate, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

enum CampaignStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class CreateCampaignDto {
  @ApiProperty({ example: 'Campanha de Arrecadação para Crianças' })
  @IsString()
  @IsNotEmpty({ message: 'Título é obrigatório' })
  title: string;

  @ApiProperty({ example: 'Ajude-nos a arrecadar fundos para crianças carentes...' })
  @IsString()
  @IsNotEmpty({ message: 'Descrição é obrigatória' })
  description: string;

  @ApiProperty({ example: '<p>Conteúdo detalhado da campanha em HTML</p>' })
  @IsString()
  @IsNotEmpty({ message: 'Conteúdo é obrigatório' })
  content: string;

  @ApiProperty({ example: 10000 })
  @IsNumber()
  @Min(1, { message: 'Meta deve ser maior que zero' })
  @IsNotEmpty({ message: 'Meta é obrigatória' })
  goal: number;

  @ApiProperty({ required: false, example: '2023-12-31' })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  endDate?: Date;

  @ApiProperty({ required: false, example: 'https://example.com/cover.jpg' })
  @IsString()
  @IsOptional()
  coverUrl?: string;

  @ApiProperty({ required: false, example: ['tag1', 'tag2'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiProperty({ required: false, enum: CampaignStatus, default: CampaignStatus.DRAFT })
  @IsEnum(CampaignStatus)
  @IsOptional()
  status?: CampaignStatus;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty({ message: 'ID da organização é obrigatório' })
  organizationId: string;

  @ApiProperty({ required: false, example: ['123e4567-e89b-12d3-a456-426614174000'] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  categoryIds?: string[];
}