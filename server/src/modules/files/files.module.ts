import { Module } from '@nestjs/common';
import { LocalFileStorageService } from './local-file-storage.service';
import { FilesService } from './files.service';
import { FilesController } from './files.controller';
import { MediaProcessorService } from './media-processor.service';

@Module({
  controllers: [FilesController],
  providers: [
    {
      provide: 'IFileStorage',
      useClass: LocalFileStorageService,
    },
    FilesService,
    LocalFileStorageService,
    MediaProcessorService,
  ],
  exports: ['IFileStorage', FilesService, MediaProcessorService],
})
export class FilesModule {}
