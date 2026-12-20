import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { Transaction, Wallet } from '../types';

interface PocketfyWidgetPlugin {
  update(data: Record<string, string>): Promise<void>;
  getInsets(): Promise<{ top: number; bottom: number; left: number; right: number }>;
  setTheme(data: { bg: string; light: boolean }): Promise<void>;
  addListener(event: 'addExpense', callback: () => void): Promise<PluginListenerHandle>;
}

const PocketfyWidget = registerPlugin<PocketfyWidgetPlugin>('PocketfyWidget');

export function updateWidget(
  wallets: Wallet[],
  transactions: Transaction[],
  currency: string,
  font: string
) {
  if (!Capacitor.isNativePlatform()) return;
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const date = `${month}-${pad(now.getDate())}`;
  const short = now.toLocaleDateString('en-US', { month: 'short' });
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const money = (n: number) => `${currency}${Math.abs(n).toLocaleString('en-US')}`;
  const total = (type: 'income' | 'expense', prefix: string) =>
    money(
      transactions
        .filter((t) => t.type === type && t.date.startsWith(prefix))
        .reduce((sum, t) => sum + t.amount, 0)
    );
  const sumOf = (type: 'income' | 'expense', prefix: string) =>
    transactions
      .filter((t) => t.type === type && t.date.startsWith(prefix))
      .reduce((sum, t) => sum + t.amount, 0);
  const monthIncomeNum = sumOf('income', month);
  const monthExpenseNum = sumOf('expense', month);
  const balance = wallets.reduce((sum, w) => sum + w.balance, 0);

  PocketfyWidget.update({
    balance: `${balance < 0 ? '-' : ''}${money(balance)}`,
    monthIncome: total('income', month),
    monthExpense: total('expense', month),
    todayIncome: total('income', date),
    todayExpense: total('expense', date),
    zero: money(0),
    ratio: String(
      monthIncomeNum > 0 ? Math.round((monthExpenseNum / monthIncomeNum) * 100) : 0
    ),
    range: `${short} 1 – ${short} ${lastDay}`,
    font,
    date,
  }).catch((err) => console.warn('Widget update failed', err));
}

export function onWidgetAddExpense(callback: () => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  const listener = PocketfyWidget.addListener('addExpense', callback);
  return () => {
    void listener.then((handle) => handle.remove());
  };
}

export function applySystemBars(bg: string, light: boolean) {
  if (!Capacitor.isNativePlatform()) return;
  PocketfyWidget.setTheme({ bg, light }).catch(() => {});
}

export function initInsets() {
  if (!Capacitor.isNativePlatform()) return;
  const pull = () =>
    PocketfyWidget.getInsets()
      .then((i) => {
        const st = document.documentElement.style;
        st.setProperty('--sa-top', `${i.top}px`);
        st.setProperty('--sa-bottom', `${i.bottom}px`);
        st.setProperty('--sa-left', `${i.left}px`);
        st.setProperty('--sa-right', `${i.right}px`);
      })
      .catch(() => {});
  pull();
  setTimeout(pull, 400);
  document.addEventListener('visibilitychange', pull);
}
