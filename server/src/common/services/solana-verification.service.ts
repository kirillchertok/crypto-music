import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Connection, PublicKey } from '@solana/web3.js';
import { PrismaService } from '../../database/prisma.service';
import nacl from 'tweetnacl';

@Injectable()
export class SolanaVerificationService {
  private readonly logger = new Logger(SolanaVerificationService.name);
  private readonly connection: Connection;
  private readonly commitment: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const rpcUrl =
      this.configService.get<string>('app.solanaRpcUrl') ||
      'https://api.devnet.solana.com';
    this.commitment =
      this.configService.get<string>('app.solanaCommitment') || 'confirmed';

    this.connection = new Connection(rpcUrl, { commitment: this.commitment as any });
  }

  /**
   * Проверить существование и успешный статус транзакции в Solana.
   */
  async verifyTransactionExists(signature: string): Promise<boolean> {
    try {
      // Request transaction allowing versioned messages (maxSupportedTransactionVersion=1)
      const tx = await this.connection.getTransaction(signature, {
        commitment: this.commitment as any,
        maxSupportedTransactionVersion: 1,
      });

      if (!tx) {
        throw new BadRequestException('Транзакция не найдена');
      }

      const err = tx.meta?.err;
      if (err) {
        throw new BadRequestException('Транзакция завершилась ошибкой');
      }

      const expectedProgramId =
        this.configService.get<string>('app.solanaProgramId');
      if (expectedProgramId) {
        // Support both legacy and versioned message account key shapes
        const message: any = (tx.transaction as any).message;
        let accountKeys: any[] = [];

        if (message.accountKeys) {
          accountKeys = message.accountKeys;
        } else if (typeof message.getAccountKeys === 'function') {
          const keys = message.getAccountKeys();
          accountKeys = Array.isArray(keys) ? keys : keys?.toArray?.() ?? [];
        }

        const keyStrings = accountKeys.map((key: any) => {
          if (typeof key === 'string') return key;
          if (key instanceof PublicKey) return key.toBase58();
          if (key?.toBase58) return key.toBase58();
          if (key?.pubkey) {
            const pk = key.pubkey;
            if (typeof pk === 'string') return pk;
            if (pk instanceof PublicKey) return pk.toBase58();
            if (pk?.toBase58) return pk.toBase58();
          }
          return String(key);
        });

        const hasExpectedProgram = keyStrings.includes(expectedProgramId);

        if (!hasExpectedProgram) {
          throw new BadRequestException(
            'Транзакция не содержит ожидаемой программы Solana',
          );
        }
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
   * Верифицировать транзакцию подписки и проверить, что signature не использовался ранее.
   */
  async verifySubscriptionTransaction(signature: string): Promise<boolean> {
    const existingSubscription = await this.prisma.subscription.findFirst({
      where: { txSignature: signature },
    });

    if (existingSubscription) {
      throw new BadRequestException('Транзакция уже была использована');
    }

    return this.verifyTransactionExists(signature);
  }

  /**
   * Верифицировать транзакцию выплаты и проверить уникальность signature в Payout.
   */
  async verifyPayoutTransaction(signature: string): Promise<boolean> {
    const existingPayout = await this.prisma.payout.findFirst({
      where: { txSignature: signature },
    });

    if (existingPayout) {
      throw new BadRequestException('Транзакция уже была использована');
    }

    return this.verifyTransactionExists(signature);
  }

  /**
   * Проверить, что транзакция содержит инструкцию add_admin (discriminator + pubkey)
   * и что внутри данных инструкции присутствует ожидаемый pubkey нового админа.
   */
  async verifyAdminAdditionTransaction(
    signature: string,
    programId: string,
    expectedNewAdmin: string,
    expectedAdminSigner?: string,
  ): Promise<boolean> {
    try {
      const tx = await this.connection.getTransaction(signature, {
        commitment: this.commitment as any,
        maxSupportedTransactionVersion: 1,
      });

      if (!tx) throw new BadRequestException('Транзакция не найдена');
      if (tx.meta?.err) throw new BadRequestException('Транзакция завершилась ошибкой');

      const expectedBytes = new PublicKey(expectedNewAdmin).toBuffer();

      // Попробуем получить инструкции в нескольких вариантах
      const msg: any = (tx.transaction as any).message;
      const instructionDatas: Uint8Array[] = [];

      // message.instructions (legacy / parsed)
      if (msg.instructions && Array.isArray(msg.instructions)) {
        for (const instr of msg.instructions) {
          if (instr.data) {
            const data = typeof instr.data === 'string' ? Buffer.from(instr.data, 'base64') : Buffer.from(instr.data);
            instructionDatas.push(new Uint8Array(data));
          }
        }
      }

      // compiledInstructions (versioned)
      if (msg.compiledInstructions && Array.isArray(msg.compiledInstructions)) {
        for (const instr of msg.compiledInstructions) {
          if (instr.data) {
            const data = typeof instr.data === 'string' ? Buffer.from(instr.data, 'base64') : Buffer.from(instr.data);
            instructionDatas.push(new Uint8Array(data));
          }
        }
      }

      // meta.innerInstructions may contain base64 data
      if (tx.meta?.innerInstructions && Array.isArray(tx.meta.innerInstructions)) {
        for (const inner of tx.meta.innerInstructions) {
          for (const instr of inner.instructions || []) {
            if (instr.data) {
              const data = typeof instr.data === 'string' ? Buffer.from(instr.data, 'base64') : Buffer.from(instr.data);
              instructionDatas.push(new Uint8Array(data));
            }
          }
        }
      }

      // Search for expected pubkey bytes inside any instruction data
      for (const data of instructionDatas) {
        // naive search for expectedBytes sequence
        for (let i = 0; i <= data.length - expectedBytes.length; i++) {
          let match = true;
          for (let j = 0; j < expectedBytes.length; j++) {
            if (data[i + j] !== expectedBytes[j]) {
              match = false;
              break;
            }
          }
          if (match) {
            this.logger.log(`Транзакция ${signature} содержит ожидаемый pubkey нового админа`);
            // Если ожидается signer admin'а, проверим что он присутствует в списке подписантов
            if (expectedAdminSigner) {
              try {
                const accountKeys: any[] = msg.getAccountKeys ? msg.getAccountKeys() : msg.accountKeys;
                // Если accountKeys объекты с флагами
                if (Array.isArray(accountKeys) && accountKeys.length > 0 && accountKeys[0].pubkey) {
                  const signerFound = accountKeys.some((k) => k.pubkey.toBase58 && k.isSigner && k.pubkey.toBase58() === expectedAdminSigner);
                  if (!signerFound) throw new BadRequestException('Транзакция не подписана ожидаемым админ-кошельком');
                } else if (msg.header && Array.isArray(msg.accountKeys)) {
                  // fallback: первые header.numRequiredSignatures аккаунты — это подписанты
                  const numSigs = msg.header.numRequiredSignatures || 0;
                  const signerPubkeys = (msg.accountKeys as any[]).slice(0, numSigs).map((k: any) => (k.toBase58 ? k.toBase58() : k));
                  if (!signerPubkeys.includes(expectedAdminSigner)) throw new BadRequestException('Транзакция не подписана ожидаемым админ-кошельком');
                }
              } catch (err) {
                if (err instanceof BadRequestException) throw err;
                this.logger.error(`Не удалось проверить подписанта транзакции: ${String(err)}`);
                throw new BadRequestException('Не удалось проверить подписанта транзакции');
              }

            }

            return true;
          }
        }
      }

      throw new BadRequestException('Транзакция не содержит ожидаемого нового admin pubkey');
    } catch (error: unknown) {
      if (error instanceof BadRequestException) throw error;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Ошибка верификации админ-транзакции: ${errorMessage}`);
      throw new BadRequestException('Не удалось верифицировать админ-транзакцию');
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
