import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Download } from 'lucide-react';
import { APP_VERSION } from '../version';
import { openExternal, UpdateInfo } from '../utils/updates';
import { triggerHaptic } from './PocketfyCalendarModal';

interface Props {
  info: UpdateInfo | null;
  accentColor: string;
  onClose: () => void;
}

export const UpdateModal: React.FC<Props> = ({ info, accentColor, onClose }) => {
  useEffect(() => {
    if (!info) return;
    const onBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('pocketfy:back', onBack);
    return () => window.removeEventListener('pocketfy:back', onBack);
  }, [info, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {info && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[300] bg-black/70 flex items-center justify-center px-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] bg-[#101010] border border-[#242424] rounded-[28px] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.7)]"
          >
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-[46px] h-[46px] rounded-[15px] flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${accentColor}22` }}
              >
                <Download size={21} strokeWidth={2.2} style={{ color: accentColor }} />
              </div>
              <div className="min-w-0">
                <h3 className="text-[16px] font-extrabold text-white tracking-[-0.01em] leading-tight">
                  Update available
                </h3>
                <p className="text-[12px] font-mono-num text-[#8E8E93] mt-0.5">
                  {APP_VERSION} to {info.version}
                </p>
              </div>
            </div>

            {info.notes && (
              <div className="bg-[#171717] border border-[#232323] rounded-[18px] px-4 py-3 mb-4 max-h-[190px] overflow-y-auto">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#737373] mb-2">
                  What is new
                </p>
                <ul className="space-y-1.5">
                  {info.notes.split('\n').map((line, i) => (
                    <li key={i} className="flex gap-2 text-[13px] text-[#D4D4D8] leading-snug">
                      <span
                        className="mt-[7px] w-[5px] h-[5px] rounded-full shrink-0"
                        style={{ backgroundColor: accentColor }}
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  triggerHaptic('light');
                  onClose();
                }}
                className="flex-1 h-[48px] rounded-full bg-[#1B1B1B] border border-[#2A2A2A] text-[14px] font-bold text-white"
              >
                Later
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  triggerHaptic('success');
                  void openExternal(info.url);
                  onClose();
                }}
                className="flex-[1.4] h-[48px] rounded-full text-[14px] font-extrabold text-white keep-white"
                style={{ backgroundColor: accentColor }}
              >
                Download Update
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
