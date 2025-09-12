import { PartialType } from '@nestjs/swagger';
import { CreateCommentDto } from './create-comment.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateCommentDto {
  @ApiProperty({
    description: 'Conteúdo atualizado do comentário',
    example: 'Conteúdo atualizado do comentário',
  })
  @IsString()
  @IsNotEmpty()
  content: string;
}