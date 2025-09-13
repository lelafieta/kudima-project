import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
  ParseBoolPipe,
} from '@nestjs/common';
import { Request } from 'express';
import { ArticlesService } from './articles.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';

interface AuthenticatedRequest extends Request {
  user: {
    sub?: string; // ajuste para 'id' se o seu JWT usar id
    id?: string;
    [key: string]: any;
  };
}

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar um novo artigo' })
  @ApiResponse({ status: 201, description: 'Artigo criado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 403, description: 'Sem permissão para criar artigo' })
  create(@Body() createArticleDto: CreateArticleDto, @Req() req: AuthenticatedRequest) {
    const userId = req.user?.sub ?? req.user?.id;
    return this.articlesService.create(createArticleDto, userId!);
  }

  @Get()
  @ApiOperation({ summary: 'Listar artigos' })
  @ApiResponse({ status: 200, description: 'Lista retornada com sucesso' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({
    name: 'published',
    required: false,
    schema: { type: 'boolean' },
    description: 'Filtrar por publicados (true/false)',
  })
  findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('published', new ParseBoolPipe({ optional: true })) published?: boolean,
  ) {
    // ArticlesService.findAll(skip, take, search?, categoryId?, published?)
    return this.articlesService.findAll(skip, take, search, categoryId, published);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de um artigo' })
  @ApiResponse({ status: 200, description: 'Artigo retornado com sucesso' })
  @ApiResponse({ status: 404, description: 'Artigo não encontrado' })
  findOne(@Param('id') id: string) {
    return this.articlesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar um artigo' })
  @ApiResponse({ status: 200, description: 'Artigo atualizado com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para atualizar' })
  @ApiResponse({ status: 404, description: 'Artigo não encontrado' })
  update(
    @Param('id') id: string,
    @Body() updateArticleDto: UpdateArticleDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.sub ?? req.user?.id;
    return this.articlesService.update(id, updateArticleDto, userId!);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover um artigo' })
  @ApiResponse({ status: 200, description: 'Artigo removido com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para remover' })
  @ApiResponse({ status: 404, description: 'Artigo não encontrado' })
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user?.sub ?? req.user?.id;
    return this.articlesService.remove(id, userId!);
  }
}
