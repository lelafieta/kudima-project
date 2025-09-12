import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // Métodos de gerenciamento de usuários
  async getAllUsers(skip = 0, take = 20, search?: string) {
    const where = search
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
          isActive: true,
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
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async getUserDetails(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        donations: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        organizations: {
          include: {
            organization: true,
          },
        },
        campaigns: {
          include: {
            campaign: true,
          },
        },
        _count: {
          select: {
            donations: true,
            campaigns: true,
            organizations: true,
            comments: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${id} não encontrado`);
    }

    return user;
  }

  async updateUserRole(id: string, role: 'USER' | 'ADMIN') {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${id} não encontrado`);
    }

    return this.prisma.user.update({
      where: { id },
      data: { role },
    });
  }

  async toggleUserActive(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${id} não encontrado`);
    }

    return this.prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
    });
  }

  // Métodos de gerenciamento de organizações
  async getAllOrganizations(skip = 0, take = 20, search?: string, status?: string) {
    const where = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(status ? { status } : {}),
    };

    const [organizations, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              campaigns: true,
              members: true,
            },
          },
        },
      }),
      this.prisma.organization.count({ where }),
    ]);

    return {
      data: organizations,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async getOrganizationDetails(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        members: {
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
        campaigns: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            campaigns: true,
            members: true,
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException(`Organização com ID ${id} não encontrada`);
    }

    return organization;
  }

  async updateOrganizationStatus(id: string, status: 'PENDING' | 'APPROVED' | 'REJECTED') {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException(`Organização com ID ${id} não encontrada`);
    }

    return this.prisma.organization.update({
      where: { id },
      data: { status },
    });
  }

  // Métodos de gerenciamento de campanhas
  async getAllCampaigns(skip = 0, take = 20, search?: string, status?: string) {
    const where = {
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
          organization: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
            },
          },
          _count: {
            select: {
              donations: true,
              updates: true,
            },
          },
        },
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return {
      data: campaigns,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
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
        updates: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            donations: true,
            updates: true,
            comments: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${id} não encontrada`);
    }

    return campaign;
  }

  async updateCampaignStatus(id: string, status: 'DRAFT' | 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'REJECTED') {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${id} não encontrada`);
    }

    return this.prisma.campaign.update({
      where: { id },
      data: { status },
    });
  }

  // Métodos de estatísticas do sistema
  async getDashboardStats() {
    const [usersCount, organizationsCount, campaignsCount, donationsCount, donationsSum] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.organization.count(),
        this.prisma.campaign.count(),
        this.prisma.donation.count(),
        this.prisma.donation.aggregate({
          _sum: {
            amount: true,
          },
        }),
      ]);

    // Estatísticas de crescimento (últimos 30 dias)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [newUsers, newOrganizations, newCampaigns, newDonations, newDonationsSum] =
      await Promise.all([
        this.prisma.user.count({
          where: {
            createdAt: {
              gte: thirtyDaysAgo,
            },
          },
        }),
        this.prisma.organization.count({
          where: {
            createdAt: {
              gte: thirtyDaysAgo,
            },
          },
        }),
        this.prisma.campaign.count({
          where: {
            createdAt: {
              gte: thirtyDaysAgo,
            },
          },
        }),
        this.prisma.donation.count({
          where: {
            createdAt: {
              gte: thirtyDaysAgo,
            },
          },
        }),
        this.prisma.donation.aggregate({
          where: {
            createdAt: {
              gte: thirtyDaysAgo,
            },
          },
          _sum: {
            amount: true,
          },
        }),
      ]);

    return {
      totals: {
        users: usersCount,
        organizations: organizationsCount,
        campaigns: campaignsCount,
        donations: donationsCount,
        donationsAmount: donationsSum._sum.amount || 0,
      },
      last30Days: {
        newUsers,
        newOrganizations,
        newCampaigns,
        newDonations,
        newDonationsAmount: newDonationsSum._sum.amount || 0,
      },
    };
  }
}