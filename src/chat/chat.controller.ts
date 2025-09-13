import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
  Delete,
  Req,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { CreateMessageDto } from './dto/create-message.dto';

@ApiTags('chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // tipagem básica do user no request
  private getUserId(req: Request & { user?: { id?: string; sub?: string } }) {
    return req.user?.id ?? req.user?.sub;
  }

  @Post()
  @ApiOperation({ summary: 'Criar um novo chat' })
  @ApiResponse({ status: 201, description: 'Chat criado com sucesso' })
  create(@Body() createChatDto: CreateChatDto, @Req() req: Request & { user?: { id?: string; sub?: string } }) {
    const currentUserId = this.getUserId(req);
    if (!currentUserId) throw new Error('Usuário não autenticado');

    // Garantir que o usuário atual seja um dos participantes
    if (!Array.isArray(createChatDto.participantIds)) {
      createChatDto.participantIds = [];
    }
    if (!createChatDto.participantIds.includes(currentUserId)) {
      createChatDto.participantIds.push(currentUserId);
    }

    return this.chatService.createChat(createChatDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os chats do usuário atual' })
  findAll(@Req() req: Request & { user?: { id?: string; sub?: string } }) {
    const currentUserId = this.getUserId(req);
    if (!currentUserId) throw new Error('Usuário não autenticado');
    return this.chatService.findAll(currentUserId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de um chat específico' })
  findOne(@Param('id') id: string) {
    return this.chatService.findOne(id);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Obter mensagens de um chat' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  getMessages(
    @Param('id') id: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    return this.chatService.getMessages(id, skip, take);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Enviar uma mensagem para um chat' })
  createMessage(
    @Param('id') id: string,
    @Body() createMessageDto: CreateMessageDto,
    @Req() req: Request & { user?: { id?: string; sub?: string } },
  ) {
    const currentUserId = this.getUserId(req);
    if (!currentUserId) throw new Error('Usuário não autenticado');
    return this.chatService.createMessage(id, currentUserId, createMessageDto);
  }

  @Post(':id/participants/:userId')
  @ApiOperation({ summary: 'Adicionar um participante ao chat' })
  addParticipant(@Param('id') id: string, @Param('userId') userId: string) {
    return this.chatService.addParticipant(id, userId);
  }

  @Delete(':id/participants/:userId')
  @ApiOperation({ summary: 'Remover um participante do chat' })
  removeParticipant(@Param('id') id: string, @Param('userId') userId: string) {
    return this.chatService.removeParticipant(id, userId);
  }
}
