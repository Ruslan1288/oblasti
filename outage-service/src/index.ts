import express from 'express';
import { loadConfig } from './config';
import { getPool } from './db/postgres';
import { initFirebase } from './notifications/fcm';
import { OutageRepository } from './repositories/outage.repo';
import { schedulesRouter } from './routes/schedules';
import { tokensRouter } from './routes/tokens';
import { startScrapeScheduler } from './scraper/scheduler';
import { startReminderScheduler } from './services/reminder.service';

const config = loadConfig();
const pool = getPool(config.DATABASE_URL);
initFirebase(config.FIREBASE_CREDENTIALS_JSON);

const repo = new OutageRepository(pool);
const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'outage-service' });
});

app.use('/v1/schedules', schedulesRouter(repo));
app.use('/v1/tokens', tokensRouter(repo));

// Admin: ручний тригер scrape
app.post('/v1/admin/scrape', async (_req, res) => {
  res.json({ message: 'scrape triggered' });
  await startScrapeScheduler(repo, config);
});

startScrapeScheduler(repo, config);
startReminderScheduler(repo);

app.listen(parseInt(config.HTTP_PORT), () => {
  console.log(`outage-service listening on :${config.HTTP_PORT}`);
});
