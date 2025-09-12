import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  async saveFileInfo(file: Express.Multer.File, userId: string, description?: string) {
    return this.prisma.file.create({
      data: {
        filename: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path: file.path,
        url: `/files/${file.filename}`,
        description,
        uploadedBy: {
          connect: {
            id: userId,
          },
        },
      },
    });
  }

  async findAll(userId: string, skip = 0, take = 20) {
    const [files, total] = await Promise.all([
      this.prisma.file.findMany({
        where: {
          uploadedById: userId,
        },
        skip: Number(skip),
        take: Number(take),
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.file.count({
        where: {
          uploadedById: userId,
        },
      }),
    ]);

    return {
      data: files,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }

  async findOne(id: string) {
    const file = await this.prisma.file.findUnique({
      where: { id },
    });

    if (!file) {
      throw new NotFoundException(`Arquivo com ID ${id} não encontrado`);
    }

    return file;
  }

  async findByFilename(filename: string) {
    const file = await this.prisma.file.findFirst({
      where: { filename },
    });

    if (!file) {
      throw new NotFoundException(`Arquivo ${filename} não encontrado`);
    }

    return file;
  }

  getFilePath(filename: string) {
    const uploadDir = this.configService.get('UPLOAD_DESTINATION', './uploads');
    return path.join(uploadDir, filename);
  }

  async remove(id: string) {
    const file = await this.findOne(id);

    // Remover arquivo físico
    try {
      fs.unlinkSync(file.path);
    } catch (error) {
      console.error(`Erro ao remover arquivo físico: ${error.message}`);
    }

    // Remover registro do banco de dados
    await this.prisma.file.delete({
      where: { id },
    });

    return { success: true };
  }
}