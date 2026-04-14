import {
  IsEmail,
  IsString,
  IsOptional,
  IsPhoneNumber,
  MinLength,
  MaxLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Неверный формат email' })
  @IsOptional()
  email?: string;

  @IsPhoneNumber('BY', { message: 'Неверный формат телефона' })
  @IsOptional()
  phone?: string;

  @IsString()
  @MinLength(3, {
    message: 'Имя пользователя должно содержать минимум 3 символа',
  })
  @MaxLength(30, {
    message: 'Имя пользователя не должно превышать 30 символов',
  })
  username: string;

  @IsString()
  @MinLength(6, { message: 'Пароль должен содержать минимум 6 символов' })
  password: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  firstName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  lastName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  location?: string;
}
