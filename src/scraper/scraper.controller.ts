import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ScraperService, ScrapeStats } from './scraper.service';
import { CreateScrapeDto } from './dto/create-scrape.dto';
import { Scrape } from './entities/scrape.entity';

@Controller('api/scrapes')
export class ScraperController {
  // @Inject is required when running via IntelliJ/tsx (no emitDecoratorMetadata)
  constructor(
    @Inject(ScraperService)
    private readonly scraperService: ScraperService,
  ) {}

  @Post()
  create(@Body() dto: CreateScrapeDto): Promise<Scrape> {
    return this.scraperService.create(dto);
  }

  @Get()
  findAll(): Promise<Scrape[]> {
    return this.scraperService.findAll();
  }

  /** Must be declared before :id so "stats" is not parsed as a UUID */
  @Get('stats')
  getStats(): Promise<ScrapeStats> {
    return this.scraperService.getStats();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Scrape> {
    return this.scraperService.findOne(id);
  }
}
