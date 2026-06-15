import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  IsUUID,
} from 'class-validator';

export class InitiatePayoutDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  userIds!: string[];
}

export class ConfirmPayoutDto {
  @IsString()
  @IsNotEmpty()
  txSignature!: string;

  @IsUUID('4')
  payoutRequestId!: string;
}
