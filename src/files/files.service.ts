import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import * as path from 'path';
import { MediaType } from '@prisma/client';

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  private mimeToMediaType(mime?: string): MediaType {
    if (mime?.startsWith('image/')) return MediaType.image;
    if (mime?.startsWith('video/')) return MediaType.video;
    return MediaType.file;
  }

  private buildPublicUrl(filename: string) {
    // Opcional: configure FILES_PUBLIC_BASE para CDN/host externo
    const base = this.configService.get<string>('FILES_PUBLIC_BASE');
    return base ? `${base.replace(/\/$/, '')}/${filename}` : `/files/${filename}`;
  }

  async saveFileInfo(file: Express.Multer.File, userId: string, description?: string) {
    return this.prisma.media.create({
      data: {
        type: this.mimeToMediaType(file.mimetype),
        url: this.buildPublicUrl(file.filename),
        alt: description ?? file.originalname,   // schema tem 'alt', não 'description'
        filename: file.filename,
        size: file.size,
        mimeType: file.mimetype,
        uploader: { connect: { id: userId } },  // relação correta
      },
    });
  }

  async findAll(userId: string, skip = 0, take = 20) {
    const [items, total] = await Promise.all([
      this.prisma.media.findMany({
        where: { uploaderId: userId },
        skip: Number(skip),
        take: Number(take),
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.media.count({ where: { uploaderId: userId } }),
    ]);

    return {
      data: items,
      meta: { total, skip: Number(skip), take: Number(take) },
    };
  }

  async findOne(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundException(`Arquivo (media) com ID ${id} não encontrado`);
    return media;
  }

  async findByFilename(filename: string) {
    const media = await this.prisma.media.findFirst({ where: { filename } });
    if (!media) throw new NotFoundException(`Arquivo ${filename} não encontrado`);
    return media;
  }

  getFilePath(filename: string) {
    const uploadDir = this.configService.get<string>('UPLOAD_DESTINATION', './uploads');
    return path.join(uploadDir, filename);
  }

  async remove(id: string) {
    const media = await this.findOne(id);

    // tenta remover o arquivo físico (usa caminho a partir do filename)
    try {
      const fullpath = this.getFilePath(media.filename);
      await fs.unlink(fullpath);
    } catch (err: any) {
      // Se o arquivo já não existe, seguimos apenas removendo do banco
      // console.warn(`Não foi possível remover fisicamente: ${err?.message}`);
    }

    await this.prisma.media.delete({ where: { id } });
    return { success: true };
  }
}
