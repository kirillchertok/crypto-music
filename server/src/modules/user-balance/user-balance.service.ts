import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class UserBalanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyBalance(userId: string) {
    const balance = await this.prisma.userBalance.findUnique({
      where: { userId },
    });

    return (
      balance ?? {
        userId,
        totalEarned: 0,
        totalPaid: 0,
        availableBalance: 0,
      }
    );
  }

  async incrementBalance(userId: string, amount: number = 1) {
    return this.prisma.userBalance.upsert({
      where: { userId },
      create: {
        userId,
        totalEarned: amount,
        availableBalance: amount,
      },
      update: {
        totalEarned: { increment: amount },
        availableBalance: { increment: amount },
      },
    });
  }
}
