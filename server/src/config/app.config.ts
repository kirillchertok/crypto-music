import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  url: process.env.DATABASE_URL,
}));

export const jwtConfig = registerAs('jwt', () => ({
  secret:
    process.env.JWT_SECRET ||
    'your-super-secret-jwt-key-change-this-in-production',
  accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  refreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    'your-super-secret-refresh-key-change-this-in-production',
}));

export const mailConfig = registerAs('mail', () => ({
  host: process.env.MAIL_HOST || 'localhost',
  port: parseInt(process.env.MAIL_PORT || '1025', 10),
  user: process.env.MAIL_USER || 'test',
  pass: process.env.MAIL_PASS || 'test',
  from: process.env.MAIL_FROM || 'noreply@musicplatform.com',
}));

export const appConfig = registerAs('app', () => ({
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV || 'development',
}));
