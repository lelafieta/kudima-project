import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateArticleDto } from './dto/update-article.dto';
import { CreateArticleDto } from './dto/create-article.dto';

@Injectable()
export class ArticlesService {
  constructor(private prisma: PrismaService) {}

  // ---------- utils ----------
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
      const exists = await this.prisma.article.findUnique({ where: { slug } });
      if (!exists) return slug;
      slug = `${this.slugify(base)}-${i++}`;
    }
  }

  // ---------- create ----------
  async create(createArticleDto: CreateArticleDto, userId: string) {
    const slug = await this.ensureUniqueSlug(createArticleDto.title);

    const article = await this.prisma.article.create({
      data: {
        title: createArticleDto.title,
        slug,
        content: createArticleDto.content,
        summary: createArticleDto.summary,
        coverUrl: createArticleDto.coverUrl, // no schema é coverUrl
        published: !!createArticleDto.published,
        publishedAt: createArticleDto.published ? new Date() : null,
        authorId: userId,
        // categorias via pivô ArticleCategory
        ...(createArticleDto.categoryIds?.length
          ? {
              categories: {
                create: createArticleDto.categoryIds.map((id) => ({
                  category: { connect: { id } },
                })),
              },
            }
          : {}),
      },
      include: {
        author: { select: { id: true, displayName: true, avatarUrl: true } },
        categories: { include: { category: true } },
        media: true,
      },
    });

    return article;
  }

  // ---------- list ----------
  async findAll(
    skip = 0,
    take = 20,
    search?: string,
    categoryId?: string,
    published?: boolean
  ) {
    const where: any = {
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { summary: { contains: search, mode: 'insensitive' } },
              { content: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(typeof published === 'boolean' ? { published } : {}),
      ...(categoryId ? { categories: { some: { categoryId } } } : {}),
    };

    const [articles, total] = await Promise.all([
      this.prisma.article.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, displayName: true, avatarUrl: true } },
          categories: { include: { category: true } },
          media: true,
        },
      }),
      this.prisma.article.count({ where }),
    ]);

    return {
      data: articles,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  // ---------- get one ----------
  async findOne(id: string) {
    const article = await this.prisma.article.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, displayName: true, avatarUrl: true } },
        categories: { include: { category: true } },
        media: true,
      },
    });

    if (!article) {
      throw new NotFoundException(`Artigo com ID ${id} não encontrado`);
    }

    return article;
  }

  // ---------- update ----------
  async update(id: string, updateArticleDto: UpdateArticleDto, userId: string) {
    const article = await this.prisma.article.findUnique({
      where: { id },
      select: { id: true, authorId: true },
    });

    if (!article) throw new NotFoundException(`Artigo com ID ${id} não encontrado`);
    if (article.authorId !== userId) {
      throw new ForbiddenException('Você não tem permissão para editar este artigo');
    }

    const data: any = {
      content: updateArticleDto.content,
      summary: updateArticleDto.summary,
      coverUrl: updateArticleDto.coverUrl,
    };

    if (typeof updateArticleDto.published === 'boolean') {
      data.published = updateArticleDto.published;
      data.publishedAt = updateArticleDto.published ? new Date() : null;
    }

    if (updateArticleDto.title) {
      data.title = updateArticleDto.title;
      data.slug = await this.ensureUniqueSlug(updateArticleDto.title);
    }

    if (updateArticleDto.categoryIds) {
      // atualizar categorias (pivô explícito) dentro de transação
      const updated = await this.prisma.$transaction(async (tx) => {
        await tx.article.update({ where: { id }, data });

        await tx.articleCategory.deleteMany({ where: { articleId: id } });

        if (updateArticleDto.categoryIds) {
          await tx.article.update({
            where: { id },
            data: {
              categories: {
                create: updateArticleDto.categoryIds.map((catId) => ({
                  category: { connect: { id: catId } },
                })),
              },
            },
          });
        }

        return tx.article.findUnique({
          where: { id },
          include: {
            author: { select: { id: true, displayName: true, avatarUrl: true } },
            categories: { include: { category: true } },
            media: true,
          },
        });
      });

      return updated!;
    }

    // sem mudança de categorias
    return this.prisma.article.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, displayName: true, avatarUrl: true } },
        categories: { include: { category: true } },
        media: true,
      },
    });
  }

  // ---------- delete ----------
  async remove(id: string, userId: string) {
    const article = await this.prisma.article.findUnique({
      where: { id },
      select: { id: true, authorId: true },
    });

    if (!article) throw new NotFoundException(`Artigo com ID ${id} não encontrado`);
    if (article.authorId !== userId) {
      throw new ForbiddenException('Você não tem permissão para remover este artigo');
    }

    await this.prisma.article.delete({ where: { id } });
    return { success: true };
  }
}
