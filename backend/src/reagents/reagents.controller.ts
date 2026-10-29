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
import { ReagentsService } from './reagents.service';
import { CreateReagentEntryDto } from './dto/create-reagent-entry.dto';
import { UpdateReagentEntryDto } from './dto/update-reagent-entry.dto';

@Controller('reagent-entries')
export class ReagentsController {
  constructor(private readonly reagentsService: ReagentsService) {}

  @Get()
  findAll(@Query('date') date?: string) {
    if (date) return this.reagentsService.findByDate(date);
    return this.reagentsService.findRecent();
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  create(@Body() dto: CreateReagentEntryDto, @Request() req) {
    return this.reagentsService.create(dto, req.user);
  }

  @Put()
  @UseGuards(AuthGuard('jwt'))
  upsert(@Body() dto: CreateReagentEntryDto, @Request() req) {
    return this.reagentsService.upsertByDate(dto, req.user);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  update(@Param('id') id: string, @Body() dto: UpdateReagentEntryDto) {
    return this.reagentsService.update(+id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.reagentsService.remove(+id);
  }
}
