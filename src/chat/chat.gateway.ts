import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '../auth/guards/ws-jwt.guard';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: 'chat',
})
export class ChatGateway {
  @WebSocketServer() server: Server;

  constructor(private readonly chatService: ChatService) {}

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('joinChat')
  async handleJoinChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatId: string },
  ) {
    const { chatId } = data;
    const userId = client.data.user.id;

    // Verificar se o usuário é participante do chat
    try {
      const chat = await this.chatService.findOne(chatId);
      const isParticipant = chat.participants.some((p) => p.userId === userId);

      if (!isParticipant) {
        client.emit('error', { message: 'Você não é participante deste chat' });
        return;
      }

      // Entrar na sala do chat
      client.join(chatId);
      client.emit('joinedChat', { chatId });
    } catch (error) {
      client.emit('error', { message: error.message });
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('leaveChat')
  handleLeaveChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatId: string },
  ) {
    const { chatId } = data;
    client.leave(chatId);
    client.emit('leftChat', { chatId });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatId: string; message: CreateMessageDto },
  ) {
    const { chatId, message } = data;
    const userId = client.data.user.id;

    try {
      const newMessage = await this.chatService.createMessage(chatId, userId, message);
      
      // Emitir mensagem para todos os participantes do chat
      this.server.to(chatId).emit('newMessage', newMessage);
      
      return newMessage;
    } catch (error) {
      client.emit('error', { message: error.message });
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatId: string; isTyping: boolean },
  ) {
    const { chatId, isTyping } = data;
    const userId = client.data.user.id;

    // Emitir status de digitação para todos os participantes exceto o remetente
    client.to(chatId).emit('userTyping', {
      userId,
      isTyping,
    });
  }
}