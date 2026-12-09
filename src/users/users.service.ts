import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const userSafeSelect = {
  id: true,
  name: true,
  lastName: true,
  email: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const existing = await this.prisma.users.findUnique({
      where: { email: createUserDto.email },
    });

    if (existing) {
      throw new ConflictException('El correo ya está registrado');
    }

    const { password, ...rest } = createUserDto;

    return this.prisma.users.create({
      data: {
        ...rest,
        password, // Si usas bcrypt, encripta aquí antes de guardar
      },
      select: userSafeSelect,
    });
  }

  async findAll() {
    return this.prisma.users.findMany({
      select: userSafeSelect,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.users.findUnique({
      where: { id },
      select: userSafeSelect,
    });

    if (!user) {
      throw new NotFoundException(`Usuario #${id} no encontrado`);
    }

    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    await this.findOne(id);

    if (updateUserDto.email) {
      const emailOwner = await this.prisma.users.findUnique({
        where: { email: updateUserDto.email },
      });
      if (emailOwner && emailOwner.id !== id) {
        throw new ConflictException(
          'El correo ya está en uso por otro usuario',
        );
      }
    }

    const { password, ...rest } = updateUserDto;

    return this.prisma.users.update({
      where: { id },
      data: {
        ...rest,
        ...(password !== undefined ? { password } : {}),
      },
      select: userSafeSelect,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.users.delete({
      where: { id },
      select: userSafeSelect,
    });
  }
}
