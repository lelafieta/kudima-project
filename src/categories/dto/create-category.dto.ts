import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({
    description: 'Nome da categoria',
    example: 'Educação',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    description: 'Slug único da categoria (se não enviar, será gerado a partir do nome)',
    example: 'educacao',
  })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({
    description: 'Descrição da categoria',
    example: 'Projetos relacionados à educação',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'URL do ícone da categoria',
    example: 'https://example.com/icons/education.svg',
  })
  @IsString()
  @IsOptional()
  iconUrl?: string;
}
