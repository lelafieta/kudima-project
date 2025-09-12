import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { CreateApplicationDto } from './dto/create-application.dto';

@Injectable()
export class VolunteeringService {
  constructor(private prisma: PrismaService) {}

  async createOpportunity(createOpportunityDto: CreateOpportunityDto, userId: string) {
    // Verificar se o usuário é membro da organização da campanha
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: createOpportunityDto.campaignId },
      include: {
        organization: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campanha com ID ${createOpportunityDto.campaignId} não encontrada`);
    }

    const isOrganizationMember = campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (!isOrganizationMember) {
      throw new ForbiddenException('Você não tem permissão para criar oportunidades nesta campanha');
    }

    return this.prisma.volunteeringOpportunity.create({
      data: {
        title: createOpportunityDto.title,
        description: createOpportunityDto.description,
        campaignId: createOpportunityDto.campaignId,
        location: createOpportunityDto.location,
        requiredVolunteers: createOpportunityDto.requiredVolunteers,
        startDate: new Date(createOpportunityDto.startDate),
        endDate: new Date(createOpportunityDto.endDate),
        requiredSkills: createOpportunityDto.requiredSkills,
        benefits: createOpportunityDto.benefits,
        createdBy: userId,
      },
    });
  }

  async findAllOpportunities(skip = 0, take = 20, campaignId?: string) {
    const where = campaignId ? { campaignId } : {};

    const [opportunities, total] = await Promise.all([
      this.prisma.volunteeringOpportunity.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          campaign: {
            select: {
              id: true,
              title: true,
              organization: {
                select: {
                  id: true,
                  name: true,
                  logoUrl: true,
                },
              },
            },
          },
          _count: {
            select: {
              applications: true,
            },
          },
        },
      }),
      this.prisma.volunteeringOpportunity.count({ where }),
    ]);

    return {
      data: opportunities,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async findOneOpportunity(id: string) {
    const opportunity = await this.prisma.volunteeringOpportunity.findUnique({
      where: { id },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
            organization: {
              select: {
                id: true,
                name: true,
                logoUrl: true,
              },
            },
          },
        },
        _count: {
          select: {
            applications: true,
          },
        },
      },
    });

    if (!opportunity) {
      throw new NotFoundException(`Oportunidade com ID ${id} não encontrada`);
    }

    return opportunity;
  }

  async updateOpportunity(id: string, updateOpportunityDto: UpdateOpportunityDto, userId: string) {
    // Verificar se a oportunidade existe
    const opportunity = await this.prisma.volunteeringOpportunity.findUnique({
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

    if (!opportunity) {
      throw new NotFoundException(`Oportunidade com ID ${id} não encontrada`);
    }

    // Verificar se o usuário é membro da organização
    const isOrganizationMember = opportunity.campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (!isOrganizationMember) {
      throw new ForbiddenException('Você não tem permissão para atualizar esta oportunidade');
    }

    // Converter datas se fornecidas
    const data = { ...updateOpportunityDto };
    if (data.startDate) {
      data.startDate = new Date(data.startDate);
    }
    if (data.endDate) {
      data.endDate = new Date(data.endDate);
    }

    return this.prisma.volunteeringOpportunity.update({
      where: { id },
      data,
    });
  }

  async removeOpportunity(id: string, userId: string) {
    // Verificar se a oportunidade existe
    const opportunity = await this.prisma.volunteeringOpportunity.findUnique({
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

    if (!opportunity) {
      throw new NotFoundException(`Oportunidade com ID ${id} não encontrada`);
    }

    // Verificar se o usuário é membro da organização
    const isOrganizationMember = opportunity.campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (!isOrganizationMember) {
      throw new ForbiddenException('Você não tem permissão para remover esta oportunidade');
    }

    await this.prisma.volunteeringOpportunity.delete({
      where: { id },
    });

    return { success: true };
  }

  async applyForOpportunity(createApplicationDto: CreateApplicationDto, userId: string) {
    // Verificar se a oportunidade existe
    const opportunity = await this.prisma.volunteeringOpportunity.findUnique({
      where: { id: createApplicationDto.opportunityId },
    });

    if (!opportunity) {
      throw new NotFoundException(
        `Oportunidade com ID ${createApplicationDto.opportunityId} não encontrada`,
      );
    }

    // Verificar se o usuário já se inscreveu
    const existingApplication = await this.prisma.volunteerApplication.findFirst({
      where: {
        opportunityId: createApplicationDto.opportunityId,
        userId,
      },
    });

    if (existingApplication) {
      throw new ForbiddenException('Você já se inscreveu para esta oportunidade');
    }

    return this.prisma.volunteerApplication.create({
      data: {
        opportunityId: createApplicationDto.opportunityId,
        userId,
        message: createApplicationDto.message,
        skills: createApplicationDto.skills,
        availability: createApplicationDto.availability,
        status: 'PENDING',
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
        opportunity: true,
      },
    });
  }

  async getUserApplications(userId: string, status?: string) {
    const where = {
      userId,
      ...(status ? { status } : {}),
    };

    return this.prisma.volunteerApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        opportunity: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                organization: {
                  select: {
                    id: true,
                    name: true,
                    logoUrl: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async getOpportunityApplications(opportunityId: string, userId: string, status?: string) {
    // Verificar se a oportunidade existe
    const opportunity = await this.prisma.volunteeringOpportunity.findUnique({
      where: { id: opportunityId },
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

    if (!opportunity) {
      throw new NotFoundException(`Oportunidade com ID ${opportunityId} não encontrada`);
    }

    // Verificar se o usuário é membro da organização
    const isOrganizationMember = opportunity.campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (!isOrganizationMember) {
      throw new ForbiddenException(
        'Você não tem permissão para visualizar as inscrições desta oportunidade',
      );
    }

    const where = {
      opportunityId,
      ...(status ? { status } : {}),
    };

    return this.prisma.volunteerApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            email: true,
            avatarUrl: true,
            bio: true,
          },
        },
      },
    });
  }

  async updateApplicationStatus(
    applicationId: string,
    status: 'APPROVED' | 'REJECTED',
    userId: string,
  ) {
    // Verificar se a inscrição existe
    const application = await this.prisma.volunteerApplication.findUnique({
      where: { id: applicationId },
      include: {
        opportunity: {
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
        },
      },
    });

    if (!application) {
      throw new NotFoundException(`Inscrição com ID ${applicationId} não encontrada`);
    }

    // Verificar se o usuário é membro da organização
    const isOrganizationMember = application.opportunity.campaign.organization.members.some(
      (member) => member.userId === userId,
    );

    if (!isOrganizationMember) {
      throw new ForbiddenException('Você não tem permissão para atualizar esta inscrição');
    }

    return this.prisma.volunteerApplication.update({
      where: { id: applicationId },
      data: { status },
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            email: true,
          },
        },
        opportunity: true,
      },
    });
  }

  async cancelApplication(applicationId: string, userId: string) {
    // Verificar se a inscrição existe e pertence ao usuário
    const application = await this.prisma.volunteerApplication.findUnique({
      where: { id: applicationId },
    });

    if (!application) {
      throw new NotFoundException(`Inscrição com ID ${applicationId} não encontrada`);
    }

    if (application.userId !== userId) {
      throw new ForbiddenException('Você não tem permissão para cancelar esta inscrição');
    }

    await this.prisma.volunteerApplication.delete({
      where: { id: applicationId },
    });

    return { success: true };
  }
}