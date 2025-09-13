import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { UpdateWalletDto } from './dto/update-wallet.dto';

@Injectable()
export class WalletsService {
  constructor(private prisma: PrismaService) {}

  async create(createWalletDto: CreateWalletDto) {
    // Verificar se o usuário existe
    const user = await this.prisma.user.findUnique({
      where: { id: createWalletDto.userId },
    });

    if (!user) {
      throw new NotFoundException(
        `Usuário com ID ${createWalletDto.userId} não encontrado`,
      );
    }

    // Verificar se o usuário já tem uma carteira
    const existingWallet = await this.prisma.wallet.findFirst({
      where: { userId: createWalletDto.userId },
    });

    if (existingWallet) {
      throw new BadRequestException(
        `Usuário com ID ${createWalletDto.userId} já possui uma carteira`,
      );
    }

    return this.prisma.wallet.create({
      data: {
        ...createWalletDto,
        balance: createWalletDto.balance || 0,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });
  }

  async findAll() {
    return this.prisma.wallet.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
        transactions: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 10,
        },
      },
    });

    if (!wallet) {
      throw new NotFoundException(`Carteira com ID ${id} não encontrada`);
    }

    return wallet;
  }

  async findByUserId(userId: string) {
    const wallet = await this.prisma.wallet.findFirst({
      where: { userId },
      include: {
        transactions: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 10,
        },
      },
    });

    if (!wallet) {
      throw new NotFoundException(
        `Carteira para usuário com ID ${userId} não encontrada`,
      );
    }

    return wallet;
  }

  async update(id: string, updateWalletDto: UpdateWalletDto) {
    // Verificar se a carteira existe
    await this.findOne(id);

    return this.prisma.wallet.update({
      where: { id },
      data: updateWalletDto,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    // Verificar se a carteira existe
    await this.findOne(id);

    return this.prisma.wallet.delete({
      where: { id },
    });
  }

  async deposit(walletId: string, amount: number, description: string) {
    if (amount <= 0) {
      throw new BadRequestException('O valor do depósito deve ser maior que zero');
    }

    // Verificar se a carteira existe
    const wallet = await this.findOne(walletId);

    // Criar transação
    const transaction = await this.prisma.walletTransaction.create({
      data: {
        walletId,
        amount,
        type: 'DEPOSIT',
        description,
        balanceBefore: wallet.balance,
        balanceAfter: wallet.balance + amount,
      },
    });

    // Atualizar saldo da carteira
    const updatedWallet = await this.prisma.wallet.update({
      where: { id: walletId },
      data: {
        balance: {
          increment: amount,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });

    return {
      wallet: updatedWallet,
      transaction,
    };
  }

  async withdraw(walletId: string, amount: number, description: string) {
    if (amount <= 0) {
      throw new BadRequestException('O valor do saque deve ser maior que zero');
    }

    // Verificar se a carteira existe
    const wallet = await this.findOne(walletId);

    // Verificar se há saldo suficiente
    if (wallet.balance < amount) {
      throw new BadRequestException('Saldo insuficiente');
    }

    // Criar transação
    const transaction = await this.prisma.walletTransaction.create({
      data: {
        walletId,
        amount: -amount, // Valor negativo para saque
        type: 'WITHDRAW',
        description,
        balanceBefore: wallet.balance,
        balanceAfter: wallet.balance - amount,
      },
    });

    // Atualizar saldo da carteira
    const updatedWallet = await this.prisma.wallet.update({
      where: { id: walletId },
      data: {
        balance: {
          decrement: amount,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });

    return {
      wallet: updatedWallet,
      transaction,
    };
  }

  async transfer(fromWalletId: string, toWalletId: string, amount: number, description: string) {
    if (amount <= 0) {
      throw new BadRequestException('O valor da transferência deve ser maior que zero');
    }

    // Verificar se as carteiras existem
    const fromWallet = await this.findOne(fromWalletId);
    const toWallet = await this.findOne(toWalletId);

    // Verificar se há saldo suficiente
    if (fromWallet.balance < amount) {
      throw new BadRequestException('Saldo insuficiente');
    }

    // Usar transação do Prisma para garantir atomicidade
    return this.prisma.$transaction(async (prisma) => {
      // Criar transação de saída
      const outTransaction = await prisma.walletTransaction.create({
        data: {
          walletId: fromWalletId,
          amount: -amount, // Valor negativo para saída
          type: 'TRANSFER_OUT',
          description: `${description} (Para: ${toWallet.user?.displayName})`,
          balanceBefore: fromWallet.balance,
          balanceAfter: fromWallet.balance - amount,
          relatedWalletId: toWalletId,
        },
      });

      // Criar transação de entrada
      const inTransaction = await prisma.walletTransaction.create({
        data: {
          walletId: toWalletId,
          amount, // Valor positivo para entrada
          type: 'TRANSFER_IN',
          description: `${description} (De: ${fromWallet.user?.displayName})`,
          balanceBefore: toWallet.balance,
          balanceAfter: toWallet.balance + amount,
          relatedWalletId: fromWalletId,
          relatedTransactionId: outTransaction.id,
        },
      });

      // Atualizar transação de saída com o ID da transação relacionada
      await prisma.walletTransaction.update({
        where: { id: outTransaction.id },
        data: {
          relatedTransactionId: inTransaction.id,
        },
      });

      // Atualizar saldo da carteira de origem
      const updatedFromWallet = await prisma.wallet.update({
        where: { id: fromWalletId },
        data: {
          balance: {
            decrement: amount,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              displayName: true,
            },
          },
        },
      });

      // Atualizar saldo da carteira de destino
      const updatedToWallet = await prisma.wallet.update({
        where: { id: toWalletId },
        data: {
          balance: {
            increment: amount,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              displayName: true,
            },
          },
        },
      });

      return {
        fromWallet: updatedFromWallet,
        toWallet: updatedToWallet,
        outTransaction,
        inTransaction,
      };
    });
  }

  async getTransactions(walletId: string, query: { skip?: number; take?: number; type?: string }) {
    const { skip = 0, take = 10, type } = query;

    // Verificar se a carteira existe
    await this.findOne(walletId);

    const where: any = { walletId };

    if (type) {
      where.type = type;
    }

    const [transactions, total] = await Promise.all([
      this.prisma.walletTransaction.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.walletTransaction.count({ where }),
    ]);

    return {
      data: transactions,
      meta: {
        total,
        skip: Number(skip),
        take: Number(take),
      },
    };
  }
}