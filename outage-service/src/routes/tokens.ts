import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { OutageRepository } from '../repositories/outage.repo';

const registerSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(['ios', 'android']),
  group_number: z.number().int().min(1).max(12),
  subgroup: z.string().nullable().optional(),
  reminder_minutes_before: z.number().int().min(5).max(120).default(30),
});

export function tokensRouter(repo: OutageRepository): Router {
  const router = Router();

  router.post('/', async (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'INVALID_INPUT', message: parsed.error.flatten() });
      return;
    }
    const { token, platform, group_number, subgroup, reminder_minutes_before } = parsed.data;
    await repo.registerToken(token, platform, group_number, subgroup ?? null, reminder_minutes_before);
    res.status(201).end();
  });

  router.delete('/:token', async (req: Request, res: Response) => {
    await repo.unregisterToken(req.params.token);
    res.status(204).end();
  });

  return router;
}
