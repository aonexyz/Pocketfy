import React, { useEffect, useMemo, useRef, useState } from 'react';
import { APP_VERSION } from '../version';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Bell,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Landmark,
  Pencil,
  Plus,
  PocketfyLogoIcon,
  Search,
  Shield,
  Smartphone,
  Sparkles,
  Tag,
  Target,
  Trash2,
  Wallet as WalletIcon,
  X,
} from './PocketfyIcons';
import {
  Budget,
  BudgetPeriodType,
  Category,
  RepeatFrequency,
  SavingsGoal,
  Transaction,
  TransactionType,
  UserSettings,
  Wallet,
} from '../types';
import { formatCurrency } from '../data/defaults';
import { CategoryGlyph, CategoryIcon } from './CategoryIcon';
import { SmoothCollapse } from './SmoothCollapse';
import { AnimatedCurrency } from './AnimatedCurrency';
import { CategoryFormModal } from './CategoriesView';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import {
  PocketfyCalendarModal,
  formatIsoDateDisplay,
  formatTimeDisplay,
  getDeviceCurrentTimeFormatted,
  getDeviceTodayIso,
  triggerHaptic,
} from './PocketfyCalendarModal';
import { PocketfyDropdown } from './PocketfyDropdown';
import { SavingsGoalIcon } from './SavingsGoalIcon';
import {
  WALLET_TYPE_ITEMS,
  getIconKeyForWalletType,
  renderWalletIcon,
} from './WalletsView';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  children,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/78 backdrop-blur-sm p-0 sm:p-4 overflow-hidden"
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 22, scale: 0.96 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] min-[600px]:max-w-[480px] bg-[#171717] border border-[#262626] rounded-t-[32px] sm:rounded-[32px] p-5 max-h-[85dvh] overflow-y-auto overflow-x-hidden no-scrollbar shadow-[0_24px_64px_rgba(0,0,0,0.88)] will-change-[transform,opacity]"
      >
        <div className="w-10 h-1 bg-[#2E2E32] rounded-full mx-auto mb-3.5 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[18px] font-extrabold text-white tracking-[-0.02em]">
            {title}
          </h3>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onClose();
            }}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-[#222225] flex items-center justify-center text-[#A6A6A6] hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>,
    document.body
  );
};

interface SwipeableTxRowProps {
  tx: Transaction;
  category?: Category;
  currencySymbol: string;
  accentColor: string;
  onEdit: (tx: Transaction) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const SwipeableTxRow: React.FC<SwipeableTxRowProps> = ({
  tx,
  category,
  currencySymbol,
  accentColor,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const [swiped, setSwiped] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX;
    if (deltaX < -40) setSwiped(true);
    if (deltaX > 40) setSwiped(false);
    setTouchStartX(null);
  };

  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#121212] border border-[#222222]">
      {/* Swipe Left Action Tray */}
      <div className="absolute inset-y-0 right-0 flex items-center gap-1.5 px-2.5 bg-[#191919]">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            setSwiped(false);
            onEdit(tx);
          }}
          className="px-2.5 py-2 rounded-[12px] bg-[#3B82F6]/20 text-[#3B82F6] text-[11px] font-bold flex items-center gap-1"
        >
          <Pencil size={13.5} /> Edit
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('heavy');
            setSwiped(false);
            setConfirmDeleteOpen(true);
          }}
          className="px-3 py-2 rounded-[12px] bg-[#F53E5F]/20 text-[#F53E5F] text-[11px] font-bold flex items-center gap-1"
        >
          <Trash2 size={16} strokeWidth={2.1} /> Delete
        </button>
      </div>

      <ConfirmDeleteModal
        isOpen={confirmDeleteOpen}
        title="Delete Transaction?"
        message={`Are you sure you want to permanently delete "${tx.title}"? This action cannot be undone.`}
        accentColor={accentColor}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => onDelete(tx.id)}
      />

      {/* Foreground Row */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={() => setSwiped((prev) => !prev)}
        className={`relative z-10 bg-[#121212] p-3.5 flex items-center justify-between transition-transform duration-200 cursor-pointer ${
          swiped ? '-translate-x-[135px]' : 'translate-x-0'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <CategoryIcon
            icon={category?.icon || 'utensils'}
            color={category?.color || '#EA580C'}
            emoji={category?.emoji}
            useEmoji={category?.useEmoji}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {category?.emoji && (
                <span className="text-[13px]">{category.emoji}</span>
              )}
              <p className="text-[13.5px] font-bold text-white truncate">
                {tx.title}
              </p>
            </div>
            <p className="text-[11px] font-mono-num text-[#A6A6A6] truncate">
              {tx.categoryName} &middot; {tx.walletName} &middot;{' '}
              {formatIsoDateDisplay(tx.date)}
              {tx.time ? ` · ${formatTimeDisplay(tx.time)}` : ''}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0 ml-2">
          <span
            className="text-[13.5px] font-bold font-mono-num block"
            style={{
              color:
                tx.type === 'income'
                  ? '#10B981'
                  : tx.type === 'expense'
                  ? '#F53E5F'
                  : '#A6A6A6',
            }}
          >
            <AnimatedCurrency
              value={tx.amount}
              symbol={currencySymbol}
              forceMinus={tx.type === 'expense'}
              showPlus={tx.type === 'income'}
            />
          </span>
          <span className="text-[10px] text-[#737373]">Swipe/Tap actions</span>
        </div>
      </div>
    </div>
  );
};

const renderWalletTypeIcon = (iconKey?: string, type?: Wallet['type'], size = 18) => {
  const key = iconKey || '';
  if (key === 'landmark' || type === 'Bank') {
    return <Landmark size={size} strokeWidth={2} />;
  }
  if (key === 'credit-card' || type === 'Card') {
    return <CreditCard size={size} strokeWidth={2} />;
  }
  if (
    key === 'smartphone' ||
    type === 'Bkash' ||
    type === 'Nagad' ||
    type === 'Rocket'
  ) {
    return <Smartphone size={size} strokeWidth={2} />;
  }
  if (key === 'coins') {
    return <Coins size={size} strokeWidth={2} />;
  }
  if (key === 'shield') {
    return <Shield size={size} strokeWidth={2} />;
  }
  if (key === 'briefcase') {
    return <Briefcase size={size} strokeWidth={2} />;
  }
  return <WalletIcon size={size} strokeWidth={2} />;
};

const REMINDER_OPTIONS: RepeatFrequency[] = [
  'None',
  'Once',
  'Daily',
  'Weekly',
  'Monthly',
  'Yearly',
];

interface AddTransactionModalProps {
  categories: Category[];
  wallets: Wallet[];
  transactions?: Transaction[];
  defaultDate: string;
  initialCategoryId?: string;
  editingTransaction?: Transaction | null;
  currencySymbol?: string;
  accentColor: string;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id'>, existingId?: string) => void;
  onAddCategory?: (
    name: string,
    color: string,
    extra?: Partial<Category>
  ) => void;
  onEditTransaction?: (tx: Transaction) => void;
  onDuplicateTransaction?: (id: string) => void;
  onDeleteTransaction?: (id: string) => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  categories,
  wallets,
  transactions = [],
  defaultDate,
  initialCategoryId,
  editingTransaction,
  currencySymbol = '৳',
  accentColor,
  onClose,
  onSave,
  onAddCategory,
  onDeleteTransaction,
}) => {
  const activeCategories = useMemo(
    () => categories.filter((c) => !c.isArchived && c.id !== 'transfer'),
    [categories]
  );

  // Expense must always be the default selected tab unless editing or quick-adding an income category
  const initialType: TransactionType = useMemo(() => {
    if (editingTransaction) return editingTransaction.type;
    if (initialCategoryId) {
      const matched = activeCategories.find((c) => c.id === initialCategoryId);
      if (matched) return matched.isIncome ? 'income' : 'expense';
    }
    return 'expense';
  }, [editingTransaction, initialCategoryId, activeCategories]);

  const [type, setType] = useState<TransactionType>(initialType);
  const [amountStr, setAmountStr] = useState<string>(
    editingTransaction ? String(editingTransaction.amount) : ''
  );
  const [note, setNote] = useState(editingTransaction?.note || '');
  const [categoryId, setCategoryId] = useState<string>(() => {
    if (editingTransaction?.categoryId) return editingTransaction.categoryId;
    if (initialCategoryId) return initialCategoryId;
    const firstForType = activeCategories.find((c) =>
      initialType === 'income' ? Boolean(c.isIncome) : !c.isIncome
    );
    return firstForType?.id || activeCategories[0]?.id || 'food';
  });

  const [isCategoriesExpanded, setIsCategoriesExpanded] =
    useState<boolean>(false);

  const [walletId, setWalletId] = useState(
    editingTransaction?.walletId || wallets[0]?.id || 'wallet_1'
  );
  const [toWalletId, setToWalletId] = useState(
    editingTransaction?.toWalletId ||
      wallets[1]?.id ||
      wallets[0]?.id ||
      'wallet_2'
  );

  const [openDropdown, setOpenDropdown] = useState<
    null | 'wallet' | 'toWallet'
  >(null);

  const [date, setDate] = useState(
    () => editingTransaction?.date || defaultDate || getDeviceTodayIso()
  );
  const [time, setTime] = useState(
    () => editingTransaction?.time || getDeviceCurrentTimeFormatted()
  );
  const [tagsInput, setTagsInput] = useState(
    editingTransaction?.tags?.join(', ') || ''
  );
  const [repeatFrequency, setRepeatFrequency] = useState<RepeatFrequency>(
    editingTransaction?.repeatFrequency || 'None'
  );

  const [reminderTime, setReminderTime] = useState(
    editingTransaction?.reminderTime || ''
  );
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [reminderDate, setReminderDate] = useState(
    editingTransaction?.reminderDate || ''
  );
  const [isReminderDateOpen, setIsReminderDateOpen] = useState(false);
  const formatShortDate = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };
  const [timeTarget, setTimeTarget] = useState<'transaction' | 'reminder'>(
    'transaction'
  );

  // Interactive Sub-Modals & Native Keyboard Focus inside Add Transaction
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isAmountFocused, setIsAmountFocused] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);

  // Track visualViewport for smooth native keyboard inset adjustment without jumps
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const vv = window.visualViewport;
    if (!vv) return;

    const updateViewport = () => {
      const inset = Math.max(
        0,
        Math.round(window.innerHeight - (vv.height + vv.offsetTop))
      );
      setKeyboardInset(inset);
      setViewportHeight(Math.round(vv.height));
    };

    updateViewport();
    vv.addEventListener('resize', updateViewport);
    vv.addEventListener('scroll', updateViewport);
    return () => {
      vv.removeEventListener('resize', updateViewport);
      vv.removeEventListener('scroll', updateViewport);
    };
  }, []);

  // Time Picker state
  const parseTimeParts = (timeStr: string) => {
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) {
      const nowParts = getDeviceCurrentTimeFormatted()
        .trim()
        .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (nowParts) {
        return {
          hour: parseInt(nowParts[1], 10),
          minute: parseInt(nowParts[2], 10),
          period: (nowParts[3].toUpperCase() === 'PM' ? 'PM' : 'AM') as
            | 'AM'
            | 'PM',
        };
      }
      return { hour: 10, minute: 25, period: 'AM' as 'AM' | 'PM' };
    }
    return {
      hour: Math.max(1, Math.min(12, parseInt(match[1], 10))),
      minute: Math.max(0, Math.min(59, parseInt(match[2], 10))),
      period: (match[3].toUpperCase() === 'PM' ? 'PM' : 'AM') as 'AM' | 'PM',
    };
  };
  const [timeDraft, setTimeDraft] = useState(() => parseTimeParts(time));

  // Filter categories for current tab (Income vs Expense)
  const filteredCategories = useMemo(() => {
    if (type === 'income') {
      const incomeCats = activeCategories.filter((c) => Boolean(c.isIncome));
      return incomeCats.length > 0 ? incomeCats : activeCategories;
    }
    const expenseCats = activeCategories.filter((c) => !c.isIncome);
    return expenseCats.length > 0 ? expenseCats : activeCategories;
  }, [activeCategories, type]);

  // Show 3 full rows (12 categories) initially; preserve selected category if it's beyond index 11 when collapsed
  const initialRowCategories = useMemo(() => {
    if (filteredCategories.length <= 12) {
      return filteredCategories;
    }
    const firstThreeRows = filteredCategories.slice(0, 12);
    if (
      isCategoriesExpanded ||
      firstThreeRows.some((c) => c.id === categoryId)
    ) {
      return firstThreeRows;
    }
    const selectedFromRest = filteredCategories.find(
      (c) => c.id === categoryId
    );
    if (selectedFromRest) {
      return [...firstThreeRows.slice(0, 11), selectedFromRest];
    }
    return firstThreeRows;
  }, [filteredCategories, isCategoriesExpanded, categoryId]);

  const extraRowCategories = useMemo(() => {
    if (filteredCategories.length <= 12) return [];
    return filteredCategories.slice(12);
  }, [filteredCategories]);

  // Keep selected category in sync when switching between Income and Expense
  const handleSwitchType = (nextType: TransactionType) => {
    triggerHaptic('light');
    setType(nextType);
    setOpenDropdown(null);
    if (nextType === 'income' || nextType === 'expense') {
      const list = activeCategories.filter((c) =>
        nextType === 'income' ? Boolean(c.isIncome) : !c.isIncome
      );
      if (list.length > 0 && !list.some((c) => c.id === categoryId)) {
        setCategoryId(list[0].id);
      }
    }
  };

  const sanitizeAmountInput = (rawInput: string): string => {
    const normalized = rawInput.replace(/,/g, '.').replace(/[^0-9.]/g, '');
    if (!normalized) return '';
    const parts = normalized.split('.');
    const intRaw = parts[0].replace(/^0+(?=\d)/, '');
    const clampedInt = intRaw.slice(0, 9);
    if (parts.length > 1) {
      const decRaw = parts.slice(1).join('').slice(0, 2);
      return `${clampedInt || '0'}.${decRaw}`;
    }
    return clampedInt;
  };

  const handleAmountInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = sanitizeAmountInput(e.target.value);
    setAmountStr(next);
  };

  const handleConfirmSave = () => {
    triggerHaptic();
    const num = parseFloat(amountStr);
    if (!num || num <= 0) return;

    const cat =
      categories.find((c) => c.id === categoryId) ||
      filteredCategories[0] ||
      activeCategories[0];
    const wallet = wallets.find((w) => w.id === walletId) || wallets[0];
    const toWallet =
      wallets.find((w) => w.id === toWalletId) || wallets[1] || wallets[0];
    if (!wallet) return;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSave(
      {
        title: type === 'transfer' ? 'Transfer' : cat?.name || 'Transaction',
        amount: num,
        type,
        categoryId: type === 'transfer' ? 'transfer' : cat?.id || 'food',
        categoryName: type === 'transfer' ? 'Transfer' : cat?.name || 'Food',
        walletId: wallet.id,
        walletName:
          type === 'transfer'
            ? `${wallet.name} → ${toWallet.name}`
            : wallet.name,
        toWalletId: type === 'transfer' ? toWallet.id : undefined,
        toWalletName: type === 'transfer' ? toWallet.name : undefined,
        date,
        time,
        note: note.trim(),
        tags,
        repeatFrequency,
        reminderTime:
          repeatFrequency === 'None' ? undefined : reminderTime || time,
        reminderDate:
          repeatFrequency === 'None' || repeatFrequency === 'Daily'
            ? undefined
            : reminderDate || date,
        updatedAt: new Date().toISOString(),
      },
      editingTransaction?.id
    );
    onClose();
  };

  // Support Escape to close when not inside another sub-modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        isAddCategoryOpen ||
        isDatePickerOpen ||
        isTimePickerOpen ||
        isReminderOpen ||
        isReminderDateOpen ||
        isConfirmDeleteOpen
      )
        return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Format display string for Amount Card with commas
  const formattedCharacters = useMemo(() => {
    if (!amountStr) return [];
    const [intPart, decPart] = amountStr.split('.');
    const formattedInt = intPart
      ? Number(intPart).toLocaleString('en-US')
      : '0';
    const full =
      decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
    return full.split('').map((ch, idx) => ({
      char: ch,
      key: `${idx}-${ch}`,
    }));
  }, [amountStr]);

  const formatSlashDate = (isoDate: string) => formatIsoDateDisplay(isoDate);

  const selectedWallet =
    wallets.find((w) => w.id === walletId) || wallets[0];
  const selectedToWallet =
    wallets.find((w) => w.id === toWalletId) || wallets[1] || wallets[0];

  const holdTimers = useRef<{ t?: number; i?: number }>({});
  const stopHold = () => {
    window.clearTimeout(holdTimers.current.t);
    window.clearInterval(holdTimers.current.i);
  };
  const holdProps = (action: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      stopHold();
      triggerHaptic('light');
      action();
      holdTimers.current.t = window.setTimeout(() => {
        holdTimers.current.i = window.setInterval(() => {
          triggerHaptic('light');
          action();
        }, 85);
      }, 380);
    },
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    style: { touchAction: 'manipulation' } as React.CSSProperties,
  });

  const openReminder = () => {
    triggerHaptic();
    setIsReminderOpen(true);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 overflow-hidden transition-[padding-bottom] duration-200 ease-out"
      style={{
        paddingBottom:
          keyboardInset > 0
            ? `calc(${keyboardInset}px + env(keyboard-inset-height, 0px))`
            : 'env(keyboard-inset-height, 0px)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 22, scale: 0.96 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] min-[600px]:max-w-[480px] bg-[#161618] border border-[#262629] rounded-t-[30px] sm:rounded-[30px] flex flex-col overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.92)] transition-[max-height] duration-200 ease-out will-change-[transform,opacity]"
        style={{
          maxHeight: viewportHeight
            ? `${Math.max(300, Math.min(viewportHeight - 16, Math.round(viewportHeight * 0.88)))}px`
            : '88dvh',
        }}
      >
        {/* TOP HEADER: Drag Handle + (Expense | Income | Transfer) + Close Button */}
        <div className="px-4 pt-2.5 pb-2.5 border-b border-[#242427] shrink-0">
          <div className="w-10 h-1 bg-[#3A3A3E] rounded-full mx-auto mb-2 sm:hidden" />

          <div className="flex items-center justify-between gap-2.5">
            {/* Transaction Type Order: strictly Expense -> Income -> Transfer */}
            <div className="flex-1 grid grid-cols-3 bg-[#0E0E10] p-1 rounded-full border border-[#1E1E22] relative">
              {(['expense', 'income', 'transfer'] as const).map((tab) => {
                const isActive = type === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleSwitchType(tab)}
                    className="relative z-10 h-[35px] rounded-full text-[12.5px] font-bold capitalize flex items-center justify-center transition-colors select-none"
                    style={{
                      color: isActive ? '#FFFFFF' : '#9A9A9E',
                    }}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="add-tx-segmented-pill"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 34,
                        }}
                        className="absolute inset-0 rounded-full shadow-[0_4px_14px_rgba(245,62,95,0.35)]"
                        style={{ backgroundColor: accentColor }}
                      />
                    )}
                    <span className="relative z-10">{tab}</span>
                  </button>
                );
              })}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                triggerHaptic('medium');
                onClose();
              }}
              aria-label="Close Add Transaction"
              className="w-[36px] h-[36px] rounded-full bg-[#222226] hover:bg-[#2A2A2F] flex items-center justify-center text-white transition-colors shrink-0"
            >
              <X size={15.5} strokeWidth={2.2} />
            </motion.button>
          </div>
        </div>

        {/* SCROLLABLE BODY: Amount -> Wallet -> Date | Time -> Note (Tags & Reminder) -> Categories (3 Rows + See More) */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar px-4 pt-3 pb-3 space-y-2.5">
          {/* 1. AMOUNT FIELD (At the very top, ~15% larger box & focal typography) */}
          <motion.div
            whileTap={{ scale: 0.995 }}
            onClick={() => amountInputRef.current?.focus()}
            className="w-full h-[58px] rounded-[20px] bg-[#1C1C1F] px-4 flex items-center justify-center relative overflow-hidden cursor-text transition-all duration-200"
            style={{
              border: isAmountFocused
                ? `1.5px solid ${accentColor}`
                : '1px solid #252529',
              boxShadow: isAmountFocused
                ? `0 0 28px ${accentColor}26`
                : 'none',
            }}
          >
            {/* Native numeric/decimal input covering the Amount card for instant mobile keyboard trigger */}
            <input
              ref={amountInputRef}
              type="text"
              inputMode="decimal"
              pattern="[0-9]*[.,]?[0-9]*"
              enterKeyHint="done"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Transaction Amount"
              value={amountStr}
              onChange={handleAmountInputChange}
              onFocus={() => setIsAmountFocused(true)}
              onBlur={() => setIsAmountFocused(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  amountInputRef.current?.blur();
                }
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-text z-20"
            />

            <div className="flex items-center justify-center gap-1.5 max-w-full overflow-hidden pointer-events-none">
              <span className="text-[26px] font-extrabold font-mono-num text-[#9E9A95] select-none shrink-0 leading-none flex items-center">
                {currencySymbol}
              </span>

              <div className="flex items-center justify-center overflow-hidden">
                {formattedCharacters.length === 0 ? (
                  <motion.span
                    key="placeholder-zero"
                    initial={{ opacity: 0.4, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-[36px] font-extrabold font-mono-num text-[#4A4A50] leading-none select-none flex items-center"
                  >
                    0
                  </motion.span>
                ) : (
                  <div className="flex items-center justify-center flex-wrap">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {formattedCharacters.map((item) => (
                        <motion.span
                          key={item.key}
                          layout
                          initial={{ opacity: 0, y: 7, scale: 0.88 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -5, scale: 0.88 }}
                          transition={{
                            duration: 0.14,
                            ease: [0.25, 1, 0.5, 1],
                          }}
                          className="text-[36px] font-extrabold font-mono-num text-white leading-none tracking-tight inline-flex items-center"
                        >
                          {item.char}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                )}

                {/* Vertically Centered Animated Blinking Cursor (only when focused) */}
                {isAmountFocused && (
                  <motion.span
                    animate={{
                      opacity: [1, 0.15, 1],
                    }}
                    transition={{
                      duration: 1.05,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="ml-1.5 w-[2.5px] h-[28px] rounded-full shrink-0 self-center"
                    style={{ backgroundColor: accentColor }}
                  />
                )}
              </div>
            </div>
          </motion.div>

          {/* 2. WALLET SELECTOR (Directly below Amount field, increased height & vertical alignment) */}
          <div className="space-y-2">
            {/* Primary / From Wallet Selector */}
            <div className="relative">
              <motion.button
                type="button"
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  triggerHaptic();
                  setOpenDropdown((prev) =>
                    prev === 'wallet' ? null : 'wallet'
                  );
                }}
                className="w-full h-[54px] bg-[#1C1C1F] border border-[#252529] rounded-[20px] px-4 py-2.5 text-left flex items-center justify-between transition-colors hover:border-[#323238]"
              >
                <div className="min-w-0 flex flex-col justify-center">
                  <p className="text-[10.5px] font-medium text-[#9A9A9E] leading-none">
                    {type === 'transfer' ? 'From Wallet' : 'Wallet'}
                  </p>
                  <p className="mt-1.5 text-[13.5px] font-extrabold text-white font-mono-num truncate leading-none">
                    {selectedWallet?.name || 'Wallet'} (
                    {formatCurrency(
                      selectedWallet?.balance ?? 0,
                      currencySymbol || selectedWallet?.currency || '৳'
                    )}
                    )
                  </p>
                </div>
                <motion.div
                  animate={{ rotate: openDropdown === 'wallet' ? 180 : 0 }}
                  transition={{ duration: 0.26, ease: [0.25, 1, 0.5, 1] }}
                  className="text-[#9A9A9E] shrink-0 ml-3 flex items-center justify-center"
                >
                  <ChevronDown size={16} />
                </motion.div>
              </motion.button>

              <SmoothCollapse isOpen={openDropdown === 'wallet'} durationMs={190}>
                <div className="pt-1.5">
                  <div className="bg-[#1E1E22] border border-[#2E2E34] rounded-[18px] p-1.5 space-y-1 shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
                    {wallets.map((w) => {
                      const isSelected = w.id === walletId;
                      return (
                        <motion.button
                          key={w.id}
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            triggerHaptic();
                            setWalletId(w.id);
                            setOpenDropdown(null);
                          }}
                          className="w-full h-[42px] px-3.5 rounded-[14px] flex items-center justify-between transition-colors"
                          style={{
                            backgroundColor: isSelected
                              ? accentColor
                              : 'transparent',
                            color: '#FFFFFF',
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-white shrink-0">
                              {renderWalletTypeIcon(w.icon, w.type, 16)}
                            </span>
                            <span className="text-[12.5px] font-extrabold truncate">
                              {w.name}
                            </span>
                          </div>
                          <span className="text-[12px] font-extrabold font-mono-num shrink-0 ml-2">
                            {formatCurrency(
                              w.balance,
                              currencySymbol || w.currency || '৳'
                            )}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </SmoothCollapse>
            </div>

            {/* To Wallet Selector (Only in Transfer Mode) */}
            {type === 'transfer' && (
              <div className="relative">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    triggerHaptic();
                    setOpenDropdown((prev) =>
                      prev === 'toWallet' ? null : 'toWallet'
                    );
                  }}
                  className="w-full h-[54px] bg-[#1C1C1F] border border-[#252529] rounded-[20px] px-4 py-2.5 text-left flex items-center justify-between transition-colors hover:border-[#323238]"
                >
                  <div className="min-w-0 flex flex-col justify-center">
                    <p className="text-[10.5px] font-medium text-[#9A9A9E] leading-none">
                      To Wallet
                    </p>
                    <p className="mt-1.5 text-[13.5px] font-extrabold text-white font-mono-num truncate leading-none">
                      {selectedToWallet?.name || 'Bank'} (
                      {formatCurrency(
                        selectedToWallet?.balance ?? 0,
                        currencySymbol || selectedToWallet?.currency || '৳'
                      )}
                      )
                    </p>
                  </div>
                  <motion.div
                    animate={{ rotate: openDropdown === 'toWallet' ? 180 : 0 }}
                    transition={{ duration: 0.26, ease: [0.25, 1, 0.5, 1] }}
                    className="text-[#9A9A9E] shrink-0 ml-3 flex items-center justify-center"
                  >
                    <ChevronDown size={16} />
                  </motion.div>
                </motion.button>

                <SmoothCollapse isOpen={openDropdown === 'toWallet'} durationMs={190}>
                  <div className="pt-1.5">
                    <div className="bg-[#1E1E22] border border-[#2E2E34] rounded-[18px] p-1.5 space-y-1 shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
                      {wallets.map((w) => {
                        const isSelected = w.id === toWalletId;
                        return (
                          <motion.button
                            key={w.id}
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              triggerHaptic();
                              setToWalletId(w.id);
                              setOpenDropdown(null);
                            }}
                            className="w-full h-[42px] px-3.5 rounded-[14px] flex items-center justify-between transition-colors"
                            style={{
                              backgroundColor: isSelected
                                ? accentColor
                                : 'transparent',
                              color: '#FFFFFF',
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-white shrink-0">
                                {renderWalletTypeIcon(w.icon, w.type, 16)}
                              </span>
                              <span className="text-[12.5px] font-extrabold truncate">
                                {w.name}
                              </span>
                            </div>
                            <span className="text-[12px] font-extrabold font-mono-num shrink-0 ml-2">
                              {formatCurrency(
                                w.balance,
                                currencySymbol || w.currency || '৳'
                              )}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </SmoothCollapse>
              </div>
            )}
          </div>

          {/* 3. DATE & TIME CARDS (Immediately below Wallet, identical 54px height & equal spacing) */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Date Card */}
            <motion.div
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                triggerHaptic();
                setIsDatePickerOpen(true);
              }}
              className="h-[54px] bg-[#1C1C1F] border border-[#252529] rounded-[20px] px-2.5 py-2.5 flex items-center justify-between gap-1.5 cursor-pointer hover:border-[#323238] transition-colors"
            >
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <p className="text-[10.5px] font-medium text-[#9A9A9E] leading-none">
                  Date
                </p>
                <p className="mt-1.5 text-[12px] font-bold font-mono-num text-white whitespace-nowrap tracking-[-0.02em] leading-none">
                  {formatSlashDate(date)}
                </p>
              </div>

              <div
                className="w-[30px] h-[30px] rounded-[10px] bg-[#2C161A] flex items-center justify-center shrink-0"
                style={{ color: accentColor }}
              >
                <Calendar size={14.5} strokeWidth={2.1} />
              </div>
            </motion.div>

            {/* Time Card */}
            <motion.div
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                triggerHaptic();
                setTimeDraft(parseTimeParts(time));
              setTimeTarget('transaction');
                setIsTimePickerOpen(true);
              }}
              className="h-[54px] bg-[#1C1C1F] border border-[#252529] rounded-[20px] px-2.5 py-2.5 flex items-center justify-between gap-1.5 cursor-pointer hover:border-[#323238] transition-colors"
            >
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <p className="text-[10.5px] font-medium text-[#9A9A9E] leading-none">
                  Time
                </p>
                <p className="mt-1.5 text-[12px] font-bold font-mono-num text-white whitespace-nowrap tracking-[-0.02em] leading-none">
                  {formatTimeDisplay(time)}
                </p>
              </div>

              <div
                className="w-[30px] h-[30px] rounded-[10px] bg-[#2C161A] flex items-center justify-center shrink-0"
                style={{ color: accentColor }}
              >
                <Clock size={14.5} strokeWidth={2.1} />
              </div>
            </motion.div>
          </div>

          {/* 4. NOTE, TAGS & REMINDER CARD (Below Date & Time, slightly taller for comfortable input) */}
          <div className="bg-[#1C1C1F] border border-[#252529] rounded-[20px] p-3.5">
            <input
              type="text"
              placeholder="Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-transparent text-[13px] text-white placeholder-[#8E8E93] pb-2.5 border-b border-[#2A2A2F] focus:outline-none"
            />

            <div className="pt-2.5 flex items-center gap-2">
              <div className="flex-1 h-[36px] bg-[#111113] border border-[#222226] rounded-full px-3.5 flex items-center gap-1.5 min-w-0">
                <Tag size={12.5} className="text-[#8E8E93] shrink-0" />
                <input
                  type="text"
                  placeholder="Tags"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full bg-transparent text-[12px] text-white placeholder-[#8E8E93] focus:outline-none min-w-0"
                />
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={openReminder}
                className="h-[36px] px-3.5 rounded-full border flex items-center gap-1.5 text-[11.5px] font-semibold shrink-0 transition-colors"
                style={{
                  backgroundColor:
                    repeatFrequency !== 'None' ? `${accentColor}22` : '#111113',
                  borderColor:
                    repeatFrequency !== 'None' ? accentColor : '#222226',
                  color: repeatFrequency !== 'None' ? accentColor : '#A0A0A6',
                }}
              >
                <Bell size={12.5} />
                <span>
                  {repeatFrequency === 'None'
                    ? 'Reminder'
                    : `${repeatFrequency}${
                        repeatFrequency === 'Daily'
                          ? ''
                          : ` · ${formatShortDate(reminderDate || date)}`
                      } · ${formatTimeDisplay(reminderTime || time)}`}
                </span>
              </motion.button>
            </div>
          </div>

          {/* 5. CATEGORIES SECTION (Below Note, 3 full rows = 12 cards by default + See More below 3rd row) */}
          {type !== 'transfer' && (
            <div className="space-y-2 pt-0.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11.5px] font-semibold text-[#8E8E93] leading-none">
                  Category
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    triggerHaptic();
                    setIsAddCategoryOpen(true);
                  }}
                  className="h-[20.5px] text-[11.5px] font-semibold leading-none transition-opacity hover:opacity-85 select-none inline-flex items-center justify-center gap-1"
                  style={{ color: accentColor }}
                >
                  <span>Add Category</span>
                  <Plus size={12} strokeWidth={2.8} className="shrink-0" />
                </motion.button>
              </div>

              {/* First 3 Rows (12 Categories, scaled up 54px cards, 17px icon, adaptive label sizing, equal gap-2 spacing) */}
              <div className="grid grid-cols-4 gap-2">
                {initialRowCategories.map((cat) => {
                  const isSelected = cat.id === categoryId;
                  return (
                    <motion.button
                      key={cat.id}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => {
                        triggerHaptic();
                        setCategoryId(cat.id);
                      }}
                      className="relative h-[54px] rounded-[16px] px-0.5 flex flex-col items-center justify-center gap-1 select-none transition-colors overflow-hidden"
                      style={{
                        backgroundColor: isSelected ? accentColor : '#1C1C1F',
                        border: isSelected
                          ? `1px solid ${accentColor}`
                          : '1px solid #252529',
                      }}
                    >
                      <div
                        className="w-[20px] h-[20px] flex items-center justify-center shrink-0 transition-transform duration-200"
                        style={{
                          color: isSelected ? '#FFFFFF' : '#A0A0A6',
                        }}
                      >
                        {cat.useEmoji && cat.emoji ? (
                          <span className="text-[16px] leading-none">
                            {cat.emoji}
                          </span>
                        ) : (
                          <CategoryGlyph icon={cat.icon} size={17} />
                        )}
                      </div>
                      <span
                        className={`${
                          cat.name.length >= 12
                            ? 'text-[8.2px] tracking-[-0.03em]'
                            : cat.name.length >= 9
                            ? 'text-[9.2px] tracking-[-0.025em]'
                            : 'text-[10.5px] tracking-[-0.01em]'
                        } font-bold leading-tight w-full text-center whitespace-nowrap`}
                        style={{
                          color: isSelected ? '#FFFFFF' : '#A0A0A6',
                        }}
                      >
                        {cat.name}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Smoothly Expandable Extra Category Rows */}
              <SmoothCollapse
                isOpen={isCategoriesExpanded && extraRowCategories.length > 0}
                durationMs={200}
              >
                <div className="grid grid-cols-4 gap-2 pt-2">
                  {extraRowCategories.map((cat) => {
                    const isSelected = cat.id === categoryId;
                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          triggerHaptic();
                          setCategoryId(cat.id);
                        }}
                        className="relative h-[54px] rounded-[16px] px-0.5 flex flex-col items-center justify-center gap-1 select-none transition-colors overflow-hidden"
                        style={{
                          backgroundColor: isSelected
                            ? accentColor
                            : '#1C1C1F',
                          border: isSelected
                            ? `1px solid ${accentColor}`
                            : '1px solid #252529',
                        }}
                      >
                        <div
                          className="w-[20px] h-[20px] flex items-center justify-center shrink-0 transition-transform duration-200"
                          style={{
                            color: isSelected ? '#FFFFFF' : '#A0A0A6',
                          }}
                        >
                          {cat.useEmoji && cat.emoji ? (
                            <span className="text-[16px] leading-none">
                              {cat.emoji}
                            </span>
                          ) : (
                            <CategoryGlyph icon={cat.icon} size={17} />
                          )}
                        </div>
                        <span
                          className={`${
                            cat.name.length >= 12
                              ? 'text-[8.2px] tracking-[-0.03em]'
                              : cat.name.length >= 9
                              ? 'text-[9.2px] tracking-[-0.025em]'
                              : 'text-[10.5px] tracking-[-0.01em]'
                          } font-bold leading-tight w-full text-center whitespace-nowrap`}
                          style={{
                            color: isSelected ? '#FFFFFF' : '#A0A0A6',
                          }}
                        >
                          {cat.name}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </SmoothCollapse>

              {/* See More / Show Less Button Directly Below Row 3 */}
              {extraRowCategories.length > 0 && (
                <div className="pt-1 pb-1 flex justify-center">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      triggerHaptic();
                      setIsCategoriesExpanded((prev) => !prev);
                    }}
                    className="h-[28px] px-3.5 rounded-full bg-[#19191D]/90 border border-[#25252B] hover:border-[#32323A] text-[11px] font-semibold text-[#A8A8B2] hover:text-[#E4E4E7] inline-flex items-center justify-center gap-1 transition-colors select-none"
                  >
                    <span>
                      {isCategoriesExpanded ? 'Show Less' : 'See More'}
                    </span>
                    <motion.span
                      animate={{ rotate: isCategoriesExpanded ? 180 : 0 }}
                      transition={{ duration: 0.28, ease: [0.25, 1, 0.5, 1] }}
                      className="inline-flex items-center"
                    >
                      <ChevronDown size={13} strokeWidth={2.1} />
                    </motion.span>
                  </motion.button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 6. SEAMLESS SAVE (& DELETE WHEN EDITING) ACTION */}
        <div
          className="shrink-0 px-4 pt-2 select-none flex items-center gap-2.5"
          style={{
            paddingBottom:
              keyboardInset > 0
                ? '12px'
                : 'calc(16px + var(--sa-bottom, env(safe-area-inset-bottom, 0px)))',
          }}
        >
          {editingTransaction && onDeleteTransaction && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
              onClick={() => {
                triggerHaptic('heavy');
                setIsConfirmDeleteOpen(true);
              }}
              aria-label="Delete Transaction"
              className="h-[48px] px-5 rounded-full bg-[#F53E5F]/15 hover:bg-[#F53E5F]/25 border border-[#F53E5F]/30 text-[#F53E5F] font-extrabold text-[14px] inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer touch-manipulation"
            >
              <Trash2 size={16.5} strokeWidth={2.2} />
              <span>Delete</span>
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
            onClick={handleConfirmSave}
            className="flex-1 h-[48px] rounded-full text-white font-extrabold text-[15px] tracking-[-0.01em] flex items-center justify-center shadow-[0_6px_20px_rgba(245,62,95,0.32)] transition-opacity hover:opacity-95 cursor-pointer touch-manipulation"
            style={{ backgroundColor: accentColor }}
          >
            <span>Save</span>
          </motion.button>
        </div>
      </motion.div>

      {/* DELETE CONFIRMATION MODAL INSIDE EDIT TRANSACTION SCREEN */}
      {editingTransaction && onDeleteTransaction && (
        <ConfirmDeleteModal
          isOpen={isConfirmDeleteOpen}
          title="Delete Transaction?"
          message={`Are you sure you want to permanently delete this ${
            editingTransaction.categoryName || editingTransaction.title
          } transaction? This action cannot be undone.`}
          accentColor={accentColor}
          onCancel={() => setIsConfirmDeleteOpen(false)}
          onConfirm={() => {
            onDeleteTransaction(editingTransaction.id);
            setIsConfirmDeleteOpen(false);
            onClose();
          }}
        />
      )}

      {/* REUSABLE ADD CATEGORY MODAL */}
      <CategoryFormModal
        isOpen={isAddCategoryOpen}
        editingCategory={null}
        currencySymbol={currencySymbol}
        accentColor={accentColor}
        defaultIsIncome={type === 'income'}
        onClose={() => setIsAddCategoryOpen(false)}
        onSave={(name, color, extra) => {
          const newCatId = `cat_${Date.now()}`;
          if (onAddCategory) {
            onAddCategory(name, color, { ...extra, id: newCatId });
          }
          setCategoryId(newCatId);
        }}
      />

      {/* REAL INTERACTIVE CALENDAR MODAL */}
      <PocketfyCalendarModal
        isOpen={isDatePickerOpen}
        selectedDate={date}
        accentColor={accentColor}
        title="Select transaction date"
        transactions={transactions}
        onClose={() => setIsDatePickerOpen(false)}
        onSelectDate={(iso) => setDate(iso)}
      />

      <PocketfyCalendarModal
        isOpen={isReminderDateOpen}
        selectedDate={reminderDate || date}
        accentColor={accentColor}
        title="Reminder date"
        transactions={transactions}
        onClose={() => setIsReminderDateOpen(false)}
        onSelectDate={(iso) => setReminderDate(iso)}
      />

      {/* REMINDER SHEET */}
      <AnimatePresence>
        {isReminderOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              e.stopPropagation();
              setIsReminderOpen(false);
            }}
            className="fixed inset-0 z-[115] flex items-end justify-center bg-black/75 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              transition={{ duration: 0.26, ease: [0.25, 1, 0.5, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] bg-[#171717] border border-[#262626] rounded-t-[30px] p-5"
              style={{ paddingBottom: 'calc(20px + var(--sa-bottom, env(safe-area-inset-bottom, 0px)))' }}
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8E8E8E]">
                Reminder
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {REMINDER_OPTIONS.map((option) => {
                  const active = repeatFrequency === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        setRepeatFrequency(option);
                      }}
                      className="h-[36px] px-4 rounded-full border text-[12px] font-bold"
                      style={{
                        backgroundColor: active ? accentColor : '#111113',
                        borderColor: active ? accentColor : '#222226',
                        color: active ? '#FFFFFF' : '#A0A0A6',
                      }}
                    >
                      {option === 'None' ? 'Off' : option}
                    </button>
                  );
                })}
              </div>

              {repeatFrequency !== 'None' && repeatFrequency !== 'Daily' && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsReminderDateOpen(true);
                  }}
                  className="mt-3 w-full h-[48px] px-4 rounded-[18px] bg-[#111113] border border-[#242428] flex items-center justify-between text-[13px] font-bold text-white"
                >
                  <span className="text-[#8E8E93]">
                    {repeatFrequency === 'Once' ? 'Date' : 'Starts on'}
                  </span>
                  <span className="font-mono-num">
                    {formatShortDate(reminderDate || date)}
                  </span>
                </button>
              )}

              {repeatFrequency !== 'None' && (
                <button
                  type="button"
                  onClick={() => {
                    setTimeDraft(parseTimeParts(reminderTime || time));
                    setTimeTarget('reminder');
                    setIsTimePickerOpen(true);
                  }}
                  className="mt-3 w-full h-[48px] px-4 rounded-[18px] bg-[#111113] border border-[#242428] flex items-center justify-between text-[13px] font-bold text-white"
                >
                  <span className="text-[#8E8E93]">Time</span>
                  <span className="font-mono-num">
                    {formatTimeDisplay(reminderTime || time)}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsReminderOpen(false)}
                className="mt-4 w-full h-[44px] rounded-full text-[13px] font-extrabold text-white"
                style={{ backgroundColor: accentColor }}
              >
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MATERIAL 3 TIME PICKER MODAL */}
      <AnimatePresence>
        {isTimePickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsTimePickerOpen(false)}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 8 }}
              transition={{ duration: 0.26, ease: [0.25, 1, 0.5, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[330px] bg-[#171717] border border-[#262626] rounded-[30px] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.9)]"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8E8E8E]">
                Select time
              </p>

              <div className="mt-4 flex items-center justify-center gap-2.5">
                {/* Hour Column */}
                <div className="flex flex-col items-center bg-[#111113] border border-[#242428] rounded-[20px] p-2 w-[82px]">
                  <button
                    type="button"
                    {...holdProps(() => setTimeDraft((prev) => ({ ...prev, hour: prev.hour === 12 ? 1 : prev.hour + 1 })))}
                    className="w-full py-1 text-[#8E8E93] hover:text-white flex justify-center"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <span className="text-[28px] font-extrabold font-mono-num text-white py-1">
                    {String(timeDraft.hour).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    {...holdProps(() => setTimeDraft((prev) => ({ ...prev, hour: prev.hour === 1 ? 12 : prev.hour - 1 })))}
                    className="w-full py-1 text-[#8E8E93] hover:text-white flex justify-center"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>

                <span className="text-[28px] font-extrabold text-white">:</span>

                {/* Minute Column */}
                <div className="flex flex-col items-center bg-[#111113] border border-[#242428] rounded-[20px] p-2 w-[82px]">
                  <button
                    type="button"
                    {...holdProps(() => setTimeDraft((prev) => ({ ...prev, minute: (prev.minute + 1) % 60 })))}
                    className="w-full py-1 text-[#8E8E93] hover:text-white flex justify-center"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <span className="text-[28px] font-extrabold font-mono-num text-white py-1">
                    {String(timeDraft.minute).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    {...holdProps(() => setTimeDraft((prev) => ({ ...prev, minute: (prev.minute + 59) % 60 })))}
                    className="w-full py-1 text-[#8E8E93] hover:text-white flex justify-center"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>

                {/* AM / PM Switcher */}
                <div className="flex flex-col bg-[#111113] border border-[#242428] rounded-[18px] p-1 gap-1">
                  {(['AM', 'PM'] as const).map((p) => {
                    const active = timeDraft.period === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          if (timeDraft.period !== p) triggerHaptic('medium');
                          setTimeDraft((prev) => ({ ...prev, period: p }));
                        }}
                        className="px-3 py-2 rounded-[13px] text-[12px] font-extrabold font-mono-num transition-colors"
                        style={{
                          backgroundColor: active ? accentColor : 'transparent',
                          color: active ? '#FFFFFF' : '#8E8E93',
                        }}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    const nowFormatted = getDeviceCurrentTimeFormatted();
                    (timeTarget === 'reminder' ? setReminderTime : setTime)(
                      nowFormatted
                    );
                    setIsTimePickerOpen(false);
                  }}
                  className="h-[36px] px-3.5 rounded-full bg-[#202025] border border-[#2C2C34] text-[12px] font-bold text-white hover:bg-[#28282E] transition-colors"
                >
                  Now
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setIsTimePickerOpen(false);
                    }}
                    className="h-[36px] px-3.5 rounded-full text-[12.5px] font-bold text-[#A6A6A6] hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('success');
                      const formatted = `${String(timeDraft.hour).padStart(
                        2,
                        '0'
                      )}:${String(timeDraft.minute).padStart(2, '0')} ${
                        timeDraft.period
                      }`;
                      (timeTarget === 'reminder' ? setReminderTime : setTime)(
                        formatted
                      );
                      setIsTimePickerOpen(false);
                    }}
                    className="h-[36px] px-5 rounded-full text-[12.5px] font-extrabold text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    Apply
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body
  );
};

interface WalletModalProps {
  initialWallet?: Wallet | null;
  currencySymbol?: string;
  accentColor: string;
  onClose: () => void;
  onSave: (wallet: Omit<Wallet, 'id'>, existingId?: string) => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  initialWallet,
  currencySymbol = '৳',
  accentColor,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initialWallet?.name || '');
  const [type, setType] = useState<Wallet['type']>(
    initialWallet?.type || 'Cash'
  );
  const [balance, setBalance] = useState(
    initialWallet ? String(initialWallet.balance) : ''
  );
  const [reference, setReference] = useState(
    initialWallet?.accountReference || initialWallet?.description || ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    triggerHaptic('medium');
    const resolvedIcon = getIconKeyForWalletType(type);
    onSave(
      {
        name: name.trim(),
        type,
        balance: parseFloat(balance) || 0,
        currency: currencySymbol || initialWallet?.currency || '৳',
        color: initialWallet?.color || accentColor,
        icon: resolvedIcon,
        description: reference.trim(),
        accountReference: reference.trim(),
      },
      initialWallet?.id
    );
    onClose();
  };

  return (
    <ModalShell
      title={initialWallet ? 'Edit Wallet' : 'Add Wallet'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Wallet Name Field */}
        <div>
          <label className="block text-[12px] font-semibold text-[#A1A1AA] mb-1.5">
            Wallet Name
          </label>
          <input
            type="text"
            required
            placeholder="Wallet Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 text-[13.5px] font-medium text-white placeholder-[#71717A] focus:outline-none focus:border-[#34343C] transition-colors"
          />
        </div>

        {/* Wallet Type Section */}
        <div>
          <label className="block text-[12px] font-semibold text-[#A1A1AA] mb-1.5">
            Wallet Type
          </label>

          {/* Selected Wallet Type Display Box */}
          <div className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 flex items-center gap-2.5 mb-2.5 select-none">
            <span className="text-white shrink-0 flex items-center justify-center">
              {renderWalletIcon(getIconKeyForWalletType(type), 16)}
            </span>
            <span className="text-[13.5px] font-semibold text-white truncate">
              {type}
            </span>
          </div>

          {/* Scrollable 2-Column Grid of Pill-Shaped Chips (no truncation) */}
          <div className="grid grid-cols-2 gap-2 max-h-[172px] overflow-y-auto overscroll-contain pr-0.5 py-0.5">
            {WALLET_TYPE_ITEMS.map(({ type: itemType, iconKey }) => {
              const active = type === itemType;
              return (
                <motion.button
                  key={itemType}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    triggerHaptic('light');
                    setType(itemType);
                  }}
                  className="h-[36px] px-3 rounded-full flex items-center justify-center gap-1.5 transition-colors select-none cursor-pointer min-w-0"
                  style={{
                    backgroundColor: active ? accentColor : '#111113',
                    border: active
                      ? `1px solid ${accentColor}`
                      : '1px solid #232329',
                    color: active ? '#FFFFFF' : '#D4D4D8',
                  }}
                >
                  <span className="shrink-0 flex items-center justify-center">
                    {renderWalletIcon(iconKey, 13.5)}
                  </span>
                  <span className="text-[11.5px] font-bold leading-none whitespace-nowrap">
                    {itemType}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Initial Balance Field */}
        <div>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            placeholder={`Balance (${currencySymbol || '৳'})`}
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 text-[13.5px] font-medium font-mono-num text-white placeholder-[#71717A] focus:outline-none focus:border-[#34343C] transition-colors"
          />
        </div>

        {/* Account / Reference Field (Optional) */}
        <div>
          <label className="block text-[12px] font-semibold text-[#A1A1AA] mb-1.5 leading-snug">
            Account Number / Phone Number / Reference ID (Optional)
          </label>
          <input
            type="text"
            placeholder="Account Number / Phone Number (Optional)"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 text-[13px] font-medium text-white placeholder-[#71717A] focus:outline-none focus:border-[#34343C] transition-colors"
          />
        </div>

        {/* Save Action Button */}
        <div className="pt-1">
          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            className="w-full h-[48px] rounded-full text-white font-extrabold text-[14.5px] flex items-center justify-center shadow-[0_8px_22px_rgba(245,62,95,0.28)] transition-opacity hover:opacity-95 cursor-pointer select-none"
            style={{ backgroundColor: accentColor }}
          >
            Save Wallet
          </motion.button>
        </div>
      </form>
    </ModalShell>
  );
};

interface TransferModalProps {
  wallets: Wallet[];
  accentColor: string;
  onClose: () => void;
  onTransfer: (fromId: string, toId: string, amount: number) => void;
}

export const TransferModal: React.FC<TransferModalProps> = ({
  wallets,
  accentColor,
  onClose,
  onTransfer,
}) => {
  const [fromId, setFromId] = useState(wallets[0]?.id || '');
  const [toId, setToId] = useState(wallets[1]?.id || wallets[0]?.id || '');
  const [amount, setAmount] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!num || num <= 0 || !fromId || !toId) return;
    onTransfer(fromId, toId, num);
    onClose();
  };

  return (
    <ModalShell title="Transfer Funds" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] text-[#A6A6A6] mb-1.5">
              From Wallet
            </label>
            <select
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className="w-full bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-3 text-[13px] font-bold text-white"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#A6A6A6] mb-1.5">
              To Wallet
            </label>
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="w-full bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-3 text-[13px] font-bold text-white"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[12px] text-[#A6A6A6] mb-1.5">
            Amount
          </label>
          <input
            type="number"
            step="any"
            required
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-[#121212] border border-[#262626] rounded-[16px] px-4 py-3 text-[18px] font-bold font-mono-num text-white"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-full text-white font-bold text-[14px]"
          style={{ backgroundColor: accentColor }}
        >
          Confirm Transfer
        </button>
      </form>
    </ModalShell>
  );
};

interface BudgetModalProps {
  budgets: Budget[];
  categories: Category[];
  transactions?: Transaction[];
  selectedDate?: string;
  currencySymbol: string;
  accentColor: string;
  onClose: () => void;
  onSaveBudget: (
    categoryId: string,
    limit: number,
    periodType?: BudgetPeriodType
  ) => void;
  onDeleteBudget: (id: string) => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  budgets,
  categories,
  transactions = [],
  selectedDate = '2026-11-04',
  currencySymbol,
  accentColor,
  onClose,
  onSaveBudget,
  onDeleteBudget,
}) => {
  const [periodType, setPeriodType] =
    useState<BudgetPeriodType>('overallMonthly');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'food');
  const [limit, setLimit] = useState('');
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(limit);
    if (!num || num <= 0) return;
    onSaveBudget(
      periodType === 'category' ? categoryId : periodType,
      num,
      periodType
    );
    setLimit('');
  };

  const currentMonthPrefix = selectedDate.slice(0, 7);

  const calculateSpent = (b: Budget): number => {
    return transactions
      .filter((tx) => {
        if (tx.type !== 'expense') return false;
        if (!tx.date.startsWith(currentMonthPrefix)) return false;
        if (b.periodType === 'category' || (!b.periodType && b.categoryId)) {
          if (
            b.categoryId !== 'overallMonthly' &&
            b.categoryId !== 'weekly'
          ) {
            return tx.categoryId === b.categoryId;
          }
        }
        return true;
      })
      .reduce((sum, tx) => sum + tx.amount, 0);
  };

  return (
    <ModalShell title="Manage Budgets" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 mb-5">
        <div className="grid grid-cols-3 gap-1.5 bg-[#121212] p-1.5 rounded-full">
          {(
            [
              { id: 'overallMonthly', label: 'Monthly' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'category', label: 'Category' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriodType(tab.id)}
              className="py-2 rounded-full text-[12px] font-bold transition-all"
              style={{
                backgroundColor:
                  periodType === tab.id ? accentColor : 'transparent',
                color: periodType === tab.id ? '#FFFFFF' : '#A6A6A6',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {periodType === 'category' ? (
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-3 text-[13px] font-bold text-white"
            >
              {categories
                .filter((c) => !c.isArchived)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji ? `${c.emoji} ` : ''}
                    {c.name}
                  </option>
                ))}
            </select>
          ) : (
            <div className="bg-[#121212] border border-[#262626] rounded-[16px] px-3.5 py-3 text-[13px] font-bold text-white flex items-center">
              {periodType === 'overallMonthly'
                ? 'Overall Monthly'
                : 'Weekly Budget'}
            </div>
          )}
          <input
            type="number"
            placeholder={`Limit (${currencySymbol})`}
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-3 text-[14px] font-mono-num text-white"
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-full text-white font-bold text-[13px]"
          style={{ backgroundColor: accentColor }}
        >
          Save Budget
        </button>
      </form>

      <div className="space-y-3">
        {budgets.length === 0 ? (
          <p className="text-[13px] text-[#8E8E8E] text-center py-4">
            No budgets configured yet.
          </p>
        ) : (
          budgets.map((b) => {
            const spent = calculateSpent(b);
            const remaining = b.limit - spent;
            const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
            const isOverspent = spent > b.limit;
            const isWarning = !isOverspent && pct >= 80;
            const barColor = isOverspent
              ? '#F53E5F'
              : isWarning
              ? '#F59E0B'
              : '#10B981';

            return (
              <div
                key={b.id}
                className="bg-[#121212] border border-[#222222] rounded-[20px] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-[32px] h-[32px] rounded-[11px] bg-[#2C161A] flex items-center justify-center shrink-0"
                      style={{ color: accentColor }}
                    >
                      <Target size={15.5} strokeWidth={2} />
                    </div>
                    <p className="text-[14px] font-bold text-white">
                      {b.categoryName}
                    </p>
                    {isOverspent && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F53E5F]/20 text-[#F53E5F] text-[10px] font-bold">
                        Overspent
                      </span>
                    )}
                    {isWarning && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F59E0B]/20 text-[#F59E0B] text-[10px] font-bold">
                        Warning 80%+
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('heavy');
                      setDeletingBudget(b);
                    }}
                    aria-label={`Delete ${b.categoryName}`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-[#F53E5F] hover:bg-white/[0.04] transition-colors shrink-0"
                  >
                    <Trash2 size={18.5} strokeWidth={2.1} />
                  </button>
                </div>

                <div className="flex items-center justify-between text-[12px] font-mono-num">
                  <span className="text-white font-bold">
                    Spent: {formatCurrency(spent, currencySymbol)} /{' '}
                    {formatCurrency(b.limit, currencySymbol)}
                  </span>
                  <span style={{ color: barColor }} className="font-bold">
                    {pct}%
                  </span>
                </div>

                <div className="w-full h-2 bg-[#1F1F1F] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, pct)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#A6A6A6]">
                  <span>
                    {remaining >= 0
                      ? `Remaining: ${formatCurrency(remaining, currencySymbol)}`
                      : `Overspent by: ${formatCurrency(
                          Math.abs(remaining),
                          currencySymbol
                        )}`}
                  </span>
                  <span className="capitalize">
                    {b.periodType || 'Monthly'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(deletingBudget)}
        title="Delete Budget?"
        message={
          deletingBudget
            ? `Are you sure you want to permanently delete "${deletingBudget.categoryName}"? This action cannot be undone.`
            : undefined
        }
        accentColor={accentColor}
        onCancel={() => setDeletingBudget(null)}
        onConfirm={() => {
          if (deletingBudget) {
            onDeleteBudget(deletingBudget.id);
          }
        }}
      />
    </ModalShell>
  );
};

interface SavingsGoalModalProps {
  goals: SavingsGoal[];
  currencySymbol: string;
  accentColor: string;
  onClose: () => void;
  onAddGoal: (
    title: string,
    target: number,
    saved: number,
    extra?: Partial<SavingsGoal>
  ) => void;
  onUpdateGoal?: (goal: SavingsGoal) => void;
  onDeleteGoal: (id: string) => void;
}

export const SavingsGoalModal: React.FC<SavingsGoalModalProps> = ({
  goals,
  currencySymbol,
  accentColor,
  onClose,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}) => {
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('');
  const [deadline, setDeadline] = useState('2027-06-30');
  const [emoji, setEmoji] = useState('🎯');
  const [color, setColor] = useState('#F53E5F');
  const [notes, setNotes] = useState('');
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);

  const colors = [
    '#F53E5F',
    '#10B981',
    '#3B82F6',
    '#F59E0B',
    '#8B5CF6',
    '#EC4899',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseFloat(target);
    if (!title.trim() || !targetNum || targetNum <= 0) return;
    onAddGoal(title.trim(), targetNum, parseFloat(saved) || 0, {
      deadline,
      emoji: emoji.trim() || '🎯',
      color,
      notes: notes.trim(),
    });
    setTitle('');
    setTarget('');
    setSaved('');
    setNotes('');
  };

  return (
    <ModalShell title={`Savings Goals (${goals.length})`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 mb-5">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="🎯"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            className="w-16 bg-[#121212] border border-[#262626] rounded-[16px] px-2.5 py-3 text-center text-[16px] text-white"
          />
          <input
            type="text"
            required
            placeholder="Goal Name (e.g. Emergency Fund)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 bg-[#121212] border border-[#262626] rounded-[16px] px-4 py-3 text-[13px] text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            required
            placeholder={`Target (${currencySymbol})`}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-3 text-[13px] font-mono-num text-white"
          />
          <input
            type="number"
            placeholder={`Saved (${currencySymbol})`}
            value={saved}
            onChange={(e) => setSaved(e.target.value)}
            className="bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-3 text-[13px] font-mono-num text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-2.5 text-[12.5px] font-mono-num text-white"
          />
          <input
            type="text"
            placeholder="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="bg-[#121212] border border-[#262626] rounded-[16px] px-3 py-2.5 text-[12.5px] text-white"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: c }}
              >
                {color === c && <Check size={12} className="text-white" />}
              </button>
            ))}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full text-white font-bold text-[13px] inline-flex items-center justify-center gap-1"
            style={{ backgroundColor: accentColor }}
          >
            <span>Add Goal</span>
            <Plus size={12} strokeWidth={2.8} className="shrink-0" />
          </button>
        </div>
      </form>

      <div className="space-y-3 max-h-[320px] overflow-y-auto no-scrollbar">
        {goals.map((g) => {
          const ratio =
            g.targetAmount > 0
              ? Math.min(1, g.savedAmount / g.targetAmount)
              : 0;
          const pct = Math.round(ratio * 100);
          const isCompleted = g.savedAmount >= g.targetAmount;
          const goalColor = g.color || accentColor;
          const radius = 19;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference * (1 - ratio);

          return (
            <div
              key={g.id}
              className={`bg-[#121212] border rounded-[20px] p-4 space-y-2.5 transition-all ${
                isCompleted ? 'border-[#10B981]' : 'border-[#222222]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                      <circle
                        cx="24"
                        cy="24"
                        r={radius}
                        fill="none"
                        stroke="#222222"
                        strokeWidth="4"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r={radius}
                        fill="none"
                        stroke={isCompleted ? '#10B981' : goalColor}
                        strokeWidth="4"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span
                      className="absolute flex items-center justify-center"
                      style={{ color: isCompleted ? '#10B981' : goalColor }}
                    >
                      <SavingsGoalIcon size={18} />
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-[14px] font-bold text-white">
                        {g.title}
                      </p>
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981] text-[10px] font-bold animate-pulse">
                          <Sparkles size={10} /> Completed
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] font-mono-num text-[#A6A6A6]">
                      <AnimatedCurrency
                        value={g.savedAmount}
                        symbol={currencySymbol}
                      />{' '}
                      /{' '}
                      <AnimatedCurrency
                        value={g.targetAmount}
                        symbol={currencySymbol}
                      />{' '}
                      ({pct}%)
                    </p>
                    <p className="text-[11px] text-[#737373]">
                      {isCompleted
                        ? 'Goal milestone achieved!'
                        : g.deadline
                        ? `Target date: ${g.deadline}`
                        : 'On track'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {onUpdateGoal && !isCompleted && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGoal({
                          ...g,
                          savedAmount: Math.min(
                            g.targetAmount,
                            g.savedAmount +
                              Math.max(100, Math.round(g.targetAmount * 0.1))
                          ),
                        })
                      }
                      className="px-2.5 py-1.5 rounded-full bg-[#202020] text-white text-[11px] font-bold hover:bg-[#2A2A2A]"
                    >
                      Save
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('heavy');
                      setDeletingGoal(g);
                    }}
                    aria-label={`Delete ${g.title}`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-[#F53E5F] hover:bg-white/[0.04] transition-colors shrink-0"
                  >
                    <Trash2 size={18.5} strokeWidth={2.1} />
                  </button>
                </div>
              </div>

              <div className="w-full h-2 bg-[#1F1F1F] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: isCompleted ? '#10B981' : goalColor,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(deletingGoal)}
        title="Delete Savings Goal?"
        message={
          deletingGoal
            ? `Are you sure you want to permanently delete "${deletingGoal.title}"? This action cannot be undone.`
            : undefined
        }
        accentColor={accentColor}
        onCancel={() => setDeletingGoal(null)}
        onConfirm={() => {
          if (deletingGoal) {
            onDeleteGoal(deletingGoal.id);
          }
        }}
      />
    </ModalShell>
  );
};

interface CategoryModalProps {
  categories: Category[];
  currencySymbol?: string;
  accentColor: string;
  onClose: () => void;
  onAddCategory: (
    name: string,
    color: string,
    extra?: Partial<Category>
  ) => void;
  onUpdateCategory?: (cat: Category) => void;
  onDeleteCategory?: (id: string) => void;
  onDuplicateCategory?: (id: string) => void;
  onReorderCategory?: (index: number, direction: 'up' | 'down') => void;
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  categories,
  currencySymbol = '৳',
  accentColor,
  onClose,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onDuplicateCategory,
  onReorderCategory,
}) => {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [icon, setIcon] = useState('utensils');
  const [color, setColor] = useState('#F53E5F');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );

  const sampleEmojis = ['🍔', '🛒', '🛍', '🚕', '🏠', '💡', '💊', '💼'];
  const colors = [
    '#EA580C',
    '#2563EB',
    '#EAB308',
    '#EF4444',
    '#10B981',
    '#8B5CF6',
    '#06B6D4',
    '#EC4899',
    '#F53E5F',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingCat && onUpdateCategory) {
      onUpdateCategory({
        ...editingCat,
        name: name.trim(),
        emoji: emoji.trim() || editingCat.emoji || '📦',
        icon,
        color,
        budgetLimit: parseFloat(budgetLimit) || 0,
      });
      setEditingCat(null);
    } else {
      onAddCategory(name.trim(), color, {
        emoji: emoji.trim() || '📦',
        icon,
        budgetLimit: parseFloat(budgetLimit) || 0,
      });
    }
    setName('');
    setEmoji('');
    setBudgetLimit('');
  };

  const visibleCategories = categories.filter((c) =>
    showArchived ? c.isArchived : !c.isArchived
  );

  return (
    <ModalShell
      title={`Categories (${visibleCategories.length})`}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-3 mb-5 bg-[#121212] p-3.5 rounded-[20px] border border-[#222222]"
      >
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            placeholder="Type any emoji"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            className="bg-[#171717] border border-[#262626] rounded-[14px] px-3 py-2.5 text-[12px] text-white"
          />
          <input
            type="text"
            placeholder="Custom category name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="col-span-2 bg-[#171717] border border-[#262626] rounded-[14px] px-3 py-2.5 text-[13px] text-white"
          />
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[#A6A6A6]">
          <span>Sample:</span>
          {sampleEmojis.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setEmoji(em)}
              className="w-7 h-7 rounded-lg bg-[#171717] hover:bg-[#222222] flex items-center justify-center text-[15px]"
            >
              {em}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="bg-[#171717] border border-[#262626] rounded-[14px] px-3 py-2 text-[12px] font-bold text-white"
          >
            <option value="utensils">Icon: Food</option>
            <option value="shopping-cart">Icon: Groceries</option>
            <option value="shopping-bag">Icon: Shopping</option>
            <option value="bus">Icon: Transport</option>
            <option value="home">Icon: Home / Rent</option>
            <option value="file-text">Icon: Bills</option>
            <option value="heart-pulse">Icon: Health</option>
            <option value="graduation-cap">Icon: Education</option>
            <option value="film">Icon: Entertainment</option>
            <option value="plane">Icon: Travel</option>
            <option value="wallet">Icon: Salary / Wallet</option>
            <option value="trending-up">Icon: Investment</option>
            <option value="gift">Icon: Gift</option>
            <option value="laptop">Icon: Tech</option>
            <option value="folder">Icon: General</option>
          </select>
          <input
            type="number"
            placeholder={`Budget (${currencySymbol})`}
            value={budgetLimit}
            onChange={(e) => setBudgetLimit(e.target.value)}
            className="bg-[#171717] border border-[#262626] rounded-[14px] px-3 py-2 text-[12px] font-mono-num text-white"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: c }}
              >
                {color === c && <Check size={12} className="text-white" />}
              </button>
            ))}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-[14px] text-white font-bold text-[12.5px]"
            style={{ backgroundColor: accentColor }}
          >
            <span>{editingCat ? 'Update' : 'Add Category'}</span>
            {!editingCat && <Plus size={12} strokeWidth={2.8} className="shrink-0" />}
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[12px] text-[#A6A6A6] font-bold">
          {showArchived ? 'Archived Categories' : 'Active Categories'}
        </span>
        <button
          type="button"
          onClick={() => setShowArchived((prev) => !prev)}
          className="text-[12px] font-bold text-[#F53E5F]"
        >
          {showArchived ? 'Show Active' : 'View Archived'}
        </button>
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto no-scrollbar pr-1">
        {visibleCategories.map((cat, idx) => (
          <div
            key={cat.id}
            className="bg-[#121212] border border-[#222222] rounded-[16px] p-2.5 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CategoryIcon
                icon={cat.icon}
                color={cat.color}
                emoji={cat.emoji}
                useEmoji={cat.useEmoji}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-white truncate">
                  {cat.emoji ? `${cat.emoji} ` : ''}
                  {cat.name}
                </p>
                {cat.budgetLimit ? (
                  <p className="text-[11px] font-mono-num text-[#A6A6A6]">
                    Budget: {formatCurrency(cat.budgetLimit, currencySymbol)}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onReorderCategory && !showArchived && (
                <>
                  <button
                    type="button"
                    onClick={() => onReorderCategory(idx, 'up')}
                    className="p-1 text-[#737373] hover:text-white"
                    title="Move Up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderCategory(idx, 'down')}
                    className="p-1 text-[#737373] hover:text-white"
                    title="Move Down"
                  >
                    <ArrowDown size={14} />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingCat(cat);
                  setName(cat.name);
                  setEmoji(cat.emoji || '');
                  setIcon(cat.icon);
                  setColor(cat.color);
                  setBudgetLimit(
                    cat.budgetLimit ? String(cat.budgetLimit) : ''
                  );
                }}
                className="p-1 text-[#A6A6A6] hover:text-white"
                title="Edit"
              >
                <Pencil size={14} />
              </button>
              {onDuplicateCategory && (
                <button
                  type="button"
                  onClick={() => onDuplicateCategory(cat.id)}
                  className="p-1 text-[#A6A6A6] hover:text-white"
                  title="Duplicate"
                >
                  <Copy size={14} />
                </button>
              )}
              {onUpdateCategory && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCategory({ ...cat, isArchived: !cat.isArchived })
                  }
                  className="p-1 text-[#A6A6A6] hover:text-white"
                  title={cat.isArchived ? 'Unarchive' : 'Archive'}
                >
                  <Archive size={14} />
                </button>
              )}
              {onDeleteCategory && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('heavy');
                    setDeletingCategory(cat);
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-[#F53E5F] hover:bg-white/[0.04] transition-colors shrink-0"
                  title="Delete"
                >
                  <Trash2 size={18} strokeWidth={2.1} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(deletingCategory)}
        title="Delete Category?"
        message={
          deletingCategory
            ? `Are you sure you want to permanently delete "${deletingCategory.name}"? This action cannot be undone.`
            : undefined
        }
        accentColor={accentColor}
        onCancel={() => setDeletingCategory(null)}
        onConfirm={() => {
          if (deletingCategory && onDeleteCategory) {
            onDeleteCategory(deletingCategory.id);
          }
        }}
      />
    </ModalShell>
  );
};

interface SearchModalProps {
  transactions: Transaction[];
  categories: Category[];
  wallets?: Wallet[];
  selectedDate?: string;
  currencySymbol: string;
  accentColor?: string;
  onClose: () => void;
  onEditTransaction?: (tx: Transaction) => void;
  onDuplicateTransaction?: (id: string) => void;
  onDeleteTransaction?: (id: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  transactions,
  categories,
  wallets = [],
  selectedDate = '2026-11-04',
  currencySymbol,
  accentColor = '#F53E5F',
  onClose,
  onEditTransaction,
  onDuplicateTransaction,
  onDeleteTransaction,
}) => {
  const [query, setQuery] = useState('');
  const [walletFilter, setWalletFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [rangeFilter, setRangeFilter] = useState<
    'All' | 'Today' | 'Week' | 'Month' | 'Year'
  >('All');
  const [sortBy, setSortBy] = useState<
    | 'Newest'
    | 'Oldest'
    | 'Highest Amount'
    | 'Lowest Amount'
    | 'Alphabetical'
    | 'Recently Edited'
  >('Newest');

  const q = query.trim().toLowerCase();

  const filtered = transactions
    .filter((t) => {
      if (q) {
        const match =
          t.title.toLowerCase().includes(q) ||
          t.categoryName.toLowerCase().includes(q) ||
          t.walletName.toLowerCase().includes(q) ||
          (t.note && t.note.toLowerCase().includes(q)) ||
          (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q)));
        if (!match) return false;
      }
      if (walletFilter !== 'all' && t.walletId !== walletFilter) return false;
      if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) {
        return false;
      }
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;

      if (rangeFilter === 'Today' && t.date !== selectedDate) return false;
      if (
        rangeFilter === 'Month' &&
        !t.date.startsWith(selectedDate.slice(0, 7))
      ) {
        return false;
      }
      if (
        rangeFilter === 'Year' &&
        !t.date.startsWith(selectedDate.slice(0, 4))
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'Oldest') return a.date.localeCompare(b.date);
      if (sortBy === 'Highest Amount') return b.amount - a.amount;
      if (sortBy === 'Lowest Amount') return a.amount - b.amount;
      if (sortBy === 'Alphabetical') return a.title.localeCompare(b.title);
      if (sortBy === 'Recently Edited') {
        return (b.updatedAt || b.date).localeCompare(a.updatedAt || a.date);
      }
      return b.date.localeCompare(a.date);
    });

  return (
    <ModalShell title="Search, Filter & Sort" onClose={onClose}>
      <div className="relative mb-3">
        <Search
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#737373]"
        />
        <input
          type="text"
          autoFocus
          placeholder="Search transactions, categories, wallets, notes..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full bg-[#121212] border border-[#262626] rounded-[18px] pl-10 pr-4 py-3 text-[13.5px] text-white focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-3 gap-2 mb-2.5">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-[#121212] border border-[#262626] rounded-[12px] px-2.5 py-2 text-[11.5px] font-bold text-white"
        >
          <option value="all">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
          <option value="transfer">Transfer</option>
        </select>

        <select
          value={walletFilter}
          onChange={(e) => setWalletFilter(e.target.value)}
          className="bg-[#121212] border border-[#262626] rounded-[12px] px-2.5 py-2 text-[11.5px] font-bold text-white"
        >
          <option value="all">All Wallets</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-[#121212] border border-[#262626] rounded-[12px] px-2.5 py-2 text-[11.5px] font-bold text-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['All', 'Today', 'Week', 'Month', 'Year'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRangeFilter(r)}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: rangeFilter === r ? accentColor : '#121212',
                color: rangeFilter === r ? '#FFFFFF' : '#A6A6A6',
              }}
            >
              {r}
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="bg-[#121212] border border-[#262626] rounded-[12px] px-2.5 py-1.5 text-[11px] font-bold text-white shrink-0"
        >
          <option value="Newest">Sort: Newest</option>
          <option value="Oldest">Sort: Oldest</option>
          <option value="Highest Amount">Highest Amount</option>
          <option value="Lowest Amount">Lowest Amount</option>
          <option value="Alphabetical">Alphabetical</option>
          <option value="Recently Edited">Recently Edited</option>
        </select>
      </div>

      <div className="space-y-2.5 max-h-[300px] overflow-y-auto no-scrollbar">
        {filtered.length === 0 ? (
          <p className="text-center text-[13px] text-[#8E8E8E] py-6">
            No matching transactions found.
          </p>
        ) : (
          filtered.map((tx) => {
            const cat = categories.find((c) => c.id === tx.categoryId);
            if (
              onEditTransaction &&
              onDuplicateTransaction &&
              onDeleteTransaction
            ) {
              return (
                <SwipeableTxRow
                  key={tx.id}
                  tx={tx}
                  category={cat}
                  currencySymbol={currencySymbol}
                  accentColor={accentColor}
                  onEdit={onEditTransaction}
                  onDuplicate={onDuplicateTransaction}
                  onDelete={onDeleteTransaction}
                />
              );
            }
            return (
              <div
                key={tx.id}
                className="bg-[#121212] rounded-[18px] p-3.5 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <CategoryIcon
                    icon={cat?.icon || 'utensils'}
                    color={cat?.color || '#EA580C'}
                    emoji={cat?.emoji}
                    useEmoji={cat?.useEmoji}
                    size="sm"
                  />
                  <div>
                    <p className="text-[14px] font-bold text-white">
                      {tx.title}
                    </p>
                    <p className="text-[11px] font-mono-num text-[#A6A6A6]">
                      {tx.categoryName} &middot; {tx.walletName} &middot;{' '}
                      {tx.date}
                    </p>
                  </div>
                </div>
                <span
                  className="text-[14px] font-bold font-mono-num"
                  style={{
                    color:
                      tx.type === 'income'
                        ? '#10B981'
                        : tx.type === 'expense'
                        ? '#F53E5F'
                        : '#D4D4D8',
                  }}
                >
                  {formatCurrency(tx.amount, currencySymbol, {
                    forceMinus: tx.type === 'expense',
                    showPlus: tx.type === 'income',
                  })}
                </span>
              </div>
            );
          })
        )}
      </div>
    </ModalShell>
  );
};

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const accentOptions = [
    { name: 'Crimson Red (Default)', value: '#F53E5F' },
    { name: 'Emerald', value: '#10B981' },
    { name: 'Amber Gold', value: '#F59E0B' },
    { name: 'Rose Pink', value: '#EC4899' },
  ];

  const currencies = ['৳', '$', '€', '£', '₹', '¥'];

  return (
    <ModalShell title="Settings" onClose={onClose}>
      <div className="space-y-5">
        <div>
          <label className="block text-[12px] text-[#A6A6A6] mb-2">
            Profile Name
          </label>
          <input
            type="text"
            value={settings.userName}
            onChange={(e) => onUpdateSettings({ userName: e.target.value })}
            className="w-full bg-[#121212] border border-[#262626] rounded-[16px] px-4 py-3 text-[14px] font-bold text-white"
          />
        </div>

        <div>
          <label className="block text-[12px] text-[#A6A6A6] mb-2">
            Currency Symbol
          </label>
          <div className="grid grid-cols-6 gap-2">
            {currencies.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => onUpdateSettings({ currencySymbol: sym })}
                className="py-2.5 rounded-[14px] font-mono-num font-bold text-[15px] transition-colors"
                style={{
                  backgroundColor:
                    settings.currencySymbol === sym
                      ? settings.accentColor
                      : '#121212',
                  color: '#FFFFFF',
                }}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[12px] text-[#A6A6A6] mb-2">
            Accent Color
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {accentOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateSettings({ accentColor: opt.value })}
                className="bg-[#121212] border border-[#262626] rounded-[16px] p-3 flex items-center gap-2.5 text-left"
              >
                <span
                  className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: opt.value }}
                >
                  {settings.accentColor === opt.value && (
                    <Check size={12} className="text-white" />
                  )}
                </span>
                <span className="text-[12px] font-bold text-white truncate">
                  {opt.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

interface AboutModalProps {
  accentColor: string;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  accentColor,
  onClose,
}) => (
  <ModalShell title="About Pocketfy" onClose={onClose}>
    <div className="space-y-4">
      <div className="bg-[#121212] rounded-[22px] p-5 flex items-center gap-4">
        <PocketfyLogoIcon size={48} color="#ef4056" />
        <div>
          <h4 className="pocketfy-brand-logo text-[18px] font-extrabold text-white">
            Pocket<span style={{ color: '#F53E5F' }}>fy</span>
          </h4>
          <p className="text-[12px] font-mono-num text-[#A6A6A6]">
            Version {APP_VERSION} (Stable) &middot; Offline-First
          </p>
        </div>
      </div>

      <div className="bg-[#121212] rounded-[20px] p-4 space-y-2 text-[13px] text-[#A6A6A6]">
        <p className="text-white font-bold">Clean Architecture Flutter Bundle</p>
        <p>
          Full Flutter source code (
          <code className="font-mono-num text-white">pubspec.yaml</code>,{' '}
          <code className="font-mono-num text-white">lib/core</code>,{' '}
          <code className="font-mono-num text-white">lib/features</code>,{' '}
          <code className="font-mono-num text-white">lib/models</code>,{' '}
          <code className="font-mono-num text-white">lib/repositories</code>,{' '}
          <code className="font-mono-num text-white">lib/services</code>,{' '}
          <code className="font-mono-num text-white">lib/router</code>,{' '}
          <code className="font-mono-num text-white">lib/theme</code>) with
          Riverpod, GoRouter, Hive, and Biometric Auth is included in the
          workspace.
        </p>
      </div>
    </div>
  </ModalShell>
);
