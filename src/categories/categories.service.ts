import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  // util: slug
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

  async create(createCategoryDto: CreateCategoryDto) {
    const slug =
      createCategoryDto.slug && createCategoryDto.slug.trim().length
        ? this.slugify(createCategoryDto.slug)
        : await this.ensureUniqueSlug(createCategoryDto.name);

    return this.prisma.category.create({
      data: {
        name: createCategoryDto.name,
        slug,
        description: createCategoryDto.description,
        iconUrl: createCategoryDto.iconUrl,
      },
    });
  }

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
        // opcional: contagens
        _count: { select: { campaigns: true, articles: true } },
      },
    });
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        // 'campaigns' é o pivô; incluir a campaign dentro dele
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
        // opcional: artigos ligados à categoria via pivô
        articles: {
          include: {
            article: {
              select: {
                id: true,
                title: true,
                slug: true,
                summary: true,
                coverUrl: true,
                published: true,
                publishedAt: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Categoria com ID ${id} não encontrada`);
    }

    // achata o pivô para devolver arrays diretos de campaigns/articles (qualquer dos dois ajuda no frontend)
    const campaigns = category.campaigns.map((cc) => cc.campaign);
    const articles = category.articles.map((ac) => ac.article);

    // remove os arrays de pivô antes de retornar
    const { campaigns: _c1, articles: _a1, ...rest } = category as any;

    return { ...rest, campaigns, articles };
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    try {
      // Se enviar slug vazio, recalcula a partir do nome (se alterar o nome)
      let data: Prisma.CategoryUpdateInput = {
        name: updateCategoryDto.name,
        description: updateCategoryDto.description,
        iconUrl: updateCategoryDto.iconUrl,
      };

      if (typeof updateCategoryDto.slug === 'string') {
        const slugStr = updateCategoryDto.slug.trim();
        data.slug = slugStr.length
          ? this.slugify(slugStr)
          : updateCategoryDto.name
          ? await this.ensureUniqueSlug(updateCategoryDto.name)
          : undefined;
      } else if (updateCategoryDto.name) {
        // se não mandou slug, mas mudou o nome, opcionalmente mantém slug antigo
        // descomente se quiser atualizar o slug automaticamente quando o nome mudar:
        // data.slug = await this.ensureUniqueSlug(updateCategoryDto.name);
      }

      return await this.prisma.category.update({
        where: { id },
        data,
      });
    } catch (error: any) {
      if (error?.code === 'P2025') {
        throw new NotFoundException(`Categoria com ID ${id} não encontrada`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.category.delete({ where: { id } });
      return { success: true };
    } catch (error: any) {
      if (error?.code === 'P2025') {
        throw new NotFoundException(`Categoria com ID ${id} não encontrada`);
      }
      throw error;
    }
  }
}
