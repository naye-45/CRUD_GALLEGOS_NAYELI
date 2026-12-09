import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

const roleSelect = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
  rolePermissions: {
    select: {
      permission: {
        select: {
          id: true,
          slug: true,
          description: true,
        },
      },
    },
  },
  _count: {
    select: {
      userRoles: true,
    },
  },
};

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  private async validatePermissionIds(permissionIds: number[]) {
    const found = await this.prisma.permissions.findMany({
      where: { id: { in: permissionIds } },
      select: { id: true },
    });

    if (found.length !== permissionIds.length) {
      throw new BadRequestException('Uno o más permissionIds no existen');
    }
  }

  async create(createRoleDto: CreateRoleDto) {
    const { name, description, permissionIds } = createRoleDto;

    const existing = await this.prisma.roles.findUnique({
      where: { name },
    });
    if (existing) {
      throw new ConflictException(`El rol "${name}" ya existe`);
    }

    if (permissionIds && permissionIds.length > 0) {
      await this.validatePermissionIds(permissionIds);
    }

    return this.prisma.roles.create({
      data: {
        name,
        ...(description !== undefined ? { description } : {}),
        ...(permissionIds && permissionIds.length > 0
          ? {
              rolePermissions: {
                create: permissionIds.map((permissionId) => ({ permissionId })),
              },
            }
          : {}),
      },
      select: roleSelect,
    });
  }

  async findAll() {
    return this.prisma.roles.findMany({
      select: roleSelect,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const role = await this.prisma.roles.findUnique({
      where: { id },
      select: roleSelect,
    });

    if (!role) {
      throw new NotFoundException(`Rol #${id} no encontrado`);
    }

    return role;
  }

  async update(id: number, updateRoleDto: UpdateRoleDto) {
    const current = await this.findOne(id);
    const { name, description, permissionIds } = updateRoleDto;

    if (name !== undefined && name !== current.name) {
      const nameOwner = await this.prisma.roles.findUnique({
        where: { name },
      });
      if (nameOwner && nameOwner.id !== id) {
        throw new ConflictException(`El rol "${name}" ya existe`);
      }
    }

    if (permissionIds !== undefined && permissionIds.length > 0) {
      await this.validatePermissionIds(permissionIds);
    }

    return this.prisma.roles.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(permissionIds !== undefined
          ? {
              rolePermissions: {
                deleteMany: {},
                create: permissionIds.map((permissionId) => ({ permissionId })),
              },
            }
          : {}),
      },
      select: roleSelect,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.roles.delete({
      where: { id },
      select: roleSelect,
    });
  }
}
