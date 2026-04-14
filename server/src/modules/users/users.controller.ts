import {
  Controller,
  Put,
  Post,
  Patch,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
  ConflictException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { FilesService } from '../files/files.service';
import { BecomeArtistDto } from './dto/become-artist.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

const avatarUploadOptions = {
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

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly filesService: FilesService,
  ) {}

  /**
   * Обновить профиль пользователя
   */
  @Patch('profile')
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @CurrentUser() user: User,
    @Body() dto: UpdateProfileDto,
  ) {
    const updated = await this.usersService.updateProfile(user.id, {
      username: dto.username,
      firstName: dto.firstName,
      lastName: dto.lastName,
      location: dto.location,
      phone: dto.phone,
    });

    return {
      message: 'Профиль успешно обновлён',
      user: {
        id: updated.id,
        email: updated.email,
        username: updated.username,
        firstName: updated.firstName,
        lastName: updated.lastName,
        location: updated.location,
        phone: updated.phone,
        role: updated.role,
        isArtist: updated.isArtist,
        avatarPath: updated.avatarPath?.replace(/\\/g, '/') ?? null,
      },
    };
  }

  /**
   * Загрузить/обновить аватар пользователя
   */
  @Put('avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('avatar', avatarUploadOptions))
  async uploadAvatar(
    @CurrentUser() user: User,
    @UploadedFile() avatarFile?: Express.Multer.File,
  ) {
    if (!avatarFile) {
      return { message: 'Файл не предоставлен' };
    }

    // Удаляем старый аватар если есть
    const existingUser = await this.usersService.findById(user.id);
    if (existingUser?.avatarPath) {
      await this.filesService.deleteFile(existingUser.avatarPath);
    }

    const avatarPath = await this.filesService.saveAvatar(avatarFile);

    const updated = await this.usersService.updateAvatar(user.id, avatarPath);

    return {
      message: 'Аватар успешно обновлён',
      avatarPath: updated.avatarPath?.replace(/\\/g, '/') ?? null,
    };
  }

  /**
   * Стать исполнителем
   */
  @Post('become-artist')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('avatar', avatarUploadOptions))
  async becomeArtist(
    @CurrentUser() user: User,
    @Body() dto: BecomeArtistDto,
    @UploadedFile() avatarFile?: Express.Multer.File,
  ) {
    if (user.isArtist) {
      throw new ConflictException('Вы уже являетесь исполнителем');
    }

    if (!avatarFile) {
      throw new ConflictException('Аватар обязателен для исполнителя');
    }

    // Сохраняем аватар
    const avatarPath = await this.filesService.saveAvatar(avatarFile);

    // Обновляем пользователя и создаём профиль артиста
    const result = await this.usersService.becomeArtist(user.id, {
      artistName: dto.artistName,
      bio: dto.bio,
      genres: dto.genres,
      avatarPath,
    });

    return {
      message: 'Поздравляем! Теперь вы исполнитель.',
      artistProfile: {
        ...result.artistProfile,
        avatarPath: result.user.avatarPath?.replace(/\\/g, '/') ?? null,
      },
    };
  }
}
