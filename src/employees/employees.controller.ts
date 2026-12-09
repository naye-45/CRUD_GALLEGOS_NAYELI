// src/employees/employees.controller.ts
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { EmployeesService } from './employees.service';

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  findAll() {
    return this.employeesService.findAll();
  }

  @Get(':id/schedules')
  findSchedules(@Param('id', ParseIntPipe) id: number) {
    return this.employeesService.findSchedules(id);
  }

  @Get(':id/services')
  findServices(@Param('id', ParseIntPipe) id: number) {
    return this.employeesService.findServices(id);
  }
}
