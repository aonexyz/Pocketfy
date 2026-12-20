import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Calendar,
  Clock,
  FileText,
  Folder,
  Pencil,
  Wallet as WalletIcon,
  X,
} from './PocketfyIcons';
import { Category, Transaction } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { AnimatedCurrency } from './AnimatedCurrency';
import {
  formatIsoDateDisplay,
  formatTimeDisplay,
} from './PocketfyCalendarModal';

export interface TransactionDetailsModalProps {
  isOpen?: boolean;
  transaction: Transaction | null;
  category?: Category;
  categories?: Category[];
  currencySymbol: string;
  accentColor: string;
  onClose: () => void;
  onEdit?: (tx: Transaction) => void;
}

const M3_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const TransactionDetailsModal: React.FC<TransactionDetailsModalProps> =
  React.memo(
    ({
      isOpen = true,
      transaction,
      category,
      categories,
      currencySymbol,
      accentColor,
      onClose,
      onEdit,
    }) => {
      if (typeof document === 'undefined') return null;

      const resolvedCategory =
        category ||
        (transaction
          ? categories?.find((c) => c.id === transaction.categoryId)
          : undefined);

      return createPortal(
        <AnimatePresence>
          {isOpen && transaction && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.26, ease: M3_EASE }}
              onClick={onClose}
              className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 overflow-hidden"
            >
              <motion.div
                initial={{ opacity: 0, y: 36, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 28, scale: 0.985 }}
                transition={{ duration: 0.32, ease: M3_EASE }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[420px] bg-[#161618] border border-[#262629] rounded-t-[30px] sm:rounded-[30px] p-5 max-h-[88dvh] overflow-y-auto overflow-x-hidden no-scrollbar shadow-[0_28px_80px_rgba(0,0,0,0.92)]"
              >
                {/* Drag Handle */}
                <div className="w-10 h-1 bg-[#3A3A3E] rounded-full mx-auto mb-3 sm:hidden" />

                {/* Top Header */}
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[17.5px] font-extrabold text-white tracking-[-0.02em]">
                    Transaction Details
                  </h3>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose}
                    aria-label="Close Transaction Details"
                    className="w-[34px] h-[34px] rounded-full bg-[#222226] hover:bg-[#2A2A2F] flex items-center justify-center text-[#A6A6AE] hover:text-white transition-colors shrink-0"
                  >
                    <X size={15.5} strokeWidth={2.2} />
                  </motion.button>
                </div>

                {(() => {
                  const isIncome = transaction.type === 'income';
                  const isExpense = transaction.type === 'expense';
                  const categoryLabel =
                    transaction.type === 'transfer'
                      ? 'Transfer'
                      : resolvedCategory?.name ||
                        transaction.categoryName ||
                        transaction.title ||
                        'Transaction';
                  const trimmedNote = transaction.note?.trim() || '';
                  const hasNote = trimmedNote.length > 0;
                  const hasReminder =
                    Boolean(transaction.repeatFrequency) &&
                    transaction.repeatFrequency !== 'None';

                  const amountColor = isIncome
                    ? '#10B981'
                    : isExpense
                    ? '#F53E5F'
                    : '#D4D4D8';

                  return (
                    <div className="space-y-3.5">
                      {/* Hero Amount & Category Card */}
                      <div className="rounded-[24px] bg-[#1C1C20] border border-[#27272D] p-4 flex flex-col items-center text-center">
                        <CategoryIcon
                          icon={
                            resolvedCategory?.icon ||
                            (transaction.type === 'transfer'
                              ? 'repeat'
                              : 'utensils')
                          }
                          color={
                            resolvedCategory?.color ||
                            (transaction.type === 'transfer'
                              ? '#6366F1'
                              : '#EA580C')
                          }
                          emoji={resolvedCategory?.emoji}
                          useEmoji={resolvedCategory?.useEmoji}
                          size="xl"
                        />

                        <p className="mt-2.5 text-[14px] font-bold text-[#D4D4D8]">
                          {categoryLabel}
                        </p>

                        <p
                          className="mt-1 text-[30px] font-extrabold font-mono-num tracking-tight leading-none"
                          style={{ color: amountColor }}
                        >
                          <AnimatedCurrency
                            value={transaction.amount}
                            symbol={currencySymbol}
                            showPlus={isIncome}
                            forceMinus={isExpense}
                          />
                        </p>
                      </div>

                      {/* Details Grid Card: Category, Wallet, Date, Time, Reminder (if enabled) */}
                      <div className="rounded-[22px] bg-[#121215] border border-[#222227] divide-y divide-[#1E1E24] px-4">
                        {/* Category */}
                        <div className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-[#8E8E96]">
                            <Folder size={15} strokeWidth={2} />
                            <span className="text-[12.5px] font-medium">
                              Category
                            </span>
                          </div>
                          <span className="text-[13px] font-bold text-white truncate">
                            {categoryLabel}
                          </span>
                        </div>

                        {/* Wallet */}
                        <div className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-[#8E8E96]">
                            <WalletIcon size={15} strokeWidth={2} />
                            <span className="text-[12.5px] font-medium">
                              Wallet
                            </span>
                          </div>
                          <span className="text-[13px] font-bold text-white truncate">
                            {transaction.walletName}
                          </span>
                        </div>

                        {/* Date */}
                        <div className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-[#8E8E96]">
                            <Calendar size={15} strokeWidth={2} />
                            <span className="text-[12.5px] font-medium">
                              Date
                            </span>
                          </div>
                          <span className="text-[13px] font-bold font-mono-num text-white">
                            {formatIsoDateDisplay(transaction.date)}
                          </span>
                        </div>

                        {/* Time */}
                        <div className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-[#8E8E96]">
                            <Clock size={15} strokeWidth={2} />
                            <span className="text-[12.5px] font-medium">
                              Time
                            </span>
                          </div>
                          <span className="text-[13px] font-bold font-mono-num text-white">
                            {formatTimeDisplay(transaction.time)}
                          </span>
                        </div>

                        {/* Reminder (Only if enabled) */}
                        {hasReminder && (
                          <div className="py-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 text-[#8E8E96]">
                              <Bell size={15} strokeWidth={2} />
                              <span className="text-[12.5px] font-medium">
                                Reminder
                              </span>
                            </div>
                            <span
                              className="text-[13px] font-bold"
                              style={{ color: accentColor }}
                            >
                              {transaction.repeatFrequency}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Note Section (Only if a note exists) */}
                      {hasNote && (
                        <div className="rounded-[20px] bg-[#121215] border border-[#222227] px-4 py-3 flex items-start gap-2.5">
                          <FileText
                            size={15}
                            strokeWidth={2}
                            className="text-[#8E8E96] shrink-0 mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold text-[#8E8E96] leading-none">
                              Note
                            </p>
                            <p className="mt-1.5 text-[13px] font-medium text-white leading-relaxed break-words">
                              {trimmedNote}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Single Edit Button (Delete removed from details screen) */}
                      {onEdit && (
                        <div className="pt-1">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            onClick={() => {
                              const targetTx = transaction;
                              onClose();
                              onEdit(targetTx);
                            }}
                            className="w-full h-[46px] rounded-[18px] text-white font-extrabold text-[14.5px] tracking-[-0.01em] flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(245,62,95,0.3)] transition-opacity hover:opacity-95 cursor-pointer"
                            style={{ backgroundColor: accentColor }}
                          >
                            <Pencil size={15} strokeWidth={2.2} />
                            <span>Edit</span>
                          </motion.button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      );
    }
  );
