import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Prisma, NotificationType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  private normalizeType(value: string | NotificationType | undefined): NotificationType {
    if (!value) throw new BadRequestException('type é obrigatório.');
    const t = value as NotificationType;
    if (Object.values(NotificationType).includes(t)) return t;
    throw new BadRequestException(
      `type inválido: ${value}. Valores permitidos: ${Object.values(NotificationType).join(', ')}`
    );
  }

  async create(dto: CreateNotificationDto) {
    // Supondo que o DTO tenha: userId, type, title, content, data?, read?
    const { userId, type, title, content, data, read } = dto as any;

    if (!userId) throw new BadRequestException('userId é obrigatório.');
    if (!title) throw new BadRequestException('title é obrigatório.');
    if (!content) throw new BadRequestException('content é obrigatório.');

    const notifType = this.normalizeType(type);

    // Opção A: usar UncheckedCreateInput com userId direto
    const createData: Prisma.NotificationUncheckedCreateInput = {
      userId,
      type: notifType,
      title,
      content,
      read: read ?? false,
      data: (data as Prisma.JsonValue) ?? undefined,
    };

    return this.prisma.notification.create({
      data: createData,
    });

    // Opção B (alternativa): relação connect
    // return this.prisma.notification.create({
    //   data: {
    //     type: notifType,
    //     title,
    //     content,
    //     read: read ?? false,
    //     data: (data as Prisma.JsonValue) ?? undefined,
    //     user: { connect: { id: userId } },
    //   },
    // });
  }

  async findAllForUser(userId: string, skip = 0, take = 20) {
    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      data: notifications,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async markAsRead(id: string, userId: string) {
    const { count } = await this.prisma.notification.updateMany({
      where: { id, userId, read: false },
      data: { read: true },
    });
    if (count === 0) throw new NotFoundException('Notificação não encontrada para este usuário.');
    return { success: true };
  }

  async markAllAsRead(userId: string) {
    const { count } = await this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
    return { success: true, updated: count };
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, read: false },
    });
    return { count };
  }
}
