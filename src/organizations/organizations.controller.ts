import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar uma nova organização' })
  @ApiResponse({ status: 201, description: 'Organização criada com sucesso' })
  create(@Body() createOrganizationDto: CreateOrganizationDto, @CurrentUser() user) {
    return this.organizationsService.create(createOrganizationDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas as organizações' })
  @ApiQuery({ name: 'name', required: false, description: 'Filtrar por nome' })
  @ApiQuery({ name: 'skip', required: false, description: 'Número de registros para pular (paginação)' })
  @ApiQuery({ name: 'take', required: false, description: 'Número de registros para retornar (paginação)' })
  @ApiResponse({ status: 200, description: 'Lista de organizações retornada com sucesso' })
  findAll(
    @Query('name') name?: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.organizationsService.findAll({ name, skip: Number(skip), take: Number(take) });
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar organizações do usuário autenticado' })
  @ApiResponse({ status: 200, description: 'Lista de organizações do usuário retornada com sucesso' })
  findUserOrganizations(@CurrentUser() user) {
    return this.organizationsService.findUserOrganizations(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter uma organização pelo ID' })
  @ApiResponse({ status: 200, description: 'Organização retornada com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  findOne(@Param('id') id: string) {
    return this.organizationsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar uma organização' })
  @ApiResponse({ status: 200, description: 'Organização atualizada com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  update(@Param('id') id: string, @Body() updateOrganizationDto: UpdateOrganizationDto) {
    return this.organizationsService.update(id, updateOrganizationDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover uma organização' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Organização removida com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  remove(@Param('id') id: string) {
    return this.organizationsService.remove(id);
  }

  @Post(':id/members/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Adicionar um membro à organização' })
  @ApiResponse({ status: 201, description: 'Membro adicionado com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  addMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body('role') role: 'ADMIN' | 'MEMBER' = 'MEMBER',
  ) {
    return this.organizationsService.addMember(id, userId, role);
  }

  @Delete(':id/members/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover um membro da organização' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Membro removido com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização ou membro não encontrado' })
  removeMember(@Param('id') id: string, @Param('userId') userId: string) {
    return this.organizationsService.removeMember(id, userId);
  }

  @Patch(':id/members/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar o papel de um membro na organização' })
  @ApiResponse({ status: 200, description: 'Papel do membro atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização ou membro não encontrado' })
  updateMemberRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body('role') role: 'ADMIN' | 'MEMBER',
  ) {
    return this.organizationsService.updateMemberRole(id, userId, role);
  }
}