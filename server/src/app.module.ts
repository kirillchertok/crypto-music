import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TerminusModule } from '@nestjs/terminus';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { FilesModule } from './modules/files/files.module';
import { TracksModule } from './modules/tracks/tracks.module';
import { AlbumsModule } from './modules/albums/albums.module';
import { PlaylistsModule } from './modules/playlists/playlists.module';
import { ListeningsModule } from './modules/listenings/listenings.module';
import { ArtistBalanceModule } from './modules/artist-balance/artist-balance.module';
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
