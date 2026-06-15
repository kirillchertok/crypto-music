import { Controller, Get, UseGuards } from '@nestjs/common';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserBalanceService } from './user-balance.service';

@Controller('user-balance')
@UseGuards(JwtAuthGuard)
export class UserBalanceController {
  constructor(private readonly userBalanceService: UserBalanceService) {}

  @Get('my')
  async getMyBalance(@CurrentUser() user: User) {
    return this.userBalanceService.getMyBalance(user.id);
  }
}
