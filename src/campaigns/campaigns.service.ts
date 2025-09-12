import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService) {}

  async create(createCampaignDto: CreateCampaignDto, userId: string) {
    const { categoryIds, ...campaignData } = createCampaignDto;

    // Verificar se o usuário é membro da organização
    const isMember = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: createCampaignDto.organizationId,
          userId,
        },
      },
    });

    if (!isMember) {
      throw new NotFoundException(
        `Usuário não é membro da organização ${createCampaignDto.organizationId}`,
      );
    }

    return this.prisma.campaign.create({
      data: {
        ...campaignData,
        createdById: userId,
        categories: categoryIds
          ? {
              create: categoryIds.map((categoryId) => ({
                category: {
                  connect: { id: categoryId },
                },
              })),
            }
          : undefined,
      },
      include: {
        organization: true,
        categories: {
          include: {
            category: true,
          },
        },
      },
    });
  }

  async findAll(query: {
    title?: string;
    organizationId?: string;
    status?: string;
    categoryId?: string;
    skip?: number;
    take?: number;
  }) {
    const { title, organizationId, status, categoryId, skip = 0, take = 10 } = query;

    const where: any = {};

    if (title) {
      where.title = {
        contains: title,
        mode: 'insensitive',
      };
    }

    if (organizationId) {
      where.organizationId = organizationId;
    }

    if (status) {
      where.status = status;
    }

    if (categoryId) {
      where.categories = {
        some: {
          categoryId,
        },
      };
    }

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        include: {
          organization: true,
          categories: {
            include: {
              category: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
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

  async findOne(id: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        organization: true,
        categories: {
          include: {
            category: true,
          },
        },
        updates: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${id} não encontrada`);
    }

    return campaign;
  }

  async update(id: string, updateCampaignDto: UpdateCampaignDto, userId: string) {
    const { categoryIds, ...campaignData } = updateCampaignDto;

    // Verificar se a campanha existe
    const campaign = await this.findOne(id);

    // Verificar se o usuário é membro da organização
    const isMember = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: campaign.organizationId,
          userId,
        },
      },
    });

    if (!isMember) {
      throw new NotFoundException(
        `Usuário não é membro da organização ${campaign.organizationId}`,
      );
    }

    // Atualizar categorias se fornecidas
    if (categoryIds) {
      // Remover categorias existentes
      await this.prisma.campaignCategory.deleteMany({
        where: { campaignId: id },
      });

      // Adicionar novas categorias
      await Promise.all(
        categoryIds.map((categoryId) =>
          this.prisma.campaignCategory.create({
            data: {
              campaignId: id,
              categoryId,
            },
          }),
        ),
      );
    }

    return this.prisma.campaign.update({
      where: { id },
      data: campaignData,
      include: {
        organization: true,
        categories: {
          include: {
            category: true,
          },
        },
      },
    });
  }

  async remove(id: string, userId: string) {
    // Verificar se a campanha existe
    const campaign = await this.findOne(id);

    // Verificar se o usuário é membro da organização
    const isMember = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: campaign.organizationId,
          userId,
        },
      },
    });

    if (!isMember) {
      throw new NotFoundException(
        `Usuário não é membro da organização ${campaign.organizationId}`,
      );
    }

    return this.prisma.campaign.delete({
      where: { id },
    });
  }

  async updateStatus(id: string, status: string, userId: string) {
    // Verificar se a campanha existe
    const campaign = await this.findOne(id);

    // Verificar se o usuário é membro da organização
    const isMember = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: campaign.organizationId,
          userId,
        },
      },
    });

    if (!isMember) {
      throw new NotFoundException(
        `Usuário não é membro da organização ${campaign.organizationId}`,
      );
    }

    return this.prisma.campaign.update({
      where: { id },
      data: { status },
    });
  }
}