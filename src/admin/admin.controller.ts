import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Query,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // Endpoints de gerenciamento de usuários
  @Get('users')
  @ApiOperation({ summary: 'Listar todos os usuários (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Lista de usuários retornada com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  getAllUsers(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('search') search?: string,
  ) {
    return this.adminService.getAllUsers(skip, take, search);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Obter detalhes de um usuário específico (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Detalhes do usuário retornados com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  getUserDetails(@Param('id') id: string) {
    return this.adminService.getUserDetails(id);
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Atualizar o papel de um usuário (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Papel do usuário atualizado com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  updateUserRole(@Param('id') id: string, @Body('role') role: 'USER' | 'ADMIN') {
    return this.adminService.updateUserRole(id, role);
  }

  @Patch('users/:id/toggle-active')
  @ApiOperation({ summary: 'Ativar/desativar um usuário (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Status do usuário atualizado com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  toggleUserActive(@Param('id') id: string) {
    return this.adminService.toggleUserActive(id);
  }

  // Endpoints de gerenciamento de organizações
  @Get('organizations')
  @ApiOperation({ summary: 'Listar todas as organizações (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Lista de organizações retornada com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  getAllOrganizations(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.adminService.getAllOrganizations(skip, take, search, status);
  }

  @Get('organizations/:id')
  @ApiOperation({ summary: 'Obter detalhes de uma organização específica (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Detalhes da organização retornados com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  getOrganizationDetails(@Param('id') id: string) {
    return this.adminService.getOrganizationDetails(id);
  }

  @Patch('organizations/:id/status')
  @ApiOperation({ summary: 'Atualizar o status de uma organização (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Status da organização atualizado com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  updateOrganizationStatus(
    @Param('id') id: string,
    @Body('status') status: 'PENDING' | 'APPROVED' | 'REJECTED',
  ) {
    return this.adminService.updateOrganizationStatus(id, status);
  }

  // Endpoints de gerenciamento de campanhas
  @Get('campaigns')
  @ApiOperation({ summary: 'Listar todas as campanhas (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Lista de campanhas retornada com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  getAllCampaigns(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.adminService.getAllCampaigns(skip, take, search, status);
  }

  @Get('campaigns/:id')
  @ApiOperation({ summary: 'Obter detalhes de uma campanha específica (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Detalhes da campanha retornados com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  getCampaignDetails(@Param('id') id: string) {
    return this.adminService.getCampaignDetails(id);
  }

  @Patch('campaigns/:id/status')
  @ApiOperation({ summary: 'Atualizar o status de uma campanha (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Status da campanha atualizado com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada' })
  updateCampaignStatus(
    @Param('id') id: string,
    @Body('status') status: 'DRAFT' | 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'REJECTED',
  ) {
    return this.adminService.updateCampaignStatus(id, status);
  }

  // Endpoint de estatísticas do sistema
  @Get('dashboard')
  @ApiOperation({ summary: 'Obter estatísticas do dashboard (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Estatísticas retornadas com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }
}