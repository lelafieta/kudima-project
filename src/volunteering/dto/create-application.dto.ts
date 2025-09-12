import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateApplicationDto {
  @ApiProperty({
    description: 'ID da oportunidade de voluntariado',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID(4)
  @IsNotEmpty()
  opportunityId: string;

  @ApiProperty({
    description: 'Mensagem do voluntário explicando por que deseja participar',
    example: 'Gostaria de contribuir com minha experiência em organização de eventos.',
    required: false,
  })
  @IsString()
  @IsOptional()
  message?: string;

  @ApiProperty({
    description: 'Habilidades relevantes do voluntário para esta oportunidade',
    example: 'Comunicação, organização, experiência prévia em eventos beneficentes',
    required: false,
  })
  @IsString()
  @IsOptional()
  skills?: string;

  @ApiProperty({
    description: 'Disponibilidade de horários',
    example: 'Disponível aos finais de semana e nas noites de segunda e quarta',
    required: false,
  })
  @IsString()
  @IsOptional()
  availability?: string;
}