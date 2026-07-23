import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { load } from 'cheerio';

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
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      // Accept all HTTP statuses; we handle 401/403 ourselves
      validateStatus: () => true,
    });

    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Site blocked the scraper (HTTP ${response.status}). ChatGPT and similar apps require login and cannot be scraped this way.`,
      );
    }

    if (response.status >= 400) {
      throw new Error(`Failed to fetch page (HTTP ${response.status})`);
    }

    const html =
      typeof response.data === 'string'
        ? response.data
        : String(response.data ?? '');

    const $ = load(html);

    $('script, style, noscript, iframe, svg').remove();

    const title =
      $('title').first().text().trim() ||
      $('meta[property="og:title"]').attr('content')?.trim() ||
      null;

    const description =
      $('meta[name="description"]').attr('content')?.trim() ||
      $('meta[property="og:description"]').attr('content')?.trim() ||
      null;

    const content =
      $('body').text().replace(/\s+/g, ' ').trim().slice(0, 5000) || null;

    const origin = new URL(url).origin;
    const links = new Set<string>();

    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (
        !href ||
        href.startsWith('#') ||
        href.startsWith('mailto:') ||
        href.startsWith('javascript:')
      ) {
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
