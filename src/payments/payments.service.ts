import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

const paymentSelect = {
  id: true,
  appointmentId: true,
  amount: true,
  paymentMethod: true,
  status: true,
  transactionReference: true,
  paidAt: true,
  createdAt: true,
  appointment: {
    select: {
      id: true,
      appointmentDate: true,
      startTime: true,
      endTime: true,
      status: true,
      user: {
        select: {
          id: true,
          name: true,
          lastName: true,
          email: true,
        },
      },
      service: {
        select: {
          id: true,
          name: true,
          price: true,
        },
      },
    },
  },
};

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createPaymentDto: CreatePaymentDto) {
    const {
      appointmentId,
      amount,
      paymentMethod,
      status,
      transactionReference,
      paidAt,
    } = createPaymentDto;

    // 1. Verificar que la cita exista
    const appointment = await this.prisma.appointments.findUnique({
      where: { id: appointmentId },
    });
    if (!appointment) {
      throw new NotFoundException(`Cita #${appointmentId} no encontrada`);
    }

    // 2. Verificar que la cita no tenga ya un pago (relación 1 a 1)
    const existingPayment = await this.prisma.payments.findUnique({
      where: { appointmentId },
    });
    if (existingPayment) {
      throw new ConflictException(
        `La cita #${appointmentId} ya tiene un pago registrado`,
      );
    }

    const effectiveStatus = status ?? 'pending';
    const resolvedPaidAt = paidAt
      ? new Date(paidAt)
      : effectiveStatus === 'paid'
        ? new Date()
        : null;

    return this.prisma.payments.create({
      data: {
        appointmentId,
        amount,
        paymentMethod,
        status: effectiveStatus,
        ...(transactionReference !== undefined ? { transactionReference } : {}),
        ...(resolvedPaidAt !== null ? { paidAt: resolvedPaidAt } : {}),
      },
      select: paymentSelect,
    });
  }

  async findAll() {
    return this.prisma.payments.findMany({
      select: paymentSelect,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const payment = await this.prisma.payments.findUnique({
      where: { id },
      select: paymentSelect,
    });

    if (!payment) {
      throw new NotFoundException(`Pago #${id} no encontrado`);
    }

    return payment;
  }

  async findByAppointment(appointmentId: number) {
    const payment = await this.prisma.payments.findUnique({
      where: { appointmentId },
      select: paymentSelect,
    });

    if (!payment) {
      throw new NotFoundException(
        `No se encontró pago para la cita #${appointmentId}`,
      );
    }

    return payment;
  }

  async update(id: number, updatePaymentDto: UpdatePaymentDto) {
    const current = await this.findOne(id);

    if (
      updatePaymentDto.appointmentId !== undefined &&
      updatePaymentDto.appointmentId !== current.appointmentId
    ) {
      const appointment = await this.prisma.appointments.findUnique({
        where: { id: updatePaymentDto.appointmentId },
      });
      if (!appointment) {
        throw new NotFoundException(
          `Cita #${updatePaymentDto.appointmentId} no encontrada`,
        );
      }

      const duplicate = await this.prisma.payments.findUnique({
        where: { appointmentId: updatePaymentDto.appointmentId },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(
          `La cita #${updatePaymentDto.appointmentId} ya tiene un pago registrado`,
        );
      }
    }

    const nextStatus = updatePaymentDto.status ?? current.status;
    let nextPaidAt: Date | null | undefined;

    if (updatePaymentDto.paidAt !== undefined) {
      nextPaidAt = new Date(updatePaymentDto.paidAt);
    } else if (nextStatus === 'paid' && !current.paidAt) {
      nextPaidAt = new Date();
    }

    return this.prisma.payments.update({
      where: { id },
      data: {
        ...(updatePaymentDto.appointmentId !== undefined
          ? { appointmentId: updatePaymentDto.appointmentId }
          : {}),
        ...(updatePaymentDto.amount !== undefined
          ? { amount: updatePaymentDto.amount }
          : {}),
        ...(updatePaymentDto.paymentMethod !== undefined
          ? { paymentMethod: updatePaymentDto.paymentMethod }
          : {}),
        ...(updatePaymentDto.status !== undefined
          ? { status: updatePaymentDto.status }
          : {}),
        ...(updatePaymentDto.transactionReference !== undefined
          ? { transactionReference: updatePaymentDto.transactionReference }
          : {}),
        ...(nextPaidAt !== undefined ? { paidAt: nextPaidAt } : {}),
      },
      select: paymentSelect,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.payments.delete({
      where: { id },
      select: paymentSelect,
    });
  }
}
