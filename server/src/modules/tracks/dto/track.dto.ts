import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  MaxLength,
  IsArray,
} from 'class-validator';

export class CreateTrackDto {
  @IsString()
  @IsNotEmpty({ message: 'Название трека обязательно' })
  @MaxLength(100, { message: 'Название не должно превышать 100 символов' })
  title: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  genres?: string[];

  @IsUUID()
  @IsOptional()
  albumId?: string;

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  coArtistIds?: string[];
}

export class UpdateTrackDto {
  @IsString()
  @IsOptional()
  @MaxLength(100, { message: 'Название не должно превышать 100 символов' })
  title?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50, { message: 'Жанр не должен превышать 50 символов' })
  genre?: string;

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  genreIds?: string[];

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  coArtistIds?: string[];
}
