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
  Request,
  Res,
  Body,
} from '@nestjs/common';
import { FilesService } from './files.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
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

@ApiTags('files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Fazer upload de um arquivo' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        description: {
          type: 'string',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body() createFileDto: CreateFileDto,
    @Request() req,
  ) {
    return this.filesService.saveFileInfo(
      file,
      req.user.id,
      createFileDto.description,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os arquivos do usuário atual' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  findAll(@Request() req, @Query('skip') skip?: number, @Query('take') take?: number) {
    return this.filesService.findAll(req.user.id, skip, take);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de um arquivo específico' })
  findOne(@Param('id') id: string) {
    return this.filesService.findOne(id);
  }

  @Get('download/:filename')
  @ApiOperation({ summary: 'Baixar um arquivo pelo nome do arquivo' })
  async downloadFile(@Param('filename') filename: string, @Res() res: Response) {
    const file = await this.filesService.findByFilename(filename);
    const filePath = this.filesService.getFilePath(filename);
    res.download(filePath, file.originalName);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover um arquivo' })
  remove(@Param('id') id: string) {
    return this.filesService.remove(id);
  }
}