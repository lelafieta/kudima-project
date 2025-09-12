import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar uma nova campanha' })
  @ApiResponse({ status: 201, description: 'Campanha criada com sucesso' })
  create(@Body() createCampaignDto: CreateCampaignDto, @CurrentUser() user) {
    return this.campaignsService.create(createCampaignDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas as campanhas' })
  @ApiQuery({ name: 'title', required: false, description: 'Filtrar por título' })
  @ApiQuery({ name: 'organizationId', required: false, description: 'Filtrar por organização' })
  @ApiQuery({ name: 'status', required: false, description: 'Filtrar por status' })
  @ApiQuery({ name: 'categoryId', required: false, description: 'Filtrar por categoria' })
  @ApiQuery({ name: 'skip', required: false, description: 'Número de registros para pular (paginação)' })
  @ApiQuery({ name: 'take', required: false, description: 'Número de registros para retornar (paginação)' })
  @ApiResponse({ status: 200, description: 'Lista de campanhas retornada com sucesso' })
  findAll(
    @Query('title') title?: string,
    @Query('organizationId') organizationId?: string,
    @Query('status') status?: string,
    @Query('categoryId') categoryId?: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.campaignsService.findAll({
      title,
      organizationId,
      status,
      categoryId,
      skip: Number(skip),
      take: Number(take),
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
    @Body() updateCampaignDto: UpdateCampaignDto,
    @CurrentUser() user,
  ) {
    return this.campaignsService.update(id, updateCampaignDto, user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover uma campanha' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Campanha removida com sucesso' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  remove(@Param('id') id: string, @CurrentUser() user) {
    return this.campaignsService.remove(id, user.id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar o status de uma campanha' })
  @ApiResponse({ status: 200, description: 'Status da campanha atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() user,
  ) {
    return this.campaignsService.updateStatus(id, status, user.id);
  }
}