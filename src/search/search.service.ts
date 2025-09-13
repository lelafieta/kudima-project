import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

type SearchType = 'campaign' | 'organization' | 'user';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  async search(query: string, type?: SearchType, skip = 0, take = 20) {
    const q = (query ?? '').trim();

    // opcional: se query vazia, retorna vazio
    if (!q) {
      return {
        data: { campaigns: [], organizations: [], users: [] },
        meta: { total: 0, skip: Number(skip), take: Number(take), scope: type ?? 'all' },
      };
    }

    let campaigns: any[] = [];
    let organizations: any[] = [];
    let users: any[] = [];
    let total = 0;

    // ---- Campaigns ----
    if (!type || type === 'campaign') {
      const where: Prisma.CampaignWhereInput = {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      };

      const [items, count] = await this.prisma.$transaction([
        this.prisma.campaign.findMany({
          where,
          include: {
            organization: { select: { id: true, name: true, logoUrl: true } },
            // categorias via tabela pivô CampaignCategory
            categories: { include: { category: true } },
            _count: { select: { donations: true, comments: true } },
          },
          skip: type ? Number(skip) : 0,
          take: type ? Number(take) : 5, // se buscar "all", traz top 5 por seção
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.campaign.count({ where }),
      ]);

      campaigns = items;
      total += count;
    }

    // ---- Organizations ----
    if (!type || type === 'organization') {
      const where: Prisma.OrganizationWhereInput = {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { about: { contains: q, mode: 'insensitive' } }, // <-- seu schema usa "about", não "description"
        ],
      };

      const [items, count] = await this.prisma.$transaction([
        this.prisma.organization.findMany({
          where,
          include: {
            _count: { select: { campaigns: true, members: true } },
          },
          skip: type ? Number(skip) : 0,
          take: type ? Number(take) : 5,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.organization.count({ where }),
      ]);

      organizations = items;
      total += count;
    }

    // ---- Users ----
    if (!type || type === 'user') {
      const where: Prisma.UserWhereInput = {
        OR: [
          { displayName: { contains: q, mode: 'insensitive' } },
          { bio: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
        ],
      };

      const [items, count] = await this.prisma.$transaction([
        this.prisma.user.findMany({
          where,
          select: {
            id: true,
            displayName: true,
            email: true,
            avatarUrl: true,
            bio: true,
            createdAt: true,
            _count: { select: { donations: true, campaigns: true } },
          },
          skip: type ? Number(skip) : 0,
          take: type ? Number(take) : 5,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.user.count({ where }),
      ]);

      users = items;
      total += count;
    }

    return {
      data: { campaigns, organizations, users },
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
        scope: type ?? 'all',
      },
    };
  }
}
