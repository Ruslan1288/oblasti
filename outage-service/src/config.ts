import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  FIREBASE_CREDENTIALS_JSON: z.string().min(1),
  DTEK_SCRAPE_URL: z.string().url().default('https://grids.dtek.com/en/consumers/kyiv-region/'),
  DTEK_SCRAPE_MOCK: z.string().optional().transform(v => v === 'true'),
  SCRAPE_CRON: z.string().default('0 6,14 * * *'),
  HTTP_PORT: z.string().default('8083'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  TZ: z.string().default('Europe/Kyiv'),
});

export type Config = z.infer<typeof schema>;

export function loadConfig(): Config {
  // Railway injects PORT — use it if HTTP_PORT not set
  if (process.env.PORT && !process.env.HTTP_PORT) {
    process.env.HTTP_PORT = process.env.PORT;
  }
  const result = schema.safeParse(process.env);
  if (!result.success) {
    throw new Error('Invalid config: ' + JSON.stringify(result.error.flatten().fieldErrors));
  }
  return result.data;
}
