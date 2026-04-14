import { Global, Module } from '@nestjs/common';
import { SolanaVerificationService } from './solana-verification.service';

@Global()
@Module({
  providers: [SolanaVerificationService],
  exports: [SolanaVerificationService],
})
export class SolanaVerificationModule {}
