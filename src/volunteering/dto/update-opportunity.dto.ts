import { PartialType, ApiProperty } from '@nestjs/swagger';
import { CreateOpportunityDto } from './create-opportunity.dto';
import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class UpdateOpportunityDto extends PartialType(CreateOpportunityDto) {
  @ApiProperty({
    description: 'Requisitos para participar da oportunidade',
    example: 'Experiência em organização de eventos',
    required: false,
  })
  @IsOptional()
  @IsString()
  requirements?: string | null;

  @ApiProperty({
    description: 'Se a oportunidade pode ser realizada remotamente',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  remote?: boolean;
}
