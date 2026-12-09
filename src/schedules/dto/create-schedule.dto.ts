import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateScheduleDto {
  @IsInt()
  @Min(1)
  employeeId: number;

  // 0 = Domingo, 1 = Lunes, ..., 6 = Sábado (o 1-7 según tu convención)
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number;

  @IsString()
  @IsNotEmpty()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, {
    message: 'startTime debe tener formato HH:mm o HH:mm:ss (ej. 08:30)',
  })
  startTime: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, {
    message: 'endTime debe tener formato HH:mm o HH:mm:ss (ej. 17:00)',
  })
  endTime: string;

  @IsOptional()
  @IsBoolean()
  isWorkingDay?: boolean;
}
