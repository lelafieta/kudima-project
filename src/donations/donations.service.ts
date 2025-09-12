import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';

@Injectable()
export class DonationsService {
  constructor(private prisma: PrismaService) {}

  async create(createDonationDto: CreateDonationDto, userId?: string) {
    // Verificar se a campanha existe
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: createDonationDto.campaignId },
    });

    if (!campaign) {
      throw new NotFoundException(
        `Campanha com ID ${createDonationDto.campaignId} não encontrada`,
      );
    }

    return this.prisma.donation.create({
      data: {
        ...createDonationDto,
        userId,
      },
      include: {
        campaign: true,
        user: userId ? {
          select: {
            id: true,
            email: true,
            displayName: true,
            avatarUrl: true,
          },
        } : false,
      },
    });
  }

  async findAll(query: {
    campaignId?: string;
    userId?: string;
    paymentStatus?: string;
    skip?: number;
    take?: number;
  }) {
    const { campaignId, userId, paymentStatus, skip = 0, take = 10 } = query;

    const where: any = {};

    if (campaignId) {
      where.campaignId = campaignId;
    }

    if (userId) {
      where.userId = userId;
    }

    if (paymentStatus) {
      where.paymentStatus = paymentStatus;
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
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.donation.count({ where }),
    ]);

    return {
      data: donations,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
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

    if (!donation) {
      throw new NotFoundException(`Doação com ID ${id} não encontrada`);
    }

    return donation;
  }

  async update(id: string, updateDonationDto: UpdateDonationDto) {
    // Verificar se a doação existe
    await this.findOne(id);

    return this.prisma.donation.update({
      where: { id },
      data: updateDonationDto,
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
    // Verificar se a doação existe
    await this.findOne(id);

    return this.prisma.donation.delete({
      where: { id },
    });
  }

  async updatePaymentStatus(id: string, paymentStatus: string) {
    // Verificar se a doação existe
    await this.findOne(id);

    return this.prisma.donation.update({
      where: { id },
      data: { paymentStatus },
    });
  }

  async findUserDonations(userId: string) {
    return this.prisma.donation.findMany({
      where: { userId },
      include: {
        campaign: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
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
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}