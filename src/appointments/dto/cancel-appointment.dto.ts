import { IsIn, IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CancelAppointmentDto {
  @IsInt() userId: number;
  @IsString() @IsNotEmpty() reason: string;
  @IsIn(['RESCHEDULE', 'REFUND']) resolution: string;
}
