import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AlbumsService } from './albums.service';
import { FilesService } from '../files/files.service';
import {
  CreateAlbumDto,
  UpdateAlbumDto,
  AddTracksToAlbumDto,
} from './dto/album.dto';

@Controller('albums')
export class AlbumsController {
  constructor(
    private readonly albumsService: AlbumsService,
    private readonly filesService: FilesService,
  ) {}

  /**
   * Создать альбом (с треками и обложкой)
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'cover', maxCount: 1 },
        { name: 'tracks', maxCount: 50 },
      ],
      { storage: memoryStorage() },
    ),
  )
  async createAlbum(
    @CurrentUser() user: User,
    @Body() dto: CreateAlbumDto,
    @UploadedFiles()
    files: { cover?: Express.Multer.File[]; tracks?: Express.Multer.File[] },
  ) {
    const coverFile = files.cover?.[0];
    const trackFiles = files.tracks || [];

    if (trackFiles.length === 0) {
      throw new BadRequestException('Добавьте хотя бы один трек');
    }

    return this.albumsService.createAlbumWithTracks(
      user.id,
      dto,
      coverFile,
      trackFiles,
    );
  }

  /**
   * Получить список альбомов с пагинацией
   */
  @Get()
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('artistId') artistId?: string,
  ) {
    return this.albumsService.findAll({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      artistId,
    });
  }

  /**
   * Получить альбом по ID с треками
   */
  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.albumsService.findOne(id);
  }

  /**
   * Обновить альбом
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async updateAlbum(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAlbumDto,
    @CurrentUser() user: User,
  ) {
    return this.albumsService.updateAlbum(id, user.id, dto);
  }

  /**
   * Добавить треки в альбом
   */
  @Post(':id/tracks')
  @UseGuards(JwtAuthGuard)
  async addTracks(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddTracksToAlbumDto,
    @CurrentUser() user: User,
  ) {
    await this.albumsService.addTracks(id, user.id, dto.trackIds);
    return { message: 'Треки добавлены в альбом' };
  }

  /**
   * Обновить порядок треков в альбоме
   */
  @Put(':id/tracks/order')
  @UseGuards(JwtAuthGuard)
  async updateTracksOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: { trackIds: string[] },
    @CurrentUser() user: User,
  ) {
    await this.albumsService.updateTracksOrder(id, user.id, dto.trackIds);
    return { message: 'Порядок треков обновлён' };
  }

  /**
   * Удалить альбом
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  async deleteAlbum(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    await this.albumsService.deleteAlbum(id, user.id, user.role === 'ADMIN');
    return { message: 'Альбом успешно удалён' };
  }
}
