import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { CreateScrapeDto } from './dto/create-scrape.dto';
import { Scrape } from './entities/scrape.entity';

@Controller('api/scrapes')
export class ScraperController {
  constructor(private readonly scraperService: ScraperService) {}

  @Post()
  create(@Body() dto: CreateScrapeDto): Promise<Scrape> {
    return this.scraperService.create(dto);
  }

  @Get()
  findAll(): Promise<Scrape[]> {
    return this.scraperService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Scrape> {
    return this.scraperService.findOne(id);
  }
}
