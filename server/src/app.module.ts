import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TerminusModule } from '@nestjs/terminus';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { FilesModule } from './modules/files/files.module';
import { TracksModule } from './modules/tracks/tracks.module';
import { AlbumsModule } from './modules/albums/albums.module';
import { PlaylistsModule } from './modules/playlists/playlists.module';
import { ListeningsModule } from './modules/listenings/listenings.module';
import { ArtistBalanceModule } from './modules/artist-balance/artist-balance.module';
import { UserBalanceModule } from './modules/user-balance/user-balance.module';
import { PayoutsModule } from './modules/payouts/payouts.module';
import { SystemSettingsModule } from './modules/system-settings/system-settings.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { SolanaVerificationModule } from './common/services/solana-verification.module';
import { SearchModule } from './modules/search/search.module';
import { AdminModule } from './modules/admin/admin.module';
import { StatsModule } from './modules/stats/stats.module';
import { GenresModule } from './modules/genres/genres.module';
import { ArtistsModule } from './modules/artists/artists.module';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './common/health/health.controller';
import {
  appConfig,
  jwtConfig,
  mailConfig,
  databaseConfig,
} from './config/app.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [appConfig, jwtConfig, mailConfig, databaseConfig],
    }),
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        transport: {
          host: configService.get<string>('mail.host'),
          port: configService.get<number>('mail.port'),
          secure: configService.get<number>('mail.port') === 465,
          auth: {
            user: configService.get<string>('mail.user'),
            pass: configService.get<string>('mail.pass'),
          },
        },
        defaults: {
          from: configService.get<string>('mail.from'),
        },
        template: {
          dir: join(process.cwd(), 'src', 'email', 'templates'),
          adapter: new HandlebarsAdapter(),
          options: {
            strict: true,
          },
        },
      }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
    TerminusModule,
    DatabaseModule,
    AuthModule,
    UsersModule,
    FilesModule,
    TracksModule,
    AlbumsModule,
    PlaylistsModule,
    ListeningsModule,
    ArtistBalanceModule,
    UserBalanceModule,
    PayoutsModule,
    SystemSettingsModule,
    SubscriptionsModule,
    WalletModule,
    SolanaVerificationModule,
    SearchModule,
    AdminModule,
    StatsModule,
    GenresModule,
    ArtistsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
