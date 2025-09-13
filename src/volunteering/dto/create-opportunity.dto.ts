import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsOptional,
  IsInt,
  IsDateString,
  Min,
} from 'class-validator';

export class CreateOpportunityDto {
  @ApiProperty({
    description: 'Título da oportunidade de voluntariado',
    example: 'Ajude na distribuição de alimentos',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Descrição detalhada da oportunidade',
    example: 'Precisamos de voluntários para ajudar na distribuição de alimentos para famílias carentes.',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    description: 'ID da campanha relacionada',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID(4)
  @IsNotEmpty()
  campaignId: string;

  @ApiProperty({
    description: 'Localização da oportunidade',
    example: 'São Paulo, SP',
  })
  @IsString()
  @IsNotEmpty()
  location: string;

  @ApiProperty({
    description: 'Número de voluntários necessários',
    example: 10,
  })
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  requiredVolunteers: number;

  @ApiProperty({
    description: 'Data de início da oportunidade',
    example: '2023-12-01T09:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({
    description: 'Data de término da oportunidade',
    example: '2023-12-01T17:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty({
    description: 'Habilidades necessárias',
    example: 'Comunicação, trabalho em equipe',
    required: false,
  })
  @IsString()
  @IsOptional()
  requiredSkills?: string;

  @ApiProperty({
    description: 'Benefícios oferecidos aos voluntários',
    example: 'Certificado de participação, alimentação no local',
    required: false,
  })
  @IsString()
  @IsOptional()
  benefits?: string;
  requirements: any;
  remote: boolean;
  slots: any;
}