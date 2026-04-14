import { Module } from '@nestjs/common';
import { SystemSettingsService } from './system-settings.service';
import {
  AdminSettingsController,
  SubscriptionsPublicController,
} from './system-settings.controller';

@Module({
  controllers: [AdminSettingsController, SubscriptionsPublicController],
  providers: [SystemSettingsService],
  exports: [SystemSettingsService],
})
export class SystemSettingsModule {}
