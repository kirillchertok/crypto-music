import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  MaxLength,
  IsArray,
} from 'class-validator';

export class CreateAlbumDto {
  @IsString()
  @IsNotEmpty({ message: 'Название альбома обязательно' })
  @MaxLength(100)
  title: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  genres?: string[];

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  coArtistIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  trackTitles?: string[];

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  trackCoArtistIds?: string[];
}

export class UpdateAlbumDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  title?: string;

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  genreIds?: string[];

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  coArtistIds?: string[];
}

export class AddTracksToAlbumDto {
  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty({ each: true })
  trackIds: string[];
}
