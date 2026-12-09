import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createScheduleDto: CreateScheduleDto) {
    const { employeeId, dayOfWeek, startTime, endTime, isWorkingDay } =
      createScheduleDto;

    // 1. Verificar que el empleado exista
    const employee = await this.prisma.employees.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new NotFoundException(`Empleado #${employeeId} no encontrado`);
    }

    // 2. Crear el horario en Prisma
    return this.prisma.schedules.create({
      data: {
        employeeId,
        dayOfWeek,
        startTime,
        endTime,
        ...(isWorkingDay !== undefined ? { isWorkingDay } : {}),
      },
    });
  }
}

