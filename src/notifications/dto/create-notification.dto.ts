import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export enum NotificationType {
  DONATION = 'DONATION',
  CAMPAIGN = 'CAMPAIGN',
  COMMENT = 'COMMENT',
  UPDATE = 'UPDATE',
  SYSTEM = 'SYSTEM',
}

export class CreateNotificationDto {
  @ApiProperty({
    description: 'ID do usuário que receberá a notificação',
    example: 'uuid',
  })
  @IsUUID(4)
  @IsNotEmpty()
  userId: string;

  @ApiProperty({
    description: 'Título da notificação',
    example: 'Nova doação recebida',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Conteúdo da notificação',
    example: 'Você recebeu uma doação de R$ 100,00 para sua campanha.',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({
    description: 'Tipo de notificação',
    enum: NotificationType,
    example: NotificationType.DONATION,
  })
  @IsEnum(NotificationType)
  @IsNotEmpty()
  type: NotificationType;

  @ApiProperty({
    description: 'Link relacionado à notificação',
    example: '/campaigns/123',
    required: false,
  })
  @IsString()
  @IsOptional()
  link?: string;

  @ApiProperty({
    description: 'ID do objeto relacionado (campanha, doação, etc.)',
    example: 'uuid',
    required: false,
  })
  @IsUUID(4)
  @IsOptional()
  relatedId?: string;
}