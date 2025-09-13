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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

type CurrentUserType = { id?: string; sub?: string; [k: string]: any };

@ApiTags('organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar uma nova organização' })
  @ApiResponse({ status: 201, description: 'Organização criada com sucesso' })
  create(@Body() dto: CreateOrganizationDto, @CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub;
    return this.organizationsService.create(dto, userId!);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas as organizações' })
  @ApiQuery({ name: 'name', required: false, description: 'Filtrar por nome' })
  @ApiQuery({ name: 'skip', required: false, description: 'Registros a pular (paginação)', type: Number })
  @ApiQuery({ name: 'take', required: false, description: 'Registros a retornar (paginação)', type: Number })
  @ApiResponse({ status: 200, description: 'Lista de organizações retornada com sucesso' })
  findAll(
    @Query('name') name?: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip?: number,
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take?: number,
  ) {
    return this.organizationsService.findAll({ name, skip, take });
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar organizações do usuário autenticado' })
  @ApiResponse({ status: 200, description: 'Lista de organizações do usuário retornada com sucesso' })
  findUserOrganizations(@CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub;
    return this.organizationsService.findUserOrganizations(userId!);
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
  @Roles('admin') // <- enum do usuário é minúsculo no schema (user, org_admin, editor, moderator, admin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar uma organização' })
  @ApiResponse({ status: 200, description: 'Organização atualizada com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  update(@Param('id') id: string, @Body() dto: UpdateOrganizationDto) {
    return this.organizationsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover uma organização' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Organização removida com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização não encontrada' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.organizationsService.remove(id); // 204 sem body
  }

  @Post(':id/members/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Adicionar um membro à organização' })
  @ApiResponse({ status: 201, description: 'Membro adicionado com sucesso' })
  addMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body('role') role: 'ADMIN' | 'MEMBER' = 'MEMBER', // role do membro da org (string no schema)
  ) {
    return this.organizationsService.addMember(id, userId, role);
  }

  @Delete(':id/members/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover um membro da organização' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Membro removido com sucesso' })
  @ApiResponse({ status: 404, description: 'Organização ou membro não encontrado' })
  async removeMember(@Param('id') id: string, @Param('userId') userId: string): Promise<void> {
    await this.organizationsService.removeMember(id, userId); // 204 sem body
  }

  @Patch(':id/members/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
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
