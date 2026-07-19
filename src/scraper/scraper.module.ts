import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Scrape } from './entities/scrape.entity';
import { ScraperController } from './scraper.controller';
import { ScraperService } from './scraper.service';
import { ScraperEngine } from './scraper.engine';

@Module({
  imports: [TypeOrmModule.forFeature([Scrape])],
  controllers: [ScraperController],
  providers: [ScraperService, ScraperEngine],
})
export class ScraperModule {}
