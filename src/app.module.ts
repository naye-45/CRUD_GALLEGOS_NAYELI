import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EmployeesModule } from './employees/employees.module';
import { ServicesModule } from './services/services.module';
import { PrismaModule } from './prisma/prisma.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { UsersModule } from './users/users.module';
import { SchedulesModule } from './schedules/schedules.module';
import { ConfigModule } from '@nestjs/config'
import { PaymentsModule } from './payments/payments.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { AppoimentsModule } from './appoiments/appoiments.module';


export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    EmployeesModule,
    SchedulesModule,
    ServicesModule,
    PrismaModule,
    AppointmentsModule,
    UsersModule,
    PaymentsModule,
    RolesModule,
    PermissionsModule,
    AppoimentsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
