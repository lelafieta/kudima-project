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
import { UpdatesService } from './updates.service';
import { CreateUpdateDto } from './dto/create-update.dto';
import { UpdateUpdateDto } from './dto/update-update.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('updates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('updates')
export class UpdatesController {
  constructor(private readonly updatesService: UpdatesService) {}

  @Post()
  @ApiOperation({ summary: 'Criar uma nova atualização para uma campanha' })
  create(@Body() createUpdateDto: CreateUpdateDto, @Request() req) {
    return this.updatesService.create(createUpdateDto, req.user.id);
  }

  @Get('campaign/:campaignId')
  @ApiOperation({ summary: 'Listar todas as atualizações de uma campanha' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  findAllForCampaign(
    @Param('campaignId') campaignId: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.updatesService.findAllForCampaign(campaignId, skip, take);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter uma atualização específica' })
  findOne(@Param('id') id: string) {
    return this.updatesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar uma atualização' })
  update(
    @Param('id') id: string,
    @Body() updateUpdateDto: UpdateUpdateDto,
    @Request() req,
  ) {
    return this.updatesService.update(id, updateUpdateDto, req.user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover uma atualização' })
  remove(@Param('id') id: string, @Request() req) {
    return this.updatesService.remove(id, req.user.id);
  }
}