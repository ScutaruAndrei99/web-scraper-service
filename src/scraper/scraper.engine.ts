import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';

export type ScrapedPage = {
  title: string | null;
  description: string | null;
  content: string | null;
  links: string[];
  statusCode: number;
};

@Injectable()
export class ScraperEngine {
  private readonly logger = new Logger(ScraperEngine.name);

  async scrape(url: string): Promise<ScrapedPage> {
    this.logger.log(`Fetching ${url}`);

    const response = await axios.get<string>(url, {
      timeout: 15000,
      maxRedirects: 5,
      responseType: 'text',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; WebScraperService/1.0; +http://localhost)',
        Accept: 'text/html,application/xhtml+xml',
      },
      validateStatus: (status) => status < 500,
    });

    const $ = cheerio.load(response.data);

    $('script, style, noscript, iframe, svg').remove();

    const title =
      $('title').first().text().trim() ||
      $('meta[property="og:title"]').attr('content')?.trim() ||
      null;

    const description =
      $('meta[name="description"]').attr('content')?.trim() ||
      $('meta[property="og:description"]').attr('content')?.trim() ||
      null;

    const content = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 5000) || null;

    const origin = new URL(url).origin;
    const links = new Set<string>();

    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('javascript:')) {
        return;
      }
      try {
        const absolute = new URL(href, origin).toString();
        links.add(absolute);
      } catch {
        // ignore invalid URLs
      }
    });

    return {
      title,
      description,
      content,
      links: [...links].slice(0, 50),
      statusCode: response.status,
    };
  }
}
