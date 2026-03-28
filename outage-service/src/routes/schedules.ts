import { Router, Request, Response } from 'express';
import { OutageRepository } from '../repositories/outage.repo';

export function schedulesRouter(repo: OutageRepository): Router {
  const router = Router();

  // GET /v1/schedules/group/:group?date=YYYY-MM-DD
  router.get('/group/:group', async (req: Request, res: Response) => {
    const groupNumber = parseInt(req.params.group, 10);
    if (isNaN(groupNumber)) {
      res.status(400).json({ code: 'INVALID_INPUT', message: 'Invalid group number' });
      return;
    }
    const date = req.query.date as string || new Date().toISOString().split('T')[0];
    const windows = await repo.getWindowsByGroup(groupNumber, null, date);
    res.json({ groupNumber, subgroup: null, windows });
  });

  // GET /v1/schedules/group/:group/:subgroup?date=YYYY-MM-DD
  router.get('/group/:group/:subgroup', async (req: Request, res: Response) => {
    const groupNumber = parseInt(req.params.group, 10);
    const subgroup = req.params.subgroup;
    if (isNaN(groupNumber)) {
      res.status(400).json({ code: 'INVALID_INPUT', message: 'Invalid group number' });
      return;
    }
    const date = req.query.date as string || new Date().toISOString().split('T')[0];
    const windows = await repo.getWindowsByGroup(groupNumber, subgroup, date);
    res.json({ groupNumber, subgroup, windows });
  });

  // GET /v1/schedules/address?street=...&house=...&date=...
  router.get('/address', async (req: Request, res: Response) => {
    const street = req.query.street as string;
    const house = parseInt(req.query.house as string, 10);

    if (!street || isNaN(house)) {
      res.status(400).json({ code: 'INVALID_INPUT', message: 'street and house are required' });
      return;
    }

    const group = await repo.resolveGroupByAddress(street, house);
    if (!group) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Address not found in outage groups' });
      return;
    }

    const date = req.query.date as string || new Date().toISOString().split('T')[0];
    const windows = await repo.getWindowsByGroup(group.groupNumber, group.subgroup, date);
    res.json({ ...group, windows });
  });

  return router;
}
