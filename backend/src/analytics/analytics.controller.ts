import { Controller, Get, Param, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  private parseWindow(start?: string, end?: string) {
    const now = new Date();
    const windowEnd = end ? new Date(end) : now;
    const windowStart = start
      ? new Date(start)
      : new Date(now.getTime() - 7 * 24 * 3_600_000);
    return { windowStart, windowEnd };
  }

  @Get()
  getAnalytics(
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('groupBy') groupBy?: 'day' | 'week' | 'month',
    @Query('areaId') areaId?: string,
  ) {
    const { windowStart, windowEnd } = this.parseWindow(start, end);
    return this.analyticsService.getAnalytics(
      windowStart,
      windowEnd,
      groupBy ?? 'day',
      areaId ? Number(areaId) : undefined,
    );
  }

  @Get('time-usage-tree')
  getTimeUsageTree(
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('areaId') areaId?: string,
  ) {
    const { windowStart, windowEnd } = this.parseWindow(start, end);
    return this.analyticsService.getTimeUsageTree(
      windowStart,
      windowEnd,
      areaId ? Number(areaId) : undefined,
    );
  }

  @Get('pareto')
  getPareto(
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('areaId') areaId?: string,
  ) {
    const { windowStart, windowEnd } = this.parseWindow(start, end);
    return this.analyticsService.getPareto(
      windowStart,
      windowEnd,
      areaId ? Number(areaId) : undefined,
    );
  }

  @Get('equipment')
  getEquipment(
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('limit') limit?: string,
    @Query('areaId') areaId?: string,
  ) {
    const { windowStart, windowEnd } = this.parseWindow(start, end);
    return this.analyticsService.getEquipmentLeaderboard(
      windowStart,
      windowEnd,
      limit ? Number(limit) : 10,
      areaId ? Number(areaId) : undefined,
    );
  }

  @Get('equipment/:id')
  getEquipmentHistory(
    @Param('id') id: string,
    @Query('start') start?: string,
    @Query('end') end?: string,
  ) {
    const { windowStart, windowEnd } = this.parseWindow(start, end);
    return this.analyticsService.getEquipmentHistory(Number(id), windowStart, windowEnd);
  }
}
