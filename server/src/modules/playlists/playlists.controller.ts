import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PlaylistsService } from './playlists.service';
import {
  CreatePlaylistDto,
  UpdatePlaylistDto,
  AddTrackDto,
} from './dto/playlist.dto';

const coverUploadOptions = {
  storage: memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (
    _req: unknown,
    file: Express.Multer.File,
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Файл должен быть изображением'), false);
    }
  },
};

@Controller('playlists')
@UseGuards(JwtAuthGuard)
export class PlaylistsController {
  constructor(private readonly playlistsService: PlaylistsService) {}

  /**
   * Создать плейлист (с опциональной обложкой)
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('cover', coverUploadOptions))
  async createPlaylist(
    @CurrentUser() user: User,
    @Body() dto: CreatePlaylistDto,
    @UploadedFile() coverFile?: Express.Multer.File,
  ) {
    return this.playlistsService.createPlaylist(user.id, dto, coverFile);
  }

  /**
   * Получить мои плейлисты
   */
  @Get()
  async getMyPlaylists(@CurrentUser() user: User) {
    return this.playlistsService.findMyPlaylists(user.id);
  }

  /**
   * Получить плейлист по ID с треками
   */
  @Get(':id')
  async getPlaylist(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    return this.playlistsService.findOne(id, user.id);
  }

  /**
   * Обновить плейлист (с опциональной обложкой)
   */
  @Put(':id')
  @UseInterceptors(FileInterceptor('cover', coverUploadOptions))
  async updatePlaylist(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlaylistDto,
    @CurrentUser() user: User,
    @UploadedFile() coverFile?: Express.Multer.File,
  ) {
    return this.playlistsService.updatePlaylist(id, user.id, dto, coverFile);
  }

  /**
   * Удалить плейлист
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deletePlaylist(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    await this.playlistsService.deletePlaylist(id, user.id);
    return { message: 'Плейлист успешно удалён' };
  }

  /**
   * Добавить трек в плейлист
   */
  @Post(':id/tracks')
  @HttpCode(HttpStatus.CREATED)
  async addTrack(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddTrackDto,
    @CurrentUser() user: User,
  ) {
    await this.playlistsService.addTrack(id, user.id, dto.trackId);
    return { message: 'Трек добавлен в плейлист' };
  }

  /**
   * Удалить трек из плейлиста
   */
  @Delete(':id/tracks/:trackId')
  @HttpCode(HttpStatus.OK)
  async removeTrack(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('trackId', ParseUUIDPipe) trackId: string,
    @CurrentUser() user: User,
  ) {
    await this.playlistsService.removeTrack(id, user.id, trackId);
    return { message: 'Трек удалён из плейлиста' };
  }

  /**
   * Добавить/удалить плейлист из избранного
   */
  @Post(':id/favorite')
  @HttpCode(HttpStatus.OK)
  async toggleFavorite(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    return this.playlistsService.toggleFavorite(user.id, id);
  }

  /**
   * Проверить, добавлен ли плейлист в избранное
   */
  @Get(':id/is-favorite')
  async isFavorite(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    const isFavorited = await this.playlistsService.isFavorite(user.id, id);
    return { isFavorited };
  }
}
