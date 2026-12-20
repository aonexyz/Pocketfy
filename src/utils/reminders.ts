import { Capacitor } from '@capacitor/core';
import { LocalNotifications, Schedule } from '@capacitor/local-notifications';
import { Transaction } from '../types';

const CHANNEL_ID = 'pocketfy_reminders';
let queue: Promise<void> = Promise.resolve();

function notificationId(txId: string): number {
  let hash = 0;
  for (const ch of txId) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(hash) || 1;
}

function parseTime(raw: string | undefined) {
  const match = (raw ?? '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return { hour: 9, minute: 0 };
  let hour = Number(match[1]);
  const period = match[3]?.toUpperCase();
  if (period === 'PM' && hour < 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;
  return { hour, minute: Number(match[2]) };
}

function buildSchedule(tx: Transaction): Schedule {
  const { hour, minute } = parseTime(tx.reminderTime || tx.time);
  const [y, m, d] = (tx.reminderDate || tx.date).split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (tx.repeatFrequency === 'Once') {
    return { at: new Date(y, m - 1, d, hour, minute), allowWhileIdle: true };
  }
  const on: NonNullable<Schedule['on']> = { hour, minute };
  if (tx.repeatFrequency === 'Weekly') on.weekday = date.getDay() + 1;
  if (tx.repeatFrequency === 'Monthly') on.day = date.getDate();
  if (tx.repeatFrequency === 'Yearly') {
    on.month = date.getMonth(); // Android: 0 = January
    on.day = date.getDate();
  }
  return { on, allowWhileIdle: true };
}

async function sync(transactions: Transaction[], enabled: boolean, currency: string) {
  const { notifications: pending } = await LocalNotifications.getPending();
  const old = pending.filter((n) => n.extra?.kind === 'reminder');
  if (old.length) {
    await LocalNotifications.cancel({ notifications: old.map((n) => ({ id: n.id })) });
  }
  const now = Date.now();
  const due = transactions.filter((t) => {
    if (!t.repeatFrequency || t.repeatFrequency === 'None') return false;
    if (t.repeatFrequency !== 'Once') return true;
    const at = buildSchedule(t).at;
    return !!at && at.getTime() > now;
  });
  if (!enabled || !due.length) return;

  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Reminders',
    importance: 4,
    vibration: true,
  });
  await LocalNotifications.schedule({
    notifications: due.map((tx) => ({
      id: notificationId(tx.id),
      channelId: CHANNEL_ID,
      title: `${tx.title || tx.categoryName} reminder`,
      body: `${currency}${tx.amount.toLocaleString('en-US')} · ${tx.walletName}`,
      schedule: buildSchedule(tx),
      extra: { kind: 'reminder' },
    })),
  });
}

export function syncReminders(transactions: Transaction[], enabled: boolean, currency: string) {
  if (!Capacitor.isNativePlatform()) return;
  queue = queue
    .then(() => sync(transactions, enabled, currency))
    .catch((err) => console.warn('Reminder sync failed', err));
}
