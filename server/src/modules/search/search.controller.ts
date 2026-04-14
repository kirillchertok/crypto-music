import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service';
import type { SearchType } from './dto/search.dto';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  /**
   * Глобальный поиск
   */
  @Get()
  async search(
    @Query('q') q: string,
    @Query('type') type?: SearchType,
    @Query('limit') limit?: number,
  ) {
    return this.searchService.search(
      q,
      type ?? 'all',
      limit ? Number(limit) : 20,
    );
  }
}
