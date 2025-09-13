import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  HttpCode,
  HttpStatus,
  DefaultValuePipe,
  ParseIntPipe,
  ParseEnumPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags, ApiBody } from '@nestjs/swagger';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CampaignStatus } from '@prisma/client';

type CurrentUserType = { id?: string; sub?: string; [k: string]: any };

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar uma nova campanha' })
  @ApiResponse({ status: 201, description: 'Campanha criada com sucesso' })
  create(@Body() dto: CreateCampaignDto, @CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub; // suporta payloads com 'id' ou 'sub'
    return this.campaignsService.create(dto, userId!);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas as campanhas' })
  @ApiQuery({ name: 'title', required: false, description: 'Filtrar por título' })
  @ApiQuery({ name: 'organizationId', required: false, description: 'Filtrar por organização' })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filtrar por status',
    enum: CampaignStatus,
  })
  @ApiQuery({ name: 'categoryId', required: false, description: 'Filtrar por categoria' })
  @ApiQuery({ name: 'skip', required: false, type: Number, description: 'Registros a pular (paginaçao)' })
  @ApiQuery({ name: 'take', required: false, type: Number, description: 'Registros a retornar (paginaçao)' })
  @ApiResponse({ status: 200, description: 'Lista de campanhas retornada com sucesso' })
  findAll(
    @Query('title') title?: string,
    @Query('organizationId') organizationId?: string,
    @Query('status', new ParseEnumPipe(CampaignStatus, { optional: true })) status?: CampaignStatus,
    @Query('categoryId') categoryId?: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip?: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take?: number,
  ) {
    return this.campaignsService.findAll({
      title,
      organizationId,
      status,
      categoryId,
      skip,
      take,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter uma campanha pelo ID' })
  @ApiResponse({ status: 200, description: 'Campanha retornada com sucesso' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  findOne(@Param('id') id: string) {
    return this.campaignsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar uma campanha' })
  @ApiResponse({ status: 200, description: 'Campanha atualizada com sucesso' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCampaignDto,
    @CurrentUser() user: CurrentUserType,
  ) {
    const userId = user?.id ?? user?.sub;
    return this.campaignsService.update(id, dto, userId!);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover uma campanha' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Campanha removida com sucesso' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub;
    return this.campaignsService.remove(id, userId!);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar o status de uma campanha' })
  @ApiBody({ schema: { properties: { status: { enum: Object.values(CampaignStatus) } } } })
  @ApiResponse({ status: 200, description: 'Status da campanha atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  updateStatus(
    @Param('id') id: string,
    @Body('status', new ParseEnumPipe(CampaignStatus)) status: CampaignStatus,
    @CurrentUser() user: CurrentUserType,
  ) {
    const userId = user?.id ?? user?.sub;
    return this.campaignsService.updateStatus(id, status, userId!);
  }
}
