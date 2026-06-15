import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PayoutsService } from './payouts.service';
import { ConfirmPayoutDto, InitiatePayoutDto } from './dto/payouts.dto';

@Controller('admin/payouts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class PayoutsController {
  constructor(private readonly payoutsService: PayoutsService) {}

  @Get('eligible')
  async getEligible(
    @Query('minBalance', new DefaultValuePipe(10), ParseIntPipe)
    minBalance: number,
  ) {
    return this.payoutsService.getEligibleUsers(minBalance);
  }

  @Post('initiate')
  async initiate(
    @CurrentUser() user: User,
    @Body() dto: InitiatePayoutDto,
  ) {
    return this.payoutsService.initiate(user.id, dto.userIds);
  }

  @Post('confirm')
  async confirm(@CurrentUser() user: User, @Body() dto: ConfirmPayoutDto) {
    return this.payoutsService.confirm(
      user.id,
      dto.txSignature,
      dto.payoutRequestId,
    );
  }
}
