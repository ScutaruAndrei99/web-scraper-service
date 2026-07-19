import { IsUrl, IsNotEmpty } from 'class-validator';

export class CreateScrapeDto {
  @IsNotEmpty()
  @IsUrl(
    { require_protocol: true },
    { message: 'Provide a valid URL with http:// or https://' },
  )
  url: string;
}
