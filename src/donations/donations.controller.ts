import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('donations')
@Controller('donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar uma nova doação' })
  @ApiResponse({ status: 201, description: 'Doação criada com sucesso' })
  create(@Body() createDonationDto: CreateDonationDto, @CurrentUser() user) {
    return this.donationsService.create(createDonationDto, user?.id);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar todas as doações (apenas admin)' })
  @ApiQuery({ name: 'campaignId', required: false, description: 'Filtrar por campanha' })
  @ApiQuery({ name: 'userId', required: false, description: 'Filtrar por usuário' })
  @ApiQuery({ name: 'paymentStatus', required: false, description: 'Filtrar por status de pagamento' })
  @ApiQuery({ name: 'skip', required: false, description: 'Número de registros para pular (paginação)' })
  @ApiQuery({ name: 'take', required: false, description: 'Número de registros para retornar (paginação)' })
  @ApiResponse({ status: 200, description: 'Lista de doações retornada com sucesso' })
  findAll(
    @Query('campaignId') campaignId?: string,
    @Query('userId') userId?: string,
    @Query('paymentStatus') paymentStatus?: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.donationsService.findAll({
      campaignId,
      userId,
      paymentStatus,
      skip: Number(skip),
      take: Number(take),
    });
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar doações do usuário autenticado' })
  @ApiResponse({ status: 200, description: 'Lista de doações do usuário retornada com sucesso' })
  findUserDonations(@CurrentUser() user) {
    return this.donationsService.findUserDonations(user.id);
  }

  @Get('campaign/:campaignId')
  @ApiOperation({ summary: 'Listar doações de uma campanha' })
  @ApiResponse({ status: 200, description: 'Lista de doações da campanha retornada com sucesso' })
  findCampaignDonations(@Param('campaignId') campaignId: string) {
    return this.donationsService.findCampaignDonations(campaignId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter uma doação pelo ID' })
  @ApiResponse({ status: 200, description: 'Doação retornada com sucesso' })
  @ApiResponse({ status: 404, description: 'Doação não encontrada' })
  findOne(@Param('id') id: string) {
    return this.donationsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar uma doação (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Doação atualizada com sucesso' })
  @ApiResponse({ status: 404, description: 'Doação não encontrada' })
  update(@Param('id') id: string, @Body() updateDonationDto: UpdateDonationDto) {
    return this.donationsService.update(id, updateDonationDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover uma doação (apenas admin)' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Doação removida com sucesso' })
  @ApiResponse({ status: 404, description: 'Doação não encontrada' })
  remove(@Param('id') id: string) {
    return this.donationsService.remove(id);
  }

  @Patch(':id/payment-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar o status de pagamento de uma doação (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Status de pagamento atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Doação não encontrada' })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body('paymentStatus') paymentStatus: string,
  ) {
    return this.donationsService.updatePaymentStatus(id, paymentStatus);
  }
}