import { IsNotEmpty, IsUUID } from 'class-validator';

export class StartListeningDto {
  @IsUUID()
  @IsNotEmpty({ message: 'ID трека обязателен' })
  trackId: string;
}

export class HeartbeatDto {
  @IsUUID()
  @IsNotEmpty({ message: 'ID сессии прослушивания обязателен' })
  listeningId: string;
}

export class EndListeningDto {
  @IsUUID()
  @IsNotEmpty({ message: 'ID сессии прослушивания обязателен' })
  listeningId: string;
}
