import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Scrape } from './entities/scrape.entity';
import { CreateScrapeDto } from './dto/create-scrape.dto';
import { ScraperEngine } from './scraper.engine';

@Injectable()
export class ScraperService {
  constructor(
    @InjectRepository(Scrape)
    private readonly scrapeRepository: Repository<Scrape>,
    private readonly scraperEngine: ScraperEngine,
  ) {}

  async create(dto: CreateScrapeDto): Promise<Scrape> {
    const scrape = this.scrapeRepository.create({
      url: dto.url,
      status: 'pending',
      links: [],
    });
    await this.scrapeRepository.save(scrape);

    try {
      const page = await this.scraperEngine.scrape(dto.url);
      scrape.title = page.title;
      scrape.description = page.description;
      scrape.content = page.content;
      scrape.links = page.links;
      scrape.statusCode = page.statusCode;
      scrape.status = 'success';
    } catch (error) {
      scrape.status = 'failed';
      scrape.errorMessage =
        error instanceof Error ? error.message : 'Unknown scraping error';
    }

    return this.scrapeRepository.save(scrape);
  }

  findAll(): Promise<Scrape[]> {
    return this.scrapeRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Scrape> {
    const scrape = await this.scrapeRepository.findOne({ where: { id } });
    if (!scrape) {
      throw new NotFoundException(`Scrape ${id} not found`);
    }
    return scrape;
  }
}
