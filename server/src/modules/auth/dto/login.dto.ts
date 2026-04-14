import { IsString, MinLength, ValidateBy } from 'class-validator';

function isEmail(value: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value);
}

function isPhone(value: string): boolean {
  const phoneRegex = /^\+?[0-9\s\-()]{7,15}$/;
  return phoneRegex.test(value);
}

export class LoginDto {
  @ValidateBy(
    {
      name: 'isEmailOrPhone',
      validator: {
        validate: (value: unknown): boolean => {
          if (typeof value !== 'string') return false;
          return isEmail(value) || isPhone(value);
        },
        defaultMessage: () => 'Введите email или телефон',
      },
    },
    { each: false },
  )
  @IsString()
  identifier: string;

  @IsString()
  @MinLength(6, { message: 'Пароль должен содержать минимум 6 символов' })
  password: string;
}
