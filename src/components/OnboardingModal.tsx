import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Coins,
  Globe,
  PocketfyLogoIcon,
  Sparkles,
} from './PocketfyIcons';
import { triggerHaptic } from './PocketfyCalendarModal';
import { applyDomLocalization } from '../utils/i18n';

export interface OnboardingResult {
  userName: string;
  language: string;
  currencySymbol: string;
  currencyCode: string;
}

interface OnboardingModalProps {
  isOpen: boolean;
  accentColor?: string;
  onComplete: (result: OnboardingResult) => void;
}

const ONBOARDING_LANGUAGES = [
  'English',
  'বাংলা',
  'हिन्दी',
  'اردو',
  'العربية',
  'Español',
  'Français',
  'Deutsch',
  'Italiano',
  'Português',
] as const;

export const ONBOARDING_CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)' },
  { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka (BDT)' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY)' },
  { code: 'PKR', symbol: '₨', label: 'Pakistani Rupee (PKR)' },
  { code: 'AED', symbol: 'د.إ', label: 'UAE Dirham (AED)' },
  { code: 'SAR', symbol: '﷼', label: 'Saudi Riyal (SAR)' },
  { code: 'MYR', symbol: 'RM', label: 'Malaysian Ringgit (MYR)' },
  { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar (SGD)' },
] as const;

const STEP_TRANSITION = {
  duration: 0.28,
  ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
};

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  accentColor = '#F53E5F',
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('English');
  const [selectedCurrency, setSelectedCurrency] = useState<{
    code: string;
    symbol: string;
    label: string;
  }>(ONBOARDING_CURRENCIES[0]); // Default: US Dollar (USD) first

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    applyDomLocalization(selectedLanguage);
    const frameId = window.requestAnimationFrame(() => {
      applyDomLocalization(selectedLanguage);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [isOpen, selectedLanguage, step]);

  if (!isOpen || typeof document === 'undefined') return null;

  const trimmedName = name.trim();
  const canProceedFromStep1 = trimmedName.length > 0;

  const handleNext = () => {
    if (step === 1) {
      if (!canProceedFromStep1) return;
      triggerHaptic('light');
      setStep(2);
      return;
    }
    if (step === 2) {
      triggerHaptic('light');
      setStep(3);
      return;
    }
    if (step === 3) {
      triggerHaptic('light');
      setStep(4);
    }
  };

  const handleBack = () => {
    triggerHaptic('light');
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
    else if (step === 4) setStep(3);
  };

  const handleFinish = () => {
    if (!canProceedFromStep1) return;
    triggerHaptic('medium');
    onComplete({
      userName: trimmedName,
      language: selectedLanguage,
      currencySymbol: selectedCurrency.symbol,
      currencyCode: selectedCurrency.code,
    });
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="pocketfy-onboarding-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[160] bg-[#090909]/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 12, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[384px] bg-[#171717] border border-[#262626] rounded-[34px] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden"
          >
            {/* TOP BRAND HEADER WITH OFFICIAL POCKETFY LOGO ICON */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <PocketfyLogoIcon
                  size={17}
                  color="#ef4056"
                  className="shrink-0"
                />
                <h1
                  data-no-i18n="true"
                  className="pocketfy-brand-logo text-[22px] font-extrabold tracking-[-0.03em] leading-none text-white"
                >
                  Pocket<span style={{ color: '#F53E5F' }}>fy</span>
                </h1>
              </div>
              <p className="text-[12.5px] font-mono-num text-[#8E8E93] font-medium leading-none shrink-0">
                Step {step} / 4
              </p>
            </div>

            {/* 4-STEP PROGRESS INDICATOR BAR */}
            <div className="grid grid-cols-4 gap-2.5 mt-5 mb-6">
              {[1, 2, 3, 4].map((idx) => {
                const isFilled = idx <= step;
                return (
                  <div
                    key={idx}
                    className="h-[6px] rounded-full transition-colors duration-300"
                    style={{
                      backgroundColor: isFilled ? accentColor : '#2C2C30',
                    }}
                  />
                );
              })}
            </div>

            {/* STEP CONTENT */}
            <AnimatePresence mode="wait" initial={false}>
              {step === 1 && (
                <motion.div
                  key="onboarding-step-1"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={STEP_TRANSITION}
                >
                  <h2 className="text-[23px] font-extrabold text-white tracking-[-0.02em] leading-tight">
                    Welcome to Pocketfy
                  </h2>
                  <p className="text-[13.5px] text-[#8E8E93] font-medium mt-1.5">
                    What should we call you?
                  </p>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleNext();
                    }}
                    className="mt-6"
                  >
                    <label
                      htmlFor="pocketfy-onboarding-name"
                      className="block text-[13px] font-semibold text-[#A0A0A6] mb-2.5"
                    >
                      Enter your name
                    </label>
                    <input
                      id="pocketfy-onboarding-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      autoComplete="off"
                      className="w-full h-[56px] bg-[#1E1E1E] border border-[#2E2E32] focus:border-[#424248] rounded-[20px] px-4 text-[16.5px] font-extrabold text-white placeholder-[#7A7A80] focus:outline-none transition-colors"
                    />

                    <motion.button
                      type="submit"
                      disabled={!canProceedFromStep1}
                      whileTap={canProceedFromStep1 ? { scale: 0.985 } : undefined}
                      className={`mt-7 w-full h-[54px] rounded-[20px] font-extrabold text-[15px] flex items-center justify-center gap-2 transition-all keep-white ${
                        canProceedFromStep1
                          ? 'text-white shadow-[0_8px_24px_rgba(245,62,95,0.3)] cursor-pointer'
                          : 'text-white/45 cursor-not-allowed'
                      }`}
                      style={{
                        backgroundColor: canProceedFromStep1
                          ? accentColor
                          : 'rgba(245, 62, 95, 0.35)',
                      }}
                    >
                      <span>Next</span>
                      <span aria-hidden="true" className="text-[16px] leading-none">
                        &rarr;
                      </span>
                    </motion.button>
                  </form>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="onboarding-step-2"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={STEP_TRANSITION}
                >
                  <div className="flex items-center gap-2.5 mb-4">
                    <Globe
                      size={20}
                      strokeWidth={2.1}
                      style={{ color: accentColor }}
                    />
                    <h2 className="text-[21px] font-extrabold text-white tracking-[-0.02em] leading-tight">
                      Choose Language
                    </h2>
                  </div>

                  {/* 2-Column Language Grid */}
                  <div className="grid grid-cols-2 gap-2.5 max-h-[292px] overflow-y-auto pr-0.5">
                    {ONBOARDING_LANGUAGES.map((lang) => {
                      const isSelected = selectedLanguage === lang;
                      return (
                        <motion.button
                          key={lang}
                          type="button"
                          data-no-i18n="true"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => {
                            triggerHaptic('light');
                            setSelectedLanguage(lang);
                          }}
                          className={`h-[48px] px-4 rounded-[18px] flex items-center justify-between text-[13.5px] font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'text-white keep-white shadow-[0_4px_14px_rgba(245,62,95,0.24)]'
                              : 'bg-[#1E1E1E] border border-[#2A2A2E] text-[#A6A6AC] hover:text-white hover:border-[#36363C]'
                          }`}
                          style={
                            isSelected
                              ? {
                                  backgroundColor: accentColor,
                                  border: `1px solid ${accentColor}`,
                                }
                              : undefined
                          }
                        >
                          <span className="truncate">{lang}</span>
                          {isSelected && (
                            <Check
                              size={15}
                              strokeWidth={2.5}
                              className="text-white shrink-0 ml-1.5"
                            />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Back & Next Buttons */}
                  <div className="mt-6 flex items-center gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleBack}
                      className="h-[54px] px-6 rounded-[20px] bg-[#1E1E1E] border border-[#2A2A2E] text-white font-extrabold text-[14.5px] hover:bg-[#252528] transition-colors shrink-0 cursor-pointer"
                    >
                      Back
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={handleNext}
                      className="flex-1 h-[54px] rounded-[20px] text-white font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(245,62,95,0.3)] transition-opacity hover:opacity-95 keep-white cursor-pointer"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span>Next</span>
                      <span aria-hidden="true" className="text-[16px] leading-none">
                        &rarr;
                      </span>
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="onboarding-step-3"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={STEP_TRANSITION}
                >
                  <div className="flex items-center gap-2.5 mb-4">
                    <Coins
                      size={20}
                      strokeWidth={2.1}
                      style={{ color: accentColor }}
                    />
                    <h2 className="text-[21px] font-extrabold text-white tracking-[-0.02em] leading-tight">
                      Choose Currency
                    </h2>
                  </div>

                  {/* Scrollable Currency List (USD first, BDT second, then remaining) */}
                  <div className="space-y-2.5 max-h-[292px] overflow-y-auto pr-1">
                    {ONBOARDING_CURRENCIES.map((cur) => {
                      const isSelected =
                        selectedCurrency.code === cur.code &&
                        selectedCurrency.symbol === cur.symbol;
                      return (
                        <motion.button
                          key={cur.code}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => {
                            triggerHaptic('light');
                            setSelectedCurrency(cur);
                          }}
                          className={`w-full h-[50px] px-4 rounded-[18px] flex items-center justify-between transition-all cursor-pointer ${
                            isSelected
                              ? 'text-white keep-white shadow-[0_4px_14px_rgba(245,62,95,0.24)]'
                              : 'bg-[#1E1E1E] border border-[#2A2A2E] text-[#A6A6AC] hover:text-white hover:border-[#36363C]'
                          }`}
                          style={
                            isSelected
                              ? {
                                  backgroundColor: accentColor,
                                  border: `1px solid ${accentColor}`,
                                }
                              : undefined
                          }
                        >
                          <span className="inline-flex items-center gap-3.5 min-w-0">
                            <span
                              className={`w-6 text-left text-[16px] font-extrabold shrink-0 ${
                                isSelected ? 'text-white' : 'text-[#A6A6AC]'
                              }`}
                            >
                              {cur.symbol}
                            </span>
                            <span className="text-[13.5px] font-bold truncate">
                              {cur.label}
                            </span>
                          </span>
                          {isSelected && (
                            <Check
                              size={16}
                              strokeWidth={2.5}
                              className="text-white shrink-0 ml-2"
                            />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Back & Next Buttons */}
                  <div className="mt-6 flex items-center gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleBack}
                      className="h-[54px] px-6 rounded-[20px] bg-[#1E1E1E] border border-[#2A2A2E] text-white font-extrabold text-[14.5px] hover:bg-[#252528] transition-colors shrink-0 cursor-pointer"
                    >
                      Back
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={handleNext}
                      className="flex-1 h-[54px] rounded-[20px] text-white font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(245,62,95,0.3)] transition-opacity hover:opacity-95 keep-white cursor-pointer"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span>Next</span>
                      <span aria-hidden="true" className="text-[16px] leading-none">
                        &rarr;
                      </span>
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {step === 4 && (
                <motion.div
                  key="onboarding-step-4"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={STEP_TRANSITION}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-[48px] h-[48px] rounded-[18px] flex items-center justify-center text-white shrink-0 keep-white shadow-[0_6px_18px_rgba(245,62,95,0.28)]"
                      style={{ backgroundColor: accentColor }}
                    >
                      <Sparkles size={22} strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[22px] font-extrabold text-white tracking-[-0.02em] leading-tight">
                        You&apos;re All Set
                      </h2>
                      <p className="text-[13px] text-[#8E8E93] font-medium mt-1 leading-snug">
                        Start tracking your finances with clarity.
                      </p>
                    </div>
                  </div>

                  {/* Summary Card */}
                  <div className="mt-5 bg-[#1E1E1E] border border-[#2A2A2E] rounded-[22px] px-5 py-1.5 divide-y divide-[#2A2A2E]">
                    <div className="py-3.5 flex items-center justify-between gap-3">
                      <span className="text-[13.5px] font-medium text-[#8E8E93]">
                        Name
                      </span>
                      <span
                        data-no-i18n="true"
                        className="text-[14.5px] font-extrabold text-white truncate"
                      >
                        {trimmedName}
                      </span>
                    </div>

                    <div className="py-3.5 flex items-center justify-between gap-3">
                      <span className="text-[13.5px] font-medium text-[#8E8E93]">
                        Language
                      </span>
                      <span
                        data-no-i18n="true"
                        className="text-[14.5px] font-extrabold text-white truncate"
                      >
                        {selectedLanguage}
                      </span>
                    </div>

                    <div className="py-3.5 flex items-center justify-between gap-3">
                      <span className="text-[13.5px] font-medium text-[#8E8E93]">
                        Currency
                      </span>
                      <span
                        data-no-i18n="true"
                        className="text-[14.5px] font-extrabold text-white font-mono-num"
                      >
                        {selectedCurrency.symbol} ({selectedCurrency.code})
                      </span>
                    </div>
                  </div>

                  {/* Back & Continue Buttons */}
                  <div className="mt-6 flex items-center gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleBack}
                      className="h-[54px] px-6 rounded-[20px] bg-[#1E1E1E] border border-[#2A2A2E] text-white font-extrabold text-[14.5px] hover:bg-[#252528] transition-colors shrink-0 cursor-pointer"
                    >
                      Back
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={handleFinish}
                      className="flex-1 h-[54px] rounded-[20px] text-white font-extrabold text-[15px] flex items-center justify-center shadow-[0_8px_24px_rgba(245,62,95,0.3)] transition-opacity hover:opacity-95 keep-white cursor-pointer"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span>Continue</span>
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
