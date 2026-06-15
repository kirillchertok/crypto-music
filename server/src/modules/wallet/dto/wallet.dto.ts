import { IsString } from 'class-validator';

export class LinkWalletDto {
  @IsString()
  walletAddress!: string;

  @IsString()
  signature!: string;

  @IsString()
  message!: string;
}

export class VerifySubscriptionDto {
  @IsString()
  signature!: string;

  @IsString()
  walletAddress!: string;
}
