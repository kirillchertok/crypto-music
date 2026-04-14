import { Module } from '@nestjs/common';
import { ListeningsService } from './listenings.service';
import { ListeningsController } from './listenings.controller';

@Module({
  controllers: [ListeningsController],
  providers: [ListeningsService],
  exports: [ListeningsService],
})
export class ListeningsModule {}
