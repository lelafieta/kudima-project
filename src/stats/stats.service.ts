import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StatsService {
  constructor(private prisma: PrismaService) {}

  async getGlobalStats() {
    const [totalUsers, totalCampaigns, totalDonations, totalAmount] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.campaign.count(),
      this.prisma.donation.count(),
      this.prisma.donation.aggregate({
        _sum: { amount: true },
      }),
    ]);

    return {
      totalUsers,
      totalCampaigns,
      totalDonations,
      totalAmount: totalAmount._sum.amount ?? 0,
    };
  }

  async getUserStats(userId: string) {
    const [userCampaigns, userDonations, totalDonated, totalReceived] = await Promise.all([
      // campanhas onde o usuário é membro de alguma organização vinculada
      this.prisma.campaign.count({
        where: {
          organization: {
            members: { some: { userId } },
          },
        },
      }),
      // número de doações feitas pelo usuário
      this.prisma.donation.count({
        where: { userId },
      }),
      // total doado pelo usuário
      this.prisma.donation.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      // total recebido por campanhas de organizações das quais ele é membro
      this.prisma.donation.aggregate({
        where: {
          campaign: {
            organization: {
              members: { some: { userId } },
            },
          },
        },
        _sum: { amount: true },
      }),
    ]);

    return {
      userCampaigns,
      userDonations,
      totalDonated: totalDonated._sum.amount ?? 0,
      totalReceived: totalReceived._sum.amount ?? 0,
    };
  }

  async getCampaignStats(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: {
        goal: true,          // <- no schema é "goal"
        currentAmount: true,
        startDate: true,
        endDate: true,       // <- opcional
        createdAt: true,
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${campaignId} não encontrada`);
    }

    const [totalDonations, uniqueDonorsGroups, recentDonations] = await Promise.all([
      this.prisma.donation.count({ where: { campaignId } }),
      this.prisma.donation.groupBy({
        by: ['userId'],
        where: { campaignId },
      }),
      this.prisma.donation.findMany({
        where: { campaignId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          user: {
            select: { id: true, displayName: true, avatarUrl: true },
          },
        },
      }),
    ]);

    const uniqueDonors = uniqueDonorsGroups.length;

    const goal = campaign.goal ?? 0;
    const current = campaign.currentAmount ?? 0;

    const percentageComplete =
      goal > 0 ? Math.min(100, (current / goal) * 100) : 0;

    // Dias restantes: só calcula se houver endDate
    let daysLeft: number | null = null;
    if (campaign.endDate) {
      const ms = new Date(campaign.endDate).getTime() - Date.now();
      daysLeft = Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
    }

    // Duração da campanha (em dias)
    // Preferimos startDate -> endDate; se não houver startDate, usamos createdAt.
    let campaignDuration: number | null = null;
    if (campaign.endDate) {
      const start = campaign.startDate ?? campaign.createdAt;
      const ms = new Date(campaign.endDate).getTime() - new Date(start).getTime();
      campaignDuration = Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
    }

    return {
      totalDonations,
      uniqueDonors,
      percentageComplete,
      daysLeft,           // null se não houver fim definido
      campaignDuration,   // null se não houver fim definido
      recentDonations,
    };
  }
}
