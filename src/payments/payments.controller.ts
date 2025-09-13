import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { ProcessWalletPaymentDto } from './dto/payment-wallet.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar um novo pagamento' })
  @ApiResponse({ status: 201, description: 'Pagamento criado com sucesso' })
  create(@Body() createPaymentDto: CreatePaymentDto) {
    return this.paymentsService.create(createPaymentDto);
  }

  @Post('wallet')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Processar pagamento via carteira' })
  @ApiResponse({ status: 201, description: 'Pagamento via carteira processado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou saldo insuficiente' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Doação ou carteira não encontrada' })
  processWalletPayment(@Body() processWalletPaymentDto: ProcessWalletPaymentDto) {
    return this.paymentsService.processWalletPayment(processWalletPaymentDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar todos os pagamentos (apenas admin)' })
  @ApiQuery({ name: 'donationId', required: false, description: 'Filtrar por doação' })
  @ApiQuery({ name: 'status', required: false, description: 'Filtrar por status' })
  @ApiQuery({ name: 'skip', required: false, description: 'Número de registros para pular (paginação)' })
  @ApiQuery({ name: 'take', required: false, description: 'Número de registros para retornar (paginação)' })
  @ApiResponse({ status: 200, description: 'Lista de pagamentos retornada com sucesso' })
  findAll(
    @Query('donationId') donationId?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.paymentsService.findAll({
      donationId,
      status,
      skip: Number(skip),
      take: Number(take),
    });
  }

  @Get('statistics')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obter estatísticas de pagamentos (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Estatísticas retornadas com sucesso' })
  getStatistics() {
    return this.paymentsService.getPaymentStatistics();
  }

  @Get('verify/:transactionId')
  @ApiOperation({ summary: 'Verificar status de um pagamento pelo ID da transação' })
  @ApiResponse({ status: 200, description: 'Status do pagamento retornado com sucesso' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  verifyPayment(@Param('transactionId') transactionId: string) {
    return this.paymentsService.verifyPaymentStatus(transactionId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter um pagamento pelo ID' })
  @ApiResponse({ status: 200, description: 'Pagamento retornado com sucesso' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  findOne(@Param('id') id: string) {
    return this.paymentsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar um pagamento (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Pagamento atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  update(@Param('id') id: string, @Body() updatePaymentDto: UpdatePaymentDto) {
    return this.paymentsService.update(id, updatePaymentDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover um pagamento (apenas admin)' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Pagamento removido com sucesso' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  remove(@Param('id') id: string) {
    return this.paymentsService.remove(id);
  }

  @Post(':id/refund')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Processar reembolso de um pagamento (apenas admin)' })
  @ApiResponse({ status: 200, description: 'Reembolso processado com sucesso' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  refund(@Param('id') id: string, @Body('amount') amount?: number) {
    return this.paymentsService.processRefund(id, amount);
  }
}