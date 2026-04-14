import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../database/prisma.service';
import { SolanaVerificationService } from '../../common/services/solana-verification.service';
import { SystemSettingsService } from '../system-settings/system-settings.service';

export class LinkWalletDto {
  walletAddress: string;
  signature: string;
  message: string;
}

export class VerifySubscriptionDto {
  signature: string;
  walletAddress: string;
}

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly solanaVerification: SolanaVerificationService,
  ) {}

  /**
   * Привязать кошелёк к аккаунту
   */
  @Post('link')
  @HttpCode(HttpStatus.OK)
  async linkWallet(@CurrentUser() user: User, @Body() dto: LinkWalletDto) {
    // Верифицируем подпись
    this.solanaVerification.verifyMessageSignature(
      dto.message,
      dto.signature,
      dto.walletAddress,
    );

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        walletAddress: dto.walletAddress,
      },
    });

    return {
      message: 'Кошелёк успешно привязан',
      walletAddress: dto.walletAddress,
    };
  }

  /**
   * Отвязать кошелёк
   */
  @Post('unlink')
  @HttpCode(HttpStatus.OK)
  async unlinkWallet(@CurrentUser() user: User) {
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        walletAddress: null,
      },
    });

    return { message: 'Кошелёк отвязан' };
  }
}

@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionVerifyController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly solanaVerification: SolanaVerificationService,
    private readonly systemSettingsService: SystemSettingsService,
  ) {}

  /**
   * Верифицировать транзакцию и активировать подписку
   */
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyTransaction(
    @CurrentUser() user: User,
    @Body() dto: VerifySubscriptionDto,
  ) {
    // Получаем курс
    const rate = await this.systemSettingsService.getSolRate();
    const amountSol = 10 / rate;

    // Верифицируем транзакцию
    await this.solanaVerification.verifySubscriptionTransaction(dto.signature);

    // Создаём/обновляем подписку
    const now = new Date();
    const subscription = await this.prisma.subscription.upsert({
      where: { userId: user.id },
      update: {
        status: 'ACTIVE',
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        txSignature: dto.signature,
        amountSol,
        fixedSolRate: rate,
      },
      create: {
        userId: user.id,
        status: 'ACTIVE',
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        txSignature: dto.signature,
        amountSol,
        fixedSolRate: rate,
      },
    });

    return {
      message: 'Подписка успешно оформлена',
      subscription: {
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd,
      },
    };
  }
}
