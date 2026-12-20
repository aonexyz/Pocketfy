import { syncReminders } from './utils/reminders';
import { APP_VERSION } from './version';
import { UpdateModal } from './components/UpdateModal';
import { checkForUpdate, SHOW_UPDATE_EVENT, UpdateInfo } from './utils/updates';
import { applySystemBars, onWidgetAddExpense, updateWidget } from './utils/widget';
import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ActiveTab,
  AnalyticsPeriod,
  Budget,
  BudgetPeriodType,
  Category,
  SavingsGoal,
  Transaction,
  UserSettings,
  Wallet,
} from './types';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
} from './data/defaults';
import { HomeView } from './components/HomeView';
import { WalletsView } from './components/WalletsView';
import { AnalyticsView } from './components/AnalyticsView';
import { ProfileView } from './components/ProfileView';
import { BudgetView } from './components/BudgetView';
import { SavingsGoalsView } from './components/SavingsGoalsView';
import { CategoriesView } from './components/CategoriesView';
import { SearchView } from './components/SearchView';
import { BottomNav } from './components/BottomNav';
import {
  AboutModal,
  AddTransactionModal,
  SearchModal,
  SettingsModal,
  TransferModal,
  WalletModal,
} from './components/Modals';

import {
  formatIsoDateDisplay,
  getDeviceCurrentTimeFormatted,
  getDeviceTodayIso,
  setGlobalAppPreferences,
  triggerHaptic,
} from './components/PocketfyCalendarModal';
import { formatCurrency } from './data/defaults';
import { AppLockScreen } from './components/AppLockScreen';
import {
  OnboardingModal,
  OnboardingResult,
} from './components/OnboardingModal';
import { useAppLocalization } from './utils/i18n';
import {
  buildTransactionsCsvBlob,
  buildTransactionsExcelBlob,
  buildTransactionsPdfBlob,
} from './utils/exportReport';

const STORAGE_KEY = 'pocketfy_v6_demo_store';
const LEGACY_STORAGE_KEY = 'pocketfy_v5_demo_store';

const makeCleanWallets = (): Wallet[] => [
  {
    id: 'wallet_cash',
    name: 'Cash',
    type: 'Cash',
    balance: 0,
    openingBalance: 0,
    color: '#10B981',
    icon: 'banknote',
    currency: '৳',
  },
];
const ONBOARDING_COMPLETED_KEY = 'pocketfy_has_completed_onboarding';
const SELECTED_WALLET_STORAGE_KEY = 'pocketfy_last_selected_wallet_id';
const ANALYTICS_PERIOD_STORAGE_KEY = 'pocketfy_last_analytics_period';
const VALID_ANALYTICS_PERIODS: AnalyticsPeriod[] = [
  'Daily',
  'Weekly',
  'Monthly',
  'Yearly',
];

const TAB_LIST: ActiveTab[] = ['home', 'wallets', 'analytics', 'profile'];

const TAB_ORDER: Record<ActiveTab, number> = {
  home: 0,
  wallets: 1,
  analytics: 2,
  profile: 3,
};

// Smooth easeOutQuart curve (450ms) for graceful slow-in, soft-settle page transitions
const EASE_OUT_CUBIC: [number, number, number, number] = [0.16, 1, 0.3, 1];
const PAGE_TRANSITION_DURATION = 0.45;
const SLIDE_OFFSET_PX = 24;

type SubPage = null | 'budget' | 'savings' | 'categories' | 'search';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [outgoingTab, setOutgoingTab] = useState<ActiveTab | null>(null);
  const [activeSubPage, setActiveSubPage] = useState<SubPage>(null);
  const [isSubPageClosing, setIsSubPageClosing] = useState<boolean>(false);
  const [subPageAutoOpenModal, setSubPageAutoOpenModal] =
    useState<boolean>(false);
  const transitionTimeoutRef = useRef<number | null>(null);
  const subPageTimeoutRef = useRef<number | null>(null);
  const [tabResetCounts, setTabResetCounts] = useState<
    Record<ActiveTab, number>
  >({
    home: 0,
    wallets: 0,
    analytics: 0,
    profile: 0,
  });

  // Each tab and subpage has its own persistent scroll container so scroll position is preserved when returning from sub-screens/modals, and reset cleanly to top on bottom-nav tab switches
  const tabScrollRefs = useRef<Record<ActiveTab, HTMLDivElement | null>>({
    home: null,
    wallets: null,
    analytics: null,
    profile: null,
  });
  const subPageScrollRef = useRef<HTMLDivElement | null>(null);
  const swipeTouchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    ignore: boolean;
  } | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getDeviceTodayIso()
  );

  const [wallets, setWallets] = useState<Wallet[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.wallets)) {
          return parsed.wallets;
        }
      }
    } catch {
      // ignore storage errors
    }
    return makeCleanWallets();
  });

  const [selectedWalletId, setSelectedWalletId] = useState<string>(() => {
    try {
      const stored = localStorage.getItem(SELECTED_WALLET_STORAGE_KEY);
      let candidate = stored;
      if (!candidate) {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.selectedWalletId === 'string') {
            candidate = parsed.selectedWalletId;
          }
        }
      }
      if (
        candidate &&
        (candidate === 'all' || wallets.some((w) => w.id === candidate))
      ) {
        return candidate;
      }
    } catch {
      // ignore storage errors
    }
    return 'all';
  });

  const [analyticsPeriod, setAnalyticsPeriod] = useState<AnalyticsPeriod>(
    () => {
      try {
        const stored = localStorage.getItem(ANALYTICS_PERIOD_STORAGE_KEY);
        let candidate: unknown = stored;
        if (!candidate) {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            candidate = parsed.analyticsPeriod;
          }
        }
        if (
          typeof candidate === 'string' &&
          VALID_ANALYTICS_PERIODS.includes(candidate as AnalyticsPeriod)
        ) {
          return candidate as AnalyticsPeriod;
        }
      } catch {
        // ignore storage errors
      }
      return 'Monthly';
    }
  );

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.transactions)) {
          return parsed.transactions;
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed.categories) &&
          parsed.categories.length >= 30
        ) {
          return parsed.categories;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_CATEGORIES;
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.budgets)) {
          return parsed.budgets;
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.savingsGoals)) {
          return parsed.savingsGoals;
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.settings) {
          const rawFont = parsed.settings.fontStyle;
          const normalizedFont: UserSettings['fontStyle'] =
            rawFont === 'Monospace'
              ? 'Monospace'
              : rawFont === 'Comic Sans' ||
                rawFont === 'Dot Matrix' ||
                rawFont === 'Pixel / Retro'
              ? 'Comic Sans'
              : 'Default';
          const normalizedPin =
            typeof parsed.settings.pinCode === 'string'
              ? parsed.settings.pinCode.replace(/\D/g, '').slice(0, 4)
              : '';
          return {
            ...DEFAULT_SETTINGS,
            ...parsed.settings,
            fontStyle: normalizedFont,
            pinCode: normalizedPin,
            pinLength: 4,
          };
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  // Synchronously keep global date/time/haptic/notification/theme/font preferences in sync on every render
  setGlobalAppPreferences({
    dateFormat: settings.dateFormat,
    timeFormat: settings.timeFormat,
    hapticFeedback: settings.hapticFeedback,
    notifications: settings.notifications,
    themeMode: settings.themeMode || 'AMOLED Dark',
    fontStyle: settings.fontStyle || 'Default',
  });

  useAppLocalization(settings.language);

  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(
    () => {
      try {
        if (localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true') {
          return true;
        }
        const raw =
          localStorage.getItem(STORAGE_KEY) ||
          localStorage.getItem(LEGACY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.settings?.hasCompletedOnboarding === true) {
            return true;
          }
        }
      } catch {
        // ignore
      }
      return false;
    }
  );

  const handleCompleteOnboarding = useCallback((result: OnboardingResult) => {
    try {
      localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
    } catch {
      // ignore
    }
    setHasCompletedOnboarding(true);
    setSettings((prev) => ({
      ...prev,
      userName: result.userName,
      language: result.language,
      currencySymbol: result.currencySymbol,
      currencyCode: result.currencyCode,
      hasCompletedOnboarding: true,
    }));
    setWallets((prev) =>
      prev.map((w) => ({
        ...w,
        currency: result.currencySymbol,
      }))
    );
  }, []);

  const isLockConfigured = Boolean(
    (settings.appLockEnabled || settings.pinLock || settings.biometricLock) &&
      ((settings.appLockMethod === 'pin' || settings.pinLock)
        ? Boolean(settings.pinCode && settings.pinCode.length === 4)
        : settings.appLockMethod === 'fingerprint' || settings.biometricLock)
  );

  // Require authentication every time Pocketfy is opened when App Lock is enabled
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => isLockConfigured);
  const backgroundedAtRef = useRef<number | null>(null);
  const backgroundLockTimerRef = useRef<number | null>(null);

  // Background-Only Auto-Lock Timeout:
  // - Never start or run the countdown while the app is open in the foreground.
  // - Start/restart the countdown ONLY when the user leaves or minimizes the app (background state).
  // - If the user returns before the timeout expires, cancel the timer and continue normally.
  // - If the timeout expires while in the background, require authentication upon return.
  useEffect(() => {
    if (!isLockConfigured) {
      backgroundedAtRef.current = null;
      if (backgroundLockTimerRef.current !== null) {
        window.clearTimeout(backgroundLockTimerRef.current);
        backgroundLockTimerRef.current = null;
      }
      return;
    }

    const timeoutLabel = settings.autoLock || 'Immediately';
    const timeoutMs =
      timeoutLabel === 'After 1 minute'
        ? 60_000
        : timeoutLabel === 'After 5 minutes'
        ? 300_000
        : timeoutLabel === 'After 15 minutes'
        ? 900_000
        : 0;

    const clearBackgroundTimer = () => {
      if (backgroundLockTimerRef.current !== null) {
        window.clearTimeout(backgroundLockTimerRef.current);
        backgroundLockTimerRef.current = null;
      }
    };

    const handleAppBackgrounded = () => {
      // Do not treat native system biometric prompt overlay as app backgrounding
      if (typeof window !== 'undefined' && window.__pocketfyBiometricPromptActive) {
        return;
      }
      clearBackgroundTimer();
      const now = Date.now();
      backgroundedAtRef.current = now;

      if (timeoutMs === 0) {
        setIsAppLocked(true);
      } else {
        backgroundLockTimerRef.current = window.setTimeout(() => {
          if (document.visibilityState === 'hidden') {
            setIsAppLocked(true);
          }
          backgroundLockTimerRef.current = null;
        }, timeoutMs);
      }
    };

    const handleAppResumed = () => {
      clearBackgroundTimer();
      if (backgroundedAtRef.current !== null) {
        const elapsedMs = Date.now() - backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        if (timeoutMs === 0 || elapsedMs >= timeoutMs) {
          setIsAppLocked(true);
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleAppBackgrounded();
      } else if (document.visibilityState === 'visible') {
        handleAppResumed();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleAppBackgrounded);
    window.addEventListener('pageshow', handleAppResumed);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleAppBackgrounded);
      window.removeEventListener('pageshow', handleAppResumed);
      clearBackgroundTimer();
    };
  }, [isLockConfigured, settings.autoLock]);

  // Active modals
  const [modal, setModal] = useState<
    null | 'addTx' | 'search' | 'addWallet' | 'transfer' | 'settings' | 'about'
  >(null);
  const [quickCategoryId, setQuickCategoryId] = useState<string | undefined>(
    undefined
  );
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const openSubPage = useCallback(
    (subPage: Exclude<SubPage, null>, autoOpenModal = false) => {
      if (subPageTimeoutRef.current !== null) {
        window.clearTimeout(subPageTimeoutRef.current);
      }
      setIsSubPageClosing(false);
      setSubPageAutoOpenModal(autoOpenModal);
      setActiveSubPage(subPage);
    },
    []
  );

  const closeSubPage = useCallback(() => {
    setIsSubPageClosing(true);
    setActiveSubPage(null);
    if (subPageTimeoutRef.current !== null) {
      window.clearTimeout(subPageTimeoutRef.current);
    }
    subPageTimeoutRef.current = window.setTimeout(() => {
      setIsSubPageClosing(false);
    }, 480);
  }, []);

  useEffect(() => {
    if (
      selectedWalletId !== 'all' &&
      !wallets.some((w) => w.id === selectedWalletId)
    ) {
      setSelectedWalletId('all');
    }
  }, [wallets, selectedWalletId]);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTED_WALLET_STORAGE_KEY, selectedWalletId);
    } catch {
      // ignore storage errors
    }
  }, [selectedWalletId]);

  useEffect(() => {
    try {
      localStorage.setItem(ANALYTICS_PERIOD_STORAGE_KEY, analyticsPeriod);
    } catch {
      // ignore storage errors
    }
  }, [analyticsPeriod]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          wallets,
          transactions,
          categories,
          budgets,
          savingsGoals,
          settings,
          selectedWalletId,
          analyticsPeriod,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    wallets,
    transactions,
    categories,
    budgets,
    savingsGoals,
    settings,
    selectedWalletId,
    analyticsPeriod,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const dispatchLocalNotification = useCallback(
    (title: string, body: string) => {
      if (settings.notifications === false) return;
      // Shudhu app er vitore toast. Phone notification shudhu Reminder e ashbe.
      showToast(`${title}: ${body}`);
    },
    [settings.notifications, showToast]
  );



  const handleSelectTab = useCallback(
    (nextTab: ActiveTab) => {
      const hadSubPage = activeSubPage !== null;
      if (hadSubPage) {
        setIsSubPageClosing(true);
        setActiveSubPage(null);
        setSubPageAutoOpenModal(false);
        if (subPageTimeoutRef.current !== null) {
          window.clearTimeout(subPageTimeoutRef.current);
        }
        subPageTimeoutRef.current = window.setTimeout(() => {
          setIsSubPageClosing(false);
        }, 480);
      }

      if (nextTab === activeTab) {
        setTabResetCounts((prev) => ({
          ...prev,
          [activeTab]: prev[activeTab] + 1,
        }));
        requestAnimationFrame(() => {
          tabScrollRefs.current[activeTab]?.scrollTo({
            top: 0,
            left: 0,
            behavior: 'smooth',
          });
        });
        return;
      }

      const prevTab = activeTab;

      // Immediately reset destination tab's nested sub-views & scroll offset to top (0.0)
      setTabResetCounts((prev) => ({
        ...prev,
        [nextTab]: prev[nextTab] + 1,
      }));
      const nextScroller = tabScrollRefs.current[nextTab];
      if (nextScroller) {
        nextScroller.scrollTop = 0;
      }
      requestAnimationFrame(() => {
        const scroller = tabScrollRefs.current[nextTab];
        if (scroller) {
          scroller.scrollTop = 0;
        }
      });

      setOutgoingTab(prevTab);
      setActiveTab(nextTab);

      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
      }
      transitionTimeoutRef.current = window.setTimeout(() => {
        setOutgoingTab(null);
        // Reset departed tab's nested sub-views & scroll offset cleanly after fade-out completes
        setTabResetCounts((prev) => ({
          ...prev,
          [prevTab]: prev[prevTab] + 1,
        }));
        const prevScroller = tabScrollRefs.current[prevTab];
        if (prevScroller) {
          prevScroller.scrollTop = 0;
        }
      }, 220);
    },
    [activeTab, activeSubPage]
  );

  const handleShiftDate = useCallback((days: number) => {
    setSelectedDate((prevDate) => {
      const [y, m, d] = prevDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      dt.setDate(dt.getDate() + days);
      return [
        dt.getFullYear(),
        String(dt.getMonth() + 1).padStart(2, '0'),
        String(dt.getDate()).padStart(2, '0'),
      ].join('-');
    });
  }, []);

  const handleSelectDate = useCallback((isoDate: string) => {
    setSelectedDate(isoDate);
  }, []);

  const applyTxToWallets = (
    walletList: Wallet[],
    tx: Transaction,
    revert = false
  ): Wallet[] => {
    const sign = revert ? -1 : 1;
    return walletList.map((w) => {
      if (tx.type === 'transfer') {
        if (w.id === tx.walletId) {
          return { ...w, balance: w.balance - tx.amount * sign };
        }
        if (tx.toWalletId && w.id === tx.toWalletId) {
          return { ...w, balance: w.balance + tx.amount * sign };
        }
        return w;
      }
      if (w.id === tx.walletId) {
        const delta = tx.type === 'income' ? tx.amount : -tx.amount;
        return { ...w, balance: w.balance + delta * sign };
      }
      return w;
    });
  };

  const handleSaveTransaction = (
    newTx: Omit<Transaction, 'id'>,
    existingId?: string
  ) => {
    triggerHaptic('success');
    if (existingId) {
      const oldTx = transactions.find((t) => t.id === existingId);
      const updatedTx: Transaction = { ...newTx, id: existingId };
      setTransactions((prev) =>
        prev.map((t) => (t.id === existingId ? updatedTx : t))
      );
      if (oldTx) {
        setWallets((prev) => {
          const reverted = applyTxToWallets(prev, oldTx, true);
          return applyTxToWallets(reverted, updatedTx, false);
        });
      }
      setEditingTx(null);
      showToast('Transaction updated');
      return;
    }

    const tx: Transaction = {
      ...newTx,
      id: `tx_${Date.now()}`,
    };
    const nextTransactions = [tx, ...transactions];
    const nextWallets = applyTxToWallets(wallets, tx, false);
    setTransactions(nextTransactions);
    setWallets(nextWallets);

    // Check real-time notification triggers if notifications are enabled
    if (settings.notifications !== false && tx.type === 'expense') {
      const sym = settings.currencySymbol || '৳';
      const ymPrefix = tx.date.slice(0, 7);
      const monthExp = nextTransactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(ymPrefix))
        .reduce((s, t) => s + t.amount, 0);
      const overallLimit =
        budgets.find(
          (b) =>
            b.periodType === 'overallMonthly' ||
            b.categoryId === 'overallMonthly'
        )?.limit || 0;

      const updatedWallet = nextWallets.find((w) => w.id === tx.walletId);

      if (overallLimit > 0 && monthExp > overallLimit) {
        dispatchLocalNotification(
          'Budget Exceeded',
          `Monthly spending (${formatCurrency(monthExp, sym)}) exceeded ${formatCurrency(overallLimit, sym)}`
        );
        return;
      }
      if (overallLimit > 0 && monthExp >= overallLimit * 0.8) {
        dispatchLocalNotification(
          'Budget Warning',
          `You've used ${Math.round((monthExp / overallLimit) * 100)}% of your monthly budget`
        );
        return;
      }
      if (tx.amount >= 10000) {
        dispatchLocalNotification(
          'Large Expense Alert',
          `${tx.title}: ${formatCurrency(tx.amount, sym)}`
        );
        return;
      }
      if (updatedWallet && updatedWallet.balance < 2000) {
        dispatchLocalNotification(
          'Low Balance Warning',
          `${updatedWallet.name} balance is ${formatCurrency(updatedWallet.balance, sym)}`
        );
        return;
      }
    }

    showToast('Transaction saved');
  };

  const handleDuplicateTransaction = (id: string) => {
    const orig = transactions.find((t) => t.id === id);
    if (!orig) return;
    triggerHaptic('medium');
    const copy: Transaction = {
      ...orig,
      id: `tx_${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setTransactions((prev) => [copy, ...prev]);
    setWallets((prev) => applyTxToWallets(prev, copy, false));
    showToast('Transaction duplicated');
  };

  const handleDeleteTransaction = useCallback(
    (id: string) => {
      const tx = transactions.find((t) => t.id === id);
      if (!tx) return;
      triggerHaptic('warning');
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      setWallets((prev) => applyTxToWallets(prev, tx, true));
      showToast('Transaction deleted');
    },
    [transactions, showToast]
  );

  const handleClearTransactions = useCallback(() => {
    triggerHaptic('warning');
    setTransactions([]);
    showToast('Transaction history deleted');
  }, [showToast]);

  const handleResetApp = useCallback(() => {
    triggerHaptic('warning');
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(SELECTED_WALLET_STORAGE_KEY);
      localStorage.removeItem(ANALYTICS_PERIOD_STORAGE_KEY);
    } catch {
      // ignore
    }
    setWallets(makeCleanWallets());
    setTransactions([]);
    setCategories(DEFAULT_CATEGORIES);
    setBudgets([]);
    setSavingsGoals([]);
    setSettings({ ...DEFAULT_SETTINGS, hasCompletedOnboarding: true });
    setSelectedWalletId('all');
    setAnalyticsPeriod('Monthly');
    setSelectedDate(getDeviceTodayIso());
    showToast('App reset to defaults');
  }, [showToast]);

  const handleClearAllData = useCallback(() => {
    triggerHaptic('warning');
    const cleanWallets: Wallet[] = [
      {
        id: 'wallet_cash',
        name: 'Cash',
        type: 'Cash',
        balance: 0,
        openingBalance: 0,
        color: '#10B981',
        icon: 'banknote',
        currency: settings.currencySymbol || '৳',
      },
    ];
    setWallets(cleanWallets);
    setTransactions([]);
    setBudgets([]);
    setSavingsGoals([]);
    setCategories(DEFAULT_CATEGORIES);
    setSelectedWalletId('all');
    setSelectedDate(getDeviceTodayIso());
    showToast('All data cleared');
  }, [settings.currencySymbol, showToast]);

  const handleBackupData = useCallback(() => {
    triggerHaptic('success');
    const payload = {
      app: 'Pocketfy',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      wallets,
      transactions,
      categories,
      budgets,
      savingsGoals,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `pocketfy_backup_${getDeviceTodayIso()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Backup saved');
  }, [
    wallets,
    transactions,
    categories,
    budgets,
    savingsGoals,
    settings,
    showToast,
  ]);

  const handleRestoreBackupData = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson);
        const src = parsed.store && typeof parsed.store === 'object' ? parsed.store : parsed;

        if (Array.isArray(src.wallets)) {
          setWallets(src.wallets);
        }
        if (Array.isArray(src.transactions)) {
          setTransactions(src.transactions);
        }
        if (Array.isArray(src.categories) && src.categories.length > 0) {
          setCategories(src.categories);
        }
        if (Array.isArray(src.budgets)) {
          setBudgets(src.budgets);
        }
        if (Array.isArray(src.savingsGoals)) {
          setSavingsGoals(src.savingsGoals);
        }
        if (parsed.settings && typeof parsed.settings === 'object') {
          setSettings((prev) => ({ ...prev, ...parsed.settings }));
        } else if (src.settings && typeof src.settings === 'object') {
          setSettings((prev) => ({ ...prev, ...src.settings }));
        }
        setSelectedWalletId('all');
        showToast('Backup restored successfully');
        return true;
      } catch {
        return false;
      }
    },
    [showToast]
  );

  const handleSaveWallet = (
    walletData: Omit<Wallet, 'id'>,
    existingId?: string
  ) => {
    triggerHaptic('success');
    if (existingId) {
      setWallets((prev) =>
        prev.map((w) => (w.id === existingId ? { ...walletData, id: w.id } : w))
      );
      showToast('Wallet updated');
    } else {
      setWallets((prev) => [
        ...prev,
        { ...walletData, id: `wallet_${Date.now()}` },
      ]);
      showToast('Wallet added');
    }
    setEditingWallet(null);
  };

  const handleDeleteWallet = useCallback(
    (id: string) => {
      if (wallets.length <= 1) {
        showToast('At least one wallet is required');
        return;
      }
      triggerHaptic('warning');
      setWallets((prev) => prev.filter((w) => w.id !== id));
      if (selectedWalletId === id) {
        setSelectedWalletId('all');
      }
      showToast('Wallet removed');
    },
    [wallets.length, selectedWalletId, showToast]
  );

  const handleTransfer = (fromId: string, toId: string, amount: number) => {
    if (fromId === toId) {
      showToast('Choose two different wallets');
      return;
    }
    const fromW = wallets.find((w) => w.id === fromId);
    const toW = wallets.find((w) => w.id === toId);
    if (!fromW || !toW) return;

    handleSaveTransaction({
      title: 'Transfer',
      amount,
      type: 'transfer',
      categoryId: 'transfer',
      categoryName: 'Transfer',
      walletId: fromW.id,
      walletName: `${fromW.name} → ${toW.name}`,
      toWalletId: toW.id,
      toWalletName: toW.name,
      date: selectedDate,
      time: getDeviceCurrentTimeFormatted(),
    });
  };

  const handleSaveBudget = useCallback(
    (
      categoryId: string,
      limit: number,
      periodType: BudgetPeriodType = 'overallMonthly',
      silent = false
    ) => {
      const cat = categories.find((c) => c.id === categoryId);
      const categoryName =
        periodType === 'overallMonthly'
          ? 'Overall Monthly Budget'
          : periodType === 'weekly'
          ? 'Weekly Budget'
          : cat
          ? `${cat.emoji ? `${cat.emoji} ` : ''}${cat.name}`
          : 'Category Budget';

      setBudgets((prev) => {
        if (limit <= 0) {
          return prev.filter(
            (b) => !(b.categoryId === categoryId && b.periodType === periodType)
          );
        }
        const existing = prev.find(
          (b) => b.categoryId === categoryId && b.periodType === periodType
        );
        if (existing) {
          if (existing.limit === limit) return prev;
          return prev.map((b) =>
            b.id === existing.id ? { ...b, limit, categoryName } : b
          );
        }
        return [
          ...prev,
          {
            id: `budget_${categoryId}_${periodType}`,
            categoryId,
            categoryName,
            limit,
            periodType,
          },
        ];
      });
      if (!silent) {
        triggerHaptic('success');
        showToast('Budget updated');
      }
    },
    [categories, showToast]
  );

  const handleAddGoal = useCallback(
    (
      title: string,
      targetAmount: number,
      savedAmount: number,
      extra?: Partial<SavingsGoal>
    ) => {
      triggerHaptic('success');
      setSavingsGoals((prev) => [
        ...prev,
        {
          id: `goal_${Date.now()}`,
          title,
          targetAmount,
          savedAmount,
          ...extra,
        },
      ]);
      showToast('Savings goal added');
    },
    [showToast]
  );

  const handleUpdateGoal = useCallback(
    (updated: SavingsGoal) => {
      const isCompleted =
        updated.targetAmount > 0 && updated.savedAmount >= updated.targetAmount;
      triggerHaptic(isCompleted ? 'celebration' : 'success');
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === updated.id ? updated : g))
      );
      if (isCompleted && settings.notifications !== false) {
        dispatchLocalNotification(
          'Goal Completed',
          `You reached 100% of your "${updated.title}" goal!`
        );
      } else {
        showToast('Goal progress updated');
      }
    },
    [showToast, settings.notifications, dispatchLocalNotification]
  );

  const handleQuickAddSavingsGoal = useCallback(
    (goal: SavingsGoal, amount?: number) => {
      const stepAmount =
        amount && amount > 0
          ? amount
          : goal.contributionAmount && goal.contributionAmount > 0
          ? goal.contributionAmount
          : 500;
      const nextSaved = Math.min(
        goal.targetAmount,
        goal.savedAmount + stepAmount
      );
      const isJustCompleted =
        goal.targetAmount > 0 &&
        goal.savedAmount < goal.targetAmount &&
        nextSaved >= goal.targetAmount;

      triggerHaptic(isJustCompleted ? 'celebration' : 'light');
      setSavingsGoals((prev) =>
        prev.map((g) =>
          g.id === goal.id
            ? { ...g, savedAmount: nextSaved, contributionAmount: stepAmount }
            : g
        )
      );
      if (isJustCompleted && settings.notifications !== false) {
        dispatchLocalNotification(
          'Goal Completed',
          `Congratulations! "${goal.title}" is 100% funded!`
        );
      } else {
        showToast('Goal progress updated');
      }
    },
    [showToast, settings.notifications, dispatchLocalNotification]
  );

  const handleDeleteGoal = useCallback(
    (id: string) => {
      triggerHaptic('warning');
      setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
      showToast('Goal removed');
    },
    [showToast]
  );

  const handleAddCategory = useCallback(
    (name: string, color: string, extra?: Partial<Category>): string => {
      triggerHaptic('success');
      const newId = extra?.id || `cat_${Date.now()}`;
      setCategories((prev) => [
        ...prev,
        {
          id: newId,
          name,
          icon: extra?.icon || 'folder',
          emoji: extra?.emoji || undefined,
          useEmoji: Boolean(extra?.useEmoji && extra?.emoji),
          isIncome: Boolean(extra?.isIncome),
          color,
          budgetLimit: extra?.budgetLimit || 0,
          sortOrder: prev.length,
        },
      ]);
      showToast(`Added ${name}`);
      return newId;
    },
    [showToast]
  );

  const handleUpdateCategory = useCallback(
    (updated: Category) => {
      triggerHaptic('success');
      setCategories((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      if (typeof updated.budgetLimit === 'number' && updated.budgetLimit > 0) {
        handleSaveBudget(updated.id, updated.budgetLimit, 'category', true);
      }
      showToast('Category updated');
    },
    [handleSaveBudget, showToast]
  );

  const handleDeleteCategory = useCallback(
    (id: string) => {
      triggerHaptic('warning');
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast('Category deleted');
    },
    [showToast]
  );

  const handleReorderCategory = useCallback(
    (index: number, direction: 'up' | 'down') => {
      setCategories((prev) => {
        const list = [...prev];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= list.length) return prev;
        const [moved] = list.splice(index, 1);
        list.splice(targetIndex, 0, moved);
        return list.map((item, idx) => ({ ...item, sortOrder: idx }));
      });
    },
    []
  );

  const handleExport = useCallback(
    (format: 'CSV' | 'Excel' | 'PDF') => {
      triggerHaptic('success');
      const todayStr = getDeviceTodayIso();
      let blob: Blob;
      let ext: string;

      if (format === 'CSV') {
        blob = buildTransactionsCsvBlob(transactions);
        ext = 'csv';
      } else if (format === 'Excel') {
        blob = buildTransactionsExcelBlob(transactions);
        ext = 'xls';
      } else {
        blob = buildTransactionsPdfBlob(
          transactions,
          settings.currencyCode || 'BDT'
        );
        ext = 'pdf';
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `pocketfy_transactions_${todayStr}.${ext}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(`Exported ${format} report`);
    },
    [transactions, settings.currencyCode, showToast]
  );

  const activeCategories = categories.filter((c) => !c.isArchived);

  const handleStageTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      // Horizontal swipe between main screens (Home, Wallets, Analytics, Profile) is disabled.
      // Only track touch start when a subpage is open for back-gesture navigation.
      if (activeSubPage === null || modal !== null || e.touches.length !== 1) {
        swipeTouchStartRef.current = null;
        return;
      }
      const target = e.target as HTMLElement | null;
      let ignore = false;
      if (target) {
        if (
          target.closest(
            'input, textarea, select, [role="listbox"], .overflow-x-auto'
          )
        ) {
          ignore = true;
        }
      }
      swipeTouchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: Date.now(),
        ignore,
      };
    },
    [activeSubPage, modal]
  );

  const handleStageTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const start = swipeTouchStartRef.current;
      swipeTouchStartRef.current = null;
      if (
        !start ||
        start.ignore ||
        activeSubPage === null ||
        modal !== null ||
        e.changedTouches.length !== 1
      ) {
        return;
      }

      const deltaX = e.changedTouches[0].clientX - start.x;
      const deltaY = e.changedTouches[0].clientY - start.y;
      const elapsed = Date.now() - start.time;

      // Require clear horizontal gesture dominance
      if (
        elapsed > 650 ||
        Math.abs(deltaX) < 58 ||
        Math.abs(deltaX) < Math.abs(deltaY) * 1.45
      ) {
        return;
      }

      // Swipe right on subpage returns to the underlying tab (Android back gesture)
      if (deltaX > 58) {
        closeSubPage();
      }
    },
    [modal, activeSubPage, closeSubPage]
  );

  const renderTabLayer = (tab: ActiveTab, child: React.ReactNode) => {
    const isCurrentTab = activeTab === tab;
    const isActive = isCurrentTab && activeSubPage === null;
    const isUnderlyingSubPage = isCurrentTab && activeSubPage !== null;
    const isOutgoing = outgoingTab === tab && activeSubPage === null;
    const isAnimatingOrVisible =
      isActive || isOutgoing || isUnderlyingSubPage || (isCurrentTab && isSubPageClosing);

    // Use a gentle vertical glide + sequential fade-through + opaque theme background
    // so outgoing and incoming screens never overlap text or ghost through each other.
    const targetX = isUnderlyingSubPage ? -20 : 0;
    const targetY = isActive ? 0 : isOutgoing ? -8 : 14;

    return (
      <motion.div
        key={tab}
        ref={(el) => {
          tabScrollRefs.current[tab] = el;
        }}
        initial={false}
        animate={{
          opacity: isActive ? 1 : 0,
          x: targetX,
          y: targetY,
        }}
        transition={
          isActive
            ? {
                duration: PAGE_TRANSITION_DURATION,
                delay: 0.04,
                ease: EASE_OUT_CUBIC,
              }
            : isOutgoing || isUnderlyingSubPage || (isCurrentTab && isSubPageClosing)
            ? {
                duration: 0.16,
                ease: [0.32, 0, 0.67, 0],
              }
            : { duration: 0 }
        }
        aria-hidden={!isActive}
        style={{ backgroundColor: scaffoldBg }}
        className={`pt-[var(--sa-top,0px)] inset-0 w-full h-full overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar will-change-[transform,opacity] ${
          isActive
            ? 'absolute z-10 pointer-events-auto visible'
            : isAnimatingOrVisible
            ? 'absolute z-0 pointer-events-none visible'
            : 'absolute z-0 pointer-events-none invisible'
        }`}
      >
        <div
          className="w-full max-w-[420px] min-[600px]:max-w-[680px] mx-auto px-4 min-[600px]:px-6 pt-2"
          style={{
            paddingBottom: 'calc(28px + var(--sa-bottom, env(safe-area-inset-bottom, 0px)))',
          }}
        >
          {child}
        </div>
      </motion.div>
    );
  };

  // Scheduled transaction reminders
  useEffect(() => {
    syncReminders(
      transactions,
      settings.notifications !== false,
      settings.currencySymbol || '৳'
    );
  }, [transactions, settings.notifications, settings.currencySymbol]);

  // Home screen widget
  useEffect(() => {
    updateWidget(
      wallets,
      transactions,
      settings.currencySymbol || '৳',
      settings.fontStyle || 'Default'
    );
  }, [wallets, transactions, settings.currencySymbol, settings.fontStyle]);

  const [widgetAddRequested, setWidgetAddRequested] = useState(false);
  useEffect(() => onWidgetAddExpense(() => setWidgetAddRequested(true)), []);
  useEffect(() => {
    if (!widgetAddRequested || isAppLocked || !hasCompletedOnboarding) return;
    setWidgetAddRequested(false);
    setEditingTx(null);
    setQuickCategoryId(undefined);
    setModal('addTx');
  }, [widgetAddRequested, isAppLocked, hasCompletedOnboarding]);

  // Android back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = NativeApp.addListener('backButton', () => {
      if (isAppLocked) void NativeApp.exitApp();
      else if (!window.dispatchEvent(new Event('pocketfy:back', { cancelable: true }))) return;
      else if (modal !== null) setModal(null);
      else if (activeSubPage !== null) closeSubPage();
      else if (activeTab !== 'home') handleSelectTab('home');
      else void NativeApp.exitApp();
    });
    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, [isAppLocked, modal, activeSubPage, activeTab, closeSubPage, handleSelectTab]);

  // Detect if an outer device preview frame clips the top or bottom of the iframe viewport
  const [viewportSlice, setViewportSlice] = useState<{
    top: number;
    height: number | null;
  }>({ top: 0, height: null });
  const sentinelContainerRef = useRef<HTMLDivElement | null>(null);

  // Prevent wheel scrolling from ever chaining to the outer preview frame
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (modal !== null) return;
      const scroller =
        activeSubPage !== null
          ? subPageScrollRef.current
          : tabScrollRefs.current[activeTab];
      if (!scroller) return;

      // Allow horizontal scrolling on horizontal chip lists
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        return;
      }

      // Check if target is inside a custom dropdown menu or inner scrollable container
      const target = e.target as HTMLElement | null;
      if (target) {
        let el: HTMLElement | null = target;
        while (el && el !== scroller && el !== document.body) {
          const style = window.getComputedStyle(el);
          if (
            (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
            el.scrollHeight > el.clientHeight
          ) {
            return;
          }
          el = el.parentElement;
        }
      }

      e.preventDefault();
      scroller.scrollTop += e.deltaY;
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [modal, activeTab, activeSubPage]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const docEl = document.documentElement;

    const updateVisualViewport = () => {
      const vv = window.visualViewport;
      if (vv && vv.height >= 300 && window.innerHeight - vv.height > 6) {
        setViewportSlice({
          top: Math.max(0, Math.round(vv.offsetTop)),
          height: Math.round(vv.height),
        });
      }
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      const thresholds = [0, 0.25, 0.5, 0.75, 1];
      io = new IntersectionObserver(
        (entries) => {
          let docEntry: IntersectionObserverEntry | null = null;
          for (const entry of entries) {
            if (entry.target === docEl) {
              docEntry = entry;
            }
          }

          if (!docEntry && io) {
            io.unobserve(docEl);
            io.observe(docEl);
            return;
          }

          if (docEntry) {
            const fullH = docEntry.boundingClientRect.height;
            const visH = docEntry.intersectionRect.height;
            const visTop = Math.max(
              0,
              docEntry.intersectionRect.top - docEntry.boundingClientRect.top
            );

            if (visH >= 300 && fullH - visH > 6) {
              setViewportSlice((prev) => {
                const nextTop = Math.round(visTop);
                const nextHeight = Math.round(visH);
                if (prev.top === nextTop && prev.height === nextHeight) {
                  return prev;
                }
                return { top: nextTop, height: nextHeight };
              });
            } else {
              setViewportSlice((prev) =>
                prev.top === 0 && prev.height === null
                  ? prev
                  : { top: 0, height: null }
              );
            }
          }
        },
        { root: null, threshold: thresholds }
      );

      io.observe(docEl);
      if (sentinelContainerRef.current) {
        const children = sentinelContainerRef.current.children;
        for (let i = 0; i < children.length; i++) {
          io.observe(children[i]);
        }
      }
    }

    window.visualViewport?.addEventListener('resize', updateVisualViewport);
    window.visualViewport?.addEventListener('scroll', updateVisualViewport);

    return () => {
      io?.disconnect();
      window.visualViewport?.removeEventListener(
        'resize',
        updateVisualViewport
      );
      window.visualViewport?.removeEventListener(
        'scroll',
        updateVisualViewport
      );
    };
  }, []);

  const scaffoldBg =
    settings.themeMode === 'Dark'
      ? '#12141A'
      : settings.themeMode === 'Light'
      ? '#F2F4F8'
      : '#090909';

  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void checkForUpdate().then((r) => {
        if (r.status === 'update') setUpdateInfo(r.info);
      });
    }, 3000);
    const onShow = (e: Event) =>
      setUpdateInfo((e as CustomEvent<UpdateInfo>).detail);
    window.addEventListener(SHOW_UPDATE_EVENT, onShow);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(SHOW_UPDATE_EVENT, onShow);
    };
  }, []);

  useEffect(() => {
    applySystemBars(scaffoldBg, settings.themeMode === 'Light');
  }, [scaffoldBg, settings.themeMode]);

  return (
    <div
      id="pocketfy-scaffold"
      dir="ltr"
      data-theme={settings.themeMode || 'AMOLED Dark'}
      data-font={settings.fontStyle || 'Default'}
      style={{
        backgroundColor: scaffoldBg,
        ...(viewportSlice.height !== null
          ? {
              marginTop: `${viewportSlice.top}px`,
              height: `${viewportSlice.height}px`,
            }
          : {}),
      }}
      className="relative w-full h-full bg-[#090909] text-white flex flex-col items-center overflow-hidden transition-colors duration-300"
    >
      <UpdateModal
        info={updateInfo}
        accentColor={settings.accentColor}
        onClose={() => setUpdateInfo(null)}
      />
      {/* Invisible viewport-slice sentinels so outer frame scroll is detected at every 2% increment */}
      <div
        ref={sentinelContainerRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 flex flex-col"
      >
        {Array.from({ length: 50 }).map((_, idx) => (
          <div key={idx} className="w-full flex-1" />
        ))}
      </div>

      {/* MULTI-LAYER STAGE WITH INDEPENDENT PERSISTENT TAB SCROLLERS */}
      <main
        id="pocketfy-scroll-container"
        onTouchStart={handleStageTouchStart}
        onTouchEnd={handleStageTouchEnd}
        className="relative w-full flex-1 min-h-0 overflow-hidden"
      >
        {renderTabLayer(
          'home',
          <HomeView
            isActive={activeTab === 'home' && activeSubPage === null}
            wallets={wallets}
            transactions={transactions}
            categories={activeCategories}
            budgets={budgets}
            savingsGoals={savingsGoals}
            selectedDate={selectedDate}
            onShiftDate={handleShiftDate}
            onSelectDate={handleSelectDate}
            selectedWalletId={selectedWalletId}
            onSelectWallet={setSelectedWalletId}
            currencySymbol={settings.currencySymbol}
            accentColor={settings.accentColor}
            dateFormat={settings.dateFormat}
            onOpenSearch={() => openSubPage('search', false)}
            onOpenManageBudgets={() => openSubPage('budget', false)}
            onOpenAddGoal={() => openSubPage('savings', true)}
            onOpenManageGoals={() => openSubPage('savings', false)}
            onQuickAddSavingsGoal={handleQuickAddSavingsGoal}
            onOpenAddCategory={() => openSubPage('categories', true)}
            onOpenAllCategories={() => openSubPage('categories', false)}
            onQuickAddForCategory={(catId) => {
              setEditingTx(null);
              setQuickCategoryId(catId);
              setModal('addTx');
            }}
          />
        )}

        {renderTabLayer(
          'wallets',
          <WalletsView
            isActive={activeTab === 'wallets' && activeSubPage === null}
            resetSignal={tabResetCounts.wallets}
            wallets={wallets}
            transactions={transactions}
            categories={categories}
            currencySymbol={settings.currencySymbol}
            accentColor={settings.accentColor}
            onOpenTransfer={() => setModal('transfer')}
            onOpenAddWallet={() => {
              setEditingWallet(null);
              setModal('addWallet');
            }}
            onEditWallet={(w) => {
              setEditingWallet(w);
              setModal('addWallet');
            }}
            onSaveWallet={handleSaveWallet}
            onDeleteWallet={handleDeleteWallet}
            onSaveTransaction={handleSaveTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onClearTransactions={handleClearTransactions}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setModal('addTx');
            }}
          />
        )}

        {renderTabLayer(
          'analytics',
          <AnalyticsView
            isActive={activeTab === 'analytics' && activeSubPage === null}
            resetSignal={tabResetCounts.analytics}
            period={analyticsPeriod}
            onChangePeriod={setAnalyticsPeriod}
            transactions={transactions}
            wallets={wallets}
            categories={categories}
            currencySymbol={settings.currencySymbol}
            accentColor={settings.accentColor}
            onExport={handleExport}
          />
        )}

        {renderTabLayer(
          'profile',
          <ProfileView
            isActive={activeTab === 'profile' && activeSubPage === null}
            resetSignal={tabResetCounts.profile}
            settings={settings}
            onOpenEditProfile={() => setModal('settings')}
            onOpenSettings={() => setModal('settings')}
            onOpenAbout={() => setModal('about')}
            onUpdateSettings={(partial) => {
              setSettings((prev) => ({ ...prev, ...partial }));
              if (partial.currencySymbol) {
                setWallets((prev) =>
                  prev.map((w) => ({
                    ...w,
                    currency: partial.currencySymbol || w.currency,
                  }))
                );
              }
            }}
            onResetApp={handleResetApp}
            onClearAllData={handleClearAllData}
            onLockNow={() => setIsAppLocked(true)}
            onBackupData={handleBackupData}
            onRestoreBackupData={handleRestoreBackupData}
            onExportData={handleExport}
          />
        )}

        {/* Pushed Subpages (Budget, Savings Goals, Categories, Search & Filters) */}
        <AnimatePresence initial={false}>
          {activeSubPage === 'budget' && (
            <motion.div
              key="budget-page"
              ref={subPageScrollRef}
              initial={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              transition={{
                duration: PAGE_TRANSITION_DURATION,
                ease: EASE_OUT_CUBIC,
              }}
              className="pt-[var(--sa-top,0px)] absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar bg-[#090909] z-20 will-change-[transform,opacity]"
            >
              <div className="w-full max-w-[420px] min-[600px]:max-w-[680px] mx-auto px-4 min-[600px]:px-6 pt-2 pb-0">
                <BudgetView
                  budgets={budgets}
                  categories={categories}
                  transactions={transactions}
                  selectedDate={selectedDate}
                  currencySymbol={settings.currencySymbol}
                  accentColor={settings.accentColor}
                  onBack={closeSubPage}
                  onSaveBudget={handleSaveBudget}
                  onCommitAllBudgets={() => showToast('Budget saved')}
                />
              </div>
            </motion.div>
          )}

          {activeSubPage === 'savings' && (
            <motion.div
              key="savings-page"
              ref={subPageScrollRef}
              initial={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              transition={{
                duration: PAGE_TRANSITION_DURATION,
                ease: EASE_OUT_CUBIC,
              }}
              className="pt-[var(--sa-top,0px)] absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar bg-[#090909] z-20 will-change-[transform,opacity]"
            >
              <div className="w-full max-w-[420px] min-[600px]:max-w-[680px] mx-auto px-4 min-[600px]:px-6 pt-2 pb-0">
                <SavingsGoalsView
                  goals={savingsGoals}
                  currencySymbol={settings.currencySymbol}
                  accentColor={settings.accentColor}
                  initialOpenAddModal={subPageAutoOpenModal}
                  onClearInitialModal={() => setSubPageAutoOpenModal(false)}
                  onBack={closeSubPage}
                  onAddGoal={handleAddGoal}
                  onUpdateGoal={handleUpdateGoal}
                  onDeleteGoal={handleDeleteGoal}
                />
              </div>
            </motion.div>
          )}

          {activeSubPage === 'categories' && (
            <motion.div
              key="categories-page"
              ref={subPageScrollRef}
              initial={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              transition={{
                duration: PAGE_TRANSITION_DURATION,
                ease: EASE_OUT_CUBIC,
              }}
              className="pt-[var(--sa-top,0px)] absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar bg-[#090909] z-20 will-change-[transform,opacity]"
            >
              <div className="w-full max-w-[420px] min-[600px]:max-w-[680px] mx-auto px-4 min-[600px]:px-6 pt-2 pb-0">
                <CategoriesView
                  categories={categories}
                  currencySymbol={settings.currencySymbol}
                  accentColor={settings.accentColor}
                  initialOpenAddModal={subPageAutoOpenModal}
                  onClearInitialModal={() => setSubPageAutoOpenModal(false)}
                  onBack={closeSubPage}
                  onAddCategory={handleAddCategory}
                  onUpdateCategory={handleUpdateCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onReorderCategory={handleReorderCategory}
                />
              </div>
            </motion.div>
          )}

          {activeSubPage === 'search' && (
            <motion.div
              key="search-page"
              ref={subPageScrollRef}
              initial={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: SLIDE_OFFSET_PX }}
              transition={{
                duration: PAGE_TRANSITION_DURATION,
                ease: EASE_OUT_CUBIC,
              }}
              className="pt-[var(--sa-top,0px)] absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar bg-[#090909] z-20 will-change-[transform,opacity]"
            >
              <div className="w-full max-w-[420px] min-[600px]:max-w-[680px] mx-auto px-4 min-[600px]:px-6 pt-2 pb-0">
                <SearchView
                  transactions={transactions}
                  categories={categories}
                  wallets={wallets}
                  currencySymbol={settings.currencySymbol}
                  accentColor={settings.accentColor}
                  onBack={closeSubPage}
                  onEditTransaction={(tx) => {
                    setEditingTx(tx);
                    setModal('addTx');
                  }}
                  onDuplicateTransaction={handleDuplicateTransaction}
                  onDeleteTransaction={handleDeleteTransaction}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.28, ease: EASE_OUT_CUBIC }}
              className="fixed top-[68px] left-1/2 -translate-x-1/2 z-[95] bg-[#171717] border border-[#2A2A2A] text-white text-[11.5px] font-bold px-3.5 py-2 rounded-full shadow-2xl pointer-events-none"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. BOTTOM NAVIGATION DOCK (In normal flex column layout hierarchy: shrink-0) */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAddTransaction={() => {
          setEditingTx(null);
          setQuickCategoryId(undefined);
          setModal('addTx');
        }}
        accentColor={settings.accentColor}
      />

      {/* Interactive Modals */}
      <AnimatePresence>
        {modal === 'addTx' && (
          <AddTransactionModal
            key="add-tx-modal"
            categories={categories}
            wallets={wallets}
            transactions={transactions}
            defaultDate={selectedDate}
            initialCategoryId={quickCategoryId}
            editingTransaction={editingTx}
            currencySymbol={settings.currencySymbol}
            accentColor={settings.accentColor}
            onClose={() => {
              setEditingTx(null);
              setModal(null);
            }}
            onSave={handleSaveTransaction}
            onAddCategory={handleAddCategory}
            onEditTransaction={(tx) => setEditingTx(tx)}
            onDuplicateTransaction={handleDuplicateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {modal === 'addWallet' && (
          <WalletModal
            key="add-wallet-modal"
            initialWallet={editingWallet}
            currencySymbol={settings.currencySymbol}
            accentColor={settings.accentColor}
            onClose={() => {
              setEditingWallet(null);
              setModal(null);
            }}
            onSave={handleSaveWallet}
          />
        )}

        {modal === 'transfer' && (
          <TransferModal
            key="transfer-modal"
            wallets={wallets}
            accentColor={settings.accentColor}
            onClose={() => setModal(null)}
            onTransfer={handleTransfer}
          />
        )}

        {modal === 'search' && (
          <SearchModal
            key="search-modal"
            transactions={transactions}
            categories={categories}
            wallets={wallets}
            selectedDate={selectedDate}
            currencySymbol={settings.currencySymbol}
            accentColor={settings.accentColor}
            onClose={() => setModal(null)}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setModal('addTx');
            }}
            onDuplicateTransaction={handleDuplicateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {modal === 'settings' && (
          <SettingsModal
            key="settings-modal"
            settings={settings}
            onUpdateSettings={(partial) => {
              setSettings((prev) => ({ ...prev, ...partial }));
              if (partial.currencySymbol) {
                setWallets((prev) =>
                  prev.map((w) => ({
                    ...w,
                    currency: partial.currencySymbol || w.currency,
                  }))
                );
              }
            }}
            onClose={() => setModal(null)}
          />
        )}

        {modal === 'about' && (
          <AboutModal
            key="about-modal"
            accentColor={settings.accentColor}
            onClose={() => setModal(null)}
          />
        )}
      </AnimatePresence>

      {/* Full-Screen Security Lock Gate */}
      <AnimatePresence>
        {isAppLocked && isLockConfigured && (
          <AppLockScreen
            settings={settings}
            onUnlock={() => setIsAppLocked(false)}
          />
        )}
      </AnimatePresence>

      {/* First-Time 4-Step Setup / Onboarding Flow (Shown only once on very first launch) */}
      <OnboardingModal
        isOpen={!hasCompletedOnboarding}
        accentColor={settings.accentColor}
        onComplete={handleCompleteOnboarding}
      />
    </div>
  );
}
