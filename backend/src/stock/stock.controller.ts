import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { StockService } from './stock.service';
import { CreateStockEntryDto } from './dto/create-stock-entry.dto';
import { UpdateStockEntryDto } from './dto/update-stock-entry.dto';

@Controller('stock-entries')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get()
  findAll(@Query('date') date?: string) {
    if (date) return this.stockService.findByDate(date);
    return this.stockService.findRecent();
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  create(@Body() dto: CreateStockEntryDto, @Request() req) {
    return this.stockService.create(dto, req.user);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  update(@Param('id') id: string, @Body() dto: UpdateStockEntryDto) {
    return this.stockService.update(+id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.stockService.remove(+id);
  }
}
