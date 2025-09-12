import {
  Controller,
  Get,
  Query,
  UseGuards,
  ParseDatePipe,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('donations')
  @ApiOperation({ summary: 'Gerar relatório de doações (somente admin)' })
  @ApiQuery({ name: 'startDate', required: true, type: Date })
  @ApiQuery({ name: 'endDate', required: true, type: Date })
  @ApiQuery({ name: 'campaignId', required: false, type: String })
  generateDonationReport(
    @Query('startDate', ParseDatePipe) startDate: Date,
    @Query('endDate', ParseDatePipe) endDate: Date,
    @Query('campaignId') campaignId?: string,
  ) {
    return this.reportsService.generateDonationReport(startDate, endDate, campaignId);
  }

  @Get('campaigns')
  @ApiOperation({ summary: 'Gerar relatório de campanhas (somente admin)' })
  @ApiQuery({ name: 'startDate', required: true, type: Date })
  @ApiQuery({ name: 'endDate', required: true, type: Date })
  @ApiQuery({ name: 'organizationId', required: false, type: String })
  generateCampaignReport(
    @Query('startDate', ParseDatePipe) startDate: Date,
    @Query('endDate', ParseDatePipe) endDate: Date,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.reportsService.generateCampaignReport(
      startDate,
      endDate,
      organizationId,
    );
  }

  @Get('user-activity')
  @ApiOperation({ summary: 'Gerar relatório de atividade dos usuários (somente admin)' })
  @ApiQuery({ name: 'startDate', required: true, type: Date })
  @ApiQuery({ name: 'endDate', required: true, type: Date })
  generateUserActivityReport(
    @Query('startDate', ParseDatePipe) startDate: Date,
    @Query('endDate', ParseDatePipe) endDate: Date,
  ) {
    return this.reportsService.generateUserActivityReport(startDate, endDate);
  }
}