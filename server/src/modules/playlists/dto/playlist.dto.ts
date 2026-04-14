import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsBoolean,
  IsOptional,
  IsUUID,
} from 'class-validator';

export class CreatePlaylistDto {
  @IsString()
  @IsNotEmpty({ message: 'Название плейлиста обязательно' })
  @MaxLength(100, { message: 'Название не должно превышать 100 символов' })
  title: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;
}

export class UpdatePlaylistDto {
  @IsString()
  @IsOptional()
  @MaxLength(100, { message: 'Название не должно превышать 100 символов' })
  title?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;
}

export class AddTrackDto {
  @IsUUID()
  trackId: string;
}
