import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CreateTagDto = {
  name: string;
  description?: string;
  slug?: string;   // opcional: se não vier, geramos do name
  iconUrl?: string;
};

type UpdateTagDto = Partial<CreateTagDto>;

@Injectable()
export class TagsService {
  constructor(private prisma: PrismaService) {}

  // utils para slug
  private slugify(input: string) {
    return input
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  }

  private async ensureUniqueSlug(base: string) {
    let slug = this.slugify(base);
    let i = 1;
    while (true) {
      const exists = await this.prisma.category.findUnique({ where: { slug } });
      if (!exists) return slug;
      slug = `${this.slugify(base)}-${i++}`;
    }
  }

  // CREATE -> Category
  async create(createTagDto: CreateTagDto) {
    const slug =
      createTagDto.slug && createTagDto.slug.trim().length
        ? this.slugify(createTagDto.slug)
        : await this.ensureUniqueSlug(createTagDto.name);

    return this.prisma.category.create({
      data: {
        name: createTagDto.name,
        slug,
        description: createTagDto.description,
        iconUrl: createTagDto.iconUrl,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        iconUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // LIST -> Category
  async findAll() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        iconUrl: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { campaigns: true, articles: true } }, // opcional
      },
    });
  }

  // GET ONE -> Category + campanhas via pivô CampaignCategory
  async findOne(id: string) {
    const cat = await this.prisma.category.findUnique({
      where: { id },
      include: {
        campaigns: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                slug: true,
                description: true,
                goal: true,
                currentAmount: true,
                coverUrl: true,
                createdAt: true,
                endDate: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!cat) {
      throw new NotFoundException(`Tag/Categoria com ID ${id} não encontrada`);
    }

    // achatar o pivô para devolver campaigns diretamente
    const campaigns = cat.campaigns.map((cc) => cc.campaign);
    const { campaigns: _pivot, ...rest } = cat as any;

    return { ...rest, campaigns };
  }

  // UPDATE -> Category
  async update(id: string, updateTagDto: UpdateTagDto) {
    try {
      const data: any = {
        name: updateTagDto.name,
        description: updateTagDto.description,
        iconUrl: updateTagDto.iconUrl,
      };

      if (typeof updateTagDto.slug === 'string') {
        const s = updateTagDto.slug.trim();
        data.slug = s.length
          ? this.slugify(s)
          : updateTagDto.name
          ? await this.ensureUniqueSlug(updateTagDto.name)
          : undefined;
      }
      // Se quiser atualizar o slug automaticamente quando o nome mudar e não vier slug, descomente:
      // else if (updateTagDto.name) data.slug = await this.ensureUniqueSlug(updateTagDto.name);

      return await this.prisma.category.update({
        where: { id },
        data,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          iconUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error: any) {
      if (error?.code === 'P2025') {
        throw new NotFoundException(`Tag/Categoria com ID ${id} não encontrada`);
      }
      throw error;
    }
  }

  // DELETE -> Category
  async remove(id: string) {
    try {
      await this.prisma.category.delete({ where: { id } });
      return { success: true };
    } catch (error: any) {
      if (error?.code === 'P2025') {
        throw new NotFoundException(`Tag/Categoria com ID ${id} não encontrada`);
      }
      throw error;
    }
  }
}
