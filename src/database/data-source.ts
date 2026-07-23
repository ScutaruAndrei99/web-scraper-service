import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Scrape } from '../scraper/entities/scrape.entity';

/**
 * Shared TypeORM config used by:
 * - NestJS (AppModule)
 * - TypeORM CLI (migrations)
 */
export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'scraper',
  password: process.env.DB_PASSWORD ?? 'scraper',
  database: process.env.DB_NAME ?? 'scraper_db',
  entities: [Scrape],
  migrations: [__dirname + '/migrations/*.{ts,js}'],
  synchronize: false,
};

const dataSource = new DataSource(dataSourceOptions);

export default dataSource;
