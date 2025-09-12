import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({
    description: 'Conteúdo do comentário',
    example: 'Ótima iniciativa! Parabéns pelo projeto.',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({
    description: 'ID da campanha relacionada ao comentário',
    example: 'uuid',
  })
  @IsUUID(4)
  @IsNotEmpty()
  campaignId: string;
}