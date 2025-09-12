import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { VolunteeringService } from './volunteering.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('volunteering')
@Controller('volunteering')
export class VolunteeringController {
  constructor(private readonly volunteeringService: VolunteeringService) {}

  @Post('opportunities')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Criar uma nova oportunidade de voluntariado' })
  createOpportunity(@Body() createOpportunityDto: CreateOpportunityDto, @Request() req) {
    return this.volunteeringService.createOpportunity(createOpportunityDto, req.user.id);
  }

  @Get('opportunities')
  @ApiOperation({ summary: 'Listar todas as oportunidades de voluntariado' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiQuery({ name: 'campaignId', required: false, type: String })
  findAllOpportunities(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('campaignId') campaignId?: string,
  ) {
    return this.volunteeringService.findAllOpportunities(skip, take, campaignId);
  }

  @Get('opportunities/:id')
  @ApiOperation({ summary: 'Obter uma oportunidade de voluntariado específica' })
  findOneOpportunity(@Param('id') id: string) {
    return this.volunteeringService.findOneOpportunity(id);
  }

  @Patch('opportunities/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Atualizar uma oportunidade de voluntariado' })
  updateOpportunity(
    @Param('id') id: string,
    @Body() updateOpportunityDto: UpdateOpportunityDto,
    @Request() req,
  ) {
    return this.volunteeringService.updateOpportunity(id, updateOpportunityDto, req.user.id);
  }

  @Delete('opportunities/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Remover uma oportunidade de voluntariado' })
  removeOpportunity(@Param('id') id: string, @Request() req) {
    return this.volunteeringService.removeOpportunity(id, req.user.id);
  }

  @Post('applications')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Inscrever-se para uma oportunidade de voluntariado' })
  applyForOpportunity(@Body() createApplicationDto: CreateApplicationDto, @Request() req) {
    return this.volunteeringService.applyForOpportunity(createApplicationDto, req.user.id);
  }

  @Get('applications/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Listar todas as inscrições do usuário autenticado' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    description: 'Filtrar por status',
  })
  getUserApplications(@Request() req, @Query('status') status?: string) {
    return this.volunteeringService.getUserApplications(req.user.id, status);
  }

  @Get('opportunities/:id/applications')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Listar todas as inscrições para uma oportunidade específica' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    description: 'Filtrar por status',
  })
  getOpportunityApplications(
    @Param('id') id: string,
    @Request() req,
    @Query('status') status?: string,
  ) {
    return this.volunteeringService.getOpportunityApplications(id, req.user.id, status);
  }

  @Patch('applications/:id/approve')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Aprovar uma inscrição de voluntário' })
  approveApplication(@Param('id') id: string, @Request() req) {
    return this.volunteeringService.updateApplicationStatus(id, 'APPROVED', req.user.id);
  }

  @Patch('applications/:id/reject')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Rejeitar uma inscrição de voluntário' })
  rejectApplication(@Param('id') id: string, @Request() req) {
    return this.volunteeringService.updateApplicationStatus(id, 'REJECTED', req.user.id);
  }

  @Delete('applications/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Cancelar uma inscrição de voluntário' })
  cancelApplication(@Param('id') id: string, @Request() req) {
    return this.volunteeringService.cancelApplication(id, req.user.id);
  }
}