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
import { UserRateLimitGuard } from '../../common/guards/user-rate-limit.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ListeningsService } from './listenings.service';
import {
  StartListeningDto,
  HeartbeatDto,
  EndListeningDto,
} from './dto/listening.dto';

@Controller('listenings')
@UseGuards(JwtAuthGuard)
export class ListeningsController {
  constructor(private readonly listeningsService: ListeningsService) {}

  /**
   * Начать прослушивание
   */
  @Post('start')
  @UseGuards(UserRateLimitGuard)
  @HttpCode(HttpStatus.CREATED)
  async startListening(
    @CurrentUser() user: User,
    @Body() dto: StartListeningDto,
  ) {
    return this.listeningsService.startListening(user.id, dto.trackId);
  }

  /**
   * Отправить heartbeat
   */
  @Post('heartbeat')
  @HttpCode(HttpStatus.OK)
  async heartbeat(@CurrentUser() user: User, @Body() dto: HeartbeatDto) {
    return this.listeningsService.heartbeat(user.id, dto.listeningId);
  }

  /**
   * Завершить прослушивание
   */
  @Post('end')
  @HttpCode(HttpStatus.OK)
  async endListening(@CurrentUser() user: User, @Body() dto: EndListeningDto) {
    return this.listeningsService.endListening(user.id, dto.listeningId);
  }
}
