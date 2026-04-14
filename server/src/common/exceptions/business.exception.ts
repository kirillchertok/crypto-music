import { HttpException, HttpStatus } from '@nestjs/common';

export class BusinessException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    super({ errorCode, message, statusCode: status }, status);
  }
}

export class SubscriptionExpiredException extends BusinessException {
  constructor() {
    super(
      'SUBSCRIPTION_EXPIRED',
      'Ваша подписка истекла',
      HttpStatus.FORBIDDEN,
    );
  }
}

export class WalletNotLinkedException extends BusinessException {
  constructor() {
    super(
      'WALLET_NOT_LINKED',
      'Пожалуйста, привяжите Phantom Wallet',
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class InsufficientBalanceException extends BusinessException {
  constructor() {
    super(
      'INSUFFICIENT_BALANCE',
      'Недостаточно средств на балансе',
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class EmailAlreadyExistsException extends BusinessException {
  constructor() {
    super(
      'EMAIL_ALREADY_EXISTS',
      'Пользователь с таким email уже существует',
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class UsernameAlreadyExistsException extends BusinessException {
  constructor() {
    super(
      'USERNAME_ALREADY_EXISTS',
      'Пользователь с таким именем уже существует',
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class InvalidCredentialsException extends BusinessException {
  constructor() {
    super(
      'INVALID_CREDENTIALS',
      'Неверный email или пароль',
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class TokenExpiredException extends BusinessException {
  constructor() {
    super('TOKEN_EXPIRED', 'Токен истёк', HttpStatus.UNAUTHORIZED);
  }
}

export class TokenInvalidException extends BusinessException {
  constructor() {
    super('TOKEN_INVALID', 'Неверный токен', HttpStatus.UNAUTHORIZED);
  }
}

export class AccountBannedException extends BusinessException {
  constructor(reason?: string) {
    super(
      'ACCOUNT_BANNED',
      reason
        ? `Аккаунт заблокирован. Причина: ${reason}`
        : 'Аккаунт заблокирован',
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ArtistNameAlreadyExistsException extends BusinessException {
  constructor() {
    super(
      'ARTIST_NAME_ALREADY_EXISTS',
      'Артист с таким псевдонимом уже существует',
      HttpStatus.BAD_REQUEST,
    );
  }
}
