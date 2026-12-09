import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.services.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
  }
}
