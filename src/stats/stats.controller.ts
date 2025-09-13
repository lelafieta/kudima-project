import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

type CurrentUserType = { id?: string; sub?: string; [k: string]: any };

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('global')
  @ApiOperation({ summary: 'Obter estatísticas globais da plataforma' })
  @ApiResponse({ status: 200, description: 'Estatísticas globais retornadas com sucesso' })
  getGlobalStats() {
    return this.statsService.getGlobalStats();
  }

  @Get('user')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obter estatísticas do usuário autenticado' })
  @ApiResponse({ status: 200, description: 'Estatísticas do usuário retornadas com sucesso' })
  getUserStats(@CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub; // compatível com payloads que usam "sub"
    return this.statsService.getUserStats(userId!);
  }

  @Get('campaign/:id')
  @ApiOperation({ summary: 'Obter estatísticas de uma campanha específica' })
  @ApiResponse({ status: 200, description: 'Estatísticas da campanha retornadas com sucesso' })
  getCampaignStats(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.statsService.getCampaignStats(id);
  }
}
