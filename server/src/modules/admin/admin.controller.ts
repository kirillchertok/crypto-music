import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AdminService } from './admin.service';
import {
  AdminUsersQueryDto,
  AdminTracksQueryDto,
  AdminLogsQueryDto,
  BanUserDto,
  DeleteTrackDto,
  AddAdminDto,
  ConfirmAdminDto,
} from './dto/admin-query.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  /**
   * Получить пользователей с фильтрацией
   */
  @Get('users')
  async getUsers(@Query() query: AdminUsersQueryDto) {
    return this.adminService.getUsers(query);
  }

  /**
   * Забанить пользователя
   */
  @Post('users/:id/ban')
  @HttpCode(HttpStatus.OK)
  async banUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: BanUserDto,
  ) {
    return this.adminService.banUser(id, dto.reason);
  }

  /**
   * Разбанить пользователя
   */
  @Post('users/:id/unban')
  @HttpCode(HttpStatus.OK)
  async unbanUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.unbanUser(id);
  }

  /**
   * Получить общую статистику
   */
  @Get('stats/overview')
  async getOverviewStats() {
    return this.adminService.getOverviewStats();
  }

  /**
   * Получить артистов
   */
  @Get('artists')
  async getArtists(@Query() query: AdminUsersQueryDto) {
    return this.adminService.getArtists(query);
  }

  /**
   * Получить треки с фильтрацией
   */
  @Get('tracks')
  async getTracks(@Query() query: AdminTracksQueryDto) {
    return this.adminService.getTracks(query);
  }

  /**
   * Удалить трек (hard delete)
   */
  @Delete('tracks/:id')
  @HttpCode(HttpStatus.OK)
  async deleteTrack(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DeleteTrackDto,
  ) {
    await this.adminService.deleteTrack(id, dto.reason);
    return { message: 'Трек успешно удалён', reason: dto.reason };
  }

  /**
   * Очистить orphaned файлы
   */
  @Post('files/cleanup')
  @HttpCode(HttpStatus.OK)
  async cleanupOrphaned() {
    const result = await this.adminService.cleanupOrphaned();
    return {
      message: `Удалено ${result.count} orphaned файлов`,
      count: result.count,
      files: result.files,
    };
  }

  /**
   * Получить логи аудита с фильтрацией
   */
  @Get('logs')
  async getLogs(@Query() query: AdminLogsQueryDto) {
    return this.adminService.getLogs(query);
  }

  /**
   * Получить список администраторов
   */
  @Get('admins')
  async getAdmins() {
    return this.adminService.getAdmins();
  }

  /**
   * Подготовить пользователя для добавления администратором
   */
  @Post('admins/add')
  @HttpCode(HttpStatus.OK)
  async addAdmin(@Body() dto: AddAdminDto) {
    return this.adminService.prepareAdminAddition(dto.userId);
  }

  /**
   * Подтвердить добавление администратора после транзакции
   */
  @Post('admins/confirm')
  @HttpCode(HttpStatus.OK)
  async confirmAdmin(
    @CurrentUser() user: User,
    @Body() dto: ConfirmAdminDto,
  ) {
    return this.adminService.confirmAdminAddition(
      user.id,
      dto.walletAddress,
      dto.txSignature,
    );
  }
}
