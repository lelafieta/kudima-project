import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsNumber, Min } from 'class-validator';

export class RegisterEventDto {
  @ApiProperty({
    description: 'Nome do participante (para convidados não registrados)',
    example: 'João Silva',
    required: false,
  })
  @IsString()
  @IsOptional()
  guestName?: string;

  @ApiProperty({
    description: 'Email do participante (para convidados não registrados)',
    example: 'joao.silva@example.com',
    required: false,
  })
  @IsString()
  @IsOptional()
  guestEmail?: string;

  @ApiProperty({
    description: 'Quantidade de ingressos',
    example: 2,
    default: 1,
  })
  @IsNumber()
  @Min(1)
  @IsNotEmpty()
  ticketQuantity: number;

  @ApiProperty({
    description: 'Comentários ou requisitos especiais',
    example: 'Preciso de acessibilidade para cadeira de rodas',
    required: false,
  })
  @IsString()
  @IsOptional()
  comments?: string;
}