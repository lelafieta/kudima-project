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
  ParseUUIDPipe,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { UpdatesService } from './updates.service';
import { CreateUpdateDto } from './dto/create-update.dto';
import { UpdateUpdateDto } from './dto/update-update.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

type CurrentUserType = { id?: string; sub?: string; [k: string]: any };

@ApiTags('updates')
@Controller('updates')
export class UpdatesController {
  constructor(private readonly updatesService: UpdatesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar uma nova atualização para uma campanha' })
  @ApiResponse({ status: 201, description: 'Atualização criada com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão' })
  create(@Body() createUpdateDto: CreateUpdateDto, @CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub;
    return this.updatesService.create(createUpdateDto, userId!);
  }

  @Get('campaign/:campaignId')
  @ApiOperation({ summary: 'Listar todas as atualizações de uma campanha' })
  @ApiQuery({ name: 'skip', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'take', required: false, type: Number, example: 20 })
  @ApiResponse({ status: 200, description: 'Lista retornada com sucesso' })
  findAllForCampaign(
    @Param('campaignId', new ParseUUIDPipe({ version: '4' })) campaignId: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    return this.updatesService.findAllForCampaign(campaignId, skip, Math.min(Math.max(take, 1), 50));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter uma atualização específica' })
  @ApiResponse({ status: 200, description: 'Atualização retornada com sucesso' })
  @ApiResponse({ status: 404, description: 'Atualização não encontrada' })
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.updatesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar uma atualização' })
  @ApiResponse({ status: 200, description: 'Atualização atualizada com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão' })
  @ApiResponse({ status: 404, description: 'Atualização não encontrada' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() updateUpdateDto: UpdateUpdateDto,
    @CurrentUser() user: CurrentUserType,
  ) {
    const userId = user?.id ?? user?.sub;
    return this.updatesService.update(id, updateUpdateDto, userId!);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover uma atualização' })
  @ApiResponse({ status: 200, description: 'Atualização removida com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão' })
  @ApiResponse({ status: 404, description: 'Atualização não encontrada' })
  remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @CurrentUser() user: CurrentUserType) {
    const userId = user?.id ?? user?.sub;
    return this.updatesService.remove(id, userId!);
  }
}
