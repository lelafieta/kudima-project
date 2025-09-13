import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { Prisma, PaymentStatus } from '@prisma/client';

@Injectable()
export class DonationsService {
  constructor(private prisma: PrismaService) {}

  async create(createDonationDto: CreateDonationDto, userId?: string) {
    // se Donation.userId é obrigatório no seu schema (é o padrão):
    if (!userId) {
      throw new BadRequestException('userId é obrigatório para criar uma doação.');
    }

    // Verifica se a campanha existe
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: createDonationDto.campaignId },
      select: { id: true },
    });
    if (!campaign) {
      throw new NotFoundException(
        `Campanha com ID ${createDonationDto.campaignId} não encontrada`,
      );
    }

    // Extraia apenas os campos válidos do modelo Donation
    const {
      campaignId,
      amount,
      currency,
      message,
      anonymous,
      // alguns DTOs usam "status" e outros "paymentStatus"; trate ambos
      status: dtoStatus,
      // @ts-ignore
      paymentStatus: dtoPaymentStatus,
    } = createDonationDto as any;

    // Normalize o status para o enum PaymentStatus (opcional)
    const rawStatus = dtoStatus ?? dtoPaymentStatus;
    let status: PaymentStatus | undefined;
    if (rawStatus !== undefined) {
      if (Object.values(PaymentStatus).includes(rawStatus as PaymentStatus)) {
        status = rawStatus as PaymentStatus;
      } else {
        throw new BadRequestException(
          `status inválido: ${rawStatus}. Valores permitidos: ${Object.values(PaymentStatus).join(', ')}`,
        );
      }
    }

    // Monte o data explicitamente (evita chaves desconhecidas do DTO)
    const data: Prisma.DonationUncheckedCreateInput = {
      campaignId,
      userId,
      amount,                           // se for Decimal no schema, um número é aceito
      currency: currency ?? 'BRL',
      message: message ?? null,
      anonymous: anonymous ?? false,
      ...(status ? { status } : {}),    // só envia status se veio/validou
      // paymentId pode ser setado depois, então omitido aqui
    };

    return this.prisma.donation.create({
      data,
      include: {
        campaign: true,
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async findAll(query: {
    campaignId?: string;
    userId?: string;
    status?: PaymentStatus | string;
    skip?: number;
    take?: number;
  }) {
    const { campaignId, userId, status, skip = 0, take = 10 } = query;

    const where: Prisma.DonationWhereInput = {};
    if (campaignId) where.campaignId = campaignId;
    if (userId) where.userId = userId;
    if (status) {
      const st = status as PaymentStatus;
      if (!Object.values(PaymentStatus).includes(st)) {
        throw new BadRequestException(
          `status inválido: ${status}. Valores: ${Object.values(PaymentStatus).join(', ')}`,
        );
      }
      where.status = st;
    }

    const [donations, total] = await Promise.all([
      this.prisma.donation.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        include: {
          campaign: true,
          user: {
            select: {
              id: true,
              email: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.donation.count({ where }),
    ]);

    return {
      data: donations,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async findOne(id: string) {
    const donation = await this.prisma.donation.findUnique({
      where: { id },
      include: {
        campaign: true,
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });
    if (!donation) throw new NotFoundException(`Doação com ID ${id} não encontrada`);
    return donation;
  }

  async update(id: string, updateDonationDto: UpdateDonationDto) {
    await this.findOne(id);

    // valida status se vier
    let data: Prisma.DonationUpdateInput = { ...updateDonationDto };
    const incoming = (updateDonationDto as any).status as PaymentStatus | undefined;
    if (incoming) {
      if (!Object.values(PaymentStatus).includes(incoming)) {
        throw new BadRequestException(
          `status inválido: ${incoming}. Valores: ${Object.values(PaymentStatus).join(', ')}`,
        );
      }
      data = { ...data, status: incoming };
    }

    return this.prisma.donation.update({
      where: { id },
      data,
      include: {
        campaign: true,
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.donation.delete({ where: { id } });
  }

  async updatePaymentStatus(id: string, status: PaymentStatus | string) {
    await this.findOne(id);

    const st = status as PaymentStatus;
    if (!Object.values(PaymentStatus).includes(st)) {
      throw new BadRequestException(
        `status inválido: ${status}. Valores: ${Object.values(PaymentStatus).join(', ')}`,
      );
    }

    return this.prisma.donation.update({
      where: { id },
      data: { status: st },
      select: { id: true, status: true, updatedAt: true },
    });
  }

  async findUserDonations(userId: string) {
    return this.prisma.donation.findMany({
      where: { userId },
      include: { campaign: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findCampaignDonations(campaignId: string) {
    return this.prisma.donation.findMany({
      where: { campaignId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
