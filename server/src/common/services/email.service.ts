import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly mailerService: MailerService) {}

  async sendBanNotification(
    email: string,
    username: string,
    reason?: string,
  ): Promise<void> {
    try {
      await this.mailerService.sendMail({
        to: email,
        subject: 'Уведомление о блокировке аккаунта',
        template: 'ban-notification',
        context: {
          username,
          reason: reason || 'Причина не указана',
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Не удалось отправить уведомление о блокировке на ${email}: ${message}`,
      );
    }
  }

  async sendTrackDeletionNotification(
    email: string,
    username: string,
    trackTitle: string,
    reason?: string,
  ): Promise<void> {
    try {
      await this.mailerService.sendMail({
        to: email,
        subject: 'Уведомление об удалении трека',
        template: 'track-deletion',
        context: {
          username,
          trackTitle,
          reason,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Не удалось отправить уведомление об удалении трека на ${email}: ${message}`,
      );
    }
  }
}
