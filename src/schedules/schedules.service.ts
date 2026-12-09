import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';

const scheduleSelect = {
  id: true,
  employeeId: true,
  dayOfWeek: true,
  startTime: true,
  endTime: true,
  isWorkingDay: true,
  employee: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      specialty: true,
    },
  },
};

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  private parseTimeToDate(timeStr: string): Date {
    const normalized = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
    return new Date(`1970-01-01T${normalized}.000Z`);
  }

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

    // 2. Verificar que no exista ya un horario para ese empleado y día
    const existing = await this.prisma.schedules.findUnique({
      where: {
        employeeId_dayOfWeek: {
          employeeId,
          dayOfWeek,
        },
      },
    });
    if (existing) {
      throw new ConflictException(
        `El empleado #${employeeId} ya tiene un horario registrado para el día ${dayOfWeek}`,
      );
    }

    // 3. Validar horas
    const startDate = this.parseTimeToDate(startTime);
    const endDate = this.parseTimeToDate(endTime);
    if (endDate <= startDate) {
      throw new BadRequestException(
        'La hora de fin (endTime) debe ser posterior a la hora de inicio (startTime)',
      );
    }

    return this.prisma.schedules.create({
      data: {
        employeeId,
        dayOfWeek,
        startTime: startDate,
        endTime: endDate,
        ...(isWorkingDay !== undefined ? { isWorkingDay } : {}),
      },
      select: scheduleSelect,
    });
  }

  async findAll(employeeId?: number) {
    return this.prisma.schedules.findMany({
      where: employeeId ? { employeeId } : undefined,
      select: scheduleSelect,
      orderBy: [{ employeeId: 'asc' }, { dayOfWeek: 'asc' }],
    });
  }

  async findOne(id: number) {
    const schedule = await this.prisma.schedules.findUnique({
      where: { id },
      select: scheduleSelect,
    });

    if (!schedule) {
      throw new NotFoundException(`Horario #${id} no encontrado`);
    }

    return schedule;
  }

  async update(id: number, updateScheduleDto: UpdateScheduleDto) {
    const current = await this.findOne(id);

    const nextEmployeeId = updateScheduleDto.employeeId ?? current.employeeId;
    const nextDayOfWeek = updateScheduleDto.dayOfWeek ?? current.dayOfWeek;

    if (updateScheduleDto.employeeId !== undefined) {
      const employee = await this.prisma.employees.findUnique({
        where: { id: updateScheduleDto.employeeId },
      });
      if (!employee) {
        throw new NotFoundException(
          `Empleado #${updateScheduleDto.employeeId} no encontrado`,
        );
      }
    }

    if (
      nextEmployeeId !== current.employeeId ||
      nextDayOfWeek !== current.dayOfWeek
    ) {
      const duplicate = await this.prisma.schedules.findUnique({
        where: {
          employeeId_dayOfWeek: {
            employeeId: nextEmployeeId,
            dayOfWeek: nextDayOfWeek,
          },
        },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(
          `El empleado #${nextEmployeeId} ya tiene un horario para el día ${nextDayOfWeek}`,
        );
      }
    }

    const startDate = updateScheduleDto.startTime
      ? this.parseTimeToDate(updateScheduleDto.startTime)
      : current.startTime;
    const endDate = updateScheduleDto.endTime
      ? this.parseTimeToDate(updateScheduleDto.endTime)
      : current.endTime;

    if (endDate <= startDate) {
      throw new BadRequestException(
        'La hora de fin (endTime) debe ser posterior a la hora de inicio (startTime)',
      );
    }

    return this.prisma.schedules.update({
      where: { id },
      data: {
        ...(updateScheduleDto.employeeId !== undefined
          ? { employeeId: updateScheduleDto.employeeId }
          : {}),
        ...(updateScheduleDto.dayOfWeek !== undefined
          ? { dayOfWeek: updateScheduleDto.dayOfWeek }
          : {}),
        ...(updateScheduleDto.startTime !== undefined
          ? { startTime: startDate }
          : {}),
        ...(updateScheduleDto.endTime !== undefined
          ? { endTime: endDate }
          : {}),
        ...(updateScheduleDto.isWorkingDay !== undefined
          ? { isWorkingDay: updateScheduleDto.isWorkingDay }
          : {}),
      },
      select: scheduleSelect,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.schedules.delete({
      where: { id },
      select: scheduleSelect,
    });
  }
}
