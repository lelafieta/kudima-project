import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';

@Injectable()
export class TagsService {
  constructor(private prisma: PrismaService) {}

  async create(createTagDto: CreateTagDto) {
    return this.prisma.tag.create({
      data: createTagDto,
    });
  }

  async findAll() {
    return this.prisma.tag.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const tag = await this.prisma.tag.findUnique({
      where: { id },
      include: {
        campaigns: {
          select: {
            id: true,
            title: true,
            description: true,
            goalAmount: true,
            currentAmount: true,
            thumbnailUrl: true,
            createdAt: true,
            endDate: true,
          },
        },
      },
    });

    if (!tag) {
      throw new NotFoundException(`Tag com ID ${id} não encontrada`);
    }

    return tag;
  }

  async update(id: string, updateTagDto: UpdateTagDto) {
    try {
      return await this.prisma.tag.update({
        where: { id },
        data: updateTagDto,
      });
    } catch (error) {
      throw new NotFoundException(`Tag com ID ${id} não encontrada`);
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.tag.delete({
        where: { id },
      });
      return { success: true };
    } catch (error) {
      throw new NotFoundException(`Tag com ID ${id} não encontrada`);
    }
  }
}