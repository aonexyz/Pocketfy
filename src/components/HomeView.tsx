import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Folder,
  RotateCcw,
  Search,
  Target,
  X,
} from './PocketfyIcons';
import { Budget, Category, SavingsGoal, Transaction, Wallet } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { AnimatedCurrency } from './AnimatedCurrency';
import { SavingsGoalIcon } from './SavingsGoalIcon';
import {
  PocketfyCalendarModal,
  formatIsoDateDisplay,
  getDeviceTodayIso,
  triggerHaptic,
} from './PocketfyCalendarModal';
import { SmoothCollapse } from './SmoothCollapse';

interface HomeViewProps {
  wallets: Wallet[];
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  selectedDate: string;
  onShiftDate: (days: number) => void;
  onSelectDate: (isoDate: string) => void;
  selectedWalletId: string;
  onSelectWallet: (id: string) => void;
  currencySymbol: string;
  accentColor: string;
  dateFormat?: string;
  onOpenSearch: () => void;
  onOpenManageBudgets: () => void;
  onOpenAddGoal?: () => void;
  onOpenManageGoals: () => void;
  onQuickAddSavingsGoal?: (goal: SavingsGoal, amount?: number) => void;
  onOpenAddCategory: () => void;
  onOpenAllCategories: () => void;
  onQuickAddForCategory: (categoryId: string) => void;
  isActive?: boolean;
}

const HOME_QUICK_ADD_PRESETS = [100, 500, 1000] as const;

const HOME_CARD_VARIANTS = {
  hidden: {
    opacity: 0,
    y: 16,
    transition: {
      duration: 0.14,
      ease: [0.32, 0, 0.67, 0] as [number, number, number, number],
    },
  },
  visible: (idx: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.04 + idx * 0.052,
      duration: 0.42,
      ease: [0.215, 0.61, 0.355, 1] as [number, number, number, number],
    },
  }),
};

const TACTILE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 28,
  mass: 0.75,
};

export const HomeView: React.FC<HomeViewProps> = React.memo(
  ({
    wallets,
    transactions,
    categories,
    budgets,
    savingsGoals,
    selectedDate,
    onShiftDate,
    onSelectDate,
    selectedWalletId,
    onSelectWallet,
    currencySymbol,
    accentColor,
    dateFormat,
    onOpenSearch,
    onOpenManageBudgets,
    onOpenManageGoals,
    onQuickAddSavingsGoal,
    onOpenAddCategory,
    onOpenAllCategories,
    onQuickAddForCategory,
    isActive = true,
  }) => {
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [isSavingsExpanded, setIsSavingsExpanded] = useState(false);
    const [customModalGoal, setCustomModalGoal] = useState<SavingsGoal | null>(
      null
    );
    const [customAmountInput, setCustomAmountInput] = useState('');

    const [liveTodayIso, setLiveTodayIso] = useState<string>(() =>
      getDeviceTodayIso()
    );

    const prevIsActiveRef = useRef<boolean>(isActive);
    const [balanceReplayCount, setBalanceReplayCount] = useState<number>(0);

    // Replay smooth 1400ms count-up whenever the Home screen opens
    useEffect(() => {
      if (isActive && !prevIsActiveRef.current) {
        setBalanceReplayCount((c) => c + 1);
      }
      prevIsActiveRef.current = isActive;
    }, [isActive]);

    // Automatically detect 12:00 AM midnight rollover to reset Today's and New Month's summaries
    useEffect(() => {
      const checkMidnightRollover = () => {
        const currentDeviceIso = getDeviceTodayIso();
        setLiveTodayIso((prev) => {
          if (prev !== currentDeviceIso) {
            if (selectedDate === prev) {
              onSelectDate(currentDeviceIso);
            }
            return currentDeviceIso;
          }
          return prev;
        });
      };

      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1
      );
      const msUntilMidnight = Math.max(
        1000,
        nextMidnight.getTime() - now.getTime()
      );

      const midnightTimer = window.setTimeout(
        checkMidnightRollover,
        msUntilMidnight
      );
      const intervalTimer = window.setInterval(checkMidnightRollover, 30000);

      return () => {
        window.clearTimeout(midnightTimer);
        window.clearInterval(intervalTimer);
      };
    }, [selectedDate, onSelectDate]);

    const todayIso = liveTodayIso;
    const isTodaySelected = selectedDate === todayIso;

    const openDatePicker = () => {
      setIsDatePickerOpen(true);
    };

    const formatHeaderDate = (isoDate: string) => {
      const [y, m, d] = isoDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
      const formatted = formatIsoDateDisplay(isoDate, dateFormat);
      return isoDate === todayIso
        ? `Today · ${weekday}, ${formatted}`
        : `${weekday}, ${formatted}`;
    };

    const totalBalance = useMemo(
      () =>
        selectedWalletId === 'all'
          ? wallets.reduce((sum, w) => sum + w.balance, 0)
          : wallets.find((w) => w.id === selectedWalletId)?.balance ?? 0,
      [wallets, selectedWalletId]
    );

    // Calendar month bounds (always 1st to 28/29/30/31 of the calendar month, never rolling 30 days)
    const calendarBounds = useMemo(() => {
      const refIso = isTodaySelected ? todayIso : selectedDate || todayIso;
      const [y, m] = refIso.split('-').map(Number);
      const year = y || new Date().getFullYear();
      const month = m || new Date().getMonth() + 1;

      // Exact number of days in this calendar month (28, 29, 30, or 31)
      const daysInMonth = new Date(year, month, 0).getDate();
      const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
      const monthStartIso = `${monthPrefix}-01`;
      const monthEndIso = `${monthPrefix}-${String(daysInMonth).padStart(2, '0')}`;

      // From 1st day of the current month until today (or end of selected calendar month)
      const isCurrentDeviceMonth = todayIso.startsWith(monthPrefix);
      const monthCutoffIso = isCurrentDeviceMonth
        ? todayIso > monthEndIso
          ? monthEndIso
          : todayIso
        : monthEndIso;

      const shortMonth = new Date(year, month - 1, 1).toLocaleDateString(
        'en-US',
        { month: 'short' }
      );
      const rangeLabel = `${shortMonth} 1 – ${shortMonth} ${daysInMonth}`;

      return {
        monthStartIso,
        monthEndIso,
        monthCutoffIso,
        rangeLabel,
        activeDayIso: isTodaySelected ? todayIso : refIso,
      };
    }, [isTodaySelected, todayIso, selectedDate]);

    // Fast single-pass O(N) calculation for Monthly & Today's Income/Expense
    const {
      monthlyIncome,
      monthlyExpense,
      todayIncome,
      todayExpense,
      allWalletsMonthExpense,
    } = useMemo(() => {
      let mIncome = 0;
      let mExpense = 0;
      let tIncome = 0;
      let tExpense = 0;
      let allMonthExp = 0;

      const { monthStartIso, monthCutoffIso, activeDayIso } = calendarBounds;
      const isAllWallets = selectedWalletId === 'all';

      for (let i = 0; i < transactions.length; i++) {
        const tx = transactions[i];
        const txDate = tx.date;

        // Check if transaction falls in the current calendar month (1st of month through today)
        const inCalendarMonth =
          txDate >= monthStartIso && txDate <= monthCutoffIso;

        if (inCalendarMonth && tx.type === 'expense') {
          allMonthExp += tx.amount;
        }

        const walletMatch = isAllWallets || tx.walletId === selectedWalletId;
        if (!walletMatch) continue;

        if (inCalendarMonth) {
          if (tx.type === 'income') {
            mIncome += tx.amount;
          } else if (tx.type === 'expense') {
            mExpense += tx.amount;
          }
        }

        if (txDate === activeDayIso) {
          if (tx.type === 'income') {
            tIncome += tx.amount;
          } else if (tx.type === 'expense') {
            tExpense += tx.amount;
          }
        }
      }

      return {
        monthlyIncome: mIncome,
        monthlyExpense: mExpense,
        todayIncome: tIncome,
        todayExpense: tExpense,
        allWalletsMonthExpense: allMonthExp,
      };
    }, [transactions, calendarBounds, selectedWalletId]);

    const overallMonthlyBudget =
      budgets.find(
        (b) =>
          b.periodType === 'overallMonthly' || b.categoryId === 'overallMonthly'
      )?.limit || 0;

    const categoryAndWeeklyLimitSum = budgets
      .filter(
        (b) =>
          b.periodType !== 'overallMonthly' && b.categoryId !== 'overallMonthly'
      )
      .reduce((sum, b) => sum + b.limit, 0);

    const totalBudgetLimit =
      overallMonthlyBudget > 0
        ? Math.max(overallMonthlyBudget, categoryAndWeeklyLimitSum)
        : categoryAndWeeklyLimitSum;

    const budgetSpent = totalBudgetLimit > 0 ? allWalletsMonthExpense : 0;
    const budgetLeft = Math.max(0, totalBudgetLimit - budgetSpent);
    const filledSegments =
      totalBudgetLimit > 0
        ? Math.min(15, Math.round((budgetSpent / totalBudgetLimit) * 15))
        : 0;

    const displayedCategories = categories
      .filter((c) => !c.isArchived && c.id !== 'transfer')
      .slice(0, 6);

    const initialSavingsGoals = useMemo(
      () => savingsGoals.slice(0, 2),
      [savingsGoals]
    );
    const extraSavingsGoals = useMemo(
      () => savingsGoals.slice(2),
      [savingsGoals]
    );

    const handleToggleSavingsExpand = () => {
      if (isSavingsExpanded) {
        const scroller = document.getElementById('pocketfy-scroll-container');
        const currentScroll = scroller ? scroller.scrollTop : window.scrollY;
        setIsSavingsExpanded(false);
        requestAnimationFrame(() => {
          if (scroller) {
            scroller.scrollTo({ top: currentScroll, behavior: 'instant' });
          } else {
            window.scrollTo({ top: currentScroll, behavior: 'instant' });
          }
        });
      } else {
        setIsSavingsExpanded(true);
      }
    };

    const handleOpenHomeCustomModal = (
      e: React.MouseEvent,
      goal: SavingsGoal
    ) => {
      e.stopPropagation();
      const isCustom =
        goal.contributionAmount &&
        !HOME_QUICK_ADD_PRESETS.includes(
          goal.contributionAmount as (typeof HOME_QUICK_ADD_PRESETS)[number]
        );
      setCustomAmountInput(
        isCustom && goal.contributionAmount
          ? String(goal.contributionAmount)
          : ''
      );
      setCustomModalGoal(goal);
    };

    const handleConfirmHomeCustomAdd = (e: React.FormEvent) => {
      e.preventDefault();
      if (!customModalGoal) return;
      const parsed = parseFloat(customAmountInput);
      if (Number.isNaN(parsed) || parsed <= 0) return;
      if (onQuickAddSavingsGoal) {
        onQuickAddSavingsGoal(customModalGoal, parsed);
      }
      setCustomModalGoal(null);
      setCustomAmountInput('');
    };

    const renderSavingsGoalPreviewCard = (goal: SavingsGoal) => {
      const pct =
        goal.targetAmount > 0
          ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
          : 0;
      const barWidth =
        goal.targetAmount > 0
          ? Math.min(100, (goal.savedAmount / goal.targetAmount) * 100)
          : 0;
      const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
      const activeContribution = goal.contributionAmount || 500;
      const isCustomSelected =
        customModalGoal?.id === goal.id ||
        (!HOME_QUICK_ADD_PRESETS.includes(
          activeContribution as (typeof HOME_QUICK_ADD_PRESETS)[number]
        ) &&
          activeContribution > 0);

      return (
        <div
          key={goal.id}
          onClick={onOpenManageGoals}
          className="bg-[#121212] border border-[#1E1E20] rounded-[22px] p-3.5 cursor-pointer transition-colors hover:border-[#28282C]"
        >
          {/* Header Row: Title + Percentage */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-bold text-white leading-tight truncate">
              {goal.title}
            </h3>
            <span
              className="text-[12px] font-extrabold font-mono-num tabular-nums shrink-0"
              style={{ color: accentColor }}
            >
              {pct}%
            </span>
          </div>

          {/* Saved / Target + Remaining Row */}
          <div className="mt-1 flex items-baseline justify-between gap-2 flex-wrap">
            <p className="text-[12px] font-mono-num text-[#E4E4E7] font-bold">
              <AnimatedCurrency
                value={goal.savedAmount}
                symbol={currencySymbol}
              />{' '}
              <span className="font-normal text-[#8E8E93]">
                /{' '}
                <AnimatedCurrency
                  value={goal.targetAmount}
                  symbol={currencySymbol}
                />
              </span>
            </p>
            <span className="text-[11px] font-mono-num text-[#8E8E93]">
              Remaining:{' '}
              <AnimatedCurrency value={remaining} symbol={currencySymbol} />
            </span>
          </div>

          {/* Smooth Progress Bar */}
          <div className="mt-2.5 h-[6.5px] w-full bg-[#262629] rounded-full overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${barWidth}%` }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full"
              style={{
                backgroundColor: accentColor,
              }}
            />
          </div>

          {/* Redesigned Quick-Add Buttons (+৳100, +৳500, +৳1000, Custom) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-2.5 grid grid-cols-4 gap-1.5"
          >
            {HOME_QUICK_ADD_PRESETS.map((preset) => {
              const isSelected =
                !isCustomSelected && activeContribution === preset;
              return (
                <motion.button
                  key={preset}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onQuickAddSavingsGoal) {
                      onQuickAddSavingsGoal(goal, preset);
                    }
                  }}
                  className="relative h-[29px] rounded-full text-[10.5px] font-bold font-mono-num flex items-center justify-center select-none overflow-hidden transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? 'transparent'
                      : 'var(--bg-chip)',
                    border: isSelected
                      ? `1px solid ${accentColor}`
                      : '1px solid var(--border-divider)',
                    color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  {isSelected && (
                    <motion.div
                      layoutId={`home-goal-pill-${goal.id}`}
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                  )}
                  <span className="relative z-10">
                    +{currencySymbol}
                    {preset}
                  </span>
                </motion.button>
              );
            })}

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={(e) => handleOpenHomeCustomModal(e, goal)}
              className="relative h-[29px] rounded-full text-[10.5px] font-bold font-mono-num flex items-center justify-center select-none overflow-hidden transition-colors"
              style={{
                backgroundColor: isCustomSelected
                  ? 'transparent'
                  : 'var(--bg-chip)',
                border: isCustomSelected
                  ? `1px solid ${accentColor}`
                  : '1px solid var(--border-divider)',
                color: isCustomSelected ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {isCustomSelected && (
                <motion.div
                  layoutId={`home-goal-pill-${goal.id}`}
                  transition={{
                    type: 'spring',
                    stiffness: 380,
                    damping: 32,
                  }}
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
              )}
              <span className="relative z-10 truncate px-1">Custom</span>
            </motion.button>
          </div>
        </div>
      );
    };

    return (
      <div className="pt-1 pb-[88px]">
        {/* TOP HEADER (Normal static flow: visible at top, scrolls away upward when scrolling down) */}
        <header className="pt-1 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 512 512"
              className="w-[34px] h-[34px] shrink-0"
              aria-label="Pocketfy Logo"
            >
              <path
                d="M402.2 218.3 280.1 333.1c-6.1 6.4-14.5 10-23.4 9.9-9.4.2-18.4-3.3-25.1-9.9L111.3 218.3c-13.5-14.1-13.5-36.2 0-50.3 13.4-12.6 35.9-14.4 49.4 0l96 92.5 97.9-92.5c12.6-14.4 35-12.6 47.9 0 12.6 14.4 12.6 35.9 0 50.3M464.1 28H49.4C22.7 27.4.6 48.5 0 75.2v153.9c0 139.1 114.8 255 256.8 255 140.7-.4 254.7-114.3 255.2-255V75.5c.1-26.1-20.9-47.4-47.1-47.6-.2 0-.5 0-.8.1"
                fill="#ef4056"
                fillRule="evenodd"
                clipRule="evenodd"
              />
            </svg>
            <h1 className="pocketfy-brand-logo h-[25px] text-[24px] font-extrabold tracking-[-0.03em] leading-none text-white">
              Pocket<span style={{ color: '#F53E5F' }}>fy</span>
            </h1>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              triggerHaptic('light');
              onOpenSearch();
            }}
            aria-label="Search"
            className="w-[38px] h-[38px] rounded-full bg-[#171717] border border-[#262626] flex items-center justify-center text-white hover:bg-[#1E1E1E] transition-colors shrink-0"
          >
            <Search size={17.5} strokeWidth={2.25} />
          </motion.button>
        </header>

        {/* DATE SECTION (Interactive Real Calendar Trigger + Instant Today Return) */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              triggerHaptic('light');
              onShiftDate(-1);
            }}
            aria-label="Previous Day"
            className="w-[38px] h-[38px] rounded-full bg-[#171717] border border-[#262626] flex items-center justify-center text-white hover:bg-[#1E1E1E] transition-colors shrink-0"
          >
            <ChevronLeft size={15.5} strokeWidth={2.2} />
          </motion.button>

          <div className="flex items-center justify-center gap-1.5 min-w-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={openDatePicker}
              aria-label="Open Date Picker"
              className="px-3.5 py-1.5 rounded-full hover:bg-white/[0.04] active:bg-white/[0.07] transition-colors flex items-center justify-center overflow-hidden cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={selectedDate}
                  initial={{ opacity: 0, y: 7, filter: 'blur(2px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -7, filter: 'blur(2px)' }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="text-[13.5px] font-bold text-white tracking-[-0.01em] inline-block truncate"
                >
                  {formatHeaderDate(selectedDate)}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            <AnimatePresence initial={false}>
              {!isTodaySelected && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.18 }}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onSelectDate(getDeviceTodayIso())}
                  title="Return to Today"
                  className="h-[26px] px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                  style={{
                    backgroundColor: `${accentColor}20`,
                    color: accentColor,
                    border: `1px solid ${accentColor}40`,
                  }}
                >
                  <RotateCcw size={10.5} strokeWidth={2.5} />
                  <span>Today</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              triggerHaptic('light');
              onShiftDate(1);
            }}
            aria-label="Next Day"
            className="w-[38px] h-[38px] rounded-full bg-[#171717] border border-[#262626] flex items-center justify-center text-white hover:bg-[#1E1E1E] transition-colors shrink-0"
          >
            <ChevronRight size={15.5} strokeWidth={2.2} />
          </motion.button>
        </div>

        {/* WALLET SELECTOR CHIPS */}
        <motion.div
          custom={0}
          initial="hidden"
          animate={isActive ? 'visible' : 'hidden'}
          variants={HOME_CARD_VARIANTS}
          className="mt-4 flex items-center gap-2.5 overflow-x-auto no-scrollbar"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={TACTILE_SPRING}
            onClick={() => {
              triggerHaptic('light');
              onSelectWallet('all');
            }}
            className="h-[34px] px-4 rounded-full text-[12px] font-bold inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors"
            style={{
              backgroundColor:
                selectedWalletId === 'all' ? accentColor : 'var(--bg-card)',
              color:
                selectedWalletId === 'all'
                  ? '#FFFFFF'
                  : 'var(--text-secondary)',
              border:
                selectedWalletId === 'all'
                  ? '1px solid transparent'
                  : '1px solid var(--border-divider)',
            }}
          >
            All Wallets
          </motion.button>

          {wallets.map((w) => {
            const isSelected = selectedWalletId === w.id;
            return (
              <motion.button
                key={w.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={TACTILE_SPRING}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectWallet(w.id);
                }}
                className="h-[34px] px-4 rounded-full text-[12px] font-bold inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors"
                style={{
                  backgroundColor: isSelected ? accentColor : 'var(--bg-card)',
                  color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                  border: isSelected
                    ? '1px solid transparent'
                    : '1px solid var(--border-divider)',
                }}
              >
                {w.name}
              </motion.button>
            );
          })}
        </motion.div>

        {/* MAIN CARDS STACK */}
        <div className="mt-4 space-y-4">
          {/* CURRENT BALANCE CARD (Calendar Month Primary Summary + Today Secondary Summary) */}
          <motion.div
            custom={1}
            initial="hidden"
            animate={isActive ? 'visible' : 'hidden'}
            variants={HOME_CARD_VARIANTS}
            className="bg-[#171717] border border-[#232323] rounded-[30px] p-6 will-change-[transform,opacity]"
            style={{ contain: 'layout paint' }}
          >
            <p className="text-[12px] font-medium text-[#A6A6A6]">
              Current Balance
            </p>
            <div className="mt-1.5 text-[36px] font-extrabold font-mono-num leading-none text-white tracking-tight">
              <AnimatedCurrency
                value={totalBalance}
                symbol={currencySymbol}
                durationMs={1400}
                curve="easeOutCubic"
                animateFromZeroOnMount
                replayKey={balanceReplayCount}
              />
            </div>

            <div className="h-[1px] bg-[#262626] my-4" />

            {/* PRIMARY SUMMARY: THIS MONTH (Calendar Month 1st – End) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#8E8E93]">
                  This Month
                </span>
                <span className="text-[10.5px] font-mono-num text-[#73737B]">
                  {calendarBounds.rangeLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-6">
                <div>
                  <p className="text-[11.5px] font-medium text-[#A6A6A6]">
                    Income
                  </p>
                  <p
                    className="mt-1 text-[17px] font-bold font-mono-num text-[#10B981] leading-tight"
                    style={{ color: '#10B981' }}
                  >
                    <AnimatedCurrency
                      value={monthlyIncome}
                      symbol={currencySymbol}
                      showPlus
                      durationMs={1400}
                      curve="easeOutCubic"
                      animateFromZeroOnMount
                      replayKey={balanceReplayCount}
                    />
                  </p>
                </div>
                <div>
                  <p className="text-[11.5px] font-medium text-[#A6A6A6]">
                    Expense
                  </p>
                  <p
                    className="mt-1 text-[17px] font-bold font-mono-num text-[#F53E5F] leading-tight"
                    style={{ color: '#F53E5F' }}
                  >
                    <AnimatedCurrency
                      value={monthlyExpense}
                      symbol={currencySymbol}
                      forceMinus
                      spaceAfterMinus
                      durationMs={1400}
                      curve="easeOutCubic"
                      animateFromZeroOnMount
                      replayKey={balanceReplayCount}
                    />
                  </p>
                </div>
              </div>
            </div>

            {/* SECONDARY SUMMARY: TODAY */}
            <div className="mt-3.5 pt-3 border-t border-[#222225]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#787880]">
                  {isTodaySelected ? 'Today' : formatHeaderDate(selectedDate)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-6">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-[11px] font-medium text-[#8A8A92]">
                    Income
                  </span>
                  <span
                    className="text-[13px] font-bold font-mono-num text-[#10B981] leading-tight"
                    style={{ color: '#10B981' }}
                  >
                    <AnimatedCurrency
                      value={todayIncome}
                      symbol={currencySymbol}
                      showPlus
                      durationMs={1400}
                      curve="easeOutCubic"
                      animateFromZeroOnMount
                      replayKey={balanceReplayCount}
                    />
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="text-[11px] font-medium text-[#8A8A92]">
                    Expense
                  </span>
                  <span
                    className="text-[13px] font-bold font-mono-num text-[#F53E5F] leading-tight"
                    style={{ color: '#F53E5F' }}
                  >
                    <AnimatedCurrency
                      value={todayExpense}
                      symbol={currencySymbol}
                      forceMinus
                      spaceAfterMinus
                      durationMs={1400}
                      curve="easeOutCubic"
                      animateFromZeroOnMount
                      replayKey={balanceReplayCount}
                    />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* BUDGET CARD */}
          <motion.div
            custom={2}
            initial="hidden"
            animate={isActive ? 'visible' : 'hidden'}
            variants={HOME_CARD_VARIANTS}
            className="bg-[#171717] border border-[#232323] rounded-[30px] p-6 will-change-[transform,opacity]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-[37px] h-[37px] rounded-[13px] bg-[#2C161A] flex items-center justify-center shrink-0">
                  <Target
                    size={16.5}
                    style={{ color: accentColor }}
                    strokeWidth={2}
                  />
                </div>
                <h2 className="text-[15.5px] font-bold text-white">Budget</h2>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={TACTILE_SPRING}
                onClick={() => {
                  triggerHaptic('medium');
                  onOpenManageBudgets();
                }}
                className="h-[32px] px-3.5 rounded-full bg-[#101010] border border-[#1E1E1E] hover:bg-[#191919] text-[11.5px] font-bold text-white inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Manage</span>
                <ChevronRight size={12.5} className="text-white" />
              </motion.button>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div className="flex items-baseline gap-2">
                <span className="text-[23px] font-extrabold font-mono-num text-white leading-none">
                  <AnimatedCurrency
                    value={budgetSpent}
                    symbol={currencySymbol}
                  />
                </span>
                <span className="text-[12px] font-mono-num text-[#8A8A8A]">
                  /{' '}
                  <AnimatedCurrency
                    value={totalBudgetLimit}
                    symbol={currencySymbol}
                  />
                </span>
              </div>
              <span className="text-[12px] font-mono-num text-[#8A8A8A]">
                Left:{' '}
                <AnimatedCurrency value={budgetLeft} symbol={currencySymbol} />
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-15 gap-[4px]">
              {Array.from({ length: 15 }).map((_, idx) => {
                const filled = idx < filledSegments;
                return (
                  <motion.div
                    key={idx}
                    initial={false}
                    animate={{
                      scaleY: filled ? 1 : 0.92,
                      opacity: filled ? 1 : 0.75,
                    }}
                    transition={{
                      duration: 0.32,
                      delay: idx * 0.015,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="h-[7px] rounded-[2.5px] transition-colors duration-300"
                    style={{
                      backgroundColor: filled
                        ? accentColor
                        : 'var(--toggle-off)',
                    }}
                  />
                );
              })}
            </div>
          </motion.div>

          {/* SAVINGS GOALS CARD (Goal+ removed, aligned header, 2 cards by default + See More) */}
          <motion.div
            custom={3}
            initial="hidden"
            animate={isActive ? 'visible' : 'hidden'}
            variants={HOME_CARD_VARIANTS}
            className="bg-[#171717] border border-[#232323] rounded-[30px] p-5 will-change-[transform,opacity]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-[37px] h-[37px] rounded-[13px] bg-[#2C161A] flex items-center justify-center shrink-0"
                  style={{ color: accentColor }}
                >
                  <SavingsGoalIcon size={18} />
                </div>
                <div>
                  <h2 className="text-[15.5px] font-bold text-white leading-tight">
                    Savings Goals
                  </h2>
                  <p className="text-[11.5px] text-[#8E8E8E] font-medium mt-0.5">
                    {savingsGoals.length}
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  triggerHaptic('medium');
                  onOpenManageGoals();
                }}
                className="h-[32px] px-3.5 rounded-full bg-[#101010] border border-[#1E1E1E] hover:bg-[#191919] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Manage</span>
                <ChevronRight size={12.5} className="text-white" />
              </motion.button>
            </div>

            {savingsGoals.length === 0 ? (
              <div className="mt-3.5 bg-[#121212] border border-[#1C1C1C] rounded-[22px] py-4 px-4 text-center">
                <p className="text-[12px] text-[#8E8E8E] font-medium leading-[1.5]">
                  No savings goals yet. Create your first
                  <br />
                  milestone.
                </p>
              </div>
            ) : (
              <div className="mt-3.5">
                <div className="space-y-2.5" style={{ overflowAnchor: 'none' }}>
                  {initialSavingsGoals.map((goal) =>
                    renderSavingsGoalPreviewCard(goal)
                  )}

                  <SmoothCollapse
                    isOpen={isSavingsExpanded && extraSavingsGoals.length > 0}
                    durationMs={200}
                  >
                    <div className="space-y-2.5 pt-0">
                      {extraSavingsGoals.map((goal) =>
                        renderSavingsGoalPreviewCard(goal)
                      )}
                    </div>
                  </SmoothCollapse>
                </div>

                {extraSavingsGoals.length > 0 && (
                  <div className="mt-3.5 flex justify-center">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleToggleSavingsExpand}
                      className="h-[34px] px-4 rounded-full bg-[#121214] border border-[#242428] hover:border-[#323238] text-[12px] font-bold text-[#D4D4D8] inline-flex items-center justify-center gap-1.5 transition-colors select-none"
                    >
                      <span>{isSavingsExpanded ? 'Show Less' : 'See More'}</span>
                      <motion.span
                        animate={{ rotate: isSavingsExpanded ? 180 : 0 }}
                        transition={{
                          duration: 0.24,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="inline-flex items-center"
                      >
                        <ChevronDown size={14} strokeWidth={2.2} />
                      </motion.span>
                    </motion.button>
                  </div>
                )}
              </div>
            )}
          </motion.div>

          {/* CATEGORY CARD */}
          <motion.div
            custom={4}
            initial="hidden"
            animate={isActive ? 'visible' : 'hidden'}
            variants={HOME_CARD_VARIANTS}
            className="bg-[#171717] border border-[#232323] rounded-[30px] p-6 will-change-[transform,opacity]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-[37px] h-[37px] rounded-[13px] bg-[#2C161A] flex items-center justify-center shrink-0">
                  <Folder
                    size={16.5}
                    style={{ color: accentColor }}
                    strokeWidth={2}
                  />
                </div>
                <div>
                  <h2 className="text-[15.5px] font-bold text-white leading-tight">
                    Categories
                  </h2>
                  <p className="text-[11.5px] text-[#8E8E8E] font-medium mt-0.5">
                    {categories.filter((c) => !c.isArchived && c.id !== 'transfer').length}
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={TACTILE_SPRING}
                onClick={() => {
                  triggerHaptic('light');
                  onOpenAllCategories();
                }}
                className="h-[32px] px-3.5 rounded-full bg-[#101010] border border-[#1E1E1E] hover:bg-[#191919] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <span>All</span>
                <ChevronRight size={12.5} className="text-white" />
              </motion.button>
            </div>

            <div className="mt-4 grid grid-cols-3 min-[600px]:grid-cols-4 gap-2.5">
              {displayedCategories.map((cat) => (
                <motion.div
                  key={cat.id}
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  className="bg-[#121212] rounded-[20px] py-3.5 px-1.5 flex flex-col items-center justify-center gap-2 overflow-hidden select-none"
                >
                  <CategoryIcon
                    icon={cat.icon}
                    color={cat.color}
                    emoji={cat.emoji}
                    useEmoji={cat.useEmoji}
                  />
                  <span
                    className={`${
                      cat.name.length >= 12
                        ? 'text-[10px] tracking-[-0.02em]'
                        : 'text-[11.5px]'
                    } font-bold text-white whitespace-nowrap max-w-full px-0.5`}
                  >
                    {cat.name}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* REAL INTERACTIVE CALENDAR MODAL */}
        <PocketfyCalendarModal
          isOpen={isDatePickerOpen}
          selectedDate={selectedDate}
          accentColor={accentColor}
          title="Select date"
          transactions={transactions}
          onClose={() => setIsDatePickerOpen(false)}
          onSelectDate={(iso) => onSelectDate(iso)}
        />

        {/* CUSTOM SAVINGS AMOUNT MODAL (Portaled to document.body) */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {customModalGoal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setCustomModalGoal(null)}
                  className="fixed inset-0 z-[120] flex items-center justify-center bg-black/78 backdrop-blur-sm p-4 overflow-hidden"
                >
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0, y: 16 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 12 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[360px] bg-[#171717] border border-[#262626] rounded-[28px] p-5 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.88)]"
                  >
                    <div className="flex items-center justify-between mb-3.5">
                      <div>
                        <h3 className="text-[16.5px] font-extrabold text-white tracking-[-0.02em]">
                          Custom Amount
                        </h3>
                        <p className="text-[11.5px] text-[#8E8E8E] mt-0.5 truncate max-w-[230px]">
                          Add to {customModalGoal.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCustomModalGoal(null)}
                        aria-label="Close"
                        className="w-8 h-8 rounded-full bg-[#222225] flex items-center justify-center text-[#A6A6A6] hover:text-white transition-colors"
                      >
                        <X size={15} strokeWidth={2.2} />
                      </button>
                    </div>

                    <form
                      onSubmit={handleConfirmHomeCustomAdd}
                      className="space-y-4"
                    >
                      <label className="w-full h-[50px] bg-[#111113] border border-[#252529] focus-within:border-[#3A3A40] rounded-[18px] px-4 flex items-center gap-2.5 transition-colors">
                        <span className="text-[18px] font-extrabold font-mono-num text-[#9A9A9E] select-none">
                          {currencySymbol}
                        </span>
                        <input
                          type="number"
                          step="any"
                          min="1"
                          required
                          autoFocus
                          inputMode="decimal"
                          placeholder="Enter amount..."
                          value={customAmountInput}
                          onChange={(e) => setCustomAmountInput(e.target.value)}
                          className="w-full bg-transparent text-[16px] font-bold font-mono-num text-white placeholder-[#6E6E74] focus:outline-none"
                        />
                      </label>

                      <div className="grid grid-cols-2 gap-2.5">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setCustomModalGoal(null)}
                          className="h-[42px] rounded-full bg-[#222225] hover:bg-[#2A2A2E] text-[13px] font-bold text-[#D4D4D8] transition-colors"
                        >
                          Cancel
                        </motion.button>
                        <motion.button
                          type="submit"
                          whileTap={{ scale: 0.97 }}
                          className="h-[42px] rounded-full text-[13px] font-bold text-white shadow-[0_6px_18px_rgba(245,62,95,0.28)] transition-opacity hover:opacity-95 inline-flex items-center justify-center gap-1"
                          style={{ backgroundColor: accentColor }}
                        >
                          <span>Add Savings</span>
                          <Plus size={12} strokeWidth={2.8} className="shrink-0" />
                        </motion.button>
                      </div>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}
      </div>
    );
  }
);
