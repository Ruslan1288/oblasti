'use client';

import { useState, useEffect } from 'react';
import { API } from '@/lib/api';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

type PushState = 'unsupported' | 'loading' | 'denied' | 'subscribed' | 'unsubscribed' | 'error';

export default function WebPushSubscriber({ region }: { region: string }) {
  const [state, setState] = useState<PushState>('loading');

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setState('unsupported');
      return;
    }
    if (Notification.permission === 'denied') {
      setState('denied');
      return;
    }
    navigator.serviceWorker.getRegistration('/sw.js').then((reg) => {
      if (!reg) { setState('unsubscribed'); return; }
      reg.pushManager.getSubscription().then((sub) => {
        setState(sub ? 'subscribed' : 'unsubscribed');
      }).catch(() => setState('unsubscribed'));
    }).catch(() => setState('unsubscribed'));
  }, []);

  async function subscribe() {
    setState('loading');
    try {
      if (Notification.permission === 'denied') { setState('denied'); return; }

      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState('denied'); return; }

      const keyRes = await fetch(`${API.alarm}/v1/webpush/vapid-key`);
      if (!keyRes.ok) throw new Error(`VAPID key fetch failed: ${keyRes.status}`);
      const { key } = await keyRes.json();

      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key) as unknown as BufferSource,
      });

      const subRes = await fetch(`${API.alarm}/v1/webpush/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON(), oblast_name: region }),
      });
      if (!subRes.ok) throw new Error(`Subscribe failed: ${subRes.status}`);
      setState('subscribed');
    } catch (e) {
      console.error('[WebPush] Subscribe failed:', e);
      setState('error');
    }
  }

  async function unsubscribe() {
    setState('loading');
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch(`${API.alarm}/v1/webpush/unsubscribe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
      }
      setState('unsubscribed');
    } catch (e) {
      console.error('[WebPush] Unsubscribe failed:', e);
      setState('error');
    }
  }

  if (state === 'unsupported') return null;

  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-purple-500/20">
        <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 24 24">
          <path fillRule="evenodd" d="M5.25 9a6.75 6.75 0 0113.5 0v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 01-.297 1.206c-1.544.57-3.16.99-4.831 1.243a3.75 3.75 0 11-7.48 0 24.585 24.585 0 01-4.831-1.244.75.75 0 01-.298-1.205A8.217 8.217 0 005.25 9.75V9zm4.502 8.9a2.25 2.25 0 104.496 0 25.057 25.057 0 01-4.496 0z" clipRule="evenodd" />
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-text-1">Web-сповіщення</p>
        <p className="text-xs text-text-4 mt-0.5">
          {state === 'denied' ? 'Заблоковано в налаштуваннях браузера'
            : state === 'subscribed' ? `Увімкнено для ${region}`
            : state === 'error' ? 'Помилка підключення — спробуйте ще раз'
            : 'Сповіщення у браузері'}
        </p>
      </div>
      {state === 'denied' ? (
        <span className="text-xs text-text-4">Заблоковано</span>
      ) : (
        <button
          onClick={state === 'subscribed' ? unsubscribe : subscribe}
          disabled={state === 'loading'}
          className={`w-12 h-7 rounded-full transition-colors relative shrink-0 overflow-hidden ${state === 'subscribed' ? 'bg-blue-500' : state === 'error' ? 'bg-red-500/40' : 'bg-border-ui'} disabled:opacity-50`}
        >
          <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${state === 'subscribed' ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      )}
    </div>
  );
}
