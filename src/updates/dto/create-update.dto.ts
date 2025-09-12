import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateUpdateDto {
  @ApiProperty({
    description: 'Título da atualização',
    example: 'Progresso do projeto',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Conteúdo da atualização',
    example: 'Estamos felizes em anunciar que atingimos 50% da meta!',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({
    description: 'ID da campanha relacionada à atualização',
    example: 'uuid',
  })
  @IsUUID(4)
  @IsNotEmpty()
  campaignId: string;
}