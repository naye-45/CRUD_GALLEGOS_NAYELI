import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { AppoimentsService } from './appoiments.service';
import { CreateAppointmentDto } from './dto/create-appoiment.dto';
import { CancelAppointmentDto } from './dto/cancel-appoiment.dto';
@Controller('appoiments')
export class AppoimentsController {
  constructor(private readonly appoimentsService: AppoimentsService) {}

  @Post()
  create(@Body() createAppointmentDto: CreateAppointmentDto) {
    return this.appoimentsService.create(createAppointmentDto);
  }

  @Get()
  findAll() {
    return this.appoimentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.appoimentsService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAppoimentDto: CancelAppointmentDto,
  ) {
    return this.appoimentsService.update(+id, updateAppoimentDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.appoimentsService.remove(+id);
  }
}
