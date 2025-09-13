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
} from '@nestjs/common';
import { Request } from 'express';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

type AuthReq = Request & { user?: { id?: string; sub?: string; [k: string]: any } };

@ApiTags('comments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  private getUserId(req: AuthReq) {
    return req.user?.id ?? req.user?.sub;
  }

  @Post()
  @ApiOperation({ summary: 'Criar um novo comentário' })
  @ApiResponse({ status: 201, description: 'Comentário criado com sucesso' })
  create(@Body() dto: CreateCommentDto, @Req() req: AuthReq) {
    const userId = this.getUserId(req);
    return this.commentsService.create(dto, userId!);
  }

  @Get('campaign/:campaignId')
  @ApiOperation({ summary: 'Listar todos os comentários de uma campanha' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Comentários retornados com sucesso' })
  findAllForCampaign(
    @Param('campaignId') campaignId: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    return this.commentsService.findAllForCampaign(campaignId, skip, take);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter um comentário específico' })
  @ApiResponse({ status: 200, description: 'Comentário retornado com sucesso' })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  findOne(@Param('id') id: string) {
    return this.commentsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar um comentário' })
  @ApiResponse({ status: 200, description: 'Comentário atualizado com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para atualizar' })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCommentDto,
    @Req() req: AuthReq,
  ) {
    const userId = this.getUserId(req);
    return this.commentsService.update(id, dto, userId!);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover um comentário' })
  @ApiResponse({ status: 200, description: 'Comentário removido com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para remover' })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  remove(@Param('id') id: string, @Req() req: AuthReq) {
    const userId = this.getUserId(req);
    return this.commentsService.remove(id, userId!);
  }
}
