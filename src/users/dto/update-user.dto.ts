import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateUserDto {
  @ApiProperty({ required: false, example: 'usuario@example.com' })
  @IsEmail({}, { message: 'Email inválido' })
  @IsOptional()
  email?: string;

  @ApiProperty({ required: false, example: 'Senha123!' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter pelo menos 6 caracteres' })
  @IsOptional()
  password?: string;

  @ApiProperty({ required: false, example: 'João Silva' })
  @IsString()
  @IsOptional()
  displayName?: string;

  @ApiProperty({ required: false, example: 'https://example.com/avatar.jpg' })
  @IsString()
  @IsOptional()
  avatarUrl?: string;

  @ApiProperty({ required: false, example: 'Olá, sou o João!' })
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiProperty({ required: false, example: '+5511999999999' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ required: false, example: 'pt' })
  @IsString()
  @IsOptional()
  language?: string;

  @ApiProperty({ required: false, example: 'BRL' })
  @IsString()
  @IsOptional()
  currency?: string;
}