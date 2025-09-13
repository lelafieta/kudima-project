import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsArray, IsUUID, IsBoolean } from 'class-validator';

export class CreateArticleDto {
  @ApiProperty({ description: 'Título do artigo' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Conteúdo do artigo (Markdown ou HTML)' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ description: 'Breve resumo do artigo' })
  @IsString()
  @IsOptional()
  summary?: string;

  @ApiPropertyOptional({ description: 'URL da imagem de capa' })
  @IsString()
  @IsOptional()
  coverUrl?: string; // no schema é coverUrl

  @ApiPropertyOptional({
    description: 'Lista de IDs de categorias do artigo',
    type: [String],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  categoryIds?: string[];

  @ApiPropertyOptional({ description: 'Publicar imediatamente?' })
  @IsBoolean()
  @IsOptional()
  published?: boolean;
}

export class UpdateArticleDto {
  @ApiPropertyOptional({ description: 'Título do artigo' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'Conteúdo do artigo' })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({ description: 'Resumo do artigo' })
  @IsString()
  @IsOptional()
  summary?: string;

  @ApiPropertyOptional({ description: 'URL da imagem de capa' })
  @IsString()
  @IsOptional()
  coverUrl?: string;

  @ApiPropertyOptional({
    description: 'Lista de IDs de categorias (substitui as atuais)',
    type: [String],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  categoryIds?: string[];

  @ApiPropertyOptional({ description: 'Definir como publicado?' })
  @IsBoolean()
  @IsOptional()
  published?: boolean;
}
