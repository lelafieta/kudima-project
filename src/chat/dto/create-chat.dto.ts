import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export enum ChatType {
  DIRECT = 'DIRECT',
  GROUP = 'GROUP',
}

export class CreateChatDto {
  @ApiProperty({
    description: 'Tipo de chat (DIRECT para conversas privadas, GROUP para grupos)',
    enum: ChatType,
    example: ChatType.DIRECT,
  })
  @IsEnum(ChatType)
  @IsNotEmpty()
  type: ChatType;

  @ApiProperty({
    description: 'Título do chat (opcional para chats diretos, obrigatório para grupos)',
    example: 'Equipe de Desenvolvimento',
    required: false,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({
    description: 'IDs dos participantes do chat',
    type: [String],
    example: ['uuid1', 'uuid2'],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  participantIds: string[];
}