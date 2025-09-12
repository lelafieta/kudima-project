import { Controller, Get, Param, UseGuards, Request } from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('global')
  @ApiOperation({ summary: 'Obter estatísticas globais da plataforma' })
  getGlobalStats() {
    return this.statsService.getGlobalStats();
  }

  @Get('user')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Obter estatísticas do usuário autenticado' })
  getUserStats(@Request() req) {
    return this.statsService.getUserStats(req.user.id);
  }

  @Get('campaign/:id')
  @ApiOperation({ summary: 'Obter estatísticas de uma campanha específica' })
  getCampaignStats(@Param('id') id: string) {
    return this.statsService.getCampaignStats(id);
  }
}