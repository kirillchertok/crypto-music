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
  UseInterceptors,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  BadRequestException,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Request } from 'express';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { TracksService } from './tracks.service';
import { CreateTrackDto, UpdateTrackDto } from './dto/track.dto';

const ACCEPTED_AUDIO_TYPES = ['audio/mpeg'];
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const multerOptions = {
  storage: memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB
  },
  fileFilter: (
    _req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (
      file.fieldname === 'track' &&
      ACCEPTED_AUDIO_TYPES.includes(file.mimetype)
    ) {
      cb(null, true);
    } else if (
      file.fieldname === 'cover' &&
      ACCEPTED_IMAGE_TYPES.includes(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Неверный формат файла'), false);
    }
  },
};

@Controller('tracks')
export class TracksController {
  constructor(private readonly tracksService: TracksService) {}

  /**
   * Создать трек с загрузкой MP3 и обложки
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'track', maxCount: 1 },
        { name: 'cover', maxCount: 1 },
      ],
      multerOptions,
    ),
  )
  @HttpCode(HttpStatus.CREATED)
  async createTrack(
    @Body() dto: CreateTrackDto,
    @CurrentUser() user: User,
    @UploadedFiles()
    files: { track?: Express.Multer.File[]; cover?: Express.Multer.File[] },
  ) {
    const trackFile = files.track?.[0];
    const coverFile = files.cover?.[0];

    if (!trackFile) {
      throw new BadRequestException('Аудиофайл обязателен');
    }

    if (!coverFile) {
      throw new BadRequestException('Обложка обязательна');
    }

    return this.tracksService.createTrack(user.id, dto, trackFile, coverFile);
  }

  /**
   * Получить список треков с пагинацией
   */
  @Get()
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('genre') genre?: string,
    @Query('artistId') artistId?: string,
  ) {
    return this.tracksService.findAll({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      genre,
      artistId,
    });
  }

  /**
   * Получить трек по ID
   */
  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tracksService.findOne(id);
  }

  /**
   * Обновить трек (только владелец)
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'track', maxCount: 1 },
        { name: 'cover', maxCount: 1 },
      ],
      multerOptions,
    ),
  )
  async updateTrack(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrackDto,
    @CurrentUser() user: User,
    @UploadedFiles()
    files: { track?: Express.Multer.File[]; cover?: Express.Multer.File[] },
  ) {
    return this.tracksService.update(
      id,
      user.id,
      dto,
      files.track?.[0],
      files.cover?.[0],
    );
  }

  /**
   * Удалить трек (только админ)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  async deleteTrack(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    await this.tracksService.delete(id, user.role === 'ADMIN', user.id);
    return { message: 'Трек успешно удалён' };
  }
}
