import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { QualityService } from './quality.service';
import { CreateQualityEntryDto } from './dto/create-quality-entry.dto';
import { UpdateQualityEntryDto } from './dto/update-quality-entry.dto';

@Controller('quality-entries')
export class QualityController {
  constructor(private readonly qualityService: QualityService) {}

  @Get()
  findAll(@Query('date') date?: string) {
    if (date) return this.qualityService.findByDate(date);
    return this.qualityService.findRecent();
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  create(@Body() dto: CreateQualityEntryDto, @Request() req) {
    return this.qualityService.create(dto, req.user);
  }

  // Convenience: idempotent save for the daily form.
  @Put()
  @UseGuards(AuthGuard('jwt'))
  upsert(@Body() dto: CreateQualityEntryDto, @Request() req) {
    return this.qualityService.upsertByDate(dto, req.user);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  update(@Param('id') id: string, @Body() dto: UpdateQualityEntryDto) {
    return this.qualityService.update(+id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.qualityService.remove(+id);
  }
}
