import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Trash2 } from './PocketfyIcons';
import { triggerHaptic } from './PocketfyCalendarModal';

export interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  accentColor?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  message = 'Are you sure you want to permanently delete this item? This action cannot be undone.',
  confirmLabel = 'Delete',
  accentColor = '#F53E5F',
  onCancel,
  onConfirm,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          onClick={onCancel}
          className="fixed inset-0 z-[160] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-hidden"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[352px] bg-[#171717] border border-[#262626] rounded-[28px] p-5 text-center shadow-[0_24px_64px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            <div
              className="w-12 h-12 rounded-[16px] bg-[#2C161A] border border-[#F53E5F]/20 flex items-center justify-center mx-auto"
              style={{ color: accentColor }}
            >
              <Trash2 size={21} strokeWidth={2.1} />
            </div>

            <h3 className="mt-3.5 text-[17px] font-extrabold text-white tracking-[-0.02em]">
              {title}
            </h3>

            <p className="mt-1.5 text-[12.5px] text-[#A6A6A6] leading-relaxed">
              {message}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onCancel}
                className="h-[42px] rounded-full bg-[#121212] border border-[#262626] hover:bg-[#1B1B1E] text-white font-bold text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  triggerHaptic('warning');
                  onConfirm();
                  onCancel();
                }}
                className="h-[42px] rounded-full text-white font-bold text-[13px] shadow-[0_6px_18px_rgba(245,62,95,0.28)] transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                {confirmLabel}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export interface ConfirmResetModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  accentColor?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmResetModal: React.FC<ConfirmResetModalProps> = ({
  isOpen,
  title = 'Are you sure you want to reset?',
  message = 'All active filters and selections on this screen will be restored to their default state.',
  accentColor = '#F53E5F',
  onCancel,
  onConfirm,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          onClick={onCancel}
          className="fixed inset-0 z-[170] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-hidden"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[352px] bg-[#171717] border border-[#262626] rounded-[28px] p-5 text-center shadow-[0_24px_64px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            <div
              className="w-12 h-12 rounded-[16px] bg-[#2C161A] border border-[#F53E5F]/20 flex items-center justify-center mx-auto"
              style={{ color: accentColor }}
            >
              <RotateCcw size={20} strokeWidth={2.2} />
            </div>

            <h3 className="mt-3.5 text-[17px] font-extrabold text-white tracking-[-0.02em]">
              {title}
            </h3>

            {message && (
              <p className="mt-1.5 text-[12.5px] text-[#A6A6A6] leading-relaxed">
                {message}
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onCancel}
                className="h-[42px] rounded-full bg-[#121212] border border-[#262626] hover:bg-[#1B1B1E] text-white font-bold text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  onConfirm();
                  onCancel();
                }}
                className="h-[42px] rounded-full text-white font-bold text-[13px] shadow-[0_6px_18px_rgba(245,62,95,0.28)] transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                Reset
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

