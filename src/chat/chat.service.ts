import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { ChatType, Prisma } from '@prisma/client';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  async createChat(createChatDto: CreateChatDto) {
    const { type, title, participantIds } = createChatDto;

    if (!Array.isArray(participantIds) || participantIds.length === 0) {
      throw new BadRequestException('participantIds deve conter pelo menos 1 usuário.');
    }
    const ids = Array.from(new Set(participantIds));

    // valida enum ChatType (evita type string solto)
    const chatType = type as unknown as ChatType;
    if (!Object.values(ChatType).includes(chatType)) {
      throw new BadRequestException(
        `type inválido: ${type}. Valores permitidos: ${Object.values(ChatType).join(', ')}`
      );
    }

    // Verificar se todos os participantes existem
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (users.length !== ids.length) {
      throw new NotFoundException('Um ou mais participantes não foram encontrados');
    }

    // Transação tipada com tx
    return this.prisma.$transaction(async (tx) => {
      const chat = await tx.chat.create({
        data: {
          type: chatType,
          title: title ?? null,
        },
      });

      await tx.chatParticipant.createMany({
        data: ids.map((userId) => ({ chatId: chat.id, userId })),
        skipDuplicates: true,
      });

      // Retornar o chat recém-criado usando o mesmo tx (evita mix de clients)
      const full = await tx.chat.findUnique({
        where: { id: chat.id },
        include: {
          participants: {
            include: {
              user: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
            },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              sender: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
            },
          },
        },
      });

      // por segurança (não deve acontecer)
      if (!full) throw new NotFoundException('Falha ao carregar chat recém-criado');
      return full;
    });
  }

  async findAll(userId: string) {
    return this.prisma.chat.findMany({
      where: { participants: { some: { userId } } },
      include: {
        participants: {
          include: {
            user: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const chat = await this.prisma.chat.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!chat) throw new NotFoundException(`Chat com ID ${id} não encontrado`);
    return chat;
  }

  async getMessages(chatId: string, skip = 0, take = 20) {
    await this.findOne(chatId);

    const [messages, total] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where: { chatId },
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          sender: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
        },
      }),
      this.prisma.chatMessage.count({ where: { chatId } }),
    ]);

    return { data: messages, meta: { total, skip: Number(skip), take: Number(take) } };
  }

  async createMessage(chatId: string, userId: string, dto: CreateMessageDto) {
    const chat = await this.findOne(chatId);
    const isParticipant = chat.participants.some((p) => p.userId === userId);
    if (!isParticipant) throw new ForbiddenException('Usuário não é participante deste chat');

    const message = await this.prisma.chatMessage.create({
      data: { chatId, senderId: userId, content: dto.content },
      include: {
        sender: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
      },
    });

    await this.prisma.chat.update({ where: { id: chatId }, data: { updatedAt: new Date() } });
    return message;
  }

  async addParticipant(chatId: string, userId: string) {
    await this.findOne(chatId);

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`Usuário com ID ${userId} não encontrado`);

    try {
      await this.prisma.chatParticipant.create({ data: { chatId, userId } });
    } catch {
      // unique violation (chatId,userId) — ok ignorar
    }

    return this.findOne(chatId);
  }

  async removeParticipant(chatId: string, userId: string) {
    await this.findOne(chatId);
    await this.prisma.chatParticipant.deleteMany({ where: { chatId, userId } });
    return this.findOne(chatId);
  }
}
