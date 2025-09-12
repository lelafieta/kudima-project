import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async create(createOrganizationDto: CreateOrganizationDto, userId: string) {
    const { address, ...organizationData } = createOrganizationDto;

    return this.prisma.organization.create({
      data: {
        ...organizationData,
        address: address ? {
          create: address
        } : undefined,
        members: {
          create: {
            userId,
            role: 'ADMIN',
          },
        },
      },
      include: {
        address: true,
      },
    });
  }

  async findAll(query: { name?: string; skip?: number; take?: number }) {
    const { name, skip = 0, take = 10 } = query;
    
    const where = name ? {
      name: {
        contains: name,
        mode: 'insensitive',
      },
    } : {};

    const [organizations, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        skip,
        take,
        include: {
          address: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.organization.count({ where }),
    ]);

    return {
      data: organizations,
      meta: {
        total,
        skip,
        take,
      },
    };
  }

  async findOne(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        address: true,
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                displayName: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException(`Organização com ID ${id} não encontrada`);
    }

    return organization;
  }

  async update(id: string, updateOrganizationDto: UpdateOrganizationDto) {
    const { address, ...organizationData } = updateOrganizationDto;

    // Verificar se a organização existe
    await this.findOne(id);

    return this.prisma.organization.update({
      where: { id },
      data: {
        ...organizationData,
        address: address ? {
          upsert: {
            create: address,
            update: address,
          },
        } : undefined,
      },
      include: {
        address: true,
      },
    });
  }

  async remove(id: string) {
    // Verificar se a organização existe
    await this.findOne(id);

    return this.prisma.organization.delete({
      where: { id },
    });
  }

  async findUserOrganizations(userId: string) {
    return this.prisma.organization.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
      },
      include: {
        address: true,
      },
    });
  }

  async addMember(organizationId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
    // Verificar se a organização existe
    await this.findOne(organizationId);

    return this.prisma.organizationMember.create({
      data: {
        organizationId,
        userId,
        role,
      },
    });
  }

  async removeMember(organizationId: string, userId: string) {
    // Verificar se a organização existe
    await this.findOne(organizationId);

    return this.prisma.organizationMember.delete({
      where: {
        organizationId_userId: {
          organizationId,
          userId,
        },
      },
    });
  }

  async updateMemberRole(organizationId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
    // Verificar se a organização existe
    await this.findOne(organizationId);

    return this.prisma.organizationMember.update({
      where: {
        organizationId_userId: {
          organizationId,
          userId,
        },
      },
      data: {
        role,
      },
    });
  }
}