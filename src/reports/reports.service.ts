import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async generateDonationReport(startDate: Date, endDate: Date, campaignId?: string) {
    const where: Prisma.DonationWhereInput = {
      createdAt: { gte: startDate, lte: endDate },
      ...(campaignId ? { campaignId } : {}),
    };

    const [donations, summary] = await Promise.all([
      this.prisma.donation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, displayName: true, email: true },
          },
          campaign: {
            select: { id: true, title: true },
          },
        },
      }),
      this.prisma.donation.aggregate({
        where,
        _count: true,
        _sum: { amount: true },
        _avg: { amount: true },
        _max: { amount: true },
        _min: { amount: true },
      }),
    ]);

    return {
      period: { startDate, endDate },
      summary: {
        totalDonations: summary._count ?? 0,
        totalAmount: summary._sum.amount ?? 0,
        averageAmount: summary._avg.amount ?? 0,
        maxAmount: summary._max.amount ?? 0,
        minAmount: summary._min.amount ?? 0,
      },
      donations,
    };
  }

  async generateCampaignReport(startDate: Date, endDate: Date, organizationId?: string) {
    const where: Prisma.CampaignWhereInput = {
      createdAt: { gte: startDate, lte: endDate },
      ...(organizationId ? { organizationId } : {}),
    };

    const [campaigns, summary] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          organization: {
            select: { id: true, name: true },
          },
          _count: {
            select: { donations: true },
          },
        },
      }),
      this.prisma.campaign.aggregate({
        where,
        _count: true,
        _sum: { goal: true, currentAmount: true },
        _avg: { goal: true, currentAmount: true },
      }),
    ]);

    const totalGoal = summary._sum.goal ?? 0;
    const totalRaised = summary._sum.currentAmount ?? 0;

    return {
      period: { startDate, endDate },
      summary: {
        totalCampaigns: summary._count ?? 0,
        totalGoalAmount: totalGoal,
        totalRaisedAmount: totalRaised,
        averageGoalAmount: summary._avg.goal ?? 0,
        averageRaisedAmount: summary._avg.currentAmount ?? 0,
        successRate: totalGoal > 0 ? (totalRaised / totalGoal) * 100 : 0,
      },
      campaigns,
    };
  }

  async generateUserActivityReport(startDate: Date, endDate: Date) {
    // novos usuários no período
    const newUsersPromise = this.prisma.user.count({
      where: { createdAt: { gte: startDate, lte: endDate } },
    });

    // usuários que doaram no período
    const activeUsersPromise = this.prisma.user.count({
      where: {
        donations: {
          some: { createdAt: { gte: startDate, lte: endDate } },
        },
      },
    });

    // top donors no período (por valor doado) usando groupBy
    const grouped = await this.prisma.donation.groupBy({
      by: ['userId'],
      where: { createdAt: { gte: startDate, lte: endDate } },
      _sum: { amount: true },
      _count: { _all: true },
      orderBy: { _sum: { amount: 'desc' } },
      take: 10,
    });

    const userIds = grouped.map(g => g.userId);
    const users = userIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, displayName: true, email: true },
        })
      : [];

    const usersById = new Map(users.map(u => [u.id, u]));

    const topDonors = grouped.map(g => {
      const u = usersById.get(g.userId);
      return {
        id: g.userId,
        displayName: u?.displayName ?? '(usuário)',
        email: u?.email ?? null,
        donationCount: g._count._all,
        totalDonated: g._sum.amount ?? 0,
      };
    });

    const [newUsers, activeUsers] = await Promise.all([newUsersPromise, activeUsersPromise]);

    return {
      period: { startDate, endDate },
      summary: {
        newUsers,
        activeUsers,
        userEngagementRate: newUsers > 0 ? (activeUsers / newUsers) * 100 : 0,
      },
      topDonors,
    };
  }
}
