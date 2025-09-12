import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Buscar campanhas, organizações e usuários' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['campaign', 'organization', 'user'],
    description: 'Filtrar por tipo específico',
  })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  search(
    @Query('query') query: string,
    @Query('type') type?: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.searchService.search(query, type, skip, take);
  }
}