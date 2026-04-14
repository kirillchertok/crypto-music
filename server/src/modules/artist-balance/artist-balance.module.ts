import { Module } from '@nestjs/common';
import { ArtistBalanceService } from './artist-balance.service';
import {
  ArtistBalanceController,
  AdminArtistBalanceController,
} from './artist-balance.controller';

@Module({
  controllers: [ArtistBalanceController, AdminArtistBalanceController],
  providers: [ArtistBalanceService],
  exports: [ArtistBalanceService],
})
export class ArtistBalanceModule {}
