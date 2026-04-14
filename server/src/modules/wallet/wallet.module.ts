import { Module } from '@nestjs/common';
import {
  WalletController,
  SubscriptionVerifyController,
} from './wallet.controller';
import { SystemSettingsModule } from '../system-settings/system-settings.module';

@Module({
  imports: [SystemSettingsModule],
  controllers: [WalletController, SubscriptionVerifyController],
})
export class WalletModule {}
