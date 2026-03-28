import * as admin from 'firebase-admin';
import * as fs from 'fs';

let initialized = false;
let mockMode = false;

export function initFirebase(credentialsJSON: string): void {
  if (initialized) return;
  try {
    // Пріоритет: GOOGLE_APPLICATION_CREDENTIALS (файл) > inline JSON
    const filePath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    let credential: admin.credential.Credential;

    if (filePath && fs.existsSync(filePath)) {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      credential = admin.credential.cert(raw);
      console.log('[fcm] Using credentials file:', filePath);
    } else {
      const parsed = JSON.parse(credentialsJSON);
      if (!parsed.private_key || parsed.project_id === 'placeholder') {
        console.warn('[fcm] Mock mode — push notifications disabled');
        mockMode = true;
        initialized = true;
        return;
      }
      credential = admin.credential.cert(parsed);
    }

    admin.initializeApp({ credential });
    initialized = true;
    console.log('[fcm] Firebase initialized, project:', admin.app().options.projectId ?? 'unknown');
  } catch (err) {
    console.warn('[fcm] Init failed, mock mode:', err);
    mockMode = true;
    initialized = true;
  }
}

export async function sendToToken(
  token: string,
  title: string,
  body: string,
  data: Record<string, string> = {}
): Promise<void> {
  if (mockMode) {
    console.log(`[fcm:mock] → token=${token.slice(0, 12)}... title="${title}"`);
    return;
  }
  await admin.messaging().send({
    token,
    notification: { title, body },
    data,
    android: { priority: 'high' },
    apns: { headers: { 'apns-priority': '10' }, payload: { aps: { sound: 'default' } } },
  });
}

export async function sendToTokensBatch(
  tokens: string[],
  title: string,
  body: string,
  data: Record<string, string> = {}
): Promise<void> {
  if (mockMode) {
    console.log(`[fcm:mock] → ${tokens.length} tokens title="${title}"`);
    return;
  }
  const BATCH = 500;
  for (let i = 0; i < tokens.length; i += BATCH) {
    await admin.messaging().sendEachForMulticast({
      tokens: tokens.slice(i, i + BATCH),
      notification: { title, body },
      data,
      android: { priority: 'high' },
    });
  }
}
