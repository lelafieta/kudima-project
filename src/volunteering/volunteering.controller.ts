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
  DefaultValuePipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Req,
} from '@nestjs/common';
import { VolunteeringService } from './volunteering.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
type AuthReq = Request & { user?: { id?: string; sub?: string; [k: string]: any } };

@ApiTags('volunteering')
@Controller('volunteering')
export class VolunteeringController {
  constructor(private readonly volunteeringService: VolunteeringService) {}

  @Post('opportunities')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Criar uma nova oportunidade de voluntariado' })
  createOpportunity(@Body() createOpportunityDto: CreateOpportunityDto, @Req() req: Request) {
    return this.volunteeringService.createOpportunity(createOpportunityDto, this.getUserId(req)!);
  }

  @Get('opportunities')
  @ApiOperation({ summary: 'Listar todas as oportunidades de voluntariado' })
  @ApiQuery({ name: 'skip', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'take', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'campaignId', required: false, type: String })
  findAllOpportunities(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('campaignId') campaignId?: string,
  ) {
    const safeTake = Math.min(Math.max(take, 1), 50);
    return this.volunteeringService.findAllOpportunities(skip, safeTake, campaignId);
  }

  @Get('opportunities/:id')
  @ApiOperation({ summary: 'Obter uma oportunidade de voluntariado específica' })
  findOneOpportunity(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.volunteeringService.findOneOpportunity(id);
  }

  @Patch('opportunities/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Atualizar uma oportunidade de voluntariado' })
  updateOpportunity(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() updateOpportunityDto: UpdateOpportunityDto,
    @Req() req: Request,
  ) {
    return this.volunteeringService.updateOpportunity(id, updateOpportunityDto, this.getUserId(req)!);
  }

  @Delete('opportunities/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Remover uma oportunidade de voluntariado' })
  removeOpportunity(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Req() req: Request) {
    return this.volunteeringService.removeOpportunity(id, this.getUserId(req)!);
  }

  @Post('applications')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Inscrever-se para uma oportunidade de voluntariado' })
  applyForOpportunity(@Body() createApplicationDto: CreateApplicationDto, @Req() req: Request) {
    return this.volunteeringService.applyForOpportunity(createApplicationDto, this.getUserId(req)!);
  }

  @Get('applications/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Listar todas as inscrições do usuário autenticado' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'],
    description: 'Filtrar por status',
  })
  getUserApplications(@Req() req: Request, @Query('status') status?: string) {
    return this.volunteeringService.getUserApplications(this.getUserId(req)!, status);
  }

  @Get('opportunities/:id/applications')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Listar todas as inscrições para uma oportunidade específica' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'],
    description: 'Filtrar por status',
  })
  getOpportunityApplications(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Req() req: Request,
    @Query('status') status?: string,
  ) {
    return this.volunteeringService.getOpportunityApplications(id, this.getUserId(req)!, status);
  }

  @Patch('applications/:id/approve')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Aprovar uma inscrição de voluntário' })
  approveApplication(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Req() req: Request) {
    // service espera 'approved' | 'rejected'
    return this.volunteeringService.updateApplicationStatus(id, 'approved', this.getUserId(req)!);
  }

  @Patch('applications/:id/reject')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Rejeitar uma inscrição de voluntário' })
  rejectApplication(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Req() req: Request) {
    return this.volunteeringService.updateApplicationStatus(id, 'rejected', this.getUserId(req)!);
  }

  @Delete('applications/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Cancelar uma inscrição de voluntário' })
  cancelApplication(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Req() req: Request) {
    return this.volunteeringService.cancelApplication(id, this.getUserId(req)!);
  }

  private getUserId(req: AuthReq) {
    return req.user?.id ?? req.user?.sub;
  }
}
