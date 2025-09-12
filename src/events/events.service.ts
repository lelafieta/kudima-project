import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { RegisterEventDto } from './dto/register-event.dto';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async create(createEventDto: CreateEventDto, userId: string) {
    // Verificar se o usuário tem permissão para criar eventos para a campanha ou organização
    if (createEventDto.campaignId) {
      const campaign = await this.prisma.campaign.findUnique({
        where: { id: createEventDto.campaignId },
        include: {
          organization: {
            include: {
              members: true,
            },
          },
        },
      });

      if (!campaign) {
        throw new NotFoundException(`Campanha com ID ${createEventDto.campaignId} não encontrada`);
      }

      const isOrganizationMember = campaign.organization.members.some(
        (member) => member.userId === userId,
      );

      if (!isOrganizationMember) {
        throw new ForbiddenException('Você não tem permissão para criar eventos para esta campanha');
      }
    } else if (createEventDto.organizationId) {
      const organization = await this.prisma.organization.findUnique({
        where: { id: createEventDto.organizationId },
        include: {
          members: true,
        },
      });

      if (!organization) {
        throw new NotFoundException(
          `Organização com ID ${createEventDto.organizationId} não encontrada`,
        );
      }

      const isOrganizationMember = organization.members.some((member) => member.userId === userId);

      if (!isOrganizationMember) {
        throw new ForbiddenException(
          'Você não tem permissão para criar eventos para esta organização',
        );
      }
    } else {
      throw new ForbiddenException('É necessário especificar uma campanha ou organização');
    }

    return this.prisma.event.create({
      data: {
        title: createEventDto.title,
        description: createEventDto.description,
        location: createEventDto.location,
        startDate: new Date(createEventDto.startDate),
        endDate: new Date(createEventDto.endDate),
        capacity: createEventDto.capacity,
        coverImageUrl: createEventDto.coverImageUrl,
        isOnline: createEventDto.isOnline || false,
        onlineLink: createEventDto.onlineLink,
        isFree: createEventDto.isFree || true,
        ticketPrice: createEventDto.ticketPrice,
        campaignId: createEventDto.campaignId,
        organizationId: createEventDto.organizationId,
        createdBy: userId,
      },
    });
  }

  async findAll(skip = 0, take = 20, campaignId?: string, organizationId?: string, upcoming = true) {
    const where = {
      ...(campaignId ? { campaignId } : {}),
      ...(organizationId ? { organizationId } : {}),
      ...(upcoming
        ? {
            startDate: {
              gte: new Date(),
            },
          }
        : {}),
    };

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { startDate: upcoming ? 'asc' : 'desc' },
        include: {
          campaign: {
            select: {
              id: true,
              title: true,
            },
          },
          organization: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
            },
          },
          _count: {
            select: {
              registrations: true,
            },
          },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      data: events,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
        _count: {
          select: {
            registrations: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Evento com ID ${id} não encontrado`);
    }

    return event;
  }

  async update(id: string, updateEventDto: UpdateEventDto, userId: string) {
    // Verificar se o evento existe
    const event = await this.prisma.event.findUnique({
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
        organization: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Evento com ID ${id} não encontrado`);
    }

    // Verificar se o usuário tem permissão para atualizar o evento
    let hasPermission = false;

    if (event.campaign) {
      hasPermission = event.campaign.organization.members.some((member) => member.userId === userId);
    } else if (event.organization) {
      hasPermission = event.organization.members.some((member) => member.userId === userId);
    }

    if (!hasPermission) {
      throw new ForbiddenException('Você não tem permissão para atualizar este evento');
    }

    // Converter datas se fornecidas
    const data = { ...updateEventDto };
    if (data.startDate) {
      data.startDate = new Date(data.startDate);
    }
    if (data.endDate) {
      data.endDate = new Date(data.endDate);
    }

    return this.prisma.event.update({
      where: { id },
      data,
    });
  }

  async remove(id: string, userId: string) {
    // Verificar se o evento existe
    const event = await this.prisma.event.findUnique({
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
        organization: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Evento com ID ${id} não encontrado`);
    }

    // Verificar se o usuário tem permissão para remover o evento
    let hasPermission = false;

    if (event.campaign) {
      hasPermission = event.campaign.organization.members.some((member) => member.userId === userId);
    } else if (event.organization) {
      hasPermission = event.organization.members.some((member) => member.userId === userId);
    }

    if (!hasPermission) {
      throw new ForbiddenException('Você não tem permissão para remover este evento');
    }

    await this.prisma.event.delete({
      where: { id },
    });

    return { success: true };
  }

  async register(id: string, registerEventDto: RegisterEventDto, userId?: string) {
    // Verificar se o evento existe
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            registrations: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Evento com ID ${id} não encontrado`);
    }

    // Verificar se o evento já atingiu a capacidade máxima
    if (
      event.capacity &&
      event._count.registrations + registerEventDto.ticketQuantity > event.capacity
    ) {
      throw new ForbiddenException(
        'Este evento já atingiu a capacidade máxima ou não há vagas suficientes',
      );
    }

    // Verificar se o usuário já está registrado (se for um usuário autenticado)
    if (userId) {
      const existingRegistration = await this.prisma.eventRegistration.findFirst({
        where: {
          eventId: id,
          userId,
        },
      });

      if (existingRegistration) {
        throw new ForbiddenException('Você já está registrado neste evento');
      }
    }

    // Criar o registro
    return this.prisma.eventRegistration.create({
      data: {
        eventId: id,
        userId,
        guestName: registerEventDto.guestName,
        guestEmail: registerEventDto.guestEmail,
        ticketQuantity: registerEventDto.ticketQuantity,
        comments: registerEventDto.comments,
        status: 'CONFIRMED',
      },
      include: {
        event: true,
        user: userId
          ? {
              select: {
                id: true,
                displayName: true,
                email: true,
              },
            }
          : false,
      },
    });
  }

  async cancelRegistration(registrationId: string, userId: string) {
    // Verificar se o registro existe
    const registration = await this.prisma.eventRegistration.findUnique({
      where: { id: registrationId },
    });

    if (!registration) {
      throw new NotFoundException(`Registro com ID ${registrationId} não encontrado`);
    }

    // Verificar se o usuário é o dono do registro
    if (registration.userId !== userId) {
      throw new ForbiddenException('Você não tem permissão para cancelar este registro');
    }

    await this.prisma.eventRegistration.delete({
      where: { id: registrationId },
    });

    return { success: true };
  }

  async getUserRegistrations(userId: string) {
    return this.prisma.eventRegistration.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        event: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
              },
            },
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
    });
  }

  async getEventRegistrations(eventId: string, userId: string) {
    // Verificar se o evento existe
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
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
        organization: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Evento com ID ${eventId} não encontrado`);
    }

    // Verificar se o usuário tem permissão para visualizar os registros
    let hasPermission = false;

    if (event.campaign) {
      hasPermission = event.campaign.organization.members.some((member) => member.userId === userId);
    } else if (event.organization) {
      hasPermission = event.organization.members.some((member) => member.userId === userId);
    }

    if (!hasPermission) {
      throw new ForbiddenException('Você não tem permissão para visualizar os registros deste evento');
    }

    return this.prisma.eventRegistration.findMany({
      where: {
        eventId,
      },
      orderBy: {
        createdAt: 'desc',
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
}