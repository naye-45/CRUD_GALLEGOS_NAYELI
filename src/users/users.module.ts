import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module'; // ajusta la ruta si es distinta
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
