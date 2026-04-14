import { IsString, IsNotEmpty, IsOptional, IsIn } from 'class-validator';

export type SearchType = 'all' | 'tracks' | 'artists' | 'playlists' | 'albums';

export class SearchQueryDto {
  @IsString()
  @IsNotEmpty({ message: 'Поисковый запрос обязателен' })
  q: string;

  @IsString()
  @IsOptional()
  @IsIn(['all', 'tracks', 'artists', 'playlists', 'albums'], {
    message: 'Тип поиска должен быть: all, tracks, artists, playlists, albums',
  })
  type?: SearchType;

  @IsOptional()
  limit?: number;
}
