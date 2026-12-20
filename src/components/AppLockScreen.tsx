import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eraser, Lock, ShieldCheck } from './PocketfyIcons';
import { UserSettings } from '../types';
import { authenticateWithNativeBiometric } from '../utils/biometricAuth';
import { triggerHaptic } from './PocketfyCalendarModal';

interface AppLockScreenProps {
  settings: UserSettings;
  onUnlock: () => void;
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({
  settings,
  onUnlock,
}) => {
  const accentColor = settings.accentColor || '#F53E5F';
  const method = settings.appLockMethod || (settings.pinLock ? 'pin' : 'fingerprint');
  const savedPin = (settings.pinCode || '').slice(0, 4);
  const targetPinLength = 4;

  const [pinEntry, setPinEntry] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [isPromptingBiometric, setIsPromptingBiometric] = useState(false);
  const isPromptingRef = useRef(false);
  const onUnlockRef = useRef(onUnlock);
  onUnlockRef.current = onUnlock;

  const handleBiometricAuth = useCallback(async () => {
    if (isPromptingRef.current) return;
    isPromptingRef.current = true;
    setIsPromptingBiometric(true);
    setErrorMsg(null);
    const res = await authenticateWithNativeBiometric(
      settings.biometricCredentialId
    );
    isPromptingRef.current = false;
    setIsPromptingBiometric(false);
    if (res.success) {
      triggerHaptic('success');
      onUnlockRef.current();
    } else if (res.errorType !== 'cancelled') {
      triggerHaptic('warning');
      setErrorMsg(res.message || 'Biometric authentication is not available.');
    }
  }, [settings.biometricCredentialId]);

  // Lock screen ashle fingerprint prompt ekbar-i nije khulbe
  const autoPrompt = useRef(handleBiometricAuth);
  autoPrompt.current = handleBiometricAuth;
  useEffect(() => {
    if (method !== 'fingerprint') return;
    let timer: number | undefined;
    const run = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', run);
      timer = window.setTimeout(() => void autoPrompt.current(), 180);
    };
    document.addEventListener('visibilitychange', run);
    run();
    return () => {
      document.removeEventListener('visibilitychange', run);
      window.clearTimeout(timer);
    };
  }, [method]);

  const handleDigitPress = (digit: string) => {
    if (pinEntry.length >= targetPinLength) return;
    triggerHaptic('light');
    setErrorMsg(null);
    const nextPin = pinEntry + digit;
    setPinEntry(nextPin);

    if (nextPin.length === targetPinLength) {
      if (nextPin === savedPin) {
        triggerHaptic('success');
        window.setTimeout(() => {
          onUnlock();
        }, 110);
      } else {
        triggerHaptic('warning');
        setShakeKey((k) => k + 1);
        setErrorMsg('Incorrect PIN. Please try again.');
        window.setTimeout(() => {
          setPinEntry('');
        }, 280);
      }
    }
  };

  const handleBackspace = () => {
    if (!pinEntry.length) return;
    triggerHaptic('light');
    setErrorMsg(null);
    setPinEntry((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (method !== 'pin') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleDigitPress(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (method === 'fingerprint') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-[200] bg-[#090909] text-white flex flex-col items-center justify-center px-8 select-none"
      >
        <Lock size={64} style={{ color: accentColor }} strokeWidth={2.2} />
        <h1 className="mt-7 text-[22px] font-semibold text-white">Pocketfy Locked</h1>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={isPromptingBiometric}
          onClick={handleBiometricAuth}
          className="mt-6 w-full max-w-[320px] h-[48px] rounded-full border border-[#27272A] text-[14px] font-bold"
          style={{ color: accentColor }}
        >
          Unlock
        </motion.button>
        <p className="mt-4 h-10 text-center text-[11.5px] font-semibold text-[#FF8A9E]">
          {errorMsg}
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[200] bg-[#090909] text-white flex flex-col items-center justify-between px-6 py-8 select-none overflow-y-auto no-scrollbar"
    >
      {/* Top Branding */}
      <div className="w-full max-w-[360px] pt-2 flex flex-col items-center text-center">
        <div
          className="w-14 h-14 rounded-[20px] border flex items-center justify-center mb-3.5 shadow-lg"
          style={{
            backgroundColor: `${accentColor}1A`,
            borderColor: `${accentColor}45`,
          }}
        >
          <Lock size={24} style={{ color: accentColor }} strokeWidth={2.2} />
        </div>
        <h1 className="text-[20px] font-extrabold text-white tracking-[-0.02em]">
          <span className="pocketfy-brand-logo">
            Pocket<span style={{ color: '#F53E5F' }}>fy</span>
          </span>{' '}
          Locked
        </h1>
        <p className="text-[12.5px] text-[#8E8E93] font-medium mt-1">
          Enter your {targetPinLength}-digit security PIN to continue
        </p>
      </div>

      {/* Center Authentication Area */}
      {method === 'pin' ? (
        <div className="w-full max-w-[320px] flex flex-col items-center my-auto py-4">
          {/* PIN Dots */}
          <motion.div
            key={shakeKey}
            animate={
              shakeKey > 0
                ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.32 }}
            className="flex items-center justify-center gap-3.5 mb-4"
          >
            {Array.from({ length: targetPinLength }).map((_, idx) => {
              const filled = idx < pinEntry.length;
              return (
                <motion.div
                  key={idx}
                  animate={{
                    scale: filled ? 1.12 : 1,
                    backgroundColor: filled ? accentColor : 'rgba(255,255,255,0.12)',
                    borderColor: filled ? accentColor : 'rgba(255,255,255,0.22)',
                  }}
                  transition={{ duration: 0.15 }}
                  className="w-3.5 h-3.5 rounded-full border"
                  style={{
                    boxShadow: filled ? `0 0 12px ${accentColor}66` : 'none',
                  }}
                />
              );
            })}
          </motion.div>

          {/* Error message */}
          <div className="h-6 flex items-center justify-center mb-3">
            <AnimatePresence mode="wait">
              {errorMsg && (
                <motion.p
                  key={errorMsg}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="text-[12px] font-bold text-[#F53E5F]"
                >
                  {errorMsg}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Numeric Keypad */}
          <div className="w-full grid grid-cols-3 gap-3">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <motion.button
                key={digit}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => handleDigitPress(digit)}
                className="h-[60px] rounded-[22px] bg-[#171717] border border-[#242424] active:bg-[#222222] flex items-center justify-center text-[21px] font-extrabold font-mono-num text-white transition-colors"
              >
                {digit}
              </motion.button>
            ))}

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                triggerHaptic('light');
                setPinEntry('');
                setErrorMsg(null);
              }}
              className="h-[60px] rounded-[22px] bg-[#121212] border border-[#1E1E1E] flex items-center justify-center text-[11.5px] font-extrabold text-[#8E8E93] hover:text-white transition-colors"
            >
              CLEAR
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => handleDigitPress('0')}
              className="h-[60px] rounded-[22px] bg-[#171717] border border-[#242424] active:bg-[#222222] flex items-center justify-center text-[21px] font-extrabold font-mono-num text-white transition-colors"
            >
              0
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={handleBackspace}
              aria-label="Backspace"
              className="h-[60px] rounded-[22px] bg-[#121212] border border-[#1E1E1E] flex items-center justify-center text-[#A0A0A6] hover:text-white transition-colors"
            >
              <Eraser size={19} strokeWidth={2.1} />
            </motion.button>
          </div>
        </div>
      ) : null}

      {/* Footer note */}
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6E6E73]">
        <ShieldCheck size={13.5} style={{ color: accentColor }} />
        <span>Protected by Pocketfy Security</span>
      </div>
    </motion.div>
  );
};
