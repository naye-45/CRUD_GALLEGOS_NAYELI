// src/employees/employees.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Services } from '../generated/prisma/client';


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

  async findServices(employeeId: number): Promise<Services[]> {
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

    const services: Services[] = [];
    for (const relation of relations) {
      if (relation.service) {
        services.push(relation.service);
      }
    }

    return services;
  }
}
