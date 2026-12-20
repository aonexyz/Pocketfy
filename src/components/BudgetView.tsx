import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ChevronDown, Target } from './PocketfyIcons';
import { Budget, BudgetPeriodType, Category, Transaction } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { AnimatedCurrency } from './AnimatedCurrency';
import { triggerHaptic } from './PocketfyCalendarModal';
import { SmoothCollapse } from './SmoothCollapse';

interface BudgetViewProps {
  budgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
  selectedDate: string;
  currencySymbol: string;
  accentColor: string;
  onBack: () => void;
  onSaveBudget: (
    categoryId: string,
    limit: number,
    periodType?: BudgetPeriodType,
    silent?: boolean
  ) => void;
  onCommitAllBudgets?: () => void;
}

interface CategoryBudgetCardProps {
  category: Category;
  limit: number;
  spent: number;
  currencySymbol: string;
  accentColor: string;
  onChangeLimit: (categoryId: string, nextLimit: number) => void;
}

const CategoryBudgetCard: React.FC<CategoryBudgetCardProps> = React.memo(
  ({
    category,
    limit,
    spent,
    currencySymbol,
    accentColor,
    onChangeLimit,
  }) => {
    const [inputVal, setInputVal] = useState<string>(
      limit > 0 ? String(limit) : ''
    );

    useEffect(() => {
      const numericInput = parseFloat(inputVal) || 0;
      if (numericInput !== limit) {
        setInputVal(limit > 0 ? String(limit) : '');
      }
    }, [limit]);

    const effectiveLimit = parseFloat(inputVal) || 0;
    const remaining =
      effectiveLimit > 0 ? Math.max(0, effectiveLimit - spent) : 0;
    const pct =
      effectiveLimit > 0
        ? Math.min(999, Math.round((spent / effectiveLimit) * 100))
        : 0;
    const progressWidth =
      effectiveLimit > 0 ? Math.min(100, (spent / effectiveLimit) * 100) : 0;

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      setInputVal(raw);
      const parsed = parseFloat(raw);
      onChangeLimit(
        category.id,
        !Number.isNaN(parsed) && parsed >= 0 ? parsed : 0
      );
    };

    return (
      <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5">
        {/* Top Row: Category Icon + Title + Remaining */}
        <div className="flex items-center gap-3.5">
          <CategoryIcon
            icon={category.icon}
            color={category.color}
            emoji={category.emoji}
            useEmoji={category.useEmoji}
            size="xl"
          />
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-bold text-white leading-tight truncate">
              {category.name}
            </h3>
            <p className="mt-0.5 text-[12.5px] font-mono-num text-[#9A9A9E] leading-snug">
              Remaining:{' '}
              <AnimatedCurrency value={remaining} symbol={currencySymbol} />
            </p>
          </div>
        </div>

        {/* Middle Row: Pill Input + Percentage */}
        <div className="mt-3.5 flex items-center">
          <label className="w-[154px] h-[36px] rounded-full bg-[#131315] border border-[#252528] focus-within:border-[#3A3A3E] px-3.5 flex items-center gap-2 transition-colors cursor-text">
            <span className="text-[13px] font-mono-num text-[#9A9A9E] select-none shrink-0">
              {currencySymbol}
            </span>
            <input
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              placeholder="Set budget"
              value={inputVal}
              onChange={handleInputChange}
              aria-label={`${category.name} budget`}
              className="w-full bg-transparent text-[12.5px] font-mono-num text-white placeholder-[#9A9A9E] focus:outline-none"
            />
          </label>

          <span className="ml-8 text-[14px] font-extrabold font-mono-num text-white tabular-nums">
            {pct}%
          </span>
        </div>

        {/* Bottom Row: Smooth Progress Bar */}
        <div className="mt-3.5 w-full h-[7px] rounded-full bg-[#2A2A2D] overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${progressWidth}%` }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="h-full rounded-full"
            style={{
              backgroundColor: accentColor,
            }}
          />
        </div>
      </div>
    );
  }
);

export const BudgetView: React.FC<BudgetViewProps> = React.memo(
  ({
    budgets,
    categories,
    transactions,
    selectedDate,
    currencySymbol,
    accentColor,
    onBack,
    onSaveBudget,
    onCommitAllBudgets,
  }) => {
    const monthlyBudgetObj = budgets.find(
      (b) =>
        b.periodType === 'overallMonthly' || b.categoryId === 'overallMonthly'
    );
    const weeklyBudgetObj = budgets.find(
      (b) => b.periodType === 'weekly' || b.categoryId === 'weekly'
    );

    const [monthlyInput, setMonthlyInput] = useState<string>(
      monthlyBudgetObj && monthlyBudgetObj.limit > 0
        ? String(monthlyBudgetObj.limit)
        : ''
    );
    const [weeklyInput, setWeeklyInput] = useState<string>(
      weeklyBudgetObj && weeklyBudgetObj.limit > 0
        ? String(weeklyBudgetObj.limit)
        : ''
    );

    useEffect(() => {
      const mLim = monthlyBudgetObj?.limit || 0;
      if ((parseFloat(monthlyInput) || 0) !== mLim) {
        setMonthlyInput(mLim > 0 ? String(mLim) : '');
      }
    }, [monthlyBudgetObj?.limit]);

    useEffect(() => {
      const wLim = weeklyBudgetObj?.limit || 0;
      if ((parseFloat(weeklyInput) || 0) !== wLim) {
        setWeeklyInput(wLim > 0 ? String(wLim) : '');
      }
    }, [weeklyBudgetObj?.limit]);

    const currentMonthPrefix = selectedDate.slice(0, 7);

    const { monthlySpent, weeklySpent, spentByCategory } = useMemo(() => {
      const [selY, selM, selD] = selectedDate.split('-').map(Number);
      const selectedDt = new Date(selY, selM - 1, selD).getTime();
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

      let mTotal = 0;
      let wTotal = 0;
      const catMap: Record<string, number> = {};

      for (const tx of transactions) {
        if (tx.type !== 'expense') continue;
        if (tx.date.startsWith(currentMonthPrefix)) {
          mTotal += tx.amount;
          catMap[tx.categoryId] = (catMap[tx.categoryId] || 0) + tx.amount;
        }
        const [txY, txM, txD] = tx.date.split('-').map(Number);
        const txTime = new Date(txY, txM - 1, txD).getTime();
        if (Math.abs(selectedDt - txTime) <= sevenDaysMs) {
          wTotal += tx.amount;
        }
      }

      return {
        monthlySpent: mTotal,
        weeklySpent: wTotal,
        spentByCategory: catMap,
      };
    }, [transactions, selectedDate, currentMonthPrefix]);

    const monthlyLimit = parseFloat(monthlyInput) || 0;
    const monthlyRemaining =
      monthlyLimit > 0 ? Math.max(0, monthlyLimit - monthlySpent) : 0;
    const monthlyPct =
      monthlyLimit > 0
        ? Math.min(999, Math.round((monthlySpent / monthlyLimit) * 100))
        : 0;
    const monthlyBarWidth =
      monthlyLimit > 0
        ? Math.min(100, (monthlySpent / monthlyLimit) * 100)
        : 0;

    const weeklyLimit = parseFloat(weeklyInput) || 0;
    const weeklyRemaining =
      weeklyLimit > 0 ? Math.max(0, weeklyLimit - weeklySpent) : 0;
    const weeklyBarWidth =
      weeklyLimit > 0 ? Math.min(100, (weeklySpent / weeklyLimit) * 100) : 0;

    const expenseCategories = useMemo(
      () =>
        categories.filter(
          (c) => !c.isArchived && !c.isIncome && c.id !== 'transfer'
        ),
      [categories]
    );

    const [isCategoriesExpanded, setIsCategoriesExpanded] =
      useState<boolean>(false);
    const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

    const initialCategories = useMemo(
      () => expenseCategories.slice(0, 8),
      [expenseCategories]
    );
    const extraCategories = useMemo(
      () => expenseCategories.slice(8),
      [expenseCategories]
    );

    const handleToggleCategories = () => {
      if (isCategoriesExpanded) {
        const scroller = document.getElementById('pocketfy-scroll-container');
        const currentScroll = scroller ? scroller.scrollTop : window.scrollY;
        setIsCategoriesExpanded(false);
        requestAnimationFrame(() => {
          if (scroller) {
            scroller.scrollTo({
              top: currentScroll,
              behavior: 'instant',
            });
          } else {
            window.scrollTo({
              top: currentScroll,
              behavior: 'instant',
            });
          }
        });
      } else {
        setIsCategoriesExpanded(true);
      }
    };

    const handleMonthlyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setMonthlyInput(val);
      const num = parseFloat(val);
      onSaveBudget(
        'overallMonthly',
        !Number.isNaN(num) && num >= 0 ? num : 0,
        'overallMonthly',
        true
      );
    };

    const handleWeeklyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setWeeklyInput(val);
      const num = parseFloat(val);
      onSaveBudget(
        'weekly',
        !Number.isNaN(num) && num >= 0 ? num : 0,
        'weekly',
        true
      );
    };

    const handleCategoryLimitChange = (catId: string, nextLimit: number) => {
      onSaveBudget(catId, nextLimit, 'category', true);
    };

    const handleDoneClick = () => {
      const mNum = parseFloat(monthlyInput) || 0;
      const wNum = parseFloat(weeklyInput) || 0;
      onSaveBudget('overallMonthly', mNum, 'overallMonthly', true);
      onSaveBudget('weekly', wNum, 'weekly', true);
      if (onCommitAllBudgets) {
        onCommitAllBudgets();
      }
      onBack();
    };

    return (
      <div className="pb-[88px] overflow-x-hidden">
        {/* TOP HEADER */}
        <div className="pt-2 pb-4 flex items-center gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic('light');
              onBack();
            }}
            aria-label="Back"
            className="w-9 h-9 rounded-full shrink-0 aspect-square flex items-center justify-center text-white hover:bg-white/[0.06] transition-colors"
          >
            <ArrowLeft size={19} strokeWidth={2.2} />
          </motion.button>
          <h1 className="text-[17px] font-bold text-white tracking-[-0.02em] leading-none">
            Budget
          </h1>
        </div>

        {/* MONTHLY BUDGET CARD */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.04,
            duration: 0.42,
            ease: [0.215, 0.61, 0.355, 1],
          }}
          className="bg-[#171717] border border-[#232323] rounded-[30px] p-5 will-change-[transform,opacity]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-[34px] h-[34px] rounded-[12px] bg-[#2C161A] flex items-center justify-center shrink-0">
                <Target
                  size={16}
                  style={{ color: accentColor }}
                  strokeWidth={2}
                />
              </div>
              <span className="text-[13.5px] font-bold text-white">
                Monthly Budget
              </span>
            </div>
            <span
              className="text-[12.5px] font-bold font-mono-num tabular-nums"
              style={{ color: accentColor }}
            >
              {monthlyPct}%
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <span className="text-[24px] font-extrabold text-white leading-none select-none">
              {currencySymbol}
            </span>
            <div className="flex-1 border-b border-[#2C2C2E] focus-within:border-[#F53E5F] pb-1 transition-colors">
              <input
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                value={monthlyInput}
                onChange={handleMonthlyChange}
                aria-label="Monthly Budget Limit"
                className="w-full bg-transparent text-[18.5px] font-bold font-mono-num text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 w-full h-[8px] rounded-full bg-[#2A2A2D] overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${monthlyBarWidth}%` }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full"
              style={{
                backgroundColor: accentColor,
              }}
            />
          </div>

          <p className="mt-3.5 text-[12.5px] font-mono-num text-[#9A9A9E]">
            Remaining:{' '}
            <AnimatedCurrency
              value={monthlyRemaining}
              symbol={currencySymbol}
            />
          </p>
        </motion.div>

        {/* WEEKLY BUDGET CARD */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.092,
            duration: 0.42,
            ease: [0.215, 0.61, 0.355, 1],
          }}
          className="mt-4 bg-[#171717] border border-[#232323] rounded-[30px] p-5 will-change-[transform,opacity]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-[34px] h-[34px] rounded-[12px] bg-[#2C161A] flex items-center justify-center shrink-0">
                <Target
                  size={16}
                  style={{ color: accentColor }}
                  strokeWidth={2}
                />
              </div>
              <span className="text-[13.5px] font-bold text-white">
                Weekly Budget
              </span>
            </div>
            <span className="text-[12.5px] font-semibold font-mono-num text-[#9A9A9E]">
              7d
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <span className="text-[24px] font-extrabold text-white leading-none select-none">
              {currencySymbol}
            </span>
            <div className="flex-1 border-b border-[#2C2C2E] focus-within:border-[#F53E5F] pb-1 transition-colors">
              <input
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                value={weeklyInput}
                onChange={handleWeeklyChange}
                aria-label="Weekly Budget Limit"
                className="w-full bg-transparent text-[18.5px] font-bold font-mono-num text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 w-full h-[8px] rounded-full bg-[#2A2A2D] overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${weeklyBarWidth}%` }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full"
              style={{
                backgroundColor: accentColor,
              }}
            />
          </div>

          <p className="mt-3.5 text-[12.5px] font-mono-num text-[#9A9A9E]">
            Remaining:{' '}
            <AnimatedCurrency value={weeklyRemaining} symbol={currencySymbol} />
          </p>
        </motion.div>

        {/* FULL-WIDTH DONE BUTTON */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.985 }}
          onClick={handleDoneClick}
          aria-label="Done"
          className="mt-4 w-full h-[46px] rounded-full flex items-center justify-center text-white text-[14px] font-extrabold tracking-[-0.01em] shadow-[0_6px_20px_rgba(245,62,95,0.26)] transition-opacity hover:opacity-95 select-none"
          style={{ backgroundColor: accentColor }}
        >
          Done
        </motion.button>

        {/* CATEGORY BUDGETS SECTION */}
        <div className="mt-6 mb-3 px-0.5 flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-[#9A9A9E]">
            Category Budgets
          </h2>
          <span className="text-[11.5px] font-mono-num text-[#78787E]">
            {isCategoriesExpanded
              ? `${expenseCategories.length} of ${expenseCategories.length}`
              : `${Math.min(8, expenseCategories.length)} of ${expenseCategories.length}`}
          </span>
        </div>

        <div className="space-y-3.5" style={{ overflowAnchor: 'none' }}>
          {initialCategories.map((cat) => {
            const catBudget = budgets.find(
              (b) =>
                b.categoryId === cat.id &&
                (b.periodType === 'category' || !b.periodType)
            );
            return (
              <CategoryBudgetCard
                key={cat.id}
                category={cat}
                limit={catBudget?.limit || 0}
                spent={spentByCategory[cat.id] || 0}
                currencySymbol={currencySymbol}
                accentColor={accentColor}
                onChangeLimit={handleCategoryLimitChange}
              />
            );
          })}

          <SmoothCollapse
            isOpen={isCategoriesExpanded && extraCategories.length > 0}
            durationMs={200}
          >
            <div className="space-y-3.5 pt-0">
              {extraCategories.map((cat) => {
                const catBudget = budgets.find(
                  (b) =>
                    b.categoryId === cat.id &&
                    (b.periodType === 'category' || !b.periodType)
                );
                return (
                  <CategoryBudgetCard
                    key={cat.id}
                    category={cat}
                    limit={catBudget?.limit || 0}
                    spent={spentByCategory[cat.id] || 0}
                    currencySymbol={currencySymbol}
                    accentColor={accentColor}
                    onChangeLimit={handleCategoryLimitChange}
                  />
                );
              })}
            </div>
          </SmoothCollapse>
        </div>

        {extraCategories.length > 0 && (
          <div className="mt-4 flex justify-center">
            <motion.button
              ref={toggleBtnRef}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleToggleCategories}
              className="h-[38px] px-5 rounded-full bg-[#171717] border border-[#26262A] hover:border-[#34343A] text-[12.5px] font-bold text-[#E4E4E7] inline-flex items-center justify-center gap-1.5 transition-colors select-none"
            >
              <span>{isCategoriesExpanded ? 'Show Less' : 'See More'}</span>
              <motion.span
                animate={{ rotate: isCategoriesExpanded ? 180 : 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center"
              >
                <ChevronDown size={15} strokeWidth={2.2} />
              </motion.span>
            </motion.button>
          </div>
        )}
      </div>
    );
  }
);
