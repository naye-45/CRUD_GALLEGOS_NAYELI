import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AppoimentsController } from './appoiments.controller';
import { AppoimentsService } from './appoiments.service';

@Module({
  imports: [PrismaModule],
  controllers: [AppoimentsController],
  providers: [AppoimentsService],
  exports: [AppoimentsService],
})
export class AppointmentsModule {}
