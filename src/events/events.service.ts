import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async create(createEventDto: CreateEventDto, userId: string) {
    // Se veio campaignId, valida permissão por organização OU por criador da campanha
    if (createEventDto.campaignId) {
      const campaign = await this.prisma.campaign.findUnique({
        where: { id: createEventDto.campaignId },
        select: {
          id: true,
          creatorId: true,
          organization: { include: { members: true } },
        },
      });
      if (!campaign) {
        throw new NotFoundException(`Campanha com ID ${createEventDto.campaignId} não encontrada`);
      }

      const isCreator = campaign.creatorId === userId;
      const isOrgMember = !!campaign.organization?.members?.some(m => m.userId === userId);
      if (!isCreator && !isOrgMember) {
        throw new ForbiddenException('Você não tem permissão para criar eventos para esta campanha');
      }
    } else if (createEventDto.organizationId) {
      const organization = await this.prisma.organization.findUnique({
        where: { id: createEventDto.organizationId },
        include: { members: true },
      });
      if (!organization) {
        throw new NotFoundException(`Organização com ID ${createEventDto.organizationId} não encontrada`);
      }
      const isOrgMember = organization.members.some(m => m.userId === userId);
      if (!isOrgMember) {
        throw new ForbiddenException('Você não tem permissão para criar eventos para esta organização');
      }
    } else {
      throw new ForbiddenException('É necessário especificar uma campanha ou organização');
    }

    // Normalizações de campos (de acordo com o schema Event)
    const {
      title,
      description,
      location,
      startDate,
      endDate,
      // campos opcionais do seu DTO que mapeiam para o schema
      isOnline,
      onlineLink,
      coverImageUrl,
      campaignId,
      organizationId,
    } = createEventDto as any;

    if (new Date(startDate) > new Date(endDate)) {
      throw new BadRequestException('startDate não pode ser maior que endDate');
    }

    return this.prisma.event.create({
      data: {
        title,
        description,
        location: location ?? null,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        online: isOnline ?? false,          // schema: online
        onlineUrl: onlineLink ?? null,      // schema: onlineUrl
        coverUrl: coverImageUrl ?? null,    // schema: coverUrl
        campaignId: campaignId ?? null,
        organizationId: organizationId ?? null,
        // NÃO existe createdBy no schema
      },
      include: {
        campaign: { select: { id: true, title: true } },
        organization: { select: { id: true, name: true, logoUrl: true } },
      },
    });
  }

  async findAll(skip = 0, take = 20, campaignId?: string, organizationId?: string, upcoming = true) {
    const where = {
      ...(campaignId ? { campaignId } : {}),
      ...(organizationId ? { organizationId } : {}),
      ...(upcoming ? { startDate: { gte: new Date() } } : {}),
    };

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { startDate: upcoming ? 'asc' : 'desc' },
        include: {
          campaign: { select: { id: true, title: true } },
          organization: { select: { id: true, name: true, logoUrl: true } },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      data: events,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        campaign: { select: { id: true, title: true, creatorId: true, organizationId: true } },
        organization: { select: { id: true, name: true, logoUrl: true } },
      },
    });
    if (!event) throw new NotFoundException(`Evento com ID ${id} não encontrado`);
    return event;
  }

  async update(id: string, updateEventDto: UpdateEventDto, userId: string) {
    // Carrega para validar permissão
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        campaign: { select: { creatorId: true, organization: { include: { members: true } } } },
        organization: { include: { members: true } },
      },
    });
    if (!event) throw new NotFoundException(`Evento com ID ${id} não encontrado`);

    let hasPermission = false;
    if (event.campaign) {
      const isCreator = event.campaign.creatorId === userId;
      const isOrgMember = !!event.campaign.organization?.members?.some(m => m.userId === userId);
      hasPermission = isCreator || isOrgMember;
    } else if (event.organization) {
      hasPermission = event.organization.members.some(m => m.userId === userId);
    }
    if (!hasPermission) throw new ForbiddenException('Você não tem permissão para atualizar este evento');

    // Mapear apenas campos existentes no schema
    const data: any = {};
    if (updateEventDto.title !== undefined) data.title = updateEventDto.title;
    if (updateEventDto.description !== undefined) data.description = updateEventDto.description;
    if (updateEventDto.location !== undefined) data.location = updateEventDto.location;
    if (updateEventDto.startDate !== undefined) data.startDate = new Date(updateEventDto.startDate);
    if (updateEventDto.endDate !== undefined) data.endDate = new Date(updateEventDto.endDate);
    if ((updateEventDto as any).isOnline !== undefined) data.online = (updateEventDto as any).isOnline;
    if ((updateEventDto as any).onlineLink !== undefined) data.onlineUrl = (updateEventDto as any).onlineLink;
    if ((updateEventDto as any).coverImageUrl !== undefined) data.coverUrl = (updateEventDto as any).coverImageUrl;
    if ((updateEventDto as any).campaignId !== undefined) data.campaignId = (updateEventDto as any).campaignId ?? null;
    if ((updateEventDto as any).organizationId !== undefined) data.organizationId = (updateEventDto as any).organizationId ?? null;

    if (data.startDate && data.endDate && data.startDate > data.endDate) {
      throw new BadRequestException('startDate não pode ser maior que endDate');
    }

    return this.prisma.event.update({ where: { id }, data });
  }

  async remove(id: string, userId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        campaign: { select: { creatorId: true, organization: { include: { members: true } } } },
        organization: { include: { members: true } },
      },
    });
    if (!event) throw new NotFoundException(`Evento com ID ${id} não encontrado`);

    let hasPermission = false;
    if (event.campaign) {
      const isCreator = event.campaign.creatorId === userId;
      const isOrgMember = !!event.campaign.organization?.members?.some(m => m.userId === userId);
      hasPermission = isCreator || isOrgMember;
    } else if (event.organization) {
      hasPermission = event.organization.members.some(m => m.userId === userId);
    }
    if (!hasPermission) throw new ForbiddenException('Você não tem permissão para remover este evento');

    await this.prisma.event.delete({ where: { id } });
    return { success: true };
  }

  // ---- Inscrições (não existem no seu schema atual) ----
  async register() {
    throw new BadRequestException('Inscrições de evento não estão disponíveis: adicione um modelo EventRegistration no Prisma para usar esta funcionalidade.');
  }
  async cancelRegistration() {
    throw new BadRequestException('Inscrições de evento não estão disponíveis: adicione um modelo EventRegistration no Prisma para usar esta funcionalidade.');
  }
  async getUserRegistrations() {
    throw new BadRequestException('Inscrições de evento não estão disponíveis: adicione um modelo EventRegistration no Prisma para usar esta funcionalidade.');
  }
  async getEventRegistrations() {
    throw new BadRequestException('Inscrições de evento não estão disponíveis: adicione um modelo EventRegistration no Prisma para usar esta funcionalidade.');
  }
}
