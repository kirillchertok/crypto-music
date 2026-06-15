import { Module } from '@nestjs/common';
import { ListeningsService } from './listenings.service';
import { ListeningsController } from './listenings.controller';
import { UserBalanceModule } from '../user-balance/user-balance.module';

@Module({
  imports: [UserBalanceModule],
  controllers: [ListeningsController],
  providers: [ListeningsService],
  exports: [ListeningsService],
})
export class ListeningsModule {}
