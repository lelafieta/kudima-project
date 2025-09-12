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
  Request,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { RegisterEventDto } from './dto/register-event.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar um novo evento' })
  @ApiResponse({ status: 201, description: 'Evento criado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 403, description: 'Sem permissão para criar evento' })
  create(@Body() createEventDto: CreateEventDto, @Request() req) {
    return this.eventsService.create(createEventDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os eventos' })
  @ApiResponse({ status: 200, description: 'Lista de eventos retornada com sucesso' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiQuery({ name: 'campaignId', required: false, type: String })
  @ApiQuery({ name: 'organizationId', required: false, type: String })
  @ApiQuery({ name: 'upcoming', required: false, type: Boolean })
  findAll(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('campaignId') campaignId?: string,
    @Query('organizationId') organizationId?: string,
    @Query('upcoming') upcoming?: boolean,
  ) {
    return this.eventsService.findAll(
      skip,
      take,
      campaignId,
      organizationId,
      upcoming === undefined ? true : upcoming === true || upcoming === 'true',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de um evento específico' })
  @ApiResponse({ status: 200, description: 'Evento retornado com sucesso' })
  @ApiResponse({ status: 404, description: 'Evento não encontrado' })
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar um evento' })
  @ApiResponse({ status: 200, description: 'Evento atualizado com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para atualizar evento' })
  @ApiResponse({ status: 404, description: 'Evento não encontrado' })
  update(@Param('id') id: string, @Body() updateEventDto: UpdateEventDto, @Request() req) {
    return this.eventsService.update(id, updateEventDto, req.user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover um evento' })
  @ApiResponse({ status: 200, description: 'Evento removido com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para remover evento' })
  @ApiResponse({ status: 404, description: 'Evento não encontrado' })
  remove(@Param('id') id: string, @Request() req) {
    return this.eventsService.remove(id, req.user.id);
  }

  @Post(':id/register')
  @ApiOperation({ summary: 'Registrar-se em um evento' })
  @ApiResponse({ status: 201, description: 'Registro criado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 403, description: 'Evento lotado ou já registrado' })
  @ApiResponse({ status: 404, description: 'Evento não encontrado' })
  register(
    @Param('id') id: string,
    @Body() registerEventDto: RegisterEventDto,
    @Request() req,
  ) {
    // Verificar se o usuário está autenticado
    const userId = req.user?.id;
    return this.eventsService.register(id, registerEventDto, userId);
  }

  @Delete('registrations/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancelar registro em um evento' })
  @ApiResponse({ status: 200, description: 'Registro cancelado com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para cancelar registro' })
  @ApiResponse({ status: 404, description: 'Registro não encontrado' })
  cancelRegistration(@Param('id') id: string, @Request() req) {
    return this.eventsService.cancelRegistration(id, req.user.id);
  }

  @Get('user/registrations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar registros do usuário em eventos' })
  @ApiResponse({ status: 200, description: 'Lista de registros retornada com sucesso' })
  getUserRegistrations(@Request() req) {
    return this.eventsService.getUserRegistrations(req.user.id);
  }

  @Get(':id/registrations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar registros de um evento específico' })
  @ApiResponse({ status: 200, description: 'Lista de registros retornada com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para visualizar registros' })
  @ApiResponse({ status: 404, description: 'Evento não encontrado' })
  getEventRegistrations(@Param('id') id: string, @Request() req) {
    return this.eventsService.getEventRegistrations(id, req.user.id);
  }
}