import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  async search(query: string, type?: string, skip = 0, take = 20) {
    const searchTerm = `%${query}%`;

    let campaigns = [];
    let organizations = [];
    let users = [];
    let total = 0;

    if (!type || type === 'campaign') {
      const campaignResults = await this.prisma.$transaction([
        this.prisma.campaign.findMany({
          where: {
            OR: [
              { title: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } },
            ],
          },
          include: {
            organization: {
              select: {
                id: true,
                name: true,
                logoUrl: true,
              },
            },
            category: true,
            tags: true,
          },
          skip: type ? Number(skip) : 0,
          take: type ? Number(take) : 5,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.campaign.count({
          where: {
            OR: [
              { title: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } },
            ],
          },
        }),
      ]);

      campaigns = campaignResults[0];
      total += campaignResults[1];
    }

    if (!type || type === 'organization') {
      const organizationResults = await this.prisma.$transaction([
        this.prisma.organization.findMany({
          where: {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } },
            ],
          },
          include: {
            _count: {
              select: {
                campaigns: true,
              },
            },
          },
          skip: type ? Number(skip) : 0,
          take: type ? Number(take) : 5,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.organization.count({
          where: {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } },
            ],
          },
        }),
      ]);

      organizations = organizationResults[0];
      total += organizationResults[1];
    }

    if (!type || type === 'user') {
      const userResults = await this.prisma.$transaction([
        this.prisma.user.findMany({
          where: {
            OR: [
              { displayName: { contains: query, mode: 'insensitive' } },
              { bio: { contains: query, mode: 'insensitive' } },
            ],
          },
          select: {
            id: true,
            displayName: true,
            email: true,
            avatarUrl: true,
            bio: true,
            createdAt: true,
            _count: {
              select: {
                donations: true,
              },
            },
          },
          skip: type ? Number(skip) : 0,
          take: type ? Number(take) : 5,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.user.count({
          where: {
            OR: [
              { displayName: { contains: query, mode: 'insensitive' } },
              { bio: { contains: query, mode: 'insensitive' } },
            ],
          },
        }),
      ]);

      users = userResults[0];
      total += userResults[1];
    }

    return {
      data: {
        campaigns,
        organizations,
        users,
      },
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }
}