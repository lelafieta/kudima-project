import {
  Controller,
  Get,
  Post,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Query,
  Req,
  Res,
  Body,
  DefaultValuePipe,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { FilesService } from './files.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { CreateFileDto } from './dto/create-file.dto';

type AuthReq = Request & { user?: { id?: string; sub?: string; [k: string]: any } };

@ApiTags('files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  private getUserId(req: AuthReq) {
    return req.user?.id ?? req.user?.sub;
  }

  @Post('upload')
  @ApiOperation({ summary: 'Fazer upload de um arquivo' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        description: { type: 'string' },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body() createFileDto: CreateFileDto,
    @Req() req: AuthReq,
  ) {
    if (!file) throw new BadRequestException('Arquivo (file) é obrigatório.');
    const userId = this.getUserId(req);
    return this.filesService.saveFileInfo(file, userId!, createFileDto?.description);
  }

  // Coloque a rota de download ANTES de ':id' para evitar colisão de rota
  @Get('download/:filename')
  @ApiOperation({ summary: 'Baixar um arquivo pelo nome do arquivo' })
  async downloadFile(@Param('filename') filename: string, @Res() res: Response) {
    const media = await this.filesService.findByFilename(filename);
    const filePath = this.filesService.getFilePath(filename);
    // Dica: use o filename salvo; se quiser um nome mais amigável, pode usar media.alt
    res.setHeader('Content-Type', media.mimeType);
    return res.download(filePath, media.filename);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os arquivos do usuário atual' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  findAll(
    @Req() req: AuthReq,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    const userId = this.getUserId(req);
    return this.filesService.findAll(userId!, skip, take);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de um arquivo específico' })
  findOne(@Param('id') id: string) {
    return this.filesService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover um arquivo' })
  remove(@Param('id') id: string) {
    return this.filesService.remove(id);
  }
}
