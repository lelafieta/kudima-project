import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsArray, IsUUID } from 'class-validator';

export class CreateArticleDto {
  @ApiProperty({
    description: 'Título do artigo',
    example: 'Como ajudar em situações de crise',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Conteúdo do artigo em formato markdown',
    example: '# Introdução\n\nNeste artigo, vamos discutir como você pode ajudar...',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({
    description: 'Breve resumo do artigo',
    example: 'Um guia prático sobre como ajudar em situações de crise humanitária',
  })
  @IsString()
  @IsNotEmpty()
  summary: string;

  @ApiProperty({
    description: 'URL da imagem de capa do artigo',
    example: 'https://example.com/images/article-cover.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  coverImageUrl?: string;

  @ApiProperty({
    description: 'ID da organização relacionada ao artigo',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiProperty({
    description: 'ID da campanha relacionada ao artigo',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  campaignId?: string;

  @ApiProperty({
    description: 'Lista de IDs de tags para categorizar o artigo',
    example: ['123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-12d3-a456-426614174001'],
    required: false,
    type: [String],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  tagIds?: string[];
}