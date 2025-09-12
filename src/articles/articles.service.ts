import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@Injectable()
export class ArticlesService {
  constructor(private prisma: PrismaService) {}

  async create(createArticleDto: CreateArticleDto, userId: string) {
    // Verificar permissões se o artigo estiver associado a uma organização ou campanha
    if (createArticleDto.organizationId) {
      await this.checkOrganizationPermission(createArticleDto.organizationId, userId);
    }

    if (createArticleDto.campaignId) {
      await this.checkCampaignPermission(createArticleDto.campaignId, userId);
    }

    // Criar o artigo
    const article = await this.prisma.article.create({
      data: {
        title: createArticleDto.title,
        content: createArticleDto.content,
        summary: createArticleDto.summary,
        coverImageUrl: createArticleDto.coverImageUrl,
        organizationId: createArticleDto.organizationId,
        campaignId: createArticleDto.campaignId,
        authorId: userId,
        // Conectar tags se fornecidas
        tags: createArticleDto.tagIds
          ? {
              connect: createArticleDto.tagIds.map((id) => ({ id })),
            }
          : undefined,
      },
      include: {
        author: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
        campaign: {
          select: {
            id: true,
            title: true,
          },
        },
        tags: true,
      },
    });

    return article;
  }

  async findAll(skip = 0, take = 20, organizationId?: string, campaignId?: string, tagId?: string) {
    const where = {
      ...(organizationId ? { organizationId } : {}),
      ...(campaignId ? { campaignId } : {}),
      ...(tagId ? { tags: { some: { id: tagId } } } : {}),
    };

    const [articles, total] = await Promise.all([
      this.prisma.article.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
          organization: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
            },
          },
          campaign: {
            select: {
              id: true,
              title: true,
            },
          },
          tags: true,
          _count: {
            select: {
              comments: true,
            },
          },
        },
      }),
      this.prisma.article.count({ where }),
    ]);

    return {
      data: articles,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async findOne(id: string) {
    const article = await this.prisma.article.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
        campaign: {
          select: {
            id: true,
            title: true,
          },
        },
        tags: true,
        comments: {
          include: {
            author: {
              select: {
                id: true,
                displayName: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!article) {
      throw new NotFoundException(`Artigo com ID ${id} não encontrado`);
    }

    // Incrementar contador de visualizações
    await this.prisma.article.update({
      where: { id },
      data: {
        viewCount: { increment: 1 },
      },
    });

    return article;
  }

  async update(id: string, updateArticleDto: UpdateArticleDto, userId: string) {
    // Verificar se o artigo existe
    const article = await this.prisma.article.findUnique({
      where: { id },
      include: {
        organization: {
          include: {
            members: true,
          },
        },
        campaign: {
          include: {
            organization: {
              include: {
                members: true,
              },
            },
          },
        },
      },
    });

    if (!article) {
      throw new NotFoundException(`Artigo com ID ${id} não encontrado`);
    }

    // Verificar se o usuário é o autor ou tem permissão para editar
    const isAuthor = article.authorId === userId;
    let hasOrgPermission = false;

    if (article.organization) {
      hasOrgPermission = article.organization.members.some((member) => member.userId === userId);
    } else if (article.campaign?.organization) {
      hasOrgPermission = article.campaign.organization.members.some(
        (member) => member.userId === userId,
      );
    }

    if (!isAuthor && !hasOrgPermission) {
      throw new ForbiddenException('Você não tem permissão para editar este artigo');
    }

    // Verificar permissões se estiver alterando a organização ou campanha
    if (updateArticleDto.organizationId && updateArticleDto.organizationId !== article.organizationId) {
      await this.checkOrganizationPermission(updateArticleDto.organizationId, userId);
    }

    if (updateArticleDto.campaignId && updateArticleDto.campaignId !== article.campaignId) {
      await this.checkCampaignPermission(updateArticleDto.campaignId, userId);
    }

    // Preparar dados para atualização
    const updateData: any = { ...updateArticleDto };

    // Remover tagIds do objeto de atualização direta
    if (updateArticleDto.tagIds) {
      delete updateData.tagIds;
    }

    // Atualizar o artigo
    return this.prisma.article.update({
      where: { id },
      data: {
        ...updateData,
        // Atualizar tags se fornecidas
        tags: updateArticleDto.tagIds
          ? {
              set: [], // Remover todas as tags existentes
              connect: updateArticleDto.tagIds.map((id) => ({ id })), // Conectar novas tags
            }
          : undefined,
      },
      include: {
        author: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
        campaign: {
          select: {
            id: true,
            title: true,
          },
        },
        tags: true,
      },
    });
  }

  async remove(id: string, userId: string) {
    // Verificar se o artigo existe
    const article = await this.prisma.article.findUnique({
      where: { id },
      include: {
        organization: {
          include: {
            members: true,
          },
        },
        campaign: {
          include: {
            organization: {
              include: {
                members: true,
              },
            },
          },
        },
      },
    });

    if (!article) {
      throw new NotFoundException(`Artigo com ID ${id} não encontrado`);
    }

    // Verificar se o usuário é o autor ou tem permissão para remover
    const isAuthor = article.authorId === userId;
    let hasOrgPermission = false;

    if (article.organization) {
      hasOrgPermission = article.organization.members.some((member) => member.userId === userId);
    } else if (article.campaign?.organization) {
      hasOrgPermission = article.campaign.organization.members.some(
        (member) => member.userId === userId,
      );
    }

    if (!isAuthor && !hasOrgPermission) {
      throw new ForbiddenException('Você não tem permissão para remover este artigo');
    }

    // Remover o artigo
    await this.prisma.article.delete({
      where: { id },
    });

    return { success: true };
  }

  // Métodos auxiliares para verificação de permissões
  private async checkOrganizationPermission(organizationId: string, userId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        members: true,
      },
    });

    if (!organization) {
      throw new NotFoundException(`Organização com ID ${organizationId} não encontrada`);
    }

    const isOrganizationMember = organization.members.some((member) => member.userId === userId);

    if (!isOrganizationMember) {
      throw new ForbiddenException(
        'Você não tem permissão para criar artigos para esta organização',
      );
    }
  }

  private async checkCampaignPermission(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        organization: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${campaignId} não encontrada`);
    }

    const isOrganizationMember = campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (!isOrganizationMember) {
      throw new ForbiddenException('Você não tem permissão para criar artigos para esta campanha');
    }
  }
}