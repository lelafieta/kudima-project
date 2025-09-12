import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUpdateDto } from './dto/create-update.dto';
import { UpdateUpdateDto } from './dto/update-update.dto';

@Injectable()
export class UpdatesService {
  constructor(private prisma: PrismaService) {}

  async create(createUpdateDto: CreateUpdateDto, userId: string) {
    // Verificar se o usuário é dono da campanha ou membro da organização
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: createUpdateDto.campaignId },
      include: {
        organization: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${createUpdateDto.campaignId} não encontrada`);
    }

    const isOrganizationMember = campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (!isOrganizationMember) {
      throw new NotFoundException(`Você não tem permissão para criar atualizações nesta campanha`);
    }

    return this.prisma.update.create({
      data: {
        title: createUpdateDto.title,
        content: createUpdateDto.content,
        campaignId: createUpdateDto.campaignId,
        userId,
      },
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
    });
  }

  async findAllForCampaign(campaignId: string, skip = 0, take = 20) {
    const [updates, total] = await Promise.all([
      this.prisma.update.findMany({
        where: { campaignId },
        skip: Number(skip),
        take: Number(take),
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
      }),
      this.prisma.update.count({ where: { campaignId } }),
    ]);

    return {
      data: updates,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async findOne(id: string) {
    const update = await this.prisma.update.findUnique({
      where: { id },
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
    });

    if (!update) {
      throw new NotFoundException(`Atualização com ID ${id} não encontrada`);
    }

    return update;
  }

  async update(id: string, updateUpdateDto: UpdateUpdateDto, userId: string) {
    // Verificar se a atualização existe
    const update = await this.prisma.update.findUnique({
      where: { id },
      include: {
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

    if (!update) {
      throw new NotFoundException(`Atualização com ID ${id} não encontrada`);
    }

    // Verificar se o usuário é dono da atualização ou membro da organização
    const isOrganizationMember = update.campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (update.userId !== userId && !isOrganizationMember) {
      throw new NotFoundException(`Você não tem permissão para editar esta atualização`);
    }

    return this.prisma.update.update({
      where: { id },
      data: {
        title: updateUpdateDto.title,
        content: updateUpdateDto.content,
      },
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
    });
  }

  async remove(id: string, userId: string) {
    // Verificar se a atualização existe
    const update = await this.prisma.update.findUnique({
      where: { id },
      include: {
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

    if (!update) {
      throw new NotFoundException(`Atualização com ID ${id} não encontrada`);
    }

    // Verificar se o usuário é dono da atualização ou membro da organização
    const isOrganizationMember = update.campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (update.userId !== userId && !isOrganizationMember) {
      throw new NotFoundException(`Você não tem permissão para remover esta atualização`);
    }

    await this.prisma.update.delete({
      where: { id },
    });

    return { success: true };
  }
}