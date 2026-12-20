import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus, ArrowLeft, Calendar, Trash2, X } from './PocketfyIcons';
import { SavingsGoal } from '../types';
import { AnimatedCurrency } from './AnimatedCurrency';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { SavingsGoalIcon } from './SavingsGoalIcon';
import {
  formatIsoDateDisplay,
  PocketfyCalendarModal,
  triggerHaptic,
} from './PocketfyCalendarModal';

const getDefaultGoalDeadlineIso = (): string => {
  const d = new Date();
  d.setMonth(d.getMonth() + 6);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

interface SavingsGoalsViewProps {
  goals: SavingsGoal[];
  currencySymbol: string;
  accentColor: string;
  initialOpenAddModal?: boolean;
  onClearInitialModal?: () => void;
  onBack: () => void;
  onAddGoal: (
    title: string,
    targetAmount: number,
    savedAmount: number,
    extra?: Partial<SavingsGoal>
  ) => void;
  onUpdateGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (id: string) => void;
}

export const QUICK_ADD_PRESETS = [100, 500, 1000] as const;

export const SavingsGoalsView: React.FC<SavingsGoalsViewProps> = React.memo(
  ({
    goals,
    currencySymbol,
    accentColor,
    initialOpenAddModal = false,
    onClearInitialModal,
    onBack,
    onAddGoal,
    onUpdateGoal,
    onDeleteGoal,
  }) => {
    const [isNewGoalModalOpen, setIsNewGoalModalOpen] =
      useState<boolean>(initialOpenAddModal);
    const [goalTitle, setGoalTitle] = useState<string>('');
    const [targetAmount, setTargetAmount] = useState<string>('');
    const [contributionInput, setContributionInput] = useState<string>('500');
    const [deadline, setDeadline] = useState<string>(() =>
      getDefaultGoalDeadlineIso()
    );
    const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);

    // Custom Quick-Add Modal State
    const [customModalGoal, setCustomModalGoal] = useState<SavingsGoal | null>(
      null
    );
    const [customAmountInput, setCustomAmountInput] = useState<string>('');

    // Delete Confirmation State
    const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);

    useEffect(() => {
      if (initialOpenAddModal) {
        setIsNewGoalModalOpen(true);
        if (onClearInitialModal) {
          onClearInitialModal();
        }
      }
    }, [initialOpenAddModal, onClearInitialModal]);

    const handleOpenNewModal = () => {
      triggerHaptic('medium');
      setGoalTitle('');
      setTargetAmount('');
      setContributionInput('500');
      setDeadline(getDefaultGoalDeadlineIso());
      setIsNewGoalModalOpen(true);
    };

    const handleCreateGoal = (e: React.FormEvent) => {
      e.preventDefault();
      const targetNum = parseFloat(targetAmount);
      if (!goalTitle.trim() || Number.isNaN(targetNum) || targetNum <= 0) return;

      const parsedContrib = parseFloat(contributionInput);
      const contributionAmount =
        !Number.isNaN(parsedContrib) && parsedContrib > 0
          ? parsedContrib
          : 500;

      onAddGoal(goalTitle.trim(), targetNum, 0, {
        deadline: deadline || '2027-06-30',
        contributionAmount,
        color: accentColor,
        icon: 'piggy-bank',
      });

      setIsNewGoalModalOpen(false);
    };

    const handleQuickAddPreset = (goal: SavingsGoal, amount: number) => {
      const nextSaved = Math.min(goal.targetAmount, goal.savedAmount + amount);
      onUpdateGoal({
        ...goal,
        savedAmount: nextSaved,
        contributionAmount: amount,
      });
    };

    const handleOpenCustomModal = (goal: SavingsGoal) => {
      const isCustom =
        goal.contributionAmount &&
        !QUICK_ADD_PRESETS.includes(
          goal.contributionAmount as (typeof QUICK_ADD_PRESETS)[number]
        );
      setCustomAmountInput(
        isCustom && goal.contributionAmount
          ? String(goal.contributionAmount)
          : ''
      );
      setCustomModalGoal(goal);
    };

    const handleConfirmCustomAdd = (e: React.FormEvent) => {
      e.preventDefault();
      if (!customModalGoal) return;
      const parsed = parseFloat(customAmountInput);
      if (Number.isNaN(parsed) || parsed <= 0) return;

      const nextSaved = Math.min(
        customModalGoal.targetAmount,
        customModalGoal.savedAmount + parsed
      );
      onUpdateGoal({
        ...customModalGoal,
        savedAmount: nextSaved,
        contributionAmount: parsed,
      });
      setCustomModalGoal(null);
      setCustomAmountInput('');
    };

    return (
      <div className="pb-[88px] overflow-x-hidden">
        {/* TOP HEADER */}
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
              <ArrowLeft size={19} strokeWidth={2.2} />
            </motion.button>
            <h1 className="text-[17px] font-bold text-white tracking-[-0.02em] leading-none">
              Savings Goals
            </h1>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={handleOpenNewModal}
            className="h-[36px] px-4 rounded-full text-white text-[12px] font-bold inline-flex items-center justify-center whitespace-nowrap shadow-[0_4px_14px_rgba(245,62,95,0.28)] gap-1"
            style={{ backgroundColor: accentColor }}
          >
            <span>New Goal</span>
            <Plus size={12} strokeWidth={2.8} className="shrink-0" />
          </motion.button>
        </div>

        {/* GOALS LIST */}
        {goals.length === 0 ? (
          <div className="bg-[#171717] border border-[#232323] rounded-[30px] py-10 px-5 text-center">
            <div
              className="w-[46px] h-[46px] rounded-[14px] bg-[#2C161A] flex items-center justify-center mx-auto mb-3"
              style={{ color: accentColor }}
            >
              <SavingsGoalIcon size={22} />
            </div>
            <p className="text-[13.5px] font-bold text-white">
              No savings goals yet
            </p>
            <p className="mt-1 text-[12px] text-[#8E8E8E]">
              Tap New Goal to start tracking your milestone.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {goals.map((goal, idx) => {
              const pct =
                goal.targetAmount > 0
                  ? Math.min(
                      100,
                      Math.round((goal.savedAmount / goal.targetAmount) * 100)
                    )
                  : 0;
              const barWidth =
                goal.targetAmount > 0
                  ? Math.min(100, (goal.savedAmount / goal.targetAmount) * 100)
                  : 0;
              const remaining = Math.max(
                0,
                goal.targetAmount - goal.savedAmount
              );

              const activeContribution = goal.contributionAmount || 500;
              const isCustomSelected =
                customModalGoal?.id === goal.id ||
                (!QUICK_ADD_PRESETS.includes(
                  activeContribution as (typeof QUICK_ADD_PRESETS)[number]
                ) &&
                  activeContribution > 0);

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.04 + Math.min(idx, 8) * 0.052,
                    duration: 0.42,
                    ease: [0.215, 0.61, 0.355, 1],
                  }}
                  className="bg-[#171717] border border-[#232323] rounded-[26px] p-4 will-change-[transform,opacity]"
                >
                  {/* Top Row: Icon + Title & Deadline + Delete Button */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-[38px] h-[38px] rounded-[13px] bg-[#2C161A] border border-[#F53E5F]/20 flex items-center justify-center shrink-0"
                        style={{ color: accentColor }}
                      >
                        <SavingsGoalIcon size={19} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[14.5px] font-bold text-white leading-tight truncate">
                          {goal.title}
                        </h3>
                        <p className="mt-0.5 text-[11px] font-mono-num text-[#8E8E8E] leading-none truncate">
                          Target: {formatIsoDateDisplay(goal.deadline || '2027-06-30')}
                        </p>
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        triggerHaptic('heavy');
                        setDeletingGoal(goal);
                      }}
                      aria-label={`Delete ${goal.title}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-[#F53E5F] hover:bg-white/[0.04] transition-colors shrink-0"
                    >
                      <Trash2 size={18.5} strokeWidth={2.1} />
                    </motion.button>
                  </div>

                  {/* Saved Amount, Target Amount & Percentage Row */}
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap">
                      <span className="text-[22px] font-extrabold font-mono-num text-white leading-none tracking-tight">
                        <AnimatedCurrency
                          value={goal.savedAmount}
                          symbol={currencySymbol}
                        />
                      </span>
                      <span className="text-[12px] font-mono-num text-[#8E8E8E]">
                        /{' '}
                        <AnimatedCurrency
                          value={goal.targetAmount}
                          symbol={currencySymbol}
                        />
                      </span>
                    </div>

                    <span
                      className="text-[13px] font-extrabold font-mono-num tabular-nums shrink-0"
                      style={{ color: accentColor }}
                    >
                      {pct}%
                    </span>
                  </div>

                  {/* Smooth Progress Bar */}
                  <div className="mt-2.5 w-full h-[7px] rounded-full bg-[#2A2A2D] overflow-hidden">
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

                  {/* Remaining Amount Placement */}
                  <div className="mt-2 flex items-center justify-between text-[11.5px] font-mono-num text-[#9A9A9E]">
                    <span>
                      Remaining:{' '}
                      <AnimatedCurrency
                        value={remaining}
                        symbol={currencySymbol}
                      />
                    </span>
                    <span className="text-[11px] text-[#78787E]">
                      {remaining === 0 ? 'Goal Reached' : `${100 - pct}% left`}
                    </span>
                  </div>

                  {/* Redesigned Quick-Add Buttons Row (+৳100, +৳500, +৳1000, Custom) */}
                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    {QUICK_ADD_PRESETS.map((preset) => {
                      const isSelected =
                        !isCustomSelected && activeContribution === preset;
                      return (
                        <motion.button
                          key={preset}
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => handleQuickAddPreset(goal, preset)}
                          className="relative h-[32px] rounded-full text-[11px] font-bold font-mono-num flex items-center justify-center select-none overflow-hidden transition-colors"
                          style={{
                            backgroundColor: isSelected
                              ? 'transparent'
                              : '#121214',
                            border: isSelected
                              ? `1px solid ${accentColor}`
                              : '1px solid #242428',
                            color: isSelected ? '#FFFFFF' : '#A6A6AE',
                          }}
                        >
                          {isSelected && (
                            <motion.div
                              layoutId={`savings-goal-pill-${goal.id}`}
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
                      onClick={() => handleOpenCustomModal(goal)}
                      className="relative h-[32px] rounded-full text-[11px] font-bold font-mono-num flex items-center justify-center select-none overflow-hidden transition-colors"
                      style={{
                        backgroundColor: isCustomSelected
                          ? 'transparent'
                          : '#121214',
                        border: isCustomSelected
                          ? `1px solid ${accentColor}`
                          : '1px solid #242428',
                        color: isCustomSelected ? '#FFFFFF' : '#A6A6AE',
                      }}
                    >
                      {isCustomSelected && (
                        <motion.div
                          layoutId={`savings-goal-pill-${goal.id}`}
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-full"
                          style={{ backgroundColor: accentColor }}
                        />
                      )}
                      <span className="relative z-10 truncate px-1.5">
                        Custom
                      </span>
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* CUSTOM CONTRIBUTION AMOUNT MODAL (Portaled to document.body) */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {customModalGoal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setCustomModalGoal(null)}
                  className="fixed inset-0 z-[120] flex items-center justify-center bg-black/78 backdrop-blur-sm p-4 overflow-hidden"
                >
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0, y: 16 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.94, opacity: 0, y: 12 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[360px] bg-[#171717] border border-[#262626] rounded-[28px] p-5 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.88)] will-change-[transform,opacity]"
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
                        onClick={() => {
                          triggerHaptic('medium');
                          setCustomModalGoal(null);
                        }}
                        aria-label="Close"
                        className="w-8 h-8 rounded-full bg-[#222225] flex items-center justify-center text-[#A6A6A6] hover:text-white transition-colors"
                      >
                        <X size={15} strokeWidth={2.2} />
                      </button>
                    </div>

                    <form onSubmit={handleConfirmCustomAdd} className="space-y-4">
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

        {/* NEW GOAL+ MODAL (Portaled to document.body) */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {isNewGoalModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setIsNewGoalModalOpen(false)}
                  className="fixed inset-0 z-[110] flex items-center justify-center bg-black/78 backdrop-blur-sm p-4 overflow-hidden"
                >
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0, y: 16 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.94, opacity: 0, y: 12 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[380px] min-[600px]:max-w-[450px] max-h-[85dvh] bg-[#171717] border border-[#262626] rounded-[30px] p-5 overflow-y-auto overflow-x-hidden no-scrollbar shadow-[0_24px_60px_rgba(0,0,0,0.85)] will-change-[transform,opacity]"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-[17.5px] font-extrabold text-white tracking-[-0.02em]">
                        New Goal
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('medium');
                          setIsNewGoalModalOpen(false);
                        }}
                        aria-label="Close"
                        className="w-8 h-8 rounded-full bg-[#222225] flex items-center justify-center text-[#A6A6A6] hover:text-white transition-colors"
                      >
                        <X size={15} strokeWidth={2.2} />
                      </button>
                    </div>

                    <form onSubmit={handleCreateGoal} className="space-y-3">
                      <input
                        type="text"
                        required
                        placeholder="Goal Title"
                        value={goalTitle}
                        onChange={(e) => setGoalTitle(e.target.value)}
                        className="w-full h-[46px] bg-[#111113] border border-[#1E1E22] rounded-[16px] px-4 text-[13.5px] text-white placeholder-[#78787E] focus:outline-none focus:border-[#34343A]"
                      />

                      <input
                        type="number"
                        step="any"
                        min="1"
                        required
                        placeholder={`Target Amount (${currencySymbol || '৳'})`}
                        value={targetAmount}
                        onChange={(e) => setTargetAmount(e.target.value)}
                        className="w-full h-[46px] bg-[#111113] border border-[#1E1E22] rounded-[16px] px-4 text-[13.5px] font-mono-num text-white placeholder-[#78787E] focus:outline-none focus:border-[#34343A]"
                      />

                      {/* Quick-Add Default Amount Field + Presets */}
                      <div className="space-y-2">
                        <input
                          type="number"
                          step="any"
                          min="1"
                          placeholder={`Quick-Add Step (${currencySymbol || '৳'})`}
                          value={contributionInput}
                          onChange={(e) => setContributionInput(e.target.value)}
                          className="w-full h-[44px] bg-[#111113] border border-[#1E1E22] rounded-[16px] px-4 text-[13px] font-mono-num text-white placeholder-[#78787E] focus:outline-none focus:border-[#34343A]"
                        />
                        <div className="grid grid-cols-4 gap-1.5">
                          {QUICK_ADD_PRESETS.map((amt) => {
                            const active = parseFloat(contributionInput) === amt;
                            return (
                              <button
                                key={amt}
                                type="button"
                                onClick={() =>
                                  setContributionInput(String(amt))
                                }
                                className="h-[30px] rounded-full text-[11px] font-bold font-mono-num transition-colors"
                                style={{
                                  backgroundColor: active
                                    ? accentColor
                                    : '#111113',
                                  color: active ? '#FFFFFF' : '#8E8E8E',
                                  border: active
                                    ? '1px solid transparent'
                                    : '1px solid #222225',
                                }}
                              >
                                +{currencySymbol || '৳'}
                                {amt}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => setContributionInput('')}
                            className="h-[30px] rounded-full text-[11px] font-bold font-mono-num transition-colors"
                            style={{
                              backgroundColor:
                                !contributionInput ||
                                !QUICK_ADD_PRESETS.includes(
                                  parseFloat(
                                    contributionInput
                                  ) as (typeof QUICK_ADD_PRESETS)[number]
                                )
                                  ? accentColor
                                  : '#111113',
                              color:
                                !contributionInput ||
                                !QUICK_ADD_PRESETS.includes(
                                  parseFloat(
                                    contributionInput
                                  ) as (typeof QUICK_ADD_PRESETS)[number]
                                )
                                  ? '#FFFFFF'
                                  : '#8E8E8E',
                              border:
                                !contributionInput ||
                                !QUICK_ADD_PRESETS.includes(
                                  parseFloat(
                                    contributionInput
                                  ) as (typeof QUICK_ADD_PRESETS)[number]
                                )
                                  ? '1px solid transparent'
                                  : '1px solid #222225',
                            }}
                          >
                            Custom
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsCalendarOpen(true)}
                        className="w-full h-[46px] bg-[#111113] border border-[#1E1E22] hover:border-[#2C2C32] rounded-[16px] px-4 flex items-center justify-between text-left transition-colors"
                      >
                        <div>
                          <span className="text-[10.5px] font-semibold text-[#78787E] block leading-none">
                            Target Deadline
                          </span>
                          <span className="text-[13px] font-bold font-mono-num text-white mt-1 block leading-none">
                            {formatIsoDateDisplay(deadline)} ({deadline})
                          </span>
                        </div>
                        <Calendar size={15} className="text-[#78787E] shrink-0" />
                      </button>

                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.98 }}
                        className="mt-2 w-full h-[46px] rounded-full text-white text-[13.5px] font-bold flex items-center justify-center shadow-[0_6px_20px_rgba(245,62,95,0.28)]"
                        style={{ backgroundColor: accentColor }}
                      >
                        Create Goal
                      </motion.button>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}

        <PocketfyCalendarModal
          isOpen={isCalendarOpen}
          selectedDate={deadline}
          accentColor={accentColor}
          title="Target Deadline"
          onSelectDate={(iso) => setDeadline(iso)}
          onClose={() => setIsCalendarOpen(false)}
        />

        {/* REUSABLE DELETE CONFIRMATION MODAL */}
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
      </div>
    );
  }
);
