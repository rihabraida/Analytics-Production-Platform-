import { Body, Controller, Delete, Get, Param, Post, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  findAll() {
    return this.reportsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reportsService.findOne(+id);
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  create(@Body() dto: CreateReportDto, @Request() req) {
    const userId = req.user?.id;
    return this.reportsService.create(dto, userId);
  }

  /**
   * Triggers PDF generation for an existing report. Returns when generation
   * completes (status=READY) or fails (status=FAILED). For long reports this
   * could be moved to a background queue; doing it inline keeps things simple.
   */
  @Post(':id/generate')
  @UseGuards(AuthGuard('jwt'))
  generate(@Param('id') id: string) {
    return this.reportsService.generate(+id);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  remove(@Param('id') id: string) {
    return this.reportsService.remove(+id);
  }
}
