import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, Role, CampaignStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // ===== Usuários =====
  async getAllUsers(skip = 0, take = 20, search?: string) {
    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { displayName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          displayName: true,
          avatarUrl: true,
          role: true,
          verified: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              donations: true,
              campaigns: true,
              organizations: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async getUserDetails(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        donations: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { campaign: { select: { id: true, title: true } } },
        },
        organizations: { include: { organization: true } },
        campaigns: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: { id: true, title: true, slug: true, status: true, createdAt: true },
        },
        _count: {
          select: { donations: true, campaigns: true, organizations: true, comments: true },
        },
      },
    });

    if (!user) throw new NotFoundException(`Usuário com ID ${id} não encontrado`);
    return user;
  }

  async updateUserRole(id: string, role: Role) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`Usuário com ID ${id} não encontrado`);

    return this.prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, role: true, updatedAt: true },
    });
  }

  async toggleUserVerified(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`Usuário com ID ${id} não encontrado`);

    return this.prisma.user.update({
      where: { id },
      data: { verified: !user.verified },
      select: { id: true, verified: true, updatedAt: true },
    });
  }

  // ===== Organizações =====
  async getAllOrganizations(
    skip = 0,
    take = 20,
    search?: string,
    verified?: boolean
  ) {
    const where: Prisma.OrganizationWhereInput = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { about: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(typeof verified === 'boolean' ? { verified } : {}),
    };

    const [organizations, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { campaigns: true, members: true } },
        },
      }),
      this.prisma.organization.count({ where }),
    ]);

    return {
      data: organizations,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async getOrganizationDetails(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
          },
        },
        campaigns: { take: 10, orderBy: { createdAt: 'desc' } },
        _count: { select: { campaigns: true, members: true } },
      },
    });

    if (!organization) throw new NotFoundException(`Organização com ID ${id} não encontrada`);
    return organization;
  }

  /**
   * Tri-estado vindo do payload mapeado para o boolean `verified`.
   * APPROVED -> verified = true
   * PENDING/REJECTED -> verified = false
   * Devolve o status solicitado para manter consistência no contrato.
   */
  async updateOrganizationStatusTriState(
    id: string,
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
  ) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException(`Organização com ID ${id} não encontrada`);

    const verified = status === 'APPROVED';

    const updated = await this.prisma.organization.update({
      where: { id },
      data: { verified },
      select: { id: true, verified: true, updatedAt: true },
    });

    return { id: updated.id, status, verified: updated.verified, updatedAt: updated.updatedAt };
  }

  // ===== Campanhas =====
  async getAllCampaigns(
    skip = 0,
    take = 20,
    search?: string,
    status?: CampaignStatus
  ) {
    const where: Prisma.CampaignWhereInput = {
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(status ? { status } : {}),
    };

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          organization: { select: { id: true, name: true, logoUrl: true } },
          _count: { select: { donations: true, updates: true } },
        },
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return {
      data: campaigns,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async getCampaignDetails(id: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        organization: true,
        donations: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
          },
        },
        updates: { take: 10, orderBy: { createdAt: 'desc' } },
        _count: { select: { donations: true, updates: true, comments: true } },
      },
    });

    if (!campaign) throw new NotFoundException(`Campanha com ID ${id} não encontrada`);
    return campaign;
  }

  async updateCampaignStatus(id: string, status: CampaignStatus) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id } });
    if (!campaign) throw new NotFoundException(`Campanha com ID ${id} não encontrada`);

    return this.prisma.campaign.update({
      where: { id },
      data: { status },
      select: { id: true, status: true, updatedAt: true },
    });
  }

  // ===== Dashboard =====
  async getDashboardStats() {
    const [usersCount, organizationsCount, campaignsCount, donationsCount, donationsSum] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.organization.count(),
        this.prisma.campaign.count(),
        this.prisma.donation.count(),
        this.prisma.donation.aggregate({ _sum: { amount: true } }),
      ]);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [newUsers, newOrganizations, newCampaigns, newDonations, newDonationsSum] =
      await Promise.all([
        this.prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
        this.prisma.organization.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
        this.prisma.campaign.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
        this.prisma.donation.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
        this.prisma.donation.aggregate({
          where: { createdAt: { gte: thirtyDaysAgo } },
          _sum: { amount: true },
        }),
      ]);

    return {
      totals: {
        users: usersCount,
        organizations: organizationsCount,
        campaigns: campaignsCount,
        donations: donationsCount,
        donationsAmount: (donationsSum._sum.amount as any) || 0,
      },
      last30Days: {
        newUsers,
        newOrganizations,
        newCampaigns,
        newDonations,
        newDonationsAmount: (newDonationsSum._sum.amount as any) || 0,
      },
    };
  }
}
