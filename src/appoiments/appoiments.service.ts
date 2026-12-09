import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appoiment.dto';
import { CancelAppointmentDto } from './dto/cancel-appoiment.dto';

@Injectable()
export class AppoimentsService {
  constructor(private readonly prisma: PrismaService) {}
// Verificar que el cliente exista
  async create(createAppointmentDto: CreateAppointmentDto) {
    const user = await this.prisma.users.findUnique({
      where: { id: createAppointmentDto.userId },
    });

    if (!user) {
      throw new NotFoundException(
        `Usuario #${createAppointmentDto.userId} no encontrado`,
      );
    }
  }

  findAll() {
    return `This action returns all appoiments`;
  }

  findOne(id: number) {
    return `This action returns a #${id} appoiment`;
  }

  update(id: number, updateAppoimentDto: CancelAppointmentDto) {
    return `This action updates a #${id} appoiment`;
  }

  remove(id: number) {
    return `This action removes a #${id} appoiment`;
  }
}
