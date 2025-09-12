import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
  Request,
  Delete,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @ApiOperation({ summary: 'Criar um novo chat' })
  @ApiResponse({ status: 201, description: 'Chat criado com sucesso' })
  create(@Body() createChatDto: CreateChatDto, @Request() req) {
    // Garantir que o usuário atual seja um dos participantes
    if (!createChatDto.participantIds.includes(req.user.id)) {
      createChatDto.participantIds.push(req.user.id);
    }
    return this.chatService.createChat(createChatDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os chats do usuário atual' })
  findAll(@Request() req) {
    return this.chatService.findAll(req.user.id);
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
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.chatService.getMessages(id, skip, take);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Enviar uma mensagem para um chat' })
  createMessage(
    @Param('id') id: string,
    @Body() createMessageDto: CreateMessageDto,
    @Request() req,
  ) {
    return this.chatService.createMessage(id, req.user.id, createMessageDto);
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

// Importação do CreateMessageDto
import { CreateMessageDto } from './dto/create-message.dto';