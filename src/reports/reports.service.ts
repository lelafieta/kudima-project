import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async generateDonationReport(startDate: Date, endDate: Date, campaignId?: string) {
    const where = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
      ...(campaignId ? { campaignId } : {}),
    };

    const [donations, summary] = await Promise.all([
      this.prisma.donation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              email: true,
            },
          },
          campaign: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      }),
      this.prisma.donation.aggregate({
        where,
        _count: true,
        _sum: {
          amount: true,
        },
        _avg: {
          amount: true,
        },
        _max: {
          amount: true,
        },
        _min: {
          amount: true,
        },
      }),
    ]);

    return {
      period: {
        startDate,
        endDate,
      },
      summary: {
        totalDonations: summary._count,
        totalAmount: summary._sum.amount || 0,
        averageAmount: summary._avg.amount || 0,
        maxAmount: summary._max.amount || 0,
        minAmount: summary._min.amount || 0,
      },
      donations,
    };
  }

  async generateCampaignReport(startDate: Date, endDate: Date, organizationId?: string) {
    const where = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
      ...(organizationId ? { organizationId } : {}),
    };

    const [campaigns, summary] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              donations: true,
            },
          },
        },
      }),
      this.prisma.campaign.aggregate({
        where,
        _count: true,
        _sum: {
          goalAmount: true,
          currentAmount: true,
        },
        _avg: {
          goalAmount: true,
          currentAmount: true,
        },
      }),
    ]);

    return {
      period: {
        startDate,
        endDate,
      },
      summary: {
        totalCampaigns: summary._count,
        totalGoalAmount: summary._sum.goalAmount || 0,
        totalRaisedAmount: summary._sum.currentAmount || 0,
        averageGoalAmount: summary._avg.goalAmount || 0,
        averageRaisedAmount: summary._avg.currentAmount || 0,
        successRate:
          summary._count > 0
            ? (summary._sum.currentAmount / summary._sum.goalAmount) * 100
            : 0,
      },
      campaigns,
    };
  }

  async generateUserActivityReport(startDate: Date, endDate: Date) {
    const [newUsers, activeUsers, topDonors] = await Promise.all([
      this.prisma.user.count({
        where: {
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
      this.prisma.user.count({
        where: {
          donations: {
            some: {
              createdAt: {
                gte: startDate,
                lte: endDate,
              },
            },
          },
        },
      }),
      this.prisma.user.findMany({
        where: {
          donations: {
            some: {
              createdAt: {
                gte: startDate,
                lte: endDate,
              },
            },
          },
        },
        select: {
          id: true,
          displayName: true,
          email: true,
          donations: {
            where: {
              createdAt: {
                gte: startDate,
                lte: endDate,
              },
            },
            select: {
              amount: true,
            },
          },
          _count: {
            select: {
              donations: {
                where: {
                  createdAt: {
                    gte: startDate,
                    lte: endDate,
                  },
                },
              },
            },
          },
        },
        orderBy: {
          donations: {
            _count: 'desc',
          },
        },
        take: 10,
      }),
    ]);

    // Calcular o total doado por cada usuário
    const topDonorsWithTotal = topDonors.map((donor) => {
      const totalDonated = donor.donations.reduce(
        (sum, donation) => sum + donation.amount,
        0,
      );
      return {
        id: donor.id,
        displayName: donor.displayName,
        email: donor.email,
        donationCount: donor._count.donations,
        totalDonated,
      };
    });

    // Reordenar por valor total doado
    topDonorsWithTotal.sort((a, b) => b.totalDonated - a.totalDonated);

    return {
      period: {
        startDate,
        endDate,
      },
      summary: {
        newUsers,
        activeUsers,
        userEngagementRate: newUsers > 0 ? (activeUsers / newUsers) * 100 : 0,
      },
      topDonors: topDonorsWithTotal,
    };
  }
}