import {
  Controller,
  Post,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FilesService } from './files.service';

@Controller('admin/files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('cleanup')
  @HttpCode(HttpStatus.OK)
  @UseGuards() // TODO: добавить RolesGuard для ADMIN
  async cleanupOrphaned() {
    const result = await this.filesService.cleanupOrphaned();

    return {
      message: `Удалено ${result.count} orphaned файлов`,
      count: result.count,
      files: result.files,
    };
  }
}
