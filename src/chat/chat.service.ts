import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  async createChat(createChatDto: CreateChatDto) {
    const { type, title, participantIds } = createChatDto;

    // Verificar se todos os participantes existem
    const users = await this.prisma.user.findMany({
      where: {
        id: {
          in: participantIds,
        },
      },
    });

    if (users.length !== participantIds.length) {
      throw new NotFoundException('Um ou mais participantes não foram encontrados');
    }

    // Criar chat e participantes em uma transação
    return this.prisma.$transaction(async (prisma) => {
      const chat = await prisma.chat.create({
        data: {
          type,
          title,
        },
      });

      // Adicionar participantes
      await Promise.all(
        participantIds.map((userId) =>
          prisma.chatParticipant.create({
            data: {
              chatId: chat.id,
              userId,
            },
          }),
        ),
      );

      return this.findOne(chat.id);
    });
  }

  async findAll(userId: string) {
    return this.prisma.chat.findMany({
      where: {
        participants: {
          some: {
            userId,
          },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
        messages: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const chat = await this.prisma.chat.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (!chat) {
      throw new NotFoundException(`Chat com ID ${id} não encontrado`);
    }

    return chat;
  }

  async getMessages(chatId: string, skip = 0, take = 20) {
    // Verificar se o chat existe
    await this.findOne(chatId);

    const [messages, total] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where: { chatId },
        skip: Number(skip),
        take: Number(take),
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          sender: {
            select: {
              id: true,
              displayName: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      }),
      this.prisma.chatMessage.count({ where: { chatId } }),
    ]);

    return {
      data: messages,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async createMessage(chatId: string, userId: string, createMessageDto: CreateMessageDto) {
    // Verificar se o chat existe
    const chat = await this.findOne(chatId);

    // Verificar se o usuário é participante do chat
    const isParticipant = chat.participants.some((p) => p.userId === userId);
    if (!isParticipant) {
      throw new NotFoundException(`Usuário não é participante deste chat`);
    }

    // Criar mensagem
    const message = await this.prisma.chatMessage.create({
      data: {
        chatId,
        senderId: userId,
        content: createMessageDto.content,
      },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Atualizar timestamp do chat
    await this.prisma.chat.update({
      where: { id: chatId },
      data: { updatedAt: new Date() },
    });

    return message;
  }

  async addParticipant(chatId: string, userId: string) {
    // Verificar se o chat existe
    await this.findOne(chatId);

    // Verificar se o usuário existe
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${userId} não encontrado`);
    }

    // Verificar se o usuário já é participante
    const existingParticipant = await this.prisma.chatParticipant.findFirst({
      where: {
        chatId,
        userId,
      },
    });

    if (existingParticipant) {
      return this.findOne(chatId);
    }

    // Adicionar participante
    await this.prisma.chatParticipant.create({
      data: {
        chatId,
        userId,
      },
    });

    return this.findOne(chatId);
  }

  async removeParticipant(chatId: string, userId: string) {
    // Verificar se o chat existe
    await this.findOne(chatId);

    // Remover participante
    await this.prisma.chatParticipant.deleteMany({
      where: {
        chatId,
        userId,
      },
    });

    return this.findOne(chatId);
  }
}