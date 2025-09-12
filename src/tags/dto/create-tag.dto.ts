import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateTagDto {
  @ApiProperty({
    description: 'Nome da tag',
    example: 'educação',
  })
  @IsString()
  @IsNotEmpty()
  name: string;
}