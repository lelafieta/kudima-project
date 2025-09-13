import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { Prisma, CampaignStatus } from '@prisma/client';

function toCampaignStatus(value?: string): CampaignStatus | undefined {
  if (!value) return undefined;
  const v = value as CampaignStatus;
  if (Object.values(CampaignStatus).includes(v)) return v;
  throw new BadRequestException(`status inválido: ${value}. Valores permitidos: ${Object.values(CampaignStatus).join(', ')}`);
}

@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService) {}

  async create(createCampaignDto: CreateCampaignDto, userId: string) {
    const {
      categoryIds,
      organizationId,
      title,
      slug,
      description,
      goal,
      currentAmount,
      coverUrl,
      videoUrl,
      status,       // string? enum? vamos normalizar
      startDate,
      endDate,
    } = createCampaignDto as any;

    // valida org (se veio)
    if (organizationId) {
      const isMember = await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: { userId, organizationId },
        },
      });
      if (!isMember) {
        throw new ForbiddenException(`Usuário não é membro da organização ${organizationId}`);
      }
    }

    // normaliza status
    const normalizedStatus = toCampaignStatus(status);

    // monta o data explicitamente (evita chaves desconhecidas)
    const data: Prisma.CampaignCreateInput = {
      title,
      slug,
      description,
      goal,           // se for Decimal no schema, garanta que o DTO envia número/Decimal
      currentAmount,  // idem
      coverUrl: coverUrl ?? null,
      videoUrl: videoUrl ?? null,
      status: normalizedStatus ?? CampaignStatus.draft,
      startDate: startDate ?? null,
      endDate: endDate ?? null,
      // relações
      creator: { connect: { id: userId } },
      organization: organizationId ? { connect: { id: organizationId } } : undefined,
      categories: Array.isArray(categoryIds) && categoryIds.length
        ? {
            create: categoryIds.map((categoryId: string) => ({
              category: { connect: { id: categoryId } },
            })),
          }
        : undefined,
    };

    return this.prisma.campaign.create({
      data,
      include: {
        organization: true,
        categories: { include: { category: true } },
      },
    });
  }

  async findAll(query: {
    title?: string;
    organizationId?: string;
    status?: string | CampaignStatus;
    categoryId?: string;
    skip?: number;
    take?: number;
  }) {
    const {
      title,
      organizationId,
      status,
      categoryId,
      skip = 0,
      take = 10,
    } = query;

    const where: Prisma.CampaignWhereInput = {};

    if (title) where.title = { contains: title, mode: 'insensitive' };
    if (organizationId) where.organizationId = organizationId;
    if (status) where.status = toCampaignStatus(status);
    if (categoryId) where.categories = { some: { categoryId } };

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        include: {
          organization: true,
          categories: { include: { category: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return {
      data: campaigns,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async findOne(id: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        organization: true,
        categories: { include: { category: true } },
        updates: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!campaign) throw new NotFoundException(`Campanha com ID ${id} não encontrada`);
    return campaign;
  }

  async update(id: string, updateCampaignDto: UpdateCampaignDto, userId: string) {
    const existing = await this.findOne(id);

    // verifica permissão (se houver org)
    if (existing.organizationId) {
      const isMember = await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId: existing.organizationId,
          },
        },
      });
      if (!isMember) {
        throw new ForbiddenException(`Usuário não é membro da organização ${existing.organizationId}`);
      }
    }

    const {
      categoryIds,
      title,
      slug,
      description,
      goal,
      currentAmount,
      coverUrl,
      videoUrl,
      status,
      startDate,
      endDate,
      organizationId, // caso permita trocar de org
    } = updateCampaignDto as any;

    const updateData: Prisma.CampaignUpdateInput = {
      ...(title !== undefined ? { title } : {}),
      ...(slug !== undefined ? { slug } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(goal !== undefined ? { goal } : {}),
      ...(currentAmount !== undefined ? { currentAmount } : {}),
      ...(coverUrl !== undefined ? { coverUrl } : {}),
      ...(videoUrl !== undefined ? { videoUrl } : {}),
      ...(status !== undefined ? { status: toCampaignStatus(status)! } : {}),
      ...(startDate !== undefined ? { startDate } : {}),
      ...(endDate !== undefined ? { endDate } : {}),
      ...(organizationId !== undefined
        ? { organization: organizationId ? { connect: { id: organizationId } } : { disconnect: true } }
        : {}),
    };

    // Atualiza categorias (se vier)
    if (Array.isArray(categoryIds)) {
      await this.prisma.campaignCategory.deleteMany({ where: { campaignId: id } });
      if (categoryIds.length) {
        await this.prisma.campaignCategory.createMany({
          data: categoryIds.map((categoryId: string) => ({ campaignId: id, categoryId })),
          skipDuplicates: true,
        });
      }
    }

    return this.prisma.campaign.update({
      where: { id },
      data: updateData,
      include: {
        organization: true,
        categories: { include: { category: true } },
      },
    });
  }

  async remove(id: string, userId: string) {
    const existing = await this.findOne(id);

    if (existing.organizationId) {
      const isMember = await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: { userId, organizationId: existing.organizationId },
        },
      });
      if (!isMember) throw new ForbiddenException(`Usuário não é membro da organização ${existing.organizationId}`);
    }

    await this.prisma.campaign.delete({ where: { id } });
    return;
  }

  async updateStatus(id: string, status: string | CampaignStatus, userId: string) {
    const existing = await this.findOne(id);

    if (existing.organizationId) {
      const isMember = await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: { userId, organizationId: existing.organizationId },
        },
      });
      if (!isMember) throw new ForbiddenException(`Usuário não é membro da organização ${existing.organizationId}`);
    }

    const normalizedStatus = toCampaignStatus(status);

    return this.prisma.campaign.update({
      where: { id },
      data: { status: normalizedStatus! },
      select: { id: true, status: true, updatedAt: true },
    });
  }
}
