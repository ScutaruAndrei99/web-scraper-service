import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Scrape } from './entities/scrape.entity';
import { CreateScrapeDto } from './dto/create-scrape.dto';
import { ScraperEngine } from './scraper.engine';

export type ScrapeStats = {
  total: number;
  success: number;
  failed: number;
  pending: number;
};

@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);

  constructor(
    @InjectRepository(Scrape)
    private readonly scrapeRepository: Repository<Scrape>,
    @Inject(ScraperEngine)
    private readonly scraperEngine: ScraperEngine,
  ) {}

  /**
   * Modern async/await: wait for DB save, then for network scrape,
   * without blocking other requests on Node's event loop.
   */
  async create(dto: CreateScrapeDto): Promise<Scrape> {
    const scrape = this.scrapeRepository.create({
      url: dto.url,
      status: 'pending',
      links: [],
    });
    await this.scrapeRepository.save(scrape);

    const startedAt = Date.now();

    try {
      const page = await this.scraperEngine.scrape(dto.url);
      scrape.title = this.truncate(page.title, 1024);
      scrape.description = page.description;
      scrape.content = page.content;
      scrape.links = page.links;
      scrape.statusCode = page.statusCode;
      scrape.status = 'success';
      scrape.durationMs = Date.now() - startedAt;
    } catch (error) {
      this.logger.error(
        `Scrape failed for ${dto.url}`,
        error instanceof Error ? error.stack : String(error),
      );
      scrape.status = 'failed';
      scrape.durationMs = Date.now() - startedAt;
      scrape.errorMessage =
        error instanceof Error ? error.message : 'Unknown scraping error';
    }

    try {
      return await this.scrapeRepository.save(scrape);
    } catch (error) {
      // DB errors used to bubble as generic "Internal server error"
      this.logger.error(
        `Failed to save scrape ${scrape.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      scrape.status = 'failed';
      scrape.errorMessage =
        error instanceof Error ? error.message : 'Failed to save scrape result';
      scrape.title = this.truncate(scrape.title, 1024);
      return this.scrapeRepository.save(scrape);
    }
  }

  private truncate(
    value: string | null | undefined,
    max: number,
  ): string | null {
    if (!value) return null;
    return value.length > max ? value.slice(0, max) : value;
  }

  /** Returns a Promise — Nest awaits it before sending the HTTP response */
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

  /**
   * Promise.all runs several DB queries in parallel.
   * Node's event loop keeps handling other work while Postgres responds.
   */
  async getStats(): Promise<ScrapeStats> {
    const [total, success, failed, pending] = await Promise.all([
      this.scrapeRepository.count(),
      this.countByStatus('success'),
      this.countByStatus('failed'),
      this.countByStatus('pending'),
    ]);

    this.logger.log(
      `Stats loaded async → total=${total} success=${success} failed=${failed} pending=${pending}`,
    );

    return { total, success, failed, pending };
  }

  /** Small Promise-based helper (same idea as async/await under the hood) */
  private countByStatus(
    status: Scrape['status'],
  ): Promise<number> {
    return this.scrapeRepository.count({ where: { status } });
  }
}
