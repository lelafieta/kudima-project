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
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PaymentStatus } from '@prisma/client';

type CurrentUserType = { id?: string; sub?: string; [k: string]: any };

@ApiTags('donations')
@Controller('donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard) // service exige userId
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar uma nova doação' })
  @ApiResponse({ status: 201, description: 'Doação criada com sucesso' })
  create(@Body() createDonationDto: CreateDonationDto, @CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub;
    return this.donationsService.create(createDonationDto, userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar todas as doações (apenas admin)' })
  @ApiQuery({ name: 'campaignId', required: false, description: 'Filtrar por campanha' })
  @ApiQuery({ name: 'userId', required: false, description: 'Filtrar por usuário' })
  @ApiQuery({ name: 'status', required: false, enum: PaymentStatus, description: 'Filtrar por status' })
  @ApiQuery({ name: 'skip', required: false, type: Number, description: 'Registros a pular (paginação)' })
  @ApiQuery({ name: 'take', required: false, type: Number, description: 'Registros a retornar (paginação)' })
  @ApiResponse({ status: 200, description: 'Lista de doações retornada com sucesso' })
  findAll(
    @Query('campaignId') campaignId?: string,
    @Query('userId') userId?: string,
    @Query('status', new ParseEnumPipe(PaymentStatus, { optional: true })) status?: PaymentStatus,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip?: number,
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take?: number,
  ) {
    return this.donationsService.findAll({
      campaignId,
      userId,
      status,
      skip,
      take,
    });
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar doações do usuário autenticado' })
  @ApiResponse({ status: 200, description: 'Lista de doações do usuário retornada com sucesso' })
  findUserDonations(@CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub;
    return this.donationsService.findUserDonations(userId!);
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
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar uma doação (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Doação atualizada com sucesso' })
  @ApiResponse({ status: 404, description: 'Doação não encontrada' })
  update(@Param('id') id: string, @Body() updateDonationDto: UpdateDonationDto) {
    return this.donationsService.update(id, updateDonationDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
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
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar o status de pagamento de uma doação (apenas admin)' })
  @ApiBody({ schema: { properties: { status: { enum: Object.values(PaymentStatus) } } } })
  @ApiResponse({ status: 200, description: 'Status atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Doação não encontrada' })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body('status', new ParseEnumPipe(PaymentStatus)) status: PaymentStatus,
  ) {
    return this.donationsService.updatePaymentStatus(id, status);
  }
}
