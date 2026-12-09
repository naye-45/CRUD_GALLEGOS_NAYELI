import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  create(createScheduleDto: CreateScheduleDto) {
    return this.prisma.schedules.create({
      data: createScheduleDto,
    });
  }

  findAll(employeeId?: number) {
    return this.prisma.schedules.findMany({
      ...(employeeId !== undefined ? { where: { employeeId } } : {}),
    });
  }

  findByEmployee(employeeId: number) {
    return this.prisma.schedules.findMany({
      where: { employeeId },
    });
  }

  findOne(id: number) {
    return this.prisma.schedules.findUnique({
      where: { id },
    });
  }

  update(id: number, updateScheduleDto: UpdateScheduleDto) {
    return this.prisma.schedules.update({
      where: { id },
      data: updateScheduleDto,
    });
  }

  remove(id: number) {
    return this.prisma.schedules.delete({
      where: { id },
    });
  }
}
