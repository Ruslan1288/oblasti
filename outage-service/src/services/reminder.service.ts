import * as cron from 'node-cron';
import { OutageRepository } from '../repositories/outage.repo';
import { sendToToken } from '../notifications/fcm';

export function startReminderScheduler(repo: OutageRepository): void {
  // Щохвилини перевіряємо чи є токени що потребують нагадування
  cron.schedule('* * * * *', async () => {
    try {
      const due = await repo.findTokensDueForReminder();
      if (due.length === 0) return;

      console.log(`[reminders] Sending ${due.length} outage reminders`);

      await Promise.allSettled(
        due.map(async (entry) => {
          const title = '💡 Незабаром відключення світла';
          const body = `Відключення о ${entry.startTime}. Зарядіть пристрої та ліхтарики.`;
          await sendToToken(entry.token, title, body, {
            screen: 'outage',
            group: String(entry.groupNumber),
            date: entry.date,
            start_time: entry.startTime,
          });
        })
      );
    } catch (err) {
      console.error('[reminders] Error:', err);
    }
  });

  console.log('[reminders] Reminder scheduler started (every minute)');
}
