import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Pencil,
  Search,
  Tag,
  X,
} from './PocketfyIcons';
import { Category, Transaction, Wallet } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { AnimatedCurrency } from './AnimatedCurrency';
import { ConfirmResetModal } from './ConfirmDeleteModal';
import { DropdownOption, PocketfyDropdown } from './PocketfyDropdown';
import {
  formatIsoDateDisplay,
  formatTimeDisplay,
  triggerHaptic,
} from './PocketfyCalendarModal';
import { SmoothCollapse } from './SmoothCollapse';

interface SearchViewProps {
  transactions: Transaction[];
  categories: Category[];
  wallets: Wallet[];
  currencySymbol: string;
  accentColor: string;
  onBack: () => void;
  onEditTransaction?: (tx: Transaction) => void;
  onDuplicateTransaction?: (id: string) => void;
  onDeleteTransaction?: (id: string) => void;
}

const TYPE_OPTIONS: DropdownOption[] = [
  { value: 'all', label: 'All Types' },
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

const M3_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getCurrentDeviceYearMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export const SearchView: React.FC<SearchViewProps> = React.memo(
  ({
    transactions,
    categories,
    wallets,
    currencySymbol,
    accentColor,
    onBack,
    onEditTransaction,
  }) => {
    const currentDeviceMonth = getCurrentDeviceYearMonth();

    const [query, setQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [walletFilter, setWalletFilter] = useState<string>('all');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    // Automatically select the current month based on the device's real date
    const [monthFilter, setMonthFilter] = useState<string>(() =>
      getCurrentDeviceYearMonth()
    );
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
    // Only one transaction expanded at a time
    const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
    const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
    const filterCardRef = useRef<HTMLDivElement | null>(null);

    // Ensure returning to the Search page always resets the month filter to the current device month
    useEffect(() => {
      setMonthFilter(getCurrentDeviceYearMonth());
    }, []);

    const handleResetAll = () => {
      setQuery('');
      setTypeFilter('all');
      setWalletFilter('all');
      setCategoryFilter('all');
      setMonthFilter(getCurrentDeviceYearMonth());
      setOpenDropdownId(null);
      setExpandedTxId(null);
    };

    const handleToggleDropdown = (id: string) => {
      setOpenDropdownId((prev) => (prev === id ? null : id));
    };

    const activeCategories = useMemo(
      () => categories.filter((c) => !c.isArchived),
      [categories]
    );

    const walletOptions = useMemo<DropdownOption[]>(
      () => [
        { value: 'all', label: 'All Wallets' },
        ...wallets.map((w) => ({ value: w.id, label: w.name })),
      ],
      [wallets]
    );

    const categoryOptions = useMemo<DropdownOption[]>(
      () => [
        { value: 'all', label: 'All Categories' },
        ...activeCategories.map((c) => ({ value: c.id, label: c.name })),
      ],
      [activeCategories]
    );

    // Dynamically generate short month names (e.g., Jan 2026, Feb 2026) from device year + transaction history
    const monthOptions = useMemo<DropdownOption[]>(() => {
      const monthSet = new Set<string>();
      const currentYear = new Date().getFullYear();

      // Always include all 12 months of the device's current year
      for (let m = 1; m <= 12; m++) {
        monthSet.add(`${currentYear}-${String(m).padStart(2, '0')}`);
      }

      // Include every month present in transaction history
      for (const tx of transactions) {
        if (tx.date && /^\d{4}-\d{2}/.test(tx.date)) {
          monthSet.add(tx.date.slice(0, 7));
        }
      }

      // Sort chronologically within the year (Jan -> Dec) with most recent years first
      const sortedMonths = Array.from(monthSet).sort((a, b) => {
        const [yA, mA] = a.split('-').map(Number);
        const [yB, mB] = b.split('-').map(Number);
        if (yA !== yB) return yB - yA;
        return mA - mB;
      });

      return [
        { value: 'all', label: 'All Months' },
        ...sortedMonths.map((ym) => {
          const [y, m] = ym.split('-').map(Number);
          const dt = new Date(y, (m || 1) - 1, 1);
          const label = dt.toLocaleDateString('en-US', {
            month: 'short',
            year: 'numeric',
          });
          return { value: ym, label };
        }),
      ];
    }, [transactions]);

    const filteredTransactions = useMemo(() => {
      const q = query.trim().toLowerCase();

      return transactions.filter((tx) => {
        if (q) {
          const matchesQuery =
            tx.title.toLowerCase().includes(q) ||
            tx.categoryName.toLowerCase().includes(q) ||
            tx.walletName.toLowerCase().includes(q) ||
            (tx.note && tx.note.toLowerCase().includes(q)) ||
            (tx.tags && tx.tags.some((t) => t.toLowerCase().includes(q)));
          if (!matchesQuery) return false;
        }

        if (typeFilter !== 'all' && tx.type !== typeFilter) {
          return false;
        }

        if (walletFilter !== 'all') {
          const selectedWalletObj = wallets.find((w) => w.id === walletFilter);
          const matchesWallet =
            tx.walletId === walletFilter ||
            (selectedWalletObj &&
              tx.walletName
                .toLowerCase()
                .includes(selectedWalletObj.name.toLowerCase()));
          if (!matchesWallet) return false;
        }

        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) {
          return false;
        }

        if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) {
          return false;
        }

        return true;
      });
    }, [
      transactions,
      query,
      typeFilter,
      walletFilter,
      categoryFilter,
      monthFilter,
      wallets,
    ]);

    const filterTransitionKey = `${query.trim().toLowerCase()}|${typeFilter}|${walletFilter}|${categoryFilter}|${monthFilter}`;

    return (
      <div className="pb-[88px] overflow-x-hidden">
        {/* TOP HEADER: <- Search & Filters | Reset All */}
        <div className="pt-2 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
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
              <ArrowLeft size={19.5} strokeWidth={2.2} />
            </motion.button>
            <h1 className="text-[18px] font-bold text-white tracking-[-0.02em] leading-none">
              Search &amp; Filters
            </h1>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsResetConfirmOpen(true)}
            className="text-[13px] font-semibold text-[#9A9AA2] hover:text-white transition-colors select-none cursor-pointer"
          >
            Reset All
          </motion.button>
        </div>

        {/* REDESIGNED COHESIVE POCKETFY SEARCH & FILTERS CARD */}
        <div
          ref={filterCardRef}
          className="relative z-30 bg-[#171717] border border-[#232323] rounded-[30px] p-4 sm:p-5"
        >
          {/* Search Input Box */}
          <label className="w-full h-[48px] bg-[#101010] border border-[#222225] focus-within:border-[#34343A] rounded-[20px] px-4 flex items-center gap-3 transition-colors duration-200 cursor-text">
            <Search
              size={17}
              strokeWidth={2}
              className="text-[#8E8E93] shrink-0"
            />

            <input
              type="text"
              placeholder="Search transactions, notes, categories..."
              value={query}
              onFocus={() => setOpenDropdownId(null)}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent text-[13.5px] font-medium text-white placeholder-[#7A7A82] focus:outline-none"
            />

            {query && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="w-6 h-6 rounded-full bg-[#222226] flex items-center justify-center text-[#A1A1AA] hover:text-white shrink-0 transition-colors"
              >
                <X size={12.5} strokeWidth={2.3} />
              </motion.button>
            )}
          </label>

          {/* 2x2 Balanced Dropdown Selectors */}
          <div className="mt-3.5 grid grid-cols-2 gap-3">
            <PocketfyDropdown
              id="type"
              value={typeFilter}
              defaultValue="all"
              options={TYPE_OPTIONS}
              isOpen={openDropdownId === 'type'}
              accentColor={accentColor}
              onToggle={handleToggleDropdown}
              onSelect={(val) => {
                setTypeFilter(val);
                setOpenDropdownId(null);
              }}
            />

            <PocketfyDropdown
              id="wallet"
              value={walletFilter}
              defaultValue="all"
              options={walletOptions}
              isOpen={openDropdownId === 'wallet'}
              accentColor={accentColor}
              onToggle={handleToggleDropdown}
              onSelect={(val) => {
                setWalletFilter(val);
                setOpenDropdownId(null);
              }}
            />

            <PocketfyDropdown
              id="category"
              value={categoryFilter}
              defaultValue="all"
              options={categoryOptions}
              isOpen={openDropdownId === 'category'}
              accentColor={accentColor}
              onToggle={handleToggleDropdown}
              onSelect={(val) => {
                setCategoryFilter(val);
                setOpenDropdownId(null);
              }}
            />

            <PocketfyDropdown
              id="month"
              value={monthFilter}
              defaultValue={currentDeviceMonth}
              options={monthOptions}
              isOpen={openDropdownId === 'month'}
              accentColor={accentColor}
              onToggle={handleToggleDropdown}
              onSelect={(val) => {
                setMonthFilter(val);
                setOpenDropdownId(null);
              }}
            />
          </div>
        </div>

        {/* COMPACT SEARCH PAGE TRANSACTION LIST WITH INLINE EXPANSION ON TAP */}
        <div className="relative z-10 mt-4 bg-[#171717] border border-[#232323] rounded-[30px] px-4 py-1.5 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={filterTransitionKey}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: M3_EASE }}
            >
              {filteredTransactions.length === 0 ? (
                <div className="py-9 text-center">
                  <p className="text-[14px] font-bold text-white">
                    No transactions found
                  </p>
                  <p className="mt-1 text-[12px] text-[#8E8E93]">
                    Try adjusting your search or filter criteria.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#232326]">
                  {filteredTransactions.map((tx) => {
                    const cat = categories.find((c) => c.id === tx.categoryId);
                    const isExpanded = expandedTxId === tx.id;
                    const isIncome = tx.type === 'income';
                    const isExpense = tx.type === 'expense';
                    const categoryDisplayName =
                      tx.type === 'transfer'
                        ? 'Transfer'
                        : cat?.name || tx.categoryName || tx.title || 'Transaction';
                    const trimmedNote = tx.note?.trim() || '';
                    const hasNote = trimmedNote.length > 0;
                    const validTags = (tx.tags || [])
                      .map((t) => t.trim())
                      .filter(Boolean);
                    const hasTags = validTags.length > 0;
                    const amountColor = isIncome
                      ? '#10B981'
                      : isExpense
                      ? '#F53E5F'
                      : '#D4D4D8';

                    const formattedSlashDate = formatIsoDateDisplay(tx.date);

                    return (
                      <div key={tx.id} className="py-2.5">
                        {/* Compact Main Row: Category Icon + Category Name + Amount */}
                        <motion.div
                          whileTap={{ scale: 0.992 }}
                          onClick={() =>
                            setExpandedTxId((prev) =>
                              prev === tx.id ? null : tx.id
                            )
                          }
                          className="flex items-center justify-between gap-3 cursor-pointer select-none"
                        >
                          {/* Left: Category Icon (compact md size) + Category Name */}
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <CategoryIcon
                              icon={
                                cat?.icon ||
                                (tx.type === 'transfer' ? 'repeat' : 'utensils')
                              }
                              color={
                                cat?.color ||
                                (tx.type === 'transfer' ? '#6366F1' : '#EA580C')
                              }
                              emoji={cat?.emoji}
                              useEmoji={cat?.useEmoji}
                              size="md"
                            />

                            <h3 className="text-[14px] font-bold text-white leading-snug truncate">
                              {categoryDisplayName}
                            </h3>
                          </div>

                          {/* Right: Transaction Amount */}
                          <div className="shrink-0 text-right pl-2">
                            <span
                              className="text-[14px] font-bold font-mono-num tabular-nums"
                              style={{ color: amountColor }}
                            >
                              <AnimatedCurrency
                                value={tx.amount}
                                symbol={currencySymbol}
                                showPlus={isIncome}
                                forceMinus={isExpense}
                              />
                            </span>
                          </div>
                        </motion.div>

                        {/* Smooth Inline Expanded Wallet / Date & Time / Note+Tags Layout */}
                        <SmoothCollapse isOpen={isExpanded} durationMs={200}>
                          <div className="pt-2.5 pb-1 space-y-1.5">
                                {/* 1. Compact Wallet Card (Name only, no balance, no SVG icon) */}
                                <div className="h-[42px] bg-[#161619] border border-[#242428] rounded-[15px] px-3.5 py-1.5 flex items-center">
                                  <div className="min-w-0 flex flex-col justify-center">
                                    <p className="text-[9.5px] font-medium text-[#9A9A9E] leading-none">
                                      Wallet
                                    </p>
                                    <p className="mt-1 text-[12px] font-extrabold text-white font-mono-num truncate leading-none">
                                      {tx.walletName}
                                    </p>
                                  </div>
                                </div>

                                {/* 2. Compact Date & Time Side-by-Side Cards (No SVG icons) */}
                                <div className="grid grid-cols-2 gap-1.5">
                                  {/* Date Card */}
                                  <div className="h-[42px] bg-[#161619] border border-[#242428] rounded-[15px] px-3.5 py-1.5 flex items-center">
                                    <div className="min-w-0 flex flex-col justify-center">
                                      <p className="text-[9.5px] font-medium text-[#9A9A9E] leading-none">
                                        Date
                                      </p>
                                      <p className="mt-1 text-[11.5px] font-bold font-mono-num text-white truncate leading-none">
                                        {formattedSlashDate}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Time Card */}
                                  <div className="h-[42px] bg-[#161619] border border-[#242428] rounded-[15px] px-3.5 py-1.5 flex items-center">
                                    <div className="min-w-0 flex flex-col justify-center">
                                      <p className="text-[9.5px] font-medium text-[#9A9A9E] leading-none">
                                        Time
                                      </p>
                                      <p className="mt-1 text-[11.5px] font-bold font-mono-num text-white truncate leading-none">
                                        {formatTimeDisplay(tx.time)}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* 3. Compact Note & Full-Width Tags Card (No Reminder pill) */}
                                <div className="bg-[#161619] border border-[#242428] rounded-[16px] p-2.5">
                                  <p
                                    className={`text-[11.5px] leading-snug pb-2 border-b border-[#25252A] break-words ${
                                      hasNote
                                        ? 'font-medium text-white'
                                        : 'text-[#8E8E93]'
                                    }`}
                                  >
                                    {hasNote ? trimmedNote : 'Note'}
                                  </p>

                                  <div className="pt-2">
                                    {/* Full-Width Tags Pill extended to the right */}
                                    <div className="w-full h-[28px] bg-[#101012] border border-[#222226] rounded-full px-3 flex items-center gap-1.5 min-w-0">
                                      <Tag
                                        size={11}
                                        className="text-[#8E8E93] shrink-0"
                                      />
                                      <span
                                        className={`text-[11px] truncate ${
                                          hasTags
                                            ? 'font-medium text-white'
                                            : 'text-[#8E8E93]'
                                        }`}
                                      >
                                        {hasTags
                                          ? validTags.join(', ')
                                          : 'Tags'}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* 4. Compact Edit Button */}
                                {onEditTransaction && (
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.985 }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      triggerHaptic('medium');
                                      onEditTransaction(tx);
                                    }}
                                    className="w-full h-[34px] rounded-[13px] text-[12px] font-bold text-white flex items-center justify-center gap-1.5 transition-opacity hover:opacity-95 cursor-pointer"
                                    style={{
                                      backgroundColor: accentColor,
                                    }}
                                  >
                                    <Pencil size={12} strokeWidth={2.3} />
                                    <span>Edit</span>
                                  </motion.button>
                                )}
                              </div>
                        </SmoothCollapse>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <ConfirmResetModal
          isOpen={isResetConfirmOpen}
          title="Are you sure you want to reset?"
          message="This will clear your search query and restore all filter selections to their default state."
          accentColor={accentColor}
          onCancel={() => setIsResetConfirmOpen(false)}
          onConfirm={handleResetAll}
        />
      </div>
    );
  }
);

