import { IsNotEmpty, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class SetSolRateDto {
  @IsNumber({}, { message: 'Курс должен быть числом' })
  @IsNotEmpty({ message: 'Курс обязателен' })
  @Type(() => Number)
  rate: number;
}
