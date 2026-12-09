import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.employees.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
  }

  async findSchedules(employeeId: number) {
    const employee = await this.prisma.employees.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new NotFoundException(`Empleado ${employeeId} no encontrado`);
    }

    return this.prisma.schedules.findMany({
      where: { employeeId },
      orderBy: { dayOfWeek: 'asc' },
    });
  }

  async findServices(employeeId: number) {
    const employee = await this.prisma.employees.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new NotFoundException(`Empleado ${employeeId} no encontrado`);
    }

    const relations = await this.prisma.employeeServices.findMany({
      where: {
        employeeId,
        service: { isActive: true },
      },
      include: {
        service: true,
      },
    });

    return relations
      .map((relation) => relation.service)
      .filter((service): service is NonNullable<typeof service> =>
        Boolean(service),
      );
  }
}
