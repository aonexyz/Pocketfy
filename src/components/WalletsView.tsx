import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  Briefcase,
  Calendar,
  Check,
  ChevronRight,
  Coins,
  CreditCard,
  Globe,
  Landmark,
  Laptop,
  Pencil,
  Percent,
  PiggyBank,
  Plane,
  Search,
  Shapes,
  Shield,
  ShieldCheck,
  Smartphone,
  Store,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  Wallet as WalletIcon,
  X,
} from './PocketfyIcons';
import { Category, Transaction, Wallet, WalletTypeOption } from '../types';
import { formatCurrency } from '../data/defaults';
import { CategoryIcon } from './CategoryIcon';
import { AnimatedCurrency } from './AnimatedCurrency';
import { ConfirmDeleteModal, ConfirmResetModal } from './ConfirmDeleteModal';
import { DropdownOption, PocketfyDropdown } from './PocketfyDropdown';
import {
  formatIsoDateDisplay,
  formatTimeDisplay,
  getDeviceTodayIso,
  PocketfyCalendarModal,
  triggerHaptic,
} from './PocketfyCalendarModal';
import { SmoothCollapse } from './SmoothCollapse';

interface WalletsViewProps {
  wallets: Wallet[];
  transactions: Transaction[];
  categories: Category[];
  currencySymbol: string;
  accentColor: string;
  onOpenTransfer: () => void;
  onOpenAddWallet: () => void;
  onEditWallet: (wallet: Wallet) => void;
  onDeleteWallet: (id: string) => void;
  onDeleteTransaction: (id: string) => void;
  onClearTransactions?: () => void;
  onEditTransaction?: (tx: Transaction) => void;
  onSaveWallet?: (wallet: Omit<Wallet, 'id'>, existingId?: string) => void;
  onSaveTransaction?: (
    tx: Omit<Transaction, 'id'>,
    existingId?: string
  ) => void;
  isActive?: boolean;
  resetSignal?: number;
}

const WALLET_CARD_VARIANTS = {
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
      delay: 0.04 + Math.min(idx, 8) * 0.052,
      duration: 0.42,
      ease: [0.215, 0.61, 0.355, 1] as [number, number, number, number],
    },
  }),
};

export interface WalletTypeMeta {
  type: WalletTypeOption;
  iconKey: string;
}

export const WALLET_TYPE_ITEMS: WalletTypeMeta[] = [
  { type: 'Cash', iconKey: 'wallet' },
  { type: 'Bank', iconKey: 'landmark' },
  { type: 'Mobile Banking', iconKey: 'smartphone' },
  { type: 'Credit Card', iconKey: 'credit-card' },
  { type: 'Debit Card', iconKey: 'debit-card' },
  { type: 'Savings', iconKey: 'piggy-bank' },
  { type: 'Investment', iconKey: 'trending-up' },
  { type: 'Business', iconKey: 'store' },
  { type: 'Freelance', iconKey: 'laptop' },
  { type: 'Payoneer', iconKey: 'globe' },
  { type: 'Wise', iconKey: 'wise' },
  { type: 'Crypto', iconKey: 'coins' },
  { type: 'Web3 Wallet', iconKey: 'web3' },
  { type: 'Pocket', iconKey: 'pocket' },
  { type: 'Emergency', iconKey: 'shield-check' },
  { type: 'Travel', iconKey: 'plane' },
  { type: 'Salary', iconKey: 'briefcase' },
  { type: 'Loan / Debt', iconKey: 'percent' },
  { type: 'Family / Shared', iconKey: 'users' },
];

const WALLET_TYPES: WalletTypeOption[] = WALLET_TYPE_ITEMS.map((item) => item.type);

export const getIconKeyForWalletType = (type: WalletTypeOption): string => {
  const found = WALLET_TYPE_ITEMS.find((item) => item.type === type);
  if (found) return found.iconKey;
  switch (type) {
    case 'Bank':
      return 'landmark';
    case 'Card':
      return 'credit-card';
    case 'Bkash':
    case 'Nagad':
    case 'Rocket':
      return 'smartphone';
    case 'PayPal':
      return 'globe';
    case 'Crypto Wallet':
      return 'coins';
    default:
      return 'wallet';
  }
};

const CURRENCIES = ['৳', '$', '€', '£', '₹', '¥'];

type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest' | 'alphabetical';

export const renderWalletIcon = (iconKey = 'wallet', size = 20) => {
  switch (iconKey) {
    case 'landmark':
      return <Landmark size={size} strokeWidth={2} />;
    case 'credit-card':
    case 'debit-card':
      return <CreditCard size={size} strokeWidth={2} />;
    case 'smartphone':
      return <Smartphone size={size} strokeWidth={2} />;
    case 'piggy-bank':
      return <PiggyBank size={size} strokeWidth={2} />;
    case 'trending-up':
      return <TrendingUp size={size} strokeWidth={2} />;
    case 'store':
      return <Store size={size} strokeWidth={2} />;
    case 'laptop':
      return <Laptop size={size} strokeWidth={2} />;
    case 'globe':
    case 'wise':
      return <Globe size={size} strokeWidth={2} />;
    case 'coins':
      return <Coins size={size} strokeWidth={2} />;
    case 'web3':
      return <Shapes size={size} strokeWidth={2} />;
    case 'shield-check':
      return <ShieldCheck size={size} strokeWidth={2} />;
    case 'shield':
      return <Shield size={size} strokeWidth={2} />;
    case 'plane':
      return <Plane size={size} strokeWidth={2} />;
    case 'briefcase':
      return <Briefcase size={size} strokeWidth={2} />;
    case 'percent':
      return <Percent size={size} strokeWidth={2} />;
    case 'users':
      return <Users size={size} strokeWidth={2} />;
    case 'pocket':
    case 'wallet':
    default:
      return <WalletIcon size={size} strokeWidth={2} />;
  }
};

const WALLET_STACK_HINT_KEY = 'hasTappedWalletStackCard';

export const WalletsView: React.FC<WalletsViewProps> = ({
  wallets: propWallets,
  transactions: propTransactions,
  categories,
  currencySymbol,
  accentColor,
  onDeleteWallet,
  onDeleteTransaction,
  onEditTransaction,
  onSaveWallet,
  onSaveTransaction,
  isActive = true,
  resetSignal = 0,
}) => {
  const [localWallets, setLocalWallets] = useState<Wallet[]>(propWallets);
  const [localTransactions, setLocalTransactions] =
    useState<Transaction[]>(propTransactions);

  useEffect(() => {
    setLocalWallets(propWallets);
  }, [propWallets]);

  useEffect(() => {
    setLocalTransactions(propTransactions);
  }, [propTransactions]);

  const [showTools, setShowTools] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [filterType, setFilterType] = useState<string>('All');
  const [filterCurrency, setFilterCurrency] = useState<string>('All');

  const [walletSheetOpen, setWalletSheetOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [transferSheetOpen, setTransferSheetOpen] = useState(false);
  const [deletingWallet, setDeletingWallet] = useState<Wallet | null>(null);
  const [deletingTransaction, setDeletingTransaction] =
    useState<Transaction | null>(null);
  const [activeDeckWalletId, setActiveDeckWalletId] = useState<string | null>(
    null
  );
  const [hasTappedWalletStackCard, setHasTappedWalletStackCard] =
    useState<boolean>(() => {
      try {
        return localStorage.getItem(WALLET_STACK_HINT_KEY) === 'true';
      } catch {
        return false;
      }
    });
  const [expandedWalletTxId, setExpandedWalletTxId] = useState<string | null>(
    null
  );
  const [isManageHistoryOpen, setIsManageHistoryOpen] = useState(false);
  const [expandedManageTxId, setExpandedManageTxId] = useState<string | null>(
    null
  );
  const [manageQuery, setManageQuery] = useState('');
  const [manageTypeFilter, setManageTypeFilter] = useState<string>('all');
  const [manageWalletFilter, setManageWalletFilter] = useState<string>('all');
  const [manageCategoryFilter, setManageCategoryFilter] =
    useState<string>('all');
  const [manageOpenDropdownId, setManageOpenDropdownId] = useState<
    string | null
  >(null);
  const [resetConfirmTarget, setResetConfirmTarget] = useState<
    null | 'manage' | 'wallets'
  >(null);

  useEffect(() => {
    if (!resetSignal) return;
    setIsManageHistoryOpen(false);
    setShowTools(false);
    setExpandedWalletTxId(null);
    setExpandedManageTxId(null);
    setManageOpenDropdownId(null);
    setWalletSheetOpen(false);
    setTransferSheetOpen(false);
    setDeletingWallet(null);
    setDeletingTransaction(null);
    setResetConfirmTarget(null);
  }, [resetSignal]);

  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<WalletTypeOption>('Cash');
  const [formCurrency, setFormCurrency] = useState(currencySymbol || '৳');
  const [formBalance, setFormBalance] = useState('');
  const [formColor, setFormColor] = useState('#F53E5F');
  const [formIcon, setFormIcon] = useState('wallet');
  const [formDescription, setFormDescription] = useState('');

  const [transferFromId, setTransferFromId] = useState('');
  const [transferToId, setTransferToId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferFee, setTransferFee] = useState('0');
  const [transferNote, setTransferNote] = useState('');
  const [transferDate, setTransferDate] = useState<string>(() =>
    getDeviceTodayIso()
  );
  const [transferCalendarOpen, setTransferCalendarOpen] = useState(false);

  const openCreateSheet = () => {
    triggerHaptic('medium');
    setEditingWallet(null);
    setFormName('');
    setFormType('Cash');
    setFormCurrency(currencySymbol || '৳');
    setFormBalance('');
    setFormColor(accentColor);
    setFormIcon('wallet');
    setFormDescription('');
    setWalletSheetOpen(true);
  };

  const openEditSheet = (w: Wallet) => {
    triggerHaptic('medium');
    setEditingWallet(w);
    setFormName(w.name);
    setFormType(w.type);
    setFormCurrency(currencySymbol || w.currency || '৳');
    setFormBalance(String(w.balance));
    setFormColor(w.color || accentColor);
    setFormIcon(w.icon || getIconKeyForWalletType(w.type));
    setFormDescription(w.accountReference || w.description || '');
    setWalletSheetOpen(true);
  };

  const openTransferModal = () => {
    triggerHaptic('medium');
    setTransferFromId(localWallets[0]?.id || '');
    setTransferToId(localWallets[1]?.id || localWallets[0]?.id || '');
    setTransferAmount('');
    setTransferFee('0');
    setTransferNote('');
    setTransferDate(getDeviceTodayIso());
    setTransferSheetOpen(true);
  };

  const handleSaveWalletForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    triggerHaptic('medium');
    const parsedBal = parseFloat(formBalance) || 0;
    const resolvedIcon = getIconKeyForWalletType(formType);

    if (editingWallet) {
      const updatedPayload: Omit<Wallet, 'id'> = {
        name: formName.trim(),
        type: formType,
        currency: currencySymbol || formCurrency || '৳',
        balance: parsedBal,
        openingBalance: editingWallet.openingBalance,
        color: editingWallet.color || accentColor,
        icon: resolvedIcon,
        description: formDescription.trim(),
        accountReference: formDescription.trim(),
        createdDate: editingWallet.createdDate,
      };
      setLocalWallets((prev) =>
        prev.map((w) =>
          w.id === editingWallet.id ? { ...updatedPayload, id: w.id } : w
        )
      );
      onSaveWallet?.(updatedPayload, editingWallet.id);
    } else {
      const createdPayload: Omit<Wallet, 'id'> = {
        name: formName.trim(),
        type: formType,
        balance: parsedBal,
        openingBalance: parsedBal,
        currency: currencySymbol || formCurrency || '৳',
        color: accentColor,
        icon: resolvedIcon,
        description: formDescription.trim(),
        accountReference: formDescription.trim(),
        createdDate: new Date().toISOString().slice(0, 10),
      };
      const created: Wallet = {
        ...createdPayload,
        id: `wallet_${Date.now()}`,
      };
      setLocalWallets((prev) => [...prev, created]);
      onSaveWallet?.(createdPayload);
    }
    setWalletSheetOpen(false);
    setEditingWallet(null);
  };

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(transferAmount) || 0;
    const fee = parseFloat(transferFee) || 0;
    if (amt <= 0 || !transferFromId || !transferToId) return;

    const fromWallet = localWallets.find((w) => w.id === transferFromId);
    const toWallet = localWallets.find((w) => w.id === transferToId);
    if (!fromWallet || !toWallet) return;

    const txPayload: Omit<Transaction, 'id'> = {
      title: 'Transfer',
      amount: amt + fee,
      type: 'transfer',
      categoryId: 'transfer',
      categoryName: 'Transfer',
      walletId: fromWallet.id,
      walletName: `${fromWallet.name} → ${toWallet.name}`,
      toWalletId: toWallet.id,
      toWalletName: toWallet.name,
      date: transferDate,
      time: getDeviceTodayIso() === transferDate ? '10:00 AM' : '10:00 AM',
      note: transferNote.trim(),
    };

    if (onSaveTransaction) {
      onSaveTransaction(txPayload);
    } else {
      setLocalWallets((prev) =>
        prev.map((w) => {
          if (w.id === transferFromId) {
            return { ...w, balance: w.balance - amt - fee };
          }
          if (w.id === transferToId && transferToId !== transferFromId) {
            return { ...w, balance: w.balance + amt };
          }
          return w;
        })
      );
      setLocalTransactions((prev) => [
        { ...txPayload, id: `tx_transfer_${Date.now()}` },
        ...prev,
      ]);
    }
    setTransferSheetOpen(false);
  };

  const handleConfirmDeleteWallet = () => {
    if (!deletingWallet) return;
    const targetId = deletingWallet.id;
    setLocalWallets((prev) => prev.filter((w) => w.id !== targetId));
    onDeleteWallet(targetId);
    setDeletingWallet(null);
  };

  const handleRemoveTx = (id: string) => {
    const tx = localTransactions.find((t) => t.id === id);
    if (tx) {
      setLocalWallets((prev) =>
        prev.map((w) => {
          if (w.id === tx.walletId) {
            const delta = tx.type === 'income' ? -tx.amount : tx.amount;
            return { ...w, balance: w.balance + delta };
          }
          return w;
        })
      );
    }
    setLocalTransactions((prev) => prev.filter((t) => t.id !== id));
    onDeleteTransaction(id);
  };

  const displayedWallets = useMemo(() => {
    const filtered = localWallets.filter((w) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.type.toLowerCase().includes(q) ||
        (w.description || '').toLowerCase().includes(q);
      const matchType = filterType === 'All' || w.type === filterType;
      const matchCurrency =
        filterCurrency === 'All' ||
        (currencySymbol || w.currency) === filterCurrency;
      return matchQuery && matchType && matchCurrency;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'highest') return b.balance - a.balance;
      if (sortBy === 'lowest') return a.balance - b.balance;
      if (sortBy === 'alphabetical') return a.name.localeCompare(b.name);
      if (sortBy === 'oldest') {
        return (a.createdDate || '').localeCompare(b.createdDate || '');
      }
      return (b.createdDate || '').localeCompare(a.createdDate || '');
    });
  }, [localWallets, searchQuery, filterType, filterCurrency, sortBy, currencySymbol]);

  // Resolve active front card in the stacked wallet deck (defaults to first wallet)
  const resolvedActiveDeckId = useMemo(() => {
    if (displayedWallets.length === 0) return null;
    if (
      activeDeckWalletId &&
      displayedWallets.some((w) => w.id === activeDeckWalletId)
    ) {
      return activeDeckWalletId;
    }
    return displayedWallets[0].id;
  }, [displayedWallets, activeDeckWalletId]);

  const deckOrdering = useMemo(() => {
    const peeking = displayedWallets.filter(
      (w) => w.id !== resolvedActiveDeckId
    );
    const active = displayedWallets.find((w) => w.id === resolvedActiveDeckId);
    const orderedIds = [...peeking.map((w) => w.id), ...(active ? [active.id] : [])];
    const indexMap = new Map<string, number>();
    orderedIds.forEach((id, i) => indexMap.set(id, i));
    return indexMap;
  }, [displayedWallets, resolvedActiveDeckId]);

  const displayedTransactions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = !q
      ? localTransactions
      : localTransactions.filter(
          (tx) =>
            tx.title.toLowerCase().includes(q) ||
            tx.categoryName.toLowerCase().includes(q) ||
            tx.walletName.toLowerCase().includes(q) ||
            tx.date.includes(q)
        );
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [localTransactions, searchQuery]);

  // Show a maximum of 8 recent transactions inside the Wallet card
  const recentEightTransactions = useMemo(
    () => displayedTransactions.slice(0, 8),
    [displayedTransactions]
  );

  // Last 90 days transactions for the Manage Full History Screen
  const ninetyDayTransactions = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 90
    );
    const cutoffIso = `${cutoff.getFullYear()}-${String(
      cutoff.getMonth() + 1
    ).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;

    const q = manageQuery.trim().toLowerCase();

    return [...localTransactions]
      .filter((tx) => {
        if (tx.date && tx.date < cutoffIso) return false;

        if (q) {
          const matchesQuery =
            tx.title.toLowerCase().includes(q) ||
            tx.categoryName.toLowerCase().includes(q) ||
            tx.walletName.toLowerCase().includes(q) ||
            (tx.note && tx.note.toLowerCase().includes(q)) ||
            (tx.tags && tx.tags.some((t) => t.toLowerCase().includes(q)));
          if (!matchesQuery) return false;
        }

        if (manageTypeFilter !== 'all' && tx.type !== manageTypeFilter) {
          return false;
        }

        if (manageWalletFilter !== 'all') {
          const selectedW = localWallets.find(
            (w) => w.id === manageWalletFilter
          );
          const matchesW =
            tx.walletId === manageWalletFilter ||
            (selectedW &&
              tx.walletName
                .toLowerCase()
                .includes(selectedW.name.toLowerCase()));
          if (!matchesW) return false;
        }

        if (
          manageCategoryFilter !== 'all' &&
          tx.categoryId !== manageCategoryFilter
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [
    localTransactions,
    localWallets,
    manageQuery,
    manageTypeFilter,
    manageWalletFilter,
    manageCategoryFilter,
  ]);

  const manageWalletOptions = useMemo<DropdownOption[]>(
    () => [
      { value: 'all', label: 'All Wallets' },
      ...localWallets.map((w) => ({ value: w.id, label: w.name })),
    ],
    [localWallets]
  );

  const manageCategoryOptions = useMemo<DropdownOption[]>(
    () => [
      { value: 'all', label: 'All Categories' },
      ...categories
        .filter((c) => !c.isArchived)
        .map((c) => ({ value: c.id, label: c.name })),
    ],
    [categories]
  );

  const renderCompactTransactionItem = (
    tx: Transaction,
    isExpanded: boolean,
    onToggleExpand: () => void
  ) => {
    const cat = categories.find((c) => c.id === tx.categoryId);
    const isIncome = tx.type === 'income';
    const isExpense = tx.type === 'expense';
    const categoryDisplayName =
      tx.type === 'transfer'
        ? 'Transfer'
        : cat?.name || tx.categoryName || tx.title || 'Transaction';
    const trimmedNote = tx.note?.trim() || '';
    const hasNote = trimmedNote.length > 0;
    const validTags = (tx.tags || []).map((t) => t.trim()).filter(Boolean);
    const hasTags = validTags.length > 0;
    const amountColor = isIncome
      ? '#10B981'
      : isExpense
      ? '#F53E5F'
      : '#D4D4D8';

    const formattedSlashDate = formatIsoDateDisplay(tx.date);

    return (
      <div key={tx.id} className="py-2.5 first:pt-1 last:pb-0.5">
        {/* Compact Row: Category Icon + Category Name + (Wallet • Date underneath) + Amount + Delete Icon */}
        <motion.div
          whileTap={{ scale: 0.992 }}
          onClick={onToggleExpand}
          className="flex items-center justify-between gap-2.5 cursor-pointer select-none"
        >
          {/* Left: Category Icon (md) + Category Name + Wallet & Date underneath */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <CategoryIcon
              icon={
                cat?.icon || (tx.type === 'transfer' ? 'repeat' : 'utensils')
              }
              color={
                cat?.color || (tx.type === 'transfer' ? '#6366F1' : '#EA580C')
              }
              emoji={cat?.emoji}
              useEmoji={cat?.useEmoji}
              size="md"
            />

            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-white truncate leading-tight">
                {categoryDisplayName}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#8E8E93] truncate flex items-center gap-1.5 leading-tight">
                <span className="truncate">{tx.walletName}</span>
                <span className="text-[#5E5E64] shrink-0">&bull;</span>
                <span className="font-mono-num shrink-0">
                  {formatIsoDateDisplay(tx.date)}
                </span>
              </p>
            </div>
          </div>

          {/* Right: Transaction Amount + Delete Icon */}
          <div className="flex items-center gap-1.5 shrink-0 pl-1">
            <span
              className="text-[13.5px] font-bold font-mono-num tabular-nums"
              style={{ color: amountColor }}
            >
              <AnimatedCurrency
                value={tx.amount}
                symbol={currencySymbol}
                forceMinus={isExpense}
                showPlus={isIncome}
              />
            </span>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                triggerHaptic('heavy');
                setDeletingTransaction(tx);
              }}
              aria-label={`Delete ${categoryDisplayName}`}
              className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center text-[#787880] hover:text-[#F53E5F] hover:bg-white/[0.05] transition-colors shrink-0"
            >
              <Trash2 size={18} strokeWidth={2.1} />
            </motion.button>
          </div>
        </motion.div>

        {/* Smooth Inline Expanded Details matching Search screen */}
        <SmoothCollapse isOpen={isExpanded} durationMs={200}>
          <div className="pt-2.5 pb-1 space-y-1.5">
            {/* 1. Compact Wallet Card */}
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

            {/* 2. Compact Date & Time Side-by-Side Cards */}
            <div className="grid grid-cols-2 gap-1.5">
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

            {/* 3. Compact Note & Full-Width Tags Card */}
            <div className="bg-[#161619] border border-[#242428] rounded-[16px] p-2.5">
              <p
                className={`text-[11.5px] leading-snug pb-2 border-b border-[#25252A] break-words ${
                  hasNote ? 'font-medium text-white' : 'text-[#8E8E93]'
                }`}
              >
                {hasNote ? trimmedNote : 'Note'}
              </p>

              <div className="pt-2">
                <div className="w-full h-[28px] bg-[#101012] border border-[#222226] rounded-full px-3 flex items-center gap-1.5 min-w-0">
                  <Tag size={11} className="text-[#8E8E93] shrink-0" />
                  <span
                    className={`text-[11px] truncate ${
                      hasTags ? 'font-medium text-white' : 'text-[#8E8E93]'
                    }`}
                  >
                    {hasTags ? validTags.join(', ') : 'Tags'}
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
  };

  return (
    <div className="space-y-4 pb-[88px] overflow-x-hidden">
      {/* SCREEN TITLE & TOP ACTIONS */}
      <motion.div
        custom={0}
        initial="hidden"
        animate={isActive ? 'visible' : 'hidden'}
        variants={WALLET_CARD_VARIANTS}
        className="flex items-center justify-between pt-2 will-change-[transform,opacity]"
      >
        <div
          onClick={() => setShowTools((prev) => !prev)}
          className="cursor-pointer select-none"
        >
          <h1 className="text-[23.5px] font-extrabold text-white leading-[1.05] tracking-[-0.03em]">
            Wallets
          </h1>
          <p className="text-[11.5px] text-[#A6A6A6] font-medium mt-1">
            Transaction History
          </p>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={openTransferModal}
            className="h-[34px] px-3.5 rounded-full bg-[#171717] border border-[#262626] hover:bg-[#1F1F1F] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight size={12.5} strokeWidth={2.2} />
            <span>Transfer</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={openCreateSheet}
            className="h-[34px] px-3.5 rounded-full text-white text-[11.5px] font-bold inline-flex items-center justify-center transition-transform whitespace-nowrap shrink-0 gap-1"
            style={{ backgroundColor: accentColor }}
          >
            <span>Add Wallet</span>
            <Plus size={12} strokeWidth={2.8} className="shrink-0" />
          </motion.button>
        </div>
      </motion.div>

      {/* Expandable Realtime Search / Sort / Filter Bar */}
      <SmoothCollapse isOpen={showTools} durationMs={200} allowOverflowWhenOpen>
        <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-4 space-y-3">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#737373]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search wallet or transaction..."
              className="w-full bg-[#121212] border border-[#262626] rounded-[14px] pl-9 pr-3.5 py-2.5 text-[12px] text-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <PocketfyDropdown
              value={sortBy}
              defaultValue="newest"
              options={[
                { value: 'newest', label: 'Sort: Newest' },
                { value: 'oldest', label: 'Sort: Oldest' },
                { value: 'highest', label: 'Highest Balance' },
                { value: 'lowest', label: 'Lowest Balance' },
                { value: 'alphabetical', label: 'Alphabetical' },
              ]}
              accentColor={accentColor}
              compact
              onChange={(v) => setSortBy(v as SortKey)}
            />

            <PocketfyDropdown
              value={filterType}
              defaultValue="All"
              options={[
                { value: 'All', label: 'All Types' },
                ...WALLET_TYPES.map((t) => ({ value: t, label: t })),
              ]}
              accentColor={accentColor}
              compact
              onChange={setFilterType}
            />

            <PocketfyDropdown
              value={filterCurrency}
              defaultValue="All"
              options={[
                { value: 'All', label: 'All Currencies' },
                ...CURRENCIES.map((c) => ({
                  value: c,
                  label: `Currency: ${c}`,
                })),
              ]}
              accentColor={accentColor}
              compact
              align="right"
              onChange={setFilterCurrency}
            />
          </div>
        </div>
      </SmoothCollapse>

      {/* APPLE WALLET-STYLE STACKED CARD DECK OR EMPTY STATE */}
      <div className="pt-1">
        {displayedWallets.length === 0 ? (
          <motion.div
            key="empty-wallets"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="bg-[#171717] border border-[#232323] rounded-[30px] py-8 px-6 flex flex-col items-center text-center"
          >
            <div className="w-[52px] h-[52px] rounded-[18px] bg-[#2C161A] border border-[#F53E5F]/25 flex items-center justify-center text-[#F53E5F]">
              <WalletIcon size={23} strokeWidth={2} />
            </div>
            <h2 className="mt-3.5 text-[15.5px] font-extrabold text-white">
              No Wallet Yet
            </h2>
            <p className="mt-1 text-[12px] text-[#A6A6A6] font-medium">
              Create your first wallet.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={openCreateSheet}
              className="mt-4 h-[34px] px-5 rounded-full text-white text-[12px] font-bold"
              style={{ backgroundColor: accentColor }}
            >
              Create Wallet
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            custom={1}
            initial="hidden"
            animate={isActive ? 'visible' : 'hidden'}
            variants={WALLET_CARD_VARIANTS}
            className="will-change-[transform,opacity]"
          >
            {(() => {
              const PEEK_HEIGHT = 52;
              const EXPANDED_HEIGHT = 160;
              const totalCount = displayedWallets.length;
              const deckHeight =
                totalCount === 1
                  ? EXPANDED_HEIGHT
                  : (totalCount - 1) * PEEK_HEIGHT + EXPANDED_HEIGHT;

              return (
                <>
                  <div
                    className="relative w-full transition-[height] duration-300 ease-[cubic-bezier(0.33,1,0.68,1)]"
                    style={{ height: `${deckHeight}px` }}
                  >
                    {displayedWallets.map((wallet) => {
                      const stackIndex = deckOrdering.get(wallet.id) ?? 0;
                      const isFront = wallet.id === resolvedActiveDeckId;
                      const depthFromFront = Math.max(
                        0,
                        totalCount - 1 - stackIndex
                      );
                      const cardTop = stackIndex * PEEK_HEIGHT;
                      const cardScale = isFront
                        ? 1
                        : Math.max(0.95, 1 - depthFromFront * 0.015);
                      const cardColor = wallet.color || accentColor;
                      const iconKey =
                        wallet.icon || getIconKeyForWalletType(wallet.type);
                      const symbol = currencySymbol || wallet.currency || '৳';

                      return (
                        <motion.div
                          key={wallet.id}
                          initial={false}
                          animate={{
                            y: cardTop,
                            scale: cardScale,
                          }}
                          transition={{
                            duration: 0.3,
                            ease: [0.33, 1, 0.68, 1],
                          }}
                          onClick={() => {
                            if (!hasTappedWalletStackCard) {
                              setHasTappedWalletStackCard(true);
                              try {
                                localStorage.setItem(
                                  WALLET_STACK_HINT_KEY,
                                  'true'
                                );
                              } catch {
                                // ignore storage errors
                              }
                            }
                            if (!isFront) {
                              triggerHaptic('light');
                              setActiveDeckWalletId(wallet.id);
                            }
                          }}
                          className={`absolute left-0 right-0 top-0 rounded-[22px] overflow-hidden select-none will-change-transform ${
                            isFront ? 'cursor-default' : 'cursor-pointer'
                          }`}
                          style={{
                            height: `${EXPANDED_HEIGHT}px`,
                            zIndex: stackIndex + 1,
                            transformOrigin: 'top center',
                            backgroundColor: isFront ? '#161616' : '#141414',
                            border: `1px solid ${
                              isFront
                                ? 'rgba(255, 255, 255, 0.09)'
                                : 'rgba(255, 255, 255, 0.08)'
                            }`,
                            boxShadow: isFront
                              ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 -10px 26px rgba(0, 0, 0, 0.72), 0 14px 30px rgba(0, 0, 0, 0.56)'
                              : 'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 -6px 18px rgba(0, 0, 0, 0.58)',
                          }}
                        >
                          {/* Subtle Neutral Decorative Watermark Icon on Right (Active Card) */}
                          <div
                            className="pointer-events-none absolute -right-3 -bottom-4 transition-opacity duration-300"
                            style={{
                              opacity: isFront ? 0.045 : 0,
                              color: '#FFFFFF',
                            }}
                          >
                            {renderWalletIcon(iconKey, 102)}
                          </div>

                          {isFront ? (
                            /* EXPANDED FRONT CARD LAYOUT */
                            <div className="relative z-10 h-full px-5 py-4 flex flex-col justify-between">
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className="w-[40px] h-[40px] rounded-[13px] flex items-center justify-center text-white shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
                                    style={{ backgroundColor: cardColor }}
                                  >
                                    {renderWalletIcon(iconKey, 18.5)}
                                  </div>
                                  <div className="min-w-0">
                                    <h2 className="text-[15.5px] font-extrabold text-white leading-tight truncate">
                                      {wallet.name}
                                    </h2>
                                    <p className="text-[11.5px] text-white/65 font-medium mt-0.5 truncate">
                                      {wallet.type}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.9 }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditSheet(wallet);
                                    }}
                                    aria-label={`Edit ${wallet.name}`}
                                    className="w-8 h-8 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white/75 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                                  >
                                    <Pencil size={14} strokeWidth={2.1} />
                                  </motion.button>
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.9 }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      triggerHaptic('heavy');
                                      setDeletingWallet(wallet);
                                    }}
                                    aria-label={`Delete ${wallet.name}`}
                                    className="w-8 h-8 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white/75 hover:text-[#F53E5F] hover:bg-white/[0.08] transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={15} strokeWidth={2.1} />
                                  </motion.button>
                                </div>
                              </div>

                              <div>
                                <p className="text-[10.5px] text-white/55 font-medium">
                                  Balance
                                </p>
                                <p className="mt-1 text-[27px] font-extrabold font-mono-num text-white leading-none tracking-tight">
                                  <AnimatedCurrency
                                    value={wallet.balance}
                                    symbol={symbol}
                                  />
                                </p>
                              </div>
                            </div>
                          ) : (
                            /* COLLAPSED / PEEKING TOP HEADER STRIP (~52px visible) */
                            <div
                              className="relative z-10 px-4 flex items-center justify-between gap-3"
                              style={{ height: `${PEEK_HEIGHT}px` }}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-[28px] h-[28px] rounded-[9px] flex items-center justify-center text-white shrink-0"
                                  style={{ backgroundColor: cardColor }}
                                >
                                  {renderWalletIcon(iconKey, 14)}
                                </div>
                                <span className="text-[13.5px] font-bold text-white/95 leading-none truncate">
                                  {wallet.name}
                                </span>
                              </div>

                              <span className="text-[13.5px] font-extrabold font-mono-num text-white/90 leading-none shrink-0">
                                <AnimatedCurrency
                                  value={wallet.balance}
                                  symbol={symbol}
                                />
                              </span>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>

                  <SmoothCollapse
                    isOpen={totalCount > 1 && !hasTappedWalletStackCard}
                    durationMs={200}
                  >
                    <p className="pt-2.5 text-center text-[11px] font-medium text-[#787880] select-none">
                      Tap a wallet to bring it to the front
                    </p>
                  </SmoothCollapse>
                </>
              );
            })()}
          </motion.div>
        )}
      </div>

      {/* COMPACT TRANSACTION HISTORY CARD (Limited to 8 recent transactions + Manage button) */}
      <motion.div
        custom={displayedWallets.length + 1}
        initial="hidden"
        animate={isActive ? 'visible' : 'hidden'}
        variants={WALLET_CARD_VARIANTS}
        className="bg-[#171717] border border-[#232323] rounded-[30px] px-4 py-4 will-change-[transform,opacity]"
      >
        <div className="flex items-center justify-between px-1 pb-2">
          <h2 className="text-[15.5px] font-bold text-white">
            Transaction History
          </h2>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              triggerHaptic('medium');
              setExpandedManageTxId(null);
              setManageOpenDropdownId(null);
              setIsManageHistoryOpen(true);
            }}
            className="h-[30px] px-3.5 rounded-full bg-[#1F1F23] border border-[#2C2C32] hover:bg-[#27272C] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors select-none cursor-pointer"
          >
            <span>Manage</span>
            <ChevronRight
              size={13}
              strokeWidth={2.4}
              className="text-[#A1A1AA] -mr-0.5"
            />
          </motion.button>
        </div>

        {recentEightTransactions.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-[13.5px] font-bold text-white">
              No transactions found
            </p>
            <p className="mt-1 text-[11.5px] text-[#8E8E93]">
              Your recent wallet transactions will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#232326] px-0.5">
            {recentEightTransactions.map((tx) =>
              renderCompactTransactionItem(
                tx,
                expandedWalletTxId === tx.id,
                () =>
                  setExpandedWalletTxId((prev) =>
                    prev === tx.id ? null : tx.id
                  )
              )
            )}
          </div>
        )}
      </motion.div>

      {/* ADD / EDIT WALLET, TRANSFER & DELETE MODALS (Portaled to document.body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            <AnimatePresence>
              {walletSheetOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setWalletSheetOpen(false)}
                  className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-hidden"
                  style={{
                    paddingBottom: 'max(16px, var(--sa-bottom, env(safe-area-inset-bottom, 0px)))',
                    paddingTop: 'max(16px, var(--sa-top, env(safe-area-inset-top, 0px)))',
                  }}
                >
                  <motion.div
                    initial={{ scale: 0.94, y: 18, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.95, y: 14, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[392px] min-[600px]:max-w-[460px] max-h-[85dvh] bg-[#17171A] border border-[#25252A] rounded-[30px] p-5 flex flex-col overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.9)] will-change-[transform,opacity]"
                    style={{
                      maxHeight:
                        'min(85dvh, calc(100dvh - 32px - var(--sa-top, env(safe-area-inset-top, 0px)) - var(--sa-bottom, env(safe-area-inset-bottom, 0px))))',
                    }}
                  >
                    {/* 1. PINNED MODAL HEADER */}
                    <div className="flex items-center justify-between mb-3.5 shrink-0">
                      <h3 className="text-[18px] font-extrabold text-white tracking-[-0.02em] leading-none">
                        {editingWallet ? 'Edit Wallet' : 'Add Wallet'}
                      </h3>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => {
                          triggerHaptic('light');
                          setWalletSheetOpen(false);
                        }}
                        aria-label="Close"
                        className="w-8 h-8 rounded-full bg-[#222227] border border-[#2D2D33] flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors shrink-0"
                      >
                        <X size={15} strokeWidth={2.3} />
                      </motion.button>
                    </div>

                    <form
                      onSubmit={handleSaveWalletForm}
                      className="flex flex-col flex-1 min-h-0"
                    >
                      {/* SCROLLABLE MIDDLE FORM FIELDS */}
                      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar space-y-3.5 pr-0.5 pb-1">
                        {/* 2. WALLET NAME FIELD */}
                        <div>
                          <label className="block text-[12px] font-semibold text-[#A1A1AA] mb-1.5">
                            Wallet Name
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Wallet Name"
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 text-[13.5px] font-medium text-white placeholder-[#71717A] focus:outline-none focus:border-[#34343C] transition-colors"
                          />
                        </div>

                        {/* 3. WALLET TYPE SECTION */}
                        <div>
                          <label className="block text-[12px] font-semibold text-[#A1A1AA] mb-1.5">
                            Wallet Type
                          </label>

                          {/* Selected Wallet Type Display Box */}
                          <div className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 flex items-center gap-2.5 mb-2.5 select-none">
                            <span className="text-white shrink-0 flex items-center justify-center">
                              {renderWalletIcon(
                                getIconKeyForWalletType(formType),
                                16
                              )}
                            </span>
                            <span className="text-[13.5px] font-semibold text-white truncate">
                              {formType}
                            </span>
                          </div>

                          {/* Scrollable 2-Column Grid of Pill-Shaped Chips (no truncation) */}
                          <div className="grid grid-cols-2 gap-2 max-h-[156px] overflow-y-auto overscroll-contain pr-0.5 py-0.5">
                            {WALLET_TYPE_ITEMS.map(({ type: itemType, iconKey }) => {
                              const active = formType === itemType;
                              return (
                                <motion.button
                                  key={itemType}
                                  type="button"
                                  whileTap={{ scale: 0.96 }}
                                  onClick={() => {
                                    triggerHaptic('light');
                                    setFormType(itemType);
                                    setFormIcon(iconKey);
                                  }}
                                  className="h-[36px] px-3 rounded-full flex items-center justify-center gap-1.5 transition-colors select-none cursor-pointer min-w-0"
                                  style={{
                                    backgroundColor: active
                                      ? accentColor
                                      : '#111113',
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

                        {/* 4. INITIAL BALANCE FIELD */}
                        <div>
                          <input
                            type="number"
                            step="any"
                            inputMode="decimal"
                            placeholder={`Balance (${currencySymbol || '৳'})`}
                            value={formBalance}
                            onChange={(e) => setFormBalance(e.target.value)}
                            className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 text-[13.5px] font-medium font-mono-num text-white placeholder-[#71717A] focus:outline-none focus:border-[#34343C] transition-colors"
                          />
                        </div>

                        {/* 5. ACCOUNT / REFERENCE FIELD (OPTIONAL) */}
                        <div>
                          <label className="block text-[12px] font-semibold text-[#A1A1AA] mb-1.5 leading-snug">
                            Account Number / Phone Number / Reference ID (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="Account Number / Phone Number (Optional)"
                            value={formDescription}
                            onChange={(e) => setFormDescription(e.target.value)}
                            className="w-full h-[46px] bg-[#111113] border border-[#222227] rounded-[16px] px-4 text-[13px] font-medium text-white placeholder-[#71717A] focus:outline-none focus:border-[#34343C] transition-colors"
                          />
                        </div>
                      </div>

                      {/* 6. PINNED SAVE ACTION BUTTON (Always visible at bottom) */}
                      <div className="pt-3.5 shrink-0">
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
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {transferSheetOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setTransferSheetOpen(false)}
                  className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/78 backdrop-blur-sm p-0 sm:p-4 overflow-hidden"
                >
                  <motion.div
                    initial={{ y: 32, scale: 0.96, opacity: 0 }}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    exit={{ y: 26, scale: 0.96, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[440px] min-[600px]:max-w-[460px] bg-[#171717] border border-[#262626] rounded-t-[28px] sm:rounded-[28px] p-5 max-h-[85dvh] overflow-y-auto overflow-x-hidden no-scrollbar will-change-[transform,opacity]"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-[18px] font-extrabold text-white">
                        Transfer Money
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('medium');
                          setTransferSheetOpen(false);
                        }}
                        className="w-8 h-8 rounded-full bg-[#202020] flex items-center justify-center text-[#A6A6A6] hover:text-white"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <form onSubmit={handleExecuteTransfer} className="space-y-3">
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#A6A6A6] mb-1">
                          From Wallet (Wallet A)
                        </label>
                        <PocketfyDropdown
                          value={transferFromId}
                          options={localWallets.map((w) => ({
                            value: w.id,
                            label: `${w.name} (${w.type}) — ${formatCurrency(w.balance, currencySymbol || w.currency)}`,
                          }))}
                          accentColor={accentColor}
                          onChange={setTransferFromId}
                        />
                      </div>

                      <div className="flex justify-center">
                        <div className="w-8 h-8 rounded-[10px] bg-[#2C161A] flex items-center justify-center text-[#F53E5F]">
                          <ArrowDown size={15} />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#A6A6A6] mb-1">
                          To Wallet (Wallet B)
                        </label>
                        <PocketfyDropdown
                          value={transferToId}
                          options={localWallets.map((w) => ({
                            value: w.id,
                            label: `${w.name} (${w.type}) — ${formatCurrency(w.balance, currencySymbol || w.currency)}`,
                          }))}
                          accentColor={accentColor}
                          onChange={setTransferToId}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#A6A6A6] mb-1">
                            Transfer Amount
                          </label>
                          <input
                            type="number"
                            step="any"
                            required
                            placeholder="0"
                            value={transferAmount}
                            onChange={(e) => setTransferAmount(e.target.value)}
                            className="w-full bg-[#121212] border border-[#262626] rounded-[16px] px-3.5 py-2.5 text-[15px] font-bold font-mono-num text-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#A6A6A6] mb-1">
                            Transfer Fee
                          </label>
                          <input
                            type="number"
                            step="any"
                            placeholder="0"
                            value={transferFee}
                            onChange={(e) => setTransferFee(e.target.value)}
                            className="w-full bg-[#121212] border border-[#262626] rounded-[16px] px-3.5 py-2.5 text-[15px] font-bold font-mono-num text-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#A6A6A6] mb-1">
                            Transfer Date
                          </label>
                          <button
                            type="button"
                            onClick={() => setTransferCalendarOpen(true)}
                            className="w-full h-[40px] bg-[#121212] border border-[#262626] rounded-[16px] px-3 flex items-center justify-between text-[12px] font-bold font-mono-num text-white"
                          >
                            <span className="truncate">
                              {formatIsoDateDisplay(transferDate)}
                            </span>
                            <Calendar
                              size={13.5}
                              className="text-[#8E8E8E] shrink-0"
                            />
                          </button>
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#A6A6A6] mb-1">
                            Transfer Note
                          </label>
                          <input
                            type="text"
                            placeholder="Note..."
                            value={transferNote}
                            onChange={(e) => setTransferNote(e.target.value)}
                            className="w-full h-[40px] bg-[#121212] border border-[#262626] rounded-[16px] px-3 text-[12px] text-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full h-[42px] rounded-full text-white font-bold text-[13px] mt-1.5"
                        style={{ backgroundColor: accentColor }}
                      >
                        Transfer Money
                      </button>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <PocketfyCalendarModal
              isOpen={transferCalendarOpen}
              selectedDate={transferDate}
              accentColor={accentColor}
              title="Transfer Date"
              onSelectDate={setTransferDate}
              onClose={() => setTransferCalendarOpen(false)}
            />
          </>,
          document.body
        )}

      {/* REUSABLE DELETE CONFIRMATION MODALS FOR WALLETS & TRANSACTIONS */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingWallet)}
        title={`Delete ${deletingWallet?.name || 'Wallet'}?`}
        message="Are you sure you want to permanently delete this wallet and its balance record? This action cannot be undone."
        accentColor={accentColor}
        onCancel={() => setDeletingWallet(null)}
        onConfirm={handleConfirmDeleteWallet}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingTransaction)}
        title="Delete Transaction?"
        message={
          deletingTransaction
            ? `Are you sure you want to permanently delete "${deletingTransaction.title}"? This action cannot be undone.`
            : undefined
        }
        accentColor={accentColor}
        onCancel={() => setDeletingTransaction(null)}
        onConfirm={() => {
          if (deletingTransaction) {
            handleRemoveTx(deletingTransaction.id);
          }
        }}
      />

      {/* FULL 90-DAY TRANSACTION HISTORY MODAL / PAGE (Opened via Manage Button) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isManageHistoryOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-0 z-[95] bg-[#0B0B0C] flex flex-col overflow-hidden"
              >
                <motion.div
                  initial={{ x: 36, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 36, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
                  className="w-full max-w-[440px] min-[600px]:max-w-[680px] mx-auto h-full flex flex-col px-4 min-[600px]:px-6 pt-3 pb-6 overflow-hidden"
                >
                  {/* Top Header */}
                  <div className="pt-1 pb-3.5 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => {
                          triggerHaptic('light');
                          setIsManageHistoryOpen(false);
                        }}
                        aria-label="Back to Wallets"
                        className="w-9 h-9 rounded-full shrink-0 aspect-square flex items-center justify-center text-white hover:bg-white/[0.06] transition-colors"
                      >
                        <ArrowLeft size={19.5} strokeWidth={2.2} />
                      </motion.button>
                      <div>
                        <h1 className="text-[18px] font-bold text-white tracking-[-0.02em] leading-none">
                          Transaction History
                        </h1>
                        <p className="mt-1 text-[11px] font-medium text-[#8E8E93] leading-none">
                          Last 90 Days ({ninetyDayTransactions.length})
                        </p>
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setResetConfirmTarget('manage')}
                      className="text-[12.5px] font-semibold text-[#9A9AA2] hover:text-white transition-colors select-none cursor-pointer"
                    >
                      Reset
                    </motion.button>
                  </div>

                  {/* Scrollable Body: Search & Filters + Full 90-Day Transaction List */}
                  <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar space-y-3.5 pb-6">
                    {/* Search & Filters Card */}
                    <div className="relative z-30 bg-[#171717] border border-[#232323] rounded-[28px] p-3.5 space-y-2.5">
                      <label className="w-full h-[42px] bg-[#101010] border border-[#222225] focus-within:border-[#34343A] rounded-[18px] px-3.5 flex items-center gap-2.5 transition-colors duration-200 cursor-text">
                        <Search
                          size={15.5}
                          strokeWidth={2}
                          className="text-[#8E8E93] shrink-0"
                        />
                        <input
                          type="text"
                          placeholder="Search last 90 days transactions..."
                          value={manageQuery}
                          onFocus={() => setManageOpenDropdownId(null)}
                          onChange={(e) => setManageQuery(e.target.value)}
                          className="w-full bg-transparent text-[13px] font-medium text-white placeholder-[#7A7A82] focus:outline-none"
                        />
                        {manageQuery && (
                          <button
                            type="button"
                            onClick={() => setManageQuery('')}
                            aria-label="Clear search"
                            className="w-5 h-5 rounded-full bg-[#222226] flex items-center justify-center text-[#A1A1AA] hover:text-white shrink-0"
                          >
                            <X size={11.5} strokeWidth={2.3} />
                          </button>
                        )}
                      </label>

                      <div className="grid grid-cols-3 gap-2">
                        <PocketfyDropdown
                          id="manage-type"
                          value={manageTypeFilter}
                          defaultValue="all"
                          options={[
                            { value: 'all', label: 'All Types' },
                            { value: 'expense', label: 'Expense' },
                            { value: 'income', label: 'Income' },
                            { value: 'transfer', label: 'Transfer' },
                          ]}
                          isOpen={manageOpenDropdownId === 'manage-type'}
                          accentColor={accentColor}
                          compact
                          onToggle={(id) =>
                            setManageOpenDropdownId((prev) =>
                              prev === id ? null : id
                            )
                          }
                          onSelect={(val) => {
                            setManageTypeFilter(val);
                            setManageOpenDropdownId(null);
                          }}
                        />

                        <PocketfyDropdown
                          id="manage-wallet"
                          value={manageWalletFilter}
                          defaultValue="all"
                          options={manageWalletOptions}
                          isOpen={manageOpenDropdownId === 'manage-wallet'}
                          accentColor={accentColor}
                          compact
                          onToggle={(id) =>
                            setManageOpenDropdownId((prev) =>
                              prev === id ? null : id
                            )
                          }
                          onSelect={(val) => {
                            setManageWalletFilter(val);
                            setManageOpenDropdownId(null);
                          }}
                        />

                        <PocketfyDropdown
                          id="manage-category"
                          value={manageCategoryFilter}
                          defaultValue="all"
                          options={manageCategoryOptions}
                          isOpen={manageOpenDropdownId === 'manage-category'}
                          accentColor={accentColor}
                          compact
                          align="right"
                          onToggle={(id) =>
                            setManageOpenDropdownId((prev) =>
                              prev === id ? null : id
                            )
                          }
                          onSelect={(val) => {
                            setManageCategoryFilter(val);
                            setManageOpenDropdownId(null);
                          }}
                        />
                      </div>
                    </div>

                    {/* Full 90-Day Transaction List Card */}
                    <div className="relative z-10 bg-[#171717] border border-[#232323] rounded-[30px] px-4 py-2 overflow-hidden">
                      {ninetyDayTransactions.length === 0 ? (
                        <div className="py-10 text-center">
                          <p className="text-[14px] font-bold text-white">
                            No transactions in the last 90 days
                          </p>
                          <p className="mt-1 text-[12px] text-[#8E8E93]">
                            Try adjusting your search or filters above.
                          </p>
                        </div>
                      ) : (
                        <div className="divide-y divide-[#232326]">
                          {ninetyDayTransactions.map((tx) =>
                            renderCompactTransactionItem(
                              tx,
                              expandedManageTxId === tx.id,
                              () =>
                                setExpandedManageTxId((prev) =>
                                  prev === tx.id ? null : tx.id
                                )
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <ConfirmResetModal
        isOpen={resetConfirmTarget !== null}
        title="Are you sure you want to reset?"
        message="All active search queries and filters on this screen will be restored to their default state."
        accentColor={accentColor}
        onCancel={() => setResetConfirmTarget(null)}
        onConfirm={() => {
          if (resetConfirmTarget === 'manage') {
            setManageQuery('');
            setManageTypeFilter('all');
            setManageWalletFilter('all');
            setManageCategoryFilter('all');
            setManageOpenDropdownId(null);
            setExpandedManageTxId(null);
          } else if (resetConfirmTarget === 'wallets') {
            setSearchQuery('');
            setSortBy('newest');
            setFilterType('All');
            setFilterCurrency('All');
          }
        }}
      />
    </div>
  );
};
