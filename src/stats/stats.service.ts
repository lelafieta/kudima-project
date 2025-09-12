import { Injectable } from '@nestjs/common';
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
        _sum: {
          amount: true,
        },
      }),
    ]);

    return {
      totalUsers,
      totalCampaigns,
      totalDonations,
      totalAmount: totalAmount._sum.amount || 0,
    };
  }

  async getUserStats(userId: string) {
    const [userCampaigns, userDonations, totalDonated, totalReceived] = await Promise.all([
      this.prisma.campaign.count({
        where: {
          organization: {
            members: {
              some: {
                userId,
              },
            },
          },
        },
      }),
      this.prisma.donation.count({
        where: {
          userId,
        },
      }),
      this.prisma.donation.aggregate({
        where: {
          userId,
        },
        _sum: {
          amount: true,
        },
      }),
      this.prisma.donation.aggregate({
        where: {
          campaign: {
            organization: {
              members: {
                some: {
                  userId,
                },
              },
            },
          },
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    return {
      userCampaigns,
      userDonations,
      totalDonated: totalDonated._sum.amount || 0,
      totalReceived: totalReceived._sum.amount || 0,
    };
  }

  async getCampaignStats(campaignId: string) {
    const [campaign, totalDonations, uniqueDonors, recentDonations] = await Promise.all([
      this.prisma.campaign.findUnique({
        where: { id: campaignId },
        select: {
          goalAmount: true,
          currentAmount: true,
          endDate: true,
          createdAt: true,
        },
      }),
      this.prisma.donation.count({
        where: { campaignId },
      }),
      this.prisma.donation.groupBy({
        by: ['userId'],
        where: { campaignId },
      }).then((result) => result.length),
      this.prisma.donation.findMany({
        where: { campaignId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      }),
    ]);

    const percentageComplete = campaign
      ? (campaign.currentAmount / campaign.goalAmount) * 100
      : 0;
    const daysLeft = campaign
      ? Math.max(
          0,
          Math.ceil(
            (new Date(campaign.endDate).getTime() - new Date().getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : 0;
    const campaignDuration = campaign
      ? Math.ceil(
          (new Date(campaign.endDate).getTime() -
            new Date(campaign.createdAt).getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : 0;

    return {
      totalDonations,
      uniqueDonors,
      percentageComplete,
      daysLeft,
      campaignDuration,
      recentDonations,
    };
  }
}