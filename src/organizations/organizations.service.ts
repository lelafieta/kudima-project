import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async create(createOrganizationDto: CreateOrganizationDto, userId: string) {
    const {
      address,
      // mapeie explicitamente os campos existentes no modelo Organization
      name,
      legalName,
      about,
      logoUrl,
      coverUrl,
      website,
      email,
      phone,
      verified, // opcional
    } = createOrganizationDto as any;

    return this.prisma.organization.create({
      data: {
        name,
        legalName,
        about,
        logoUrl: logoUrl ?? null,
        coverUrl: coverUrl ?? null,
        website: website ?? null,
        email,
        phone: phone ?? null,
        verified: verified ?? false,
        // Address 1:1 (FK fica em Address.organizationId)
        address: address ? { create: address } : undefined,
        // Criar o membro admin inicial
        members: {
          create: {
            userId,
            role: 'ADMIN', // OrganizationMember.role é string no seu schema
          },
        },
      },
      include: { address: true },
    });
  }

  async findAll(query: { name?: string; skip?: number; take?: number }) {
    const { name, skip = 0, take = 10 } = query;

    const where: Prisma.OrganizationWhereInput =
      name
        ? { name: { contains: name, mode: 'insensitive' } }
        : {};

    const [organizations, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        include: { address: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.organization.count({ where }),
    ]);

    return {
      data: organizations,
      meta: { total, skip: Number(skip), take: Number(take) },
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
    // garante existência
    await this.findOne(id);

    const {
      address,
      name,
      legalName,
      about,
      logoUrl,
      coverUrl,
      website,
      email,
      phone,
      verified,
    } = updateOrganizationDto as any;

    return this.prisma.organization.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(legalName !== undefined ? { legalName } : {}),
        ...(about !== undefined ? { about } : {}),
        ...(logoUrl !== undefined ? { logoUrl } : {}),
        ...(coverUrl !== undefined ? { coverUrl } : {}),
        ...(website !== undefined ? { website } : {}),
        ...(email !== undefined ? { email } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(verified !== undefined ? { verified } : {}),
        address: address
          ? {
              upsert: {
                create: address,
                update: address,
              },
            }
          : undefined,
      },
      include: { address: true },
    });
  }

  async remove(id: string) {
    // garante existência
    await this.findOne(id);

    // Address tem FK sem onDelete: Cascade → remover antes
    await this.prisma.$transaction([
      this.prisma.address.deleteMany({ where: { organizationId: id } }),
      this.prisma.organization.delete({ where: { id } }),
    ]);

    return { success: true };
  }

  async findUserOrganizations(userId: string) {
    return this.prisma.organization.findMany({
      where: { members: { some: { userId } } },
      include: { address: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addMember(organizationId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
    // garante existência
    await this.findOne(organizationId);

    // cria; se já existir, o Prisma lançará P2002 por violação de unique (userId, organizationId)
    return this.prisma.organizationMember.create({
      data: { organizationId, userId, role },
    });
  }

  async removeMember(organizationId: string, userId: string) {
    // garante existência
    await this.findOne(organizationId);

    return this.prisma.organizationMember.delete({
      where: {
        // a ordem no @@unique é [userId, organizationId] (igual ao schema)
        userId_organizationId: { userId, organizationId },
      },
    });
  }

  async updateMemberRole(organizationId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
    // garante existência
    await this.findOne(organizationId);

    return this.prisma.organizationMember.update({
      where: {
        userId_organizationId: { userId, organizationId },
      },
      data: { role },
    });
  }
}
