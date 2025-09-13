import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUpdateDto } from './dto/create-update.dto';
import { UpdateUpdateDto } from './dto/update-update.dto';

@Injectable()
export class UpdatesService {
  constructor(private prisma: PrismaService) {}

  async create(createUpdateDto: CreateUpdateDto, userId: string) {
    // Busca a campanha com dados necessários para autorização
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: createUpdateDto.campaignId },
      include: {
        organization: {
          include: { members: true },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${createUpdateDto.campaignId} não encontrada`);
    }

    // Pode criar se for o criador da campanha ou membro da org (quando houver org)
    const isCreator = campaign.creatorId === userId;
    const isOrgMember = campaign.organization
      ? campaign.organization.members.some((m) => m.userId === userId)
      : false;

    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para criar atualizações nesta campanha');
    }

    return this.prisma.update.create({
      data: {
        title: createUpdateDto.title,
        content: createUpdateDto.content,
        campaignId: createUpdateDto.campaignId,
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
        campaign: {
          select: {
            id: true,
            title: true,
            creatorId: true,
            organizationId: true,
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
    // Carrega a atualização com a campanha e seus membros (se houver org)
    const existing = await this.prisma.update.findUnique({
      where: { id },
      include: {
        campaign: {
          include: {
            organization: { include: { members: true } },
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Atualização com ID ${id} não encontrada`);
    }

    const isCreator = existing.campaign.creatorId === userId;
    const isOrgMember = existing.campaign.organization
      ? existing.campaign.organization.members.some((m) => m.userId === userId)
      : false;

    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para editar esta atualização');
    }

    return this.prisma.update.update({
      where: { id },
      data: {
        title: updateUpdateDto.title,
        content: updateUpdateDto.content,
      },
    });
  }

  async remove(id: string, userId: string) {
    // Carrega a atualização com a campanha e seus membros (se houver org)
    const existing = await this.prisma.update.findUnique({
      where: { id },
      include: {
        campaign: {
          include: {
            organization: { include: { members: true } },
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Atualização com ID ${id} não encontrada`);
    }

    const isCreator = existing.campaign.creatorId === userId;
    const isOrgMember = existing.campaign.organization
      ? existing.campaign.organization.members.some((m) => m.userId === userId)
      : false;

    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para remover esta atualização');
    }

    await this.prisma.update.delete({ where: { id } });
    return { success: true };
  }
}
