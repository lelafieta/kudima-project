import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Req,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Request } from 'express';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

type AuthReq = Request & { user?: { id?: string; sub?: string; [k: string]: any } };

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  private getUserId(req: AuthReq) {
    return req.user?.id ?? req.user?.sub;
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas as notificações do usuário atual' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Lista retornada com sucesso' })
  findAll(
    @Req() req: AuthReq,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    return this.notificationsService.findAllForUser(this.getUserId(req)!, skip, take);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Obter contagem de notificações não lidas' })
  @ApiResponse({ status: 200, description: 'Contagem retornada com sucesso' })
  getUnreadCount(@Req() req: AuthReq) {
    return this.notificationsService.getUnreadCount(this.getUserId(req)!);
  }

  @Post(':id/read')
  @ApiOperation({ summary: 'Marcar uma notificação como lida' })
  @ApiResponse({ status: 200, description: 'Notificação marcada como lida' })
  markAsRead(@Param('id', new ParseUUIDPipe()) id: string, @Req() req: AuthReq) {
    return this.notificationsService.markAsRead(id, this.getUserId(req)!);
  }

  @Post('read-all')
  @ApiOperation({ summary: 'Marcar todas as notificações como lidas' })
  @ApiResponse({ status: 200, description: 'Todas marcadas como lidas' })
  markAllAsRead(@Req() req: AuthReq) {
    return this.notificationsService.markAllAsRead(this.getUserId(req)!);
  }
}
