import axios from 'axios';
import * as cheerio from 'cheerio';
import { OutageWindow } from '../models/outage';

// Змінюємо лише цей селектор якщо DTEK оновив HTML
const TABLE_SELECTOR = 'table.schedule-table, table[class*="schedule"], .outage-schedule table';

export interface ScrapeResult {
  windows: Omit<OutageWindow, 'id' | 'createdAt'>[];
  rawHtml: string;
}

export async function scrapeDtek(url: string): Promise<ScrapeResult> {
  const response = await axios.get<string>(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; KyivOblastSafetyBot/1.0)',
      'Accept-Language': 'uk,en;q=0.9',
    },
    timeout: 30_000,
    responseType: 'text',
  });

  return parseScheduleHtml(response.data);
}

export async function scrapeDtekFromFile(html: string): Promise<ScrapeResult> {
  return parseScheduleHtml(html);
}

function parseScheduleHtml(html: string): ScrapeResult {
  const $ = cheerio.load(html);
  const windows: Omit<OutageWindow, 'id' | 'createdAt'>[] = [];
  const today = new Date().toISOString().split('T')[0];

  const table = $(TABLE_SELECTOR).first();

  if (!table.length) {
    // Fallback: шукаємо будь-яку таблицю з даними графіку
    console.warn('[dtek-scraper] Primary selector not found, trying fallback');
    return { windows: [], rawHtml: html };
  }

  // Парсимо заголовки стовпців (часові проміжки)
  const timeSlots: string[] = [];
  table.find('thead tr th, thead tr td').each((_, el) => {
    const text = $(el).text().trim();
    if (/\d{1,2}:\d{2}/.test(text)) {
      timeSlots.push(text);
    }
  });

  // Парсимо рядки (групи)
  table.find('tbody tr').each((_, row) => {
    const cells = $(row).find('td');
    if (cells.length === 0) return;

    // Перша клітинка — номер групи
    const groupText = $(cells[0]).text().trim();
    const groupMatch = groupText.match(/^(\d+)([A-Za-z]?)$/);
    if (!groupMatch) return;

    const groupNumber = parseInt(groupMatch[1], 10);
    const subgroup = groupMatch[2] || null;

    // Решта клітинок — статус по часових слотах
    cells.each((i, cell) => {
      if (i === 0) return; // пропускаємо перший стовпець (номер групи)

      const slotIndex = i - 1;
      if (slotIndex >= timeSlots.length) return;

      const cellClass = $(cell).attr('class') || '';
      const cellText = $(cell).text().trim().toLowerCase();

      let type: 'definite' | 'possible' | null = null;
      if (cellClass.includes('definite') || cellText.includes('відключення')) {
        type = 'definite';
      } else if (cellClass.includes('possible') || cellText.includes('можливо')) {
        type = 'possible';
      }

      if (!type) return;

      // Визначаємо часовий проміжок
      const [startTime, endTime] = parseTimeSlot(timeSlots[slotIndex]);
      if (!startTime || !endTime) return;

      windows.push({ groupNumber, subgroup, date: today, startTime, endTime, type });
    });
  });

  return { windows, rawHtml: html };
}

function parseTimeSlot(slot: string): [string, string] | [null, null] {
  // Формат: "00:00-01:00" або "00:00 - 01:00"
  const match = slot.match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
  if (!match) return [null, null];
  return [normalizeTime(match[1]), normalizeTime(match[2])];
}

function normalizeTime(t: string): string {
  const [h, m] = t.split(':');
  return `${h.padStart(2, '0')}:${m}`;
}
