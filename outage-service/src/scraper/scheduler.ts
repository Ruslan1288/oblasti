import * as cron from 'node-cron';
import * as fs from 'fs';
import * as path from 'path';
import { scrapeDtek, scrapeDtekFromFile } from './dtek';
import { OutageRepository } from '../repositories/outage.repo';
import { Config } from '../config';

export function startScrapeScheduler(repo: OutageRepository, config: Config): void {
  const runScrape = async () => {
    console.log('[scraper] Starting DTEK scrape...');
    try {
      let result;
      if (config.DTEK_SCRAPE_MOCK) {
        // Використовуємо fixture для локальної розробки
        const fixturePath = path.join(__dirname, 'fixtures', 'dtek_sample.html');
        const html = fs.readFileSync(fixturePath, 'utf-8');
        result = await scrapeDtekFromFile(html);
      } else {
        result = await scrapeDtek(config.DTEK_SCRAPE_URL);
      }

      const upserted = await repo.upsertWindows(result.windows);
      await repo.logScrape(true, upserted, null, result.rawHtml);
      console.log(`[scraper] Done. Upserted ${upserted} windows.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[scraper] Failed:', msg);
      await repo.logScrape(false, null, msg, null).catch(() => {});
    }
  };

  // Запускаємо одразу при старті
  runScrape();

  // Потім за розкладом
  cron.schedule(config.SCRAPE_CRON, runScrape, {
    timezone: config.TZ,
  });

  console.log(`[scraper] Scheduled with cron: ${config.SCRAPE_CRON}`);
}

export { scrapeDtek as triggerManualScrape };
