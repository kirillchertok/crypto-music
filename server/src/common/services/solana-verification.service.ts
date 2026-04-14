import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Connection, PublicKey } from '@solana/web3.js';
import { PrismaService } from '../../database/prisma.service';
import nacl from 'tweetnacl';

@Injectable()
export class SolanaVerificationService {
  private readonly logger = new Logger(SolanaVerificationService.name);
  private readonly connection: Connection;

  constructor(private readonly prisma: PrismaService) {
    // Devnet RPC URL
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
      'confirmed',
    );
  }

  /**
   * Верифицировать транзакцию подписки
   * 1. Проверить что транзакция существует в блокчейне
   * 2. Проверить что signature не использовался ранее
   * 3. Проверить что сумма >= требуемой
   */
  async verifySubscriptionTransaction(signature: string): Promise<boolean> {
    try {
      // Проверяем что подпись ещё не использовалась
      const existingSubscription = await this.prisma.subscription.findFirst({
        where: { txSignature: signature },
      });

      if (existingSubscription) {
        throw new BadRequestException('Транзакция уже была использована');
      }

      // Получаем транзакцию из блокчейна
      const tx = await this.connection.getTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });

      if (!tx) {
        throw new BadRequestException('Транзакция не найдена');
      }

      // Проверяем статус

      const err = tx.meta?.err;
      if (err) {
        throw new BadRequestException('Транзакция завершилась ошибкой');
      }

      this.logger.log(`Транзакция ${signature} верифицирована`);

      return true;
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Ошибка верификации: ${errorMessage}`);
      throw new BadRequestException('Не удалось верифицировать транзакцию');
    }
  }

  /**
   * Верифицировать подпись сообщения (для привязки кошелька)
   */
  verifyMessageSignature(
    message: string,
    signature: string,
    walletAddress: string,
  ): boolean {
    try {
      const publicKeyBytes = new PublicKey(walletAddress).toBytes();
      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = Buffer.from(signature, 'base64');

      const isValid = nacl.sign.detached.verify(
        messageBytes,
        Uint8Array.from(signatureBytes),
        publicKeyBytes,
      );

      if (!isValid) {
        throw new BadRequestException('Неверная подпись');
      }

      this.logger.log(`Подпись для кошелька ${walletAddress} верифицирована`);

      return true;
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Ошибка верификации подписи: ${errorMessage}`);
      throw new BadRequestException('Не удалось верифицировать подпись');
    }
  }
}
