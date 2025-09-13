import {
  Controller,
  Get,
  Query,
  BadRequestException,
  DefaultValuePipe,
  ParseIntPipe,
  ParseEnumPipe,
} from '@nestjs/common';
import { SearchService } from './search.service';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';

const SEARCH_TYPES = ['campaign', 'organization', 'user'] as const;
type SearchType = typeof SEARCH_TYPES[number];

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Buscar campanhas, organizações e usuários' })
  @ApiQuery({ name: 'query', required: true, type: String, description: 'Termo de busca (mín. 2 caracteres)' })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: SEARCH_TYPES,
    description: 'Filtrar por tipo específico',
  })
  @ApiQuery({ name: 'skip', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'take', required: false, type: Number, example: 20 })
  search(
    @Query('query') query: string,
    @Query('type', new ParseEnumPipe(SEARCH_TYPES, { optional: true })) type?: SearchType,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip?: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take?: number,
  ) {
    const q = (query ?? '').trim();
    if (q.length < 2) {
      throw new BadRequestException('O parâmetro "query" deve ter pelo menos 2 caracteres.');
    }

    // evita consultas muito grandes acidentalmente
    const safeTake = Math.min(Math.max(take ?? 20, 1), 50);

    return this.searchService.search(q, type, skip ?? 0, safeTake);
  }
}
