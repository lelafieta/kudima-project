import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateFileDto {
  @ApiProperty({
    description: 'Descrição opcional do arquivo',
    example: 'Foto de perfil',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;
}