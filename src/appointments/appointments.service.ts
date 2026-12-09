import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { Prisma } from '../generated/prisma/client';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseTimeToMinutes(timeStr: string): number {
    const [hh, mm] = timeStr.split(':').map(Number);
    return hh * 60 + mm;
  }

  private minutesToTimeDate(totalMinutes: number): Date {
    const hh = Math.floor(totalMinutes / 60);
    const mm = totalMinutes % 60;
    return new Date(Date.UTC(1970, 0, 1, hh, mm, 0, 0));
  }

  private parseDateOnlyUtc(dateStr: string): Date {
    const cleanDate = dateStr.slice(0, 10);
    return new Date(`${cleanDate}T00:00:00.000Z`);
  }

  private timeDbToMinutes(dbTime: Date): number {
    return dbTime.getUTCHours() * 60 + dbTime.getUTCMinutes();
  }

  async create(dto: CreateAppointmentDto) {
    const user = await this.prisma.users.findUnique({
      where: { id: dto.userId },
    });
    if (!user || !user.isActive) {
      throw new NotFoundException(
        `Usuario ${dto.userId} no encontrado o inactivo`,
      );
    }

    const employee = await this.prisma.employees.findUnique({
      where: { id: dto.employeeId },
    });
    if (!employee || !employee.isActive) {
      throw new NotFoundException(
        `Empleado ${dto.employeeId} no encontrado o inactivo`,
      );
    }

    const service = await this.prisma.services.findUnique({
      where: { id: dto.serviceId },
    });
    if (!service || !service.isActive) {
      throw new NotFoundException(
        `Servicio ${dto.serviceId} no encontrado o inactivo`,
      );
    }

    const assigned = await this.prisma.employeeServices.findUnique({
      where: {
        employeeId_serviceId: {
          employeeId: dto.employeeId,
          serviceId: dto.serviceId,
        },
      },
    });
    if (!assigned) {
      throw new BadRequestException(
        'El empleado seleccionado no realiza este servicio',
      );
    }

    const appointmentDate = this.parseDateOnlyUtc(dto.appointmentDate);
    const dayOfWeek = appointmentDate.getUTCDay();
    const startMinutes = this.parseTimeToMinutes(dto.startTime);
    const endMinutes = startMinutes + service.durationMinutes;

    const schedule = await this.prisma.schedules.findUnique({
      where: {
        employeeId_dayOfWeek: {
          employeeId: dto.employeeId,
          dayOfWeek,
        },
      },
    });

    if (!schedule || !schedule.isWorkingDay) {
      throw new BadRequestException(
        'El empleado no trabaja en el día seleccionado',
      );
    }

    const workStartMinutes = this.timeDbToMinutes(schedule.startTime);
    const workEndMinutes = this.timeDbToMinutes(schedule.endTime);

    if (startMinutes < workStartMinutes || endMinutes > workEndMinutes) {
      throw new BadRequestException(
        'La cita está fuera del horario laboral del empleado',
      );
    }

    const startTimeDate = this.minutesToTimeDate(startMinutes);
    const endTimeDate = this.minutesToTimeDate(endMinutes);

    const servicePrice = new Prisma.Decimal(service.price);
    const depositAmount = servicePrice
      .mul(new Prisma.Decimal('0.10'))
      .toDecimalPlaces(2);

    return this.prisma.$transaction(async (tx) => {
      const existingAppointments = await tx.appointments.findMany({
        where: {
          employeeId: dto.employeeId,
          appointmentDate,
          status: {
            notIn: ['cancelled', 'rejected'],
          },
        },
        select: {
          id: true,
          startTime: true,
          endTime: true,
        },
      });

      const hasConflict = existingAppointments.some((appt) => {
        const apptStart = this.timeDbToMinutes(appt.startTime);
        const apptEnd = this.timeDbToMinutes(appt.endTime);
        return startMinutes < apptEnd && endMinutes > apptStart;
      });

      if (hasConflict) {
        throw new ConflictException(
          'El empleado ya tiene una cita reservada en ese horario',
        );
      }

      const appointment = await tx.appointments.create({
        data: {
          userId: dto.userId,
          employeeId: dto.employeeId,
          serviceId: dto.serviceId,
          appointmentDate,
          startTime: startTimeDate,
          endTime: endTimeDate,
          status: 'pending',
          notes: dto.notes ?? null,
          payment: {
            create: {
              amount: depositAmount,
              paymentMethod: dto.paymentMethod ?? 'cash',
              status: 'pending',
            },
          },
        },
        include: {
          user: {
            select: { id: true, name: true, lastName: true, email: true },
          },
          employee: { select: { id: true, firstName: true, lastName: true } },
          service: {
            select: {
              id: true,
              name: true,
              price: true,
              durationMinutes: true,
            },
          },
          payment: true,
        },
      });

      return {
        ...appointment,
        pricingSummary: {
          servicePrice: servicePrice.toFixed(2),
          depositPercentage: 10,
          depositAmount: depositAmount.toFixed(2),
          remainingBalance: servicePrice.sub(depositAmount).toFixed(2),
        },
      };
    });
  }

  async findAll() {
    return this.prisma.appointments.findMany({
      include: {
        user: { select: { id: true, name: true, lastName: true } },
        employee: { select: { id: true, firstName: true, lastName: true } },
        service: { select: { id: true, name: true, price: true } },
        payment: true,
      },
      orderBy: { id: 'desc' },
    });
  }
}
