import {
  IsString,
  IsArray,
  IsNotEmpty,
  MaxLength,
  ArrayMinSize,
  ArrayMaxSize,
} from 'class-validator';

export class BecomeArtistDto {
  @IsString()
  @IsNotEmpty({ message: 'Творческий псевдоним обязателен' })
  @MaxLength(50)
  artistName: string;

  @IsString()
  @IsNotEmpty({ message: 'Биография обязательна' })
  @MaxLength(1000)
  bio: string;

  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1, { message: 'Выберите хотя бы один жанр' })
  @ArrayMaxSize(4, { message: 'Максимум 4 жанра' })
  genres: string[];
}
