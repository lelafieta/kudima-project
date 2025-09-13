import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ParseISODatePipe } from '../common/pipes/parse-iso-date.pipe';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin') // seu enum Role do Prisma é minúsculo; o guard geralmente espera 'admin'
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('donations')
  @ApiOperation({ summary: 'Gerar relatório de doações (somente admin)' })
  @ApiQuery({
    name: 'startDate',
    required: true,
    schema: { type: 'string', format: 'date-time' },
    example: '2025-01-01T00:00:00Z',
  })
  @ApiQuery({
    name: 'endDate',
    required: true,
    schema: { type: 'string', format: 'date-time' },
    example: '2025-01-31T23:59:59Z',
  })
  @ApiQuery({ name: 'campaignId', required: false, type: String })
  generateDonationReport(
    @Query('startDate', new ParseISODatePipe('startDate')) startDate: Date,
    @Query('endDate', new ParseISODatePipe('endDate')) endDate: Date,
    @Query('campaignId') campaignId?: string,
  ) {
    return this.reportsService.generateDonationReport(startDate, endDate, campaignId);
  }

  @Get('campaigns')
  @ApiOperation({ summary: 'Gerar relatório de campanhas (somente admin)' })
  @ApiQuery({
    name: 'startDate',
    required: true,
    schema: { type: 'string', format: 'date-time' },
    example: '2025-01-01',
  })
  @ApiQuery({
    name: 'endDate',
    required: true,
    schema: { type: 'string', format: 'date-time' },
    example: '2025-12-31',
  })
  @ApiQuery({ name: 'organizationId', required: false, type: String })
  generateCampaignReport(
    @Query('startDate', new ParseISODatePipe('startDate')) startDate: Date,
    @Query('endDate', new ParseISODatePipe('endDate')) endDate: Date,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.reportsService.generateCampaignReport(startDate, endDate, organizationId);
  }

  @Get('user-activity')
  @ApiOperation({ summary: 'Gerar relatório de atividade dos usuários (somente admin)' })
  @ApiQuery({
    name: 'startDate',
    required: true,
    schema: { type: 'string', format: 'date-time' },
  })
  @ApiQuery({
    name: 'endDate',
    required: true,
    schema: { type: 'string', format: 'date-time' },
  })
  generateUserActivityReport(
    @Query('startDate', new ParseISODatePipe('startDate')) startDate: Date,
    @Query('endDate', new ParseISODatePipe('endDate')) endDate: Date,
  ) {
    return this.reportsService.generateUserActivityReport(startDate, endDate);
  }
}
