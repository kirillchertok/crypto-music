import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { FilesModule } from '../files/files.module';
import { EmailService } from '../../common/services/email.service';
import { SolanaVerificationModule } from '../../common/services/solana-verification.module';

@Module({
  imports: [FilesModule, SolanaVerificationModule],
  controllers: [AdminController],
  providers: [AdminService, EmailService],
  exports: [AdminService],
})
export class AdminModule {}
