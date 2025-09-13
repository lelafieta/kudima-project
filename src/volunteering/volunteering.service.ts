import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { Prisma, VolunteerStatus } from '@prisma/client';

@Injectable()
export class VolunteeringService {
  constructor(private prisma: PrismaService) {}

  // Helpers
  private normalizeStatus(value?: string): VolunteerStatus | undefined {
    if (!value) return undefined;
    const map: Record<string, VolunteerStatus> = {
      pending: 'pending',
      approved: 'approved',
      rejected: 'rejected',
      completed: 'completed',
      PENDING: 'pending',
      APPROVED: 'approved',
      REJECTED: 'rejected',
      COMPLETED: 'completed',
    };
    const v = map[value];
    if (!v) throw new BadRequestException(`status inválido: ${value}`);
    return v;
  }

  private async ensureCanManageCampaign(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        organization: { include: { members: true } },
      },
    });
    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${campaignId} não encontrada`);
    }
    const isCreator = campaign.creatorId === userId;
    const isOrgMember = campaign.organization
      ? campaign.organization.members.some((m) => m.userId === userId)
      : false;

    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para gerir recursos desta campanha');
    }
    return campaign;
  }

  // ---------- OPORTUNIDADES ----------
  async createOpportunity(createOpportunityDto: CreateOpportunityDto, userId: string) {
    // Permissão: criador da campanha ou membro da organização
    await this.ensureCanManageCampaign(createOpportunityDto.campaignId, userId);

    return this.prisma.volunteerOpportunity.create({
      data: {
        title: createOpportunityDto.title,
        description: createOpportunityDto.description,
        requirements: createOpportunityDto.requirements,
        startDate: createOpportunityDto.startDate ? new Date(createOpportunityDto.startDate) : undefined,
        endDate: createOpportunityDto.endDate ? new Date(createOpportunityDto.endDate) : undefined,
        location: createOpportunityDto.location,
        remote: createOpportunityDto.remote ?? false,
        slots: typeof createOpportunityDto.slots === 'number' ? createOpportunityDto.slots : null,
        campaignId: createOpportunityDto.campaignId,
      },
    });
  }

  async findAllOpportunities(skip = 0, take = 20, campaignId?: string) {
    const where: Prisma.VolunteerOpportunityWhereInput = campaignId ? { campaignId } : {};

    const [opportunities, total] = await Promise.all([
      this.prisma.volunteerOpportunity.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          campaign: {
            select: {
              id: true,
              title: true,
              organization: { select: { id: true, name: true, logoUrl: true } },
            },
          },
          _count: { select: { volunteers: true } }, // <- correto no schema
        },
      }),
      this.prisma.volunteerOpportunity.count({ where }),
    ]);

    return {
      data: opportunities,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async findOneOpportunity(id: string) {
    const opportunity = await this.prisma.volunteerOpportunity.findUnique({
      where: { id },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
            organization: { select: { id: true, name: true, logoUrl: true } },
          },
        },
        _count: { select: { volunteers: true } },
      },
    });

    if (!opportunity) {
      throw new NotFoundException(`Oportunidade com ID ${id} não encontrada`);
    }

    return opportunity;
  }

  async updateOpportunity(id: string, updateOpportunityDto: UpdateOpportunityDto, userId: string) {
    // Carrega oportunidade + campanha para checar permissão
    const opportunity = await this.prisma.volunteerOpportunity.findUnique({
      where: { id },
      include: {
        campaign: { include: { organization: { include: { members: true } } } },
      },
    });
    if (!opportunity) throw new NotFoundException(`Oportunidade com ID ${id} não encontrada`);

    const isCreator = opportunity.campaign.creatorId === userId;
    const isOrgMember = opportunity.campaign.organization
      ? opportunity.campaign.organization.members.some((m) => m.userId === userId)
      : false;
    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para atualizar esta oportunidade');
    }

    // Monta dados válidos para o schema
    const data: Prisma.VolunteerOpportunityUpdateInput = {
      title: updateOpportunityDto.title,
      description: updateOpportunityDto.description,
      requirements: updateOpportunityDto.requirements,
      startDate: updateOpportunityDto.startDate ? new Date(updateOpportunityDto.startDate) : undefined,
      endDate: updateOpportunityDto.endDate ? new Date(updateOpportunityDto.endDate) : undefined,
      location: updateOpportunityDto.location,
      remote: typeof updateOpportunityDto.remote === 'boolean' ? updateOpportunityDto.remote : undefined,
      slots: typeof (updateOpportunityDto as any).slots === 'number' ? (updateOpportunityDto as any).slots : undefined,
    };

    return this.prisma.volunteerOpportunity.update({
      where: { id },
      data,
    });
  }

  async removeOpportunity(id: string, userId: string) {
    const opportunity = await this.prisma.volunteerOpportunity.findUnique({
      where: { id },
      include: {
        campaign: { include: { organization: { include: { members: true } } } },
      },
    });
    if (!opportunity) throw new NotFoundException(`Oportunidade com ID ${id} não encontrada`);

    const isCreator = opportunity.campaign.creatorId === userId;
    const isOrgMember = opportunity.campaign.organization
      ? opportunity.campaign.organization.members.some((m) => m.userId === userId)
      : false;
    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para remover esta oportunidade');
    }

    await this.prisma.volunteerOpportunity.delete({ where: { id } });
    return { success: true };
  }

  // ---------- INSCRIÇÕES (Volunteer) ----------
  async applyForOpportunity(createApplicationDto: CreateApplicationDto, userId: string) {
    // Verifica oportunidade
    const opportunity = await this.prisma.volunteerOpportunity.findUnique({
      where: { id: createApplicationDto.opportunityId },
    });
    if (!opportunity) {
      throw new NotFoundException(`Oportunidade com ID ${createApplicationDto.opportunityId} não encontrada`);
    }

    // Verifica duplicidade (@@unique [userId, opportunityId])
    const exists = await this.prisma.volunteer.findUnique({
      where: { userId_opportunityId: { userId, opportunityId: createApplicationDto.opportunityId } },
    });
    if (exists) {
      throw new ForbiddenException('Você já se inscreveu para esta oportunidade');
    }

    // Cria inscrição (status padrão = pending; apenas message existe no schema)
    return this.prisma.volunteer.create({
      data: {
        opportunityId: createApplicationDto.opportunityId,
        userId,
        message: (createApplicationDto as any).message,
        status: 'pending',
      },
      include: {
        user: { select: { id: true, displayName: true, email: true, avatarUrl: true } },
        opportunity: true,
      },
    });
  }

  async getUserApplications(userId: string, status?: string) {
    const st = this.normalizeStatus(status);

    return this.prisma.volunteer.findMany({
      where: { userId, ...(st ? { status: st } : {}) },
      orderBy: { createdAt: 'desc' },
      include: {
        opportunity: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                organization: { select: { id: true, name: true, logoUrl: true } },
              },
            },
          },
        },
      },
    });
  }

  async getOpportunityApplications(opportunityId: string, userId: string, status?: string) {
    // Permissão: criador da campanha ou membro da organização
    const opportunity = await this.prisma.volunteerOpportunity.findUnique({
      where: { id: opportunityId },
      include: {
        campaign: { include: { organization: { include: { members: true } } } },
      },
    });
    if (!opportunity) throw new NotFoundException(`Oportunidade com ID ${opportunityId} não encontrada`);

    const isCreator = opportunity.campaign.creatorId === userId;
    const isOrgMember = opportunity.campaign.organization
      ? opportunity.campaign.organization.members.some((m) => m.userId === userId)
      : false;
    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para visualizar as inscrições desta oportunidade');
    }

    const st = this.normalizeStatus(status);
    return this.prisma.volunteer.findMany({
      where: { opportunityId, ...(st ? { status: st } : {}) },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, displayName: true, email: true, avatarUrl: true, bio: true },
        },
      },
    });
  }

  async updateApplicationStatus(applicationId: string, status: 'approved' | 'rejected', userId: string) {
    const st = this.normalizeStatus(status);
    if (!st || (st !== 'approved' && st !== 'rejected')) {
      throw new BadRequestException('status deve ser "approved" ou "rejected"');
    }

    const application = await this.prisma.volunteer.findUnique({
      where: { id: applicationId },
      include: {
        opportunity: { include: { campaign: { include: { organization: { include: { members: true } } } } } },
      },
    });
    if (!application) throw new NotFoundException(`Inscrição com ID ${applicationId} não encontrada`);

    const isCreator = application.opportunity.campaign.creatorId === userId;
    const isOrgMember = application.opportunity.campaign.organization
      ? application.opportunity.campaign.organization.members.some((m) => m.userId === userId)
      : false;
    if (!isCreator && !isOrgMember) {
      throw new ForbiddenException('Você não tem permissão para atualizar esta inscrição');
    }

    return this.prisma.volunteer.update({
      where: { id: applicationId },
      data: { status: st },
      include: {
        user: { select: { id: true, displayName: true, email: true } },
        opportunity: true,
      },
    });
  }

  async cancelApplication(applicationId: string, userId: string) {
    const application = await this.prisma.volunteer.findUnique({ where: { id: applicationId } });
    if (!application) throw new NotFoundException(`Inscrição com ID ${applicationId} não encontrada`);
    if (application.userId !== userId) {
      throw new ForbiddenException('Você não tem permissão para cancelar esta inscrição');
    }

    await this.prisma.volunteer.delete({ where: { id: applicationId } });
    return { success: true };
  }
}
