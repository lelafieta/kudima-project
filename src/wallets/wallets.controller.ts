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
} from '@nestjs/common';
import { WalletsService } from './wallets.service';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { UpdateWalletDto } from './dto/update-wallet.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/enums/role.enum';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '@prisma/client';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

@ApiTags('wallets')
@ApiBearerAuth()
@Controller('wallets')
@UseGuards(JwtAuthGuard)
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Criar uma nova carteira' })
  @ApiResponse({ status: 201, description: 'Carteira criada com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Acesso proibido' })
  create(@Body() createWalletDto: CreateWalletDto) {
    return this.walletsService.create(createWalletDto);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Listar todas as carteiras' })
  @ApiResponse({ status: 200, description: 'Lista de carteiras' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Acesso proibido' })
  findAll() {
    return this.walletsService.findAll();
  }

  @Get('my-wallet')
  @ApiOperation({ summary: 'Obter a carteira do usuário atual' })
  @ApiResponse({ status: 200, description: 'Carteira encontrada' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  findMyWallet(@CurrentUser() user: User) {
    return this.walletsService.findByUserId(user.id);
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Obter uma carteira pelo ID' })
  @ApiParam({ name: 'id', description: 'ID da carteira' })
  @ApiResponse({ status: 200, description: 'Carteira encontrada' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Acesso proibido' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  findOne(@Param('id') id: string) {
    return this.walletsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualizar uma carteira' })
  @ApiParam({ name: 'id', description: 'ID da carteira' })
  @ApiResponse({ status: 200, description: 'Carteira atualizada' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Acesso proibido' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  update(@Param('id') id: string, @Body() updateWalletDto: UpdateWalletDto) {
    return this.walletsService.update(id, updateWalletDto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Remover uma carteira' })
  @ApiParam({ name: 'id', description: 'ID da carteira' })
  @ApiResponse({ status: 200, description: 'Carteira removida' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Acesso proibido' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  remove(@Param('id') id: string) {
    return this.walletsService.remove(id);
  }

  @Post(':id/deposit')
  @ApiOperation({ summary: 'Realizar um depósito na carteira' })
  @ApiParam({ name: 'id', description: 'ID da carteira' })
  @ApiResponse({ status: 200, description: 'Depósito realizado' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  deposit(
    @Param('id') id: string,
    @Body() data: { amount: number; description: string },
  ) {
    return this.walletsService.deposit(id, data.amount, data.description);
  }

  @Post(':id/withdraw')
  @ApiOperation({ summary: 'Realizar um saque da carteira' })
  @ApiParam({ name: 'id', description: 'ID da carteira' })
  @ApiResponse({ status: 200, description: 'Saque realizado' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou saldo insuficiente' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  withdraw(
    @Param('id') id: string,
    @Body() data: { amount: number; description: string },
  ) {
    return this.walletsService.withdraw(id, data.amount, data.description);
  }

  @Post(':id/transfer/:toId')
  @ApiOperation({ summary: 'Transferir valor entre carteiras' })
  @ApiParam({ name: 'id', description: 'ID da carteira de origem' })
  @ApiParam({ name: 'toId', description: 'ID da carteira de destino' })
  @ApiResponse({ status: 200, description: 'Transferência realizada' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou saldo insuficiente' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  transfer(
    @Param('id') id: string,
    @Param('toId') toId: string,
    @Body() data: { amount: number; description: string },
  ) {
    return this.walletsService.transfer(id, toId, data.amount, data.description);
  }

  @Get(':id/transactions')
  @ApiOperation({ summary: 'Listar transações de uma carteira' })
  @ApiParam({ name: 'id', description: 'ID da carteira' })
  @ApiQuery({ name: 'skip', required: false, description: 'Número de registros para pular' })
  @ApiQuery({ name: 'take', required: false, description: 'Número de registros para retornar' })
  @ApiQuery({ name: 'type', required: false, description: 'Tipo de transação' })
  @ApiResponse({ status: 200, description: 'Lista de transações' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada' })
  getTransactions(
    @Param('id') id: string,
    @Query() query: { skip?: number; take?: number; type?: string },
  ) {
    return this.walletsService.getTransactions(id, query);
  }
}