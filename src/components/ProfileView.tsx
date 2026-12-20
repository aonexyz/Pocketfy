import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Coins,
  Cpu,
  Crown,
  Discord,
  Download,
  Eraser,
  ExternalLink,
  FileText,
  Fingerprint,
  Github,
  Globe,
  HardDrive,
  Hash,
  Info,
  InfoCircle,
  Lock,
  Moon,
  Package,
  Palette,
  Pencil,
  PocketfyLogoIcon,
  RefreshCw,
  Rocket,
  Scale,
  Send,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Tag,
  Terminal,
  Trash2,
  Upload,
  User,
  Vibrate,
  X,
  XSocial,
} from './PocketfyIcons';
import { UserSettings } from '../types';
import {
  formatIsoDateDisplay,
  formatTimeDisplay,
  getDeviceTodayIso,
  setGlobalAppPreferences,
  triggerHaptic,
} from './PocketfyCalendarModal';
import {
  authenticateWithNativeBiometric,
  checkNativeBiometricAvailability,
  enrollNativeBiometric,
} from '../utils/biometricAuth';
import { PortalDropdownMenu } from './PocketfyDropdown';
import { SmoothCollapse } from './SmoothCollapse';
import { Capacitor } from '@capacitor/core';
import { APP_VERSION } from '../version';
import { checkForUpdate, SHOW_UPDATE_EVENT } from '../utils/updates';
import { PocketfyFiles, shareMode } from '../native';

interface ProfileViewProps {
  settings: UserSettings;
  onOpenEditProfile: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  onUpdateSettings?: (partial: Partial<UserSettings>) => void;
  onResetApp?: () => void;
  onClearAllData?: () => void;
  onLockNow?: () => void;
  onBackupData?: () => void;
  onRestoreBackupData?: (rawJson: string) => boolean;
  onExportData?: (format: 'CSV' | 'Excel' | 'PDF') => void;
  isActive?: boolean;
  resetSignal?: number;
}

const ACCENT_PALETTE = [
  { name: 'Red', value: '#F53E5F' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Yellow', value: '#EAB308' },
  { name: 'Green', value: '#10B981' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Teal', value: '#0D9488' },
];

const LANGUAGES = [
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
  'Русский',
  'Türkçe',
  '中文',
  '日本語',
  '한국어',
  'Bahasa Indonesia',
  'Malay',
  'Thai',
  'Vietnamese',
];

const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'BDT', symbol: '৳', label: 'BDT (৳)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
  { code: 'PKR', symbol: '₨', label: 'PKR (₨)' },
  { code: 'AED', symbol: 'د.إ', label: 'AED (د.إ)' },
  { code: 'SAR', symbol: '﷼', label: 'SAR (﷼)' },
  { code: 'MYR', symbol: 'RM', label: 'MYR (RM)' },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$)' },
];

const THEME_MODES: Array<{
  id: 'AMOLED Dark' | 'Dark' | 'Light';
  label: string;
  Icon: React.FC<{ size?: number; strokeWidth?: number; className?: string }>;
}> = [
  { id: 'AMOLED Dark', label: 'AMOLED\nDark', Icon: Moon },
  { id: 'Dark', label: 'Dark', Icon: Smartphone },
  { id: 'Light', label: 'Light', Icon: Sun },
];

const FONT_STYLES: Array<{
  id: 'Default' | 'Monospace' | 'Comic Sans';
  label: string;
  previewClass: string;
}> = [
  { id: 'Default', label: 'Default', previewClass: 'font-preview-default' },
  {
    id: 'Monospace',
    label: 'Monospace',
    previewClass: 'font-preview-monospace',
  },
  {
    id: 'Comic Sans',
    label: 'Comic Sans',
    previewClass: 'font-preview-comic-sans',
  },
];

const DATE_FORMATS = [
  'DD/MM/YYYY',
  'MM/DD/YYYY',
  'YYYY-MM-DD',
  'DD Mon YYYY',
  'Mon DD, YYYY',
] as const;

const TIME_FORMATS = [
  '12 Hour (02:30 PM)',
  '24 Hour (14:30)',
] as const;

const cardFade = {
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
      delay: 0.04 + idx * 0.052,
      duration: 0.42,
      ease: [0.215, 0.61, 0.355, 1] as [number, number, number, number],
    },
  }),
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  settings,
  onUpdateSettings,
  onResetApp,
  onClearAllData,
  onLockNow,
  onBackupData,
  onRestoreBackupData,
  onExportData,
  isActive = true,
  resetSignal = 0,
}) => {
  const [localSettings, setLocalSettings] = useState<UserSettings>({
    username: '@aonexyz',
    email: '',
    phone: '',
    birthDate: '',
    avatarPreset: 'user',
    themeMode: 'AMOLED Dark',
    fontStyle: 'Default',
    currencyCode: 'BDT',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '12 Hour (02:30 PM)',
    notifications: true,
    hapticFeedback: true,
    appLockEnabled: false,
    appLockMethod: undefined,
    pinLock: false,
    pinCode: '',
    pinLength: 4,
    autoLock: 'Immediately',
    autoBackup: true,
    ...settings,
  });

  const activeSettings = { ...localSettings, ...settings };
  const accentColor = activeSettings.accentColor || '#F53E5F';

  const [activeSheet, setActiveSheet] = useState<
    | null
    | 'editProfile'
    | 'settings'
    | 'securityBackup'
    | 'about'
    | 'pinModal'
    | 'clearDataConfirm'
    | 'resetConfirm'
  >(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const profileContainerRef = useRef<HTMLDivElement | null>(null);
  const savedRootScrollTopRef = useRef<number>(0);

  const getProfileScroller = (): HTMLElement | null => {
    return (profileContainerRef.current?.closest('.overflow-y-auto') as HTMLElement | null) ?? null;
  };

  const openProfileSubView = (
    nextSheet: 'editProfile' | 'settings' | 'securityBackup' | 'about'
  ) => {
    const scroller = getProfileScroller();
    if (scroller && activeSheet === null) {
      savedRootScrollTopRef.current = scroller.scrollTop;
    }
    setActiveSheet(nextSheet);
    requestAnimationFrame(() => {
      const targetScroller = getProfileScroller();
      if (targetScroller) {
        targetScroller.scrollTop = 0;
      }
    });
  };

  const closeProfileSubView = () => {
    const restoreTop = savedRootScrollTopRef.current;
    setActiveSheet(null);
    requestAnimationFrame(() => {
      const targetScroller = getProfileScroller();
      if (targetScroller) {
        targetScroller.scrollTop = restoreTop;
      }
    });
  };

  useEffect(() => {
    if (!resetSignal) return;
    savedRootScrollTopRef.current = 0;
    setActiveSheet(null);
    setOpenAutoLockDropdown(false);
    setIsPinSectionExpanded(false);
    if (pinExpandTimeoutRef.current !== null) {
      window.clearTimeout(pinExpandTimeoutRef.current);
      pinExpandTimeoutRef.current = null;
    }
  }, [resetSignal]);

  // PIN creation / change / disable state (Strictly 4-digit PIN only)
  const [pinDialogMode, setPinDialogMode] = useState<
    'setup' | 'change' | 'disable'
  >('setup');
  const [pinStep, setPinStep] = useState<'verifyCurrent' | 'create' | 'confirm'>(
    'create'
  );
  const [pinDraft, setPinDraft] = useState('');
  const [pinFirstEntry, setPinFirstEntry] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const pinInputRef = useRef<HTMLInputElement | null>(null);

  // Temporary Biometric warning state (auto-hides after 3.5 seconds, never permanent)
  const [biometricMessage, setBiometricMessage] = useState<string | null>(null);
  const [isBiometricBusy, setIsBiometricBusy] = useState(false);
  const biometricWarningTimeoutRef = useRef<number | null>(null);

  // Clear Data confirmation input ("DELETE")
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // Auto-Lock dropdown & PIN section expansion in Security & Backup
  const [openAutoLockDropdown, setOpenAutoLockDropdown] = useState(false);
  const [isPinSectionExpanded, setIsPinSectionExpanded] = useState(false);
  const pinExpandTimeoutRef = useRef<number | null>(null);

  // Version check animation & temporary status message state
  const [isCheckingVersion, setIsCheckingVersion] = useState(false);
  const [showVersionStatusBox, setShowVersionStatusBox] = useState(false);
  const [versionMsg, setVersionMsg] = useState("You're using the latest version.");
  const [latestVersion, setLatestVersion] = useState(APP_VERSION);
  const versionCheckTimeoutRef = useRef<number | null>(null);
  const versionHideTimeoutRef = useRef<number | null>(null);

  const clearPinExpandTimer = () => {
    if (pinExpandTimeoutRef.current !== null) {
      window.clearTimeout(pinExpandTimeoutRef.current);
      pinExpandTimeoutRef.current = null;
    }
  };

  const expandPinSectionTemporarily = () => {
    clearPinExpandTimer();
    setIsPinSectionExpanded(true);
    pinExpandTimeoutRef.current = window.setTimeout(() => {
      setIsPinSectionExpanded(false);
      pinExpandTimeoutRef.current = null;
    }, 2800);
  };

  const collapsePinSectionImmediately = () => {
    clearPinExpandTimer();
    setIsPinSectionExpanded(false);
  };

  const showTemporaryBiometricWarning = (msg: string) => {
    if (biometricWarningTimeoutRef.current !== null) {
      window.clearTimeout(biometricWarningTimeoutRef.current);
    }
    setBiometricMessage(msg);
    setStatusBanner(msg);
    biometricWarningTimeoutRef.current = window.setTimeout(() => {
      setBiometricMessage(null);
      setStatusBanner((prev) => (prev === msg ? null : prev));
      biometricWarningTimeoutRef.current = null;
    }, 2800);
  };

  useEffect(() => {
    // If the user returns from device settings after enrolling a fingerprint, clear any warning immediately
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkNativeBiometricAvailability().then((res) => {
          if (res.available) {
            if (biometricWarningTimeoutRef.current !== null) {
              window.clearTimeout(biometricWarningTimeoutRef.current);
              biometricWarningTimeoutRef.current = null;
            }
            setBiometricMessage(null);
          }
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      if (biometricWarningTimeoutRef.current !== null) {
        window.clearTimeout(biometricWarningTimeoutRef.current);
      }
      if (pinExpandTimeoutRef.current !== null) {
        window.clearTimeout(pinExpandTimeoutRef.current);
      }
      if (versionCheckTimeoutRef.current) {
        window.clearTimeout(versionCheckTimeoutRef.current);
      }
      if (versionHideTimeoutRef.current) {
        window.clearTimeout(versionHideTimeoutRef.current);
      }
    };
  }, []);

  const [editName, setEditName] = useState(activeSettings.userName);
  const [editUsername, setEditUsername] = useState(
    activeSettings.username || '@aonexyz'
  );
  const [editEmail, setEditEmail] = useState(activeSettings.email || '');
  const [editPhone, setEditPhone] = useState(activeSettings.phone || '');
  const [editBirthDate, setEditBirthDate] = useState(
    activeSettings.birthDate || ''
  );
  const [editAvatarPreset, setEditAvatarPreset] = useState(
    activeSettings.avatarPreset || 'user'
  );
  const [editAvatarUrl, setEditAvatarUrl] = useState(
    activeSettings.avatarUrl || ''
  );
  const [editCurrencySymbol, setEditCurrencySymbol] = useState(
    activeSettings.currencySymbol || '৳'
  );
  const [editCurrencyCode, setEditCurrencyCode] = useState(
    activeSettings.currencyCode ||
      CURRENCIES.find((c) => c.symbol === activeSettings.currencySymbol)?.code ||
      'BDT'
  );
  const [editLanguage, setEditLanguage] = useState(
    activeSettings.language || 'English'
  );
  const [openProfileDropdown, setOpenProfileDropdown] = useState<
    null | 'currency' | 'language'
  >(null);
  const [openSettingsDropdown, setOpenSettingsDropdown] = useState<
    null | 'dateFormat' | 'timeFormat'
  >(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const currencyAnchorRef = useRef<HTMLDivElement | null>(null);
  const languageAnchorRef = useRef<HTMLDivElement | null>(null);
  const dateFormatAnchorRef = useRef<HTMLDivElement | null>(null);
  const timeFormatAnchorRef = useRef<HTMLDivElement | null>(null);
  const autoLockAnchorRef = useRef<HTMLDivElement | null>(null);

  const updateSetting = (partial: Partial<UserSettings>) => {
    const next = { ...activeSettings, ...partial };
    setGlobalAppPreferences({
      dateFormat: next.dateFormat,
      timeFormat: next.timeFormat,
      themeMode: next.themeMode,
      fontStyle: next.fontStyle || 'Default',
      hapticFeedback: next.hapticFeedback,
      notifications: next.notifications,
    });
    setLocalSettings((prev) => ({ ...prev, ...partial }));
    if (onUpdateSettings) {
      onUpdateSettings(partial);
    }
  };

  const triggerBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const openEditProfileSheet = () => {
    triggerHaptic('medium');
    setEditName(activeSettings.userName);
    setEditUsername(activeSettings.username || '@aonexyz');
    setEditEmail(activeSettings.email || '');
    setEditPhone(activeSettings.phone || '');
    setEditBirthDate(activeSettings.birthDate || '');
    setEditAvatarPreset(activeSettings.avatarPreset || 'user');
    setEditAvatarUrl(activeSettings.avatarUrl || '');
    const matchedCurrency = CURRENCIES.find(
      (c) =>
        c.symbol === activeSettings.currencySymbol ||
        c.code === activeSettings.currencyCode
    );
    setEditCurrencySymbol(
      matchedCurrency?.symbol || activeSettings.currencySymbol || '৳'
    );
    setEditCurrencyCode(
      matchedCurrency?.code || activeSettings.currencyCode || 'BDT'
    );
    setEditLanguage(activeSettings.language || 'English');
    setOpenProfileDropdown(null);
    openProfileSubView('editProfile');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    triggerHaptic('medium');
    updateSetting({
      userName: editName.trim(),
      username: editUsername.trim(),
      email: editEmail.trim(),
      phone: editPhone.trim(),
      birthDate: editBirthDate,
      avatarPreset: editAvatarPreset,
      avatarUrl: editAvatarUrl,
      currencySymbol: editCurrencySymbol,
      currencyCode: editCurrencyCode,
      language: editLanguage,
    });
    setOpenProfileDropdown(null);
    closeProfileSubView();
    triggerBanner('Profile updated');
  };

  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportBackup = () => {
    if (onBackupData) {
      onBackupData();
      triggerBanner('Full backup downloaded');
      return;
    }
    const raw = localStorage.getItem('pocketfy_v5_demo_store') || '{}';
    let parsedStore: Record<string, unknown> = {};
    try {
      parsedStore = JSON.parse(raw);
    } catch {
      parsedStore = {};
    }
    const content = JSON.stringify(
      {
        app: 'Pocketfy',
        version: APP_VERSION,
        exportedAt: new Date().toISOString(),
        wallets: parsedStore.wallets || [],
        transactions: parsedStore.transactions || [],
        categories: parsedStore.categories || [],
        budgets: parsedStore.budgets || [],
        savingsGoals: parsedStore.savingsGoals || [],
        settings: activeSettings,
      },
      null,
      2
    );

    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pocketfy_backup_${getDeviceTodayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerHaptic('success');
    triggerBanner('Full backup downloaded');
  };

  const handleShareBackup = () => {
    shareMode.on = true;
    handleExportBackup();
  };

  const handlePickRestore = async () => {
    if (!Capacitor.isNativePlatform()) {
      importInputRef.current?.click();
      return;
    }
    try {
      const { text } = await PocketfyFiles.pickFile();
      const clean = String(text || '').replace(/^\uFEFF/, '');
      const ok = onRestoreBackupData ? onRestoreBackupData(clean) : false;
      triggerHaptic(ok ? 'success' : 'warning');
      triggerBanner(ok ? 'Backup restored successfully' : 'Invalid backup file');
    } catch (err) {
      if (!String((err as Error)?.message || err).includes('cancelled')) {
        triggerHaptic('warning');
        triggerBanner('Could not read file');
      }
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawText = String(reader.result || '');
      if (onRestoreBackupData) {
        const ok = onRestoreBackupData(rawText);
        if (ok) {
          triggerHaptic('success');
          triggerBanner('Backup restored successfully');
        } else {
          triggerHaptic('warning');
          triggerBanner('Invalid backup file');
        }
        e.target.value = '';
        return;
      }
      try {
        const parsed = JSON.parse(rawText);
        if (parsed.settings) {
          updateSetting(parsed.settings);
        }
        triggerHaptic('success');
        triggerBanner('Backup restored successfully');
      } catch {
        triggerHaptic('warning');
        triggerBanner('Invalid backup file');
      }
      e.target.value = '';
    };
    reader.onerror = () => {
      triggerHaptic('warning');
      triggerBanner('Could not read file');
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const openPinSetupModal = (mode: 'setup' | 'change' | 'disable') => {
    triggerHaptic('light');
    collapsePinSectionImmediately();
    setPinDialogMode(mode);
    setPinStep(mode === 'setup' ? 'create' : 'verifyCurrent');
    setPinDraft('');
    setPinFirstEntry('');
    setPinError(null);
    setActiveSheet('pinModal');
  };

  const handleSelectFingerprintMethod = async () => {
    if (isBiometricBusy) return;
    triggerHaptic('light');
    collapsePinSectionImmediately();
    if (biometricWarningTimeoutRef.current !== null) {
      window.clearTimeout(biometricWarningTimeoutRef.current);
      biometricWarningTimeoutRef.current = null;
    }
    setBiometricMessage(null);
    setIsBiometricBusy(true);

    const res = await enrollNativeBiometric(
      activeSettings.userName || 'User',
      activeSettings.biometricCredentialId
    );
    setIsBiometricBusy(false);

    if (res.success) {
      updateSetting({
        appLockEnabled: true,
        appLockMethod: 'fingerprint',
        biometricLock: true,
        biometricCredentialId: res.credentialId,
        pinLock: false,
      });
      triggerHaptic('success');
      triggerBanner('Fingerprint Lock enabled');
    } else if (res.errorType === 'cancelled') {
      // User cancelled the native biometric prompt -> simply keep toggle OFF without any permanent warning
      setBiometricMessage(null);
    } else {
      triggerHaptic('warning');
      showTemporaryBiometricWarning(
        res.message ||
          'No fingerprints are enrolled or biometrics are not supported. Please check your device settings.'
      );
    }
  };

  const renderAvatarGlyph = (
    preset = 'user',
    size = 25,
    colorOverride?: string
  ) => {
    const glyphColor = colorOverride || accentColor;
    switch (preset) {
      case 'crown':
        return <Crown size={size} style={{ color: glyphColor }} strokeWidth={2} />;
      case 'shield':
        return <Shield size={size} style={{ color: glyphColor }} strokeWidth={2} />;
      case 'rocket':
      case 'sparkles':
        return (
          <Rocket size={size} style={{ color: glyphColor }} strokeWidth={2} />
        );
      case 'terminal':
        return (
          <Terminal size={size} style={{ color: glyphColor }} strokeWidth={2} />
        );
      default:
        return <User size={size} style={{ color: glyphColor }} strokeWidth={2} />;
    }
  };

  if (activeSheet === 'editProfile') {
    return (
      <motion.div
        ref={profileContainerRef}
        key="edit-profile-screen"
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 18 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="pb-[120px] pt-2 overflow-x-hidden"
      >
        {/* TOP HEADER */}
        <div className="pb-4 flex items-center gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic('light');
              setOpenProfileDropdown(null);
              setEditName(activeSettings.userName);
              setEditUsername(activeSettings.username || '@aonexyz');
              setEditEmail(activeSettings.email || '');
              setEditPhone(activeSettings.phone || '');
              setEditBirthDate(activeSettings.birthDate || '');
              setEditAvatarPreset(activeSettings.avatarPreset || 'user');
              setEditAvatarUrl(activeSettings.avatarUrl || '');
              setEditCurrencySymbol(activeSettings.currencySymbol || '৳');
              setEditCurrencyCode(
                activeSettings.currencyCode ||
                  CURRENCIES.find(
                    (c) => c.symbol === activeSettings.currencySymbol
                  )?.code ||
                  'BDT'
              );
              setEditLanguage(activeSettings.language || 'English');
              closeProfileSubView();
            }}
            aria-label="Back"
            className="w-9 h-9 rounded-full shrink-0 aspect-square flex items-center justify-center text-white hover:bg-white/[0.06] transition-colors"
          >
            <ArrowLeft size={20} strokeWidth={2.2} />
          </motion.button>
          <h1 className="text-[18px] font-bold text-white tracking-[-0.02em] leading-none">
            Edit Profile
          </h1>
        </div>

        {/* MAIN PROFILE INFORMATION CARD */}
        <form
          onSubmit={handleSaveProfile}
          onClick={() => setOpenProfileDropdown(null)}
          className="bg-[#171717] border border-[#232323] rounded-[32px] p-6"
        >
          {/* Centered Large Circular Avatar + Floating Camera Button */}
          <div className="flex flex-col items-center">
            <div className="relative">
              <motion.div
                key={editAvatarUrl || editAvatarPreset}
                initial={{ scale: 0.92, opacity: 0.8 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="w-[116px] h-[116px] rounded-full border-[2px] flex items-center justify-center overflow-hidden"
                style={{
                  backgroundColor: `${accentColor}24`,
                  borderColor: accentColor,
                }}
              >
                {editAvatarUrl ? (
                  <img
                    src={editAvatarUrl}
                    alt="Profile preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  renderAvatarGlyph(editAvatarPreset, 44, accentColor)
                )}
              </motion.div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerHaptic('light');
                  fileInputRef.current?.click();
                }}
                aria-label="Upload Profile Picture"
                className="absolute bottom-0 right-0 w-[38px] h-[38px] rounded-full flex items-center justify-center text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
                style={{ backgroundColor: accentColor }}
              >
                <Camera size={17.5} strokeWidth={2} />
              </motion.button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFileUpload}
                className="hidden"
              />
            </div>

            {/* Horizontal Default Avatar Selection Row */}
            <div className="flex items-center justify-center gap-2.5 mt-4">
              {(['user', 'crown', 'shield', 'sparkles', 'terminal'] as const).map(
                (preset) => {
                  const selected =
                    !editAvatarUrl && editAvatarPreset === preset;
                  return (
                    <motion.button
                      key={preset}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      animate={{ scale: selected ? 1.06 : 1 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHaptic('light');
                        setEditAvatarUrl('');
                        setEditAvatarPreset(preset);
                      }}
                      aria-label={`Select ${preset} avatar`}
                      className="w-[40px] h-[40px] rounded-full border flex items-center justify-center transition-colors"
                      style={{
                        backgroundColor: selected
                          ? accentColor
                          : 'var(--bg-inner)',
                        borderColor: selected
                          ? accentColor
                          : 'var(--border-inner)',
                        boxShadow: selected
                          ? `0 4px 12px ${accentColor}40`
                          : 'none',
                      }}
                    >
                      {renderAvatarGlyph(
                        preset,
                        17.5,
                        selected ? '#FFFFFF' : 'var(--text-secondary)'
                      )}
                    </motion.button>
                  );
                }
              )}
            </div>
          </div>

          {/* Name Label & Input */}
          <div className="mt-5">
            <label className="block text-[13.5px] font-semibold text-[#8E8E8E] text-center mb-2.5">
              Name
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Your Name"
              className="w-full h-[54px] bg-[#101010] border border-[#1C1C1C] focus:border-[#2E2E34] rounded-[18px] px-4 text-[16px] font-extrabold text-white placeholder-[#6E6E73] focus:outline-none transition-colors"
            />
          </div>

          {/* Divider */}
          <div className="my-5 h-[1px] w-full bg-[#222222]" />

          {/* Currency Field */}
          <div
            ref={currencyAnchorRef}
            className="relative mb-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              onClick={() =>
                setOpenProfileDropdown((prev) =>
                  prev === 'currency' ? null : 'currency'
                )
              }
              className="w-full h-[54px] bg-[#101010] border border-[#1C1C1C] hover:border-[#2A2A2E] rounded-[18px] px-4 flex items-center justify-between transition-colors"
            >
              <span className="text-[14px] font-semibold text-[#8E8E8E]">
                Currency
              </span>
              <span className="inline-flex items-center gap-2 text-white">
                <span className="text-[16.5px] font-extrabold leading-none">
                  {editCurrencySymbol}
                </span>
                <span className="text-[14.5px] font-extrabold font-mono-num tracking-[-0.01em]">
                  ({editCurrencyCode})
                </span>
              </span>
            </motion.button>

            <PortalDropdownMenu
              isOpen={openProfileDropdown === 'currency'}
              anchorRef={currencyAnchorRef}
              onClose={() => setOpenProfileDropdown(null)}
              maxHeight={228}
              estimatedHeight={228}
            >
              {CURRENCIES.map((cur) => {
                const isSelected =
                  cur.symbol === editCurrencySymbol &&
                  cur.code === editCurrencyCode;
                return (
                  <button
                    key={cur.code}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setEditCurrencySymbol(cur.symbol);
                      setEditCurrencyCode(cur.code);
                      setOpenProfileDropdown(null);
                    }}
                    className="w-full h-[38px] px-3 rounded-[12px] flex items-center justify-between text-[13px] font-bold transition-colors hover:bg-white/[0.06]"
                    style={{
                      backgroundColor: isSelected
                        ? `${accentColor}22`
                        : 'transparent',
                      color: isSelected
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className="text-[14.5px] font-extrabold text-white w-5 text-left">
                        {cur.symbol}
                      </span>
                      <span className="font-mono-num">({cur.code})</span>
                    </span>
                    {isSelected && (
                      <Check
                        size={14}
                        strokeWidth={2.4}
                        style={{ color: accentColor }}
                      />
                    )}
                  </button>
                );
              })}
            </PortalDropdownMenu>
          </div>

          {/* Language Field */}
          <div
            ref={languageAnchorRef}
            className="relative"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              onClick={() =>
                setOpenProfileDropdown((prev) =>
                  prev === 'language' ? null : 'language'
                )
              }
              className="w-full h-[54px] bg-[#101010] border border-[#1C1C1C] hover:border-[#2A2A2E] rounded-[18px] px-4 flex items-center justify-between transition-colors"
            >
              <span className="text-[14px] font-semibold text-[#8E8E8E]">
                Language
              </span>
              <span
                data-no-i18n="true"
                className="inline-flex items-center gap-1.5 text-[14.5px] font-extrabold text-white"
              >
                <span>{editLanguage}</span>
                <ChevronDown
                  size={15}
                  strokeWidth={2.3}
                  className={`text-white/90 transition-transform duration-200 ${
                    openProfileDropdown === 'language' ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </motion.button>

            <PortalDropdownMenu
              isOpen={openProfileDropdown === 'language'}
              anchorRef={languageAnchorRef}
              onClose={() => setOpenProfileDropdown(null)}
              maxHeight={228}
              estimatedHeight={228}
            >
              {LANGUAGES.map((lang) => {
                const isSelected = lang === editLanguage;
                return (
                  <button
                    key={lang}
                    type="button"
                    data-no-i18n="true"
                    onClick={() => {
                      triggerHaptic('light');
                      setEditLanguage(lang);
                      setOpenProfileDropdown(null);
                    }}
                    className="w-full h-[38px] px-3 rounded-[12px] flex items-center justify-between text-[13px] font-bold transition-colors hover:bg-white/[0.06]"
                    style={{
                      backgroundColor: isSelected
                        ? `${accentColor}22`
                        : 'transparent',
                      color: isSelected
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    <span>{lang}</span>
                    {isSelected && (
                      <Check
                        size={14}
                        strokeWidth={2.4}
                        style={{ color: accentColor }}
                      />
                    )}
                  </button>
                );
              })}
            </PortalDropdownMenu>
          </div>

          {/* Save Button */}
          <motion.button
            type="submit"
            whileTap={{ scale: 0.985 }}
            className="mt-6 w-full h-[54px] rounded-full text-white text-[15.5px] font-extrabold tracking-[-0.01em] flex items-center justify-center shadow-[0_6px_20px_rgba(245,62,95,0.26)] transition-opacity hover:opacity-95 keep-white"
            style={{ backgroundColor: accentColor }}
          >
            <span>Save</span>
          </motion.button>
        </form>
      </motion.div>
    );
  }

  if (activeSheet === 'settings') {
    const activeTheme =
      activeSettings.themeMode === 'Dark' || activeSettings.themeMode === 'Light'
        ? activeSettings.themeMode
        : 'AMOLED Dark';
    const activeFontStyle =
      activeSettings.fontStyle === 'Monospace' ||
      activeSettings.fontStyle === 'Comic Sans'
        ? activeSettings.fontStyle
        : 'Default';
    const currentDateFormat = activeSettings.dateFormat || 'YYYY-MM-DD';
    const currentTimeFormat =
      activeSettings.timeFormat === '24-hour' ||
      activeSettings.timeFormat === '24 Hour (14:30)'
        ? '24 Hour (14:30)'
        : '12 Hour (02:30 PM)';
    const isHapticEnabled = activeSettings.hapticFeedback !== false;
    const isNotificationsEnabled = activeSettings.notifications !== false;
    const todaySampleIso = getDeviceTodayIso();

    return (
      <motion.div
        ref={profileContainerRef}
        key="settings-screen"
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 18 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => setOpenSettingsDropdown(null)}
        className="pb-[120px] pt-2 overflow-x-hidden"
      >
        {/* TOP HEADER (← Settings) */}
        <div className="pb-3.5 flex items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic('light');
              setOpenSettingsDropdown(null);
              closeProfileSubView();
            }}
            aria-label="Back"
            className="w-9 h-9 rounded-full shrink-0 aspect-square flex items-center justify-center text-white hover:bg-white/[0.06] transition-colors"
          >
            <ArrowLeft size={19} strokeWidth={2.2} />
          </motion.button>
          <h1 className="text-[18px] font-bold text-white tracking-[-0.02em] leading-none">
            Settings
          </h1>
        </div>

        <div className="space-y-4">
          {/* CARD 1: THEME, FONT STYLE & ACCENT COLOR */}
          <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5">
            {/* 1. THEME SECTION */}
            <div>
              <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em] mb-3">
                Theme
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                {THEME_MODES.map(({ id, label, Icon }) => {
                  const isSelected = activeTheme === id;
                  return (
                    <motion.button
                      key={id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        updateSetting({ themeMode: id });
                        triggerHaptic('light');
                      }}
                      className={`relative h-[96px] rounded-[22px] p-2.5 flex flex-col items-center justify-center gap-2 text-center select-none overflow-hidden transition-colors ${
                        isSelected ? 'keep-white' : ''
                      }`}
                      style={{
                        backgroundColor: isSelected
                          ? 'transparent'
                          : 'var(--bg-inner)',
                        border: isSelected
                          ? '1px solid transparent'
                          : '1px solid var(--border-inner)',
                      }}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="settings-theme-active-bg"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-[22px]"
                          style={{
                            backgroundColor: accentColor,
                            boxShadow: `0 6px 18px ${accentColor}38`,
                          }}
                        />
                      )}
                      <span
                        className="relative z-10 flex items-center justify-center transition-colors duration-200"
                        style={{
                          color: isSelected
                            ? '#FFFFFF'
                            : 'var(--text-secondary)',
                        }}
                      >
                        <Icon size={20} strokeWidth={2} />
                      </span>
                      <span
                        className="relative z-10 text-[12.5px] font-extrabold leading-[1.2] whitespace-pre-line transition-colors duration-200"
                        style={{
                          color: isSelected
                            ? '#FFFFFF'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="my-5 h-[1px] w-full bg-[#242424]" />

            {/* 2. FONT STYLE SECTION */}
            <div>
              <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em] mb-3">
                Font Style
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                {FONT_STYLES.map(({ id, label, previewClass }) => {
                  const isSelected = activeFontStyle === id;
                  return (
                    <motion.button
                      key={id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        updateSetting({ fontStyle: id });
                        triggerHaptic('light');
                      }}
                      className={`relative h-[96px] rounded-[22px] p-2.5 flex flex-col items-center justify-center gap-2 text-center select-none overflow-hidden transition-colors ${
                        isSelected ? 'keep-white' : ''
                      }`}
                      style={{
                        backgroundColor: isSelected
                          ? 'transparent'
                          : 'var(--bg-inner)',
                        border: isSelected
                          ? '1px solid transparent'
                          : '1px solid var(--border-inner)',
                      }}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="settings-font-active-bg"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-[22px]"
                          style={{
                            backgroundColor: accentColor,
                            boxShadow: `0 6px 18px ${accentColor}38`,
                          }}
                        />
                      )}
                      <span
                        className={`relative z-10 text-[21px] font-extrabold leading-none flex items-center justify-center transition-colors duration-200 ${previewClass}`}
                        style={{
                          color: isSelected
                            ? '#FFFFFF'
                            : 'var(--text-secondary)',
                        }}
                      >
                        Aa
                      </span>
                      <span
                        className="relative z-10 text-[12.5px] font-extrabold leading-[1.2] whitespace-pre-line transition-colors duration-200"
                        style={{
                          color: isSelected
                            ? '#FFFFFF'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="my-5 h-[1px] w-full bg-[#242424]" />

            {/* 2. ACCENT COLOR SECTION (8 Colors: Red, Orange, Yellow, Green, Blue, Purple, Pink, Teal) */}
            <div>
              <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em] mb-3.5">
                Accent Color
              </h2>
              <div className="grid grid-cols-4 gap-y-3.5 gap-x-2.5">
                {ACCENT_PALETTE.map((item) => {
                  const isSelected =
                    accentColor.toUpperCase() === item.value.toUpperCase();
                  return (
                    <div
                      key={item.name}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        animate={{
                          scale: isSelected ? 1.03 : 1,
                          borderRadius: isSelected ? '17px' : '9999px',
                        }}
                        transition={{
                          duration: 0.22,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        onClick={() => {
                          updateSetting({ accentColor: item.value });
                          triggerHaptic('light');
                        }}
                        aria-label={`Select ${item.name} accent color`}
                        className="relative w-[50px] h-[50px] flex items-center justify-center transition-shadow duration-200 cursor-pointer keep-white"
                        style={{
                          backgroundColor: item.value,
                          borderRadius: isSelected ? '17px' : '9999px',
                          boxShadow: isSelected
                            ? `0 0 0 2px #FFFFFF, 0 5px 14px ${item.value}50`
                            : 'none',
                        }}
                      >
                        <AnimatePresence initial={false}>
                          {isSelected && (
                            <motion.span
                              key="check"
                              initial={{ scale: 0.4, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.4, opacity: 0 }}
                              transition={{
                                duration: 0.2,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="flex items-center justify-center text-white"
                            >
                              <Check size={20} strokeWidth={2.6} />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>
                      <span
                        className="text-[11.5px] font-bold leading-none transition-colors duration-200"
                        style={{
                          color: isSelected
                            ? 'var(--text-primary)'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {item.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CARD 2: PREFERENCES (Haptic Feedback + Notifications) */}
          <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5">
            <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em] mb-4">
              Preferences
            </h2>

            {/* HAPTIC FEEDBACK */}
            <div className="flex items-center justify-between gap-3.5">
              <div className="min-w-0">
                <h3 className="text-[14.5px] font-extrabold text-white leading-snug">
                  Haptic Feedback
                </h3>
                <p className="text-[11.5px] text-[#8E8E93] leading-[1.35] mt-0.5">
                  Tactile vibration on buttons, switches, sheets &amp; saves
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isHapticEnabled}
                onClick={() => {
                  const nextVal = !isHapticEnabled;
                  updateSetting({ hapticFeedback: nextVal });
                  if (
                    nextVal &&
                    typeof navigator !== 'undefined' &&
                    navigator.vibrate
                  ) {
                    try {
                      navigator.vibrate(14);
                    } catch {
                      // ignore
                    }
                  }
                }}
                className="w-[48px] h-[28px] rounded-full p-[3px] flex items-center shrink-0 transition-colors duration-250 cursor-pointer"
                style={{
                  backgroundColor: isHapticEnabled
                    ? accentColor
                    : 'var(--toggle-off)',
                }}
              >
                <motion.div
                  initial={false}
                  animate={{ x: isHapticEnabled ? 20 : 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 460,
                    damping: 32,
                  }}
                  className="w-[22px] h-[22px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
                />
              </button>
            </div>

            <div className="my-4.5 h-[1px] w-full bg-[#242424]" />

            {/* NOTIFICATIONS */}
            <div className="flex items-center justify-between gap-3.5">
              <div className="min-w-0">
                <h3 className="text-[14.5px] font-extrabold text-white leading-snug">
                  Notifications
                </h3>
                <p className="text-[11.5px] text-[#8E8E93] leading-[1.35] mt-0.5">
                  Budget alerts and scheduled transaction reminders
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isNotificationsEnabled}
                onClick={() => {
                  const nextVal = !isNotificationsEnabled;
                  updateSetting({ notifications: nextVal });
                  triggerHaptic('light');
                }}
                className="w-[48px] h-[28px] rounded-full p-[3px] flex items-center shrink-0 transition-colors duration-250 cursor-pointer"
                style={{
                  backgroundColor: isNotificationsEnabled
                    ? accentColor
                    : 'var(--toggle-off)',
                }}
              >
                <motion.div
                  initial={false}
                  animate={{ x: isNotificationsEnabled ? 20 : 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 460,
                    damping: 32,
                  }}
                  className="w-[22px] h-[22px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
                />
              </button>
            </div>
          </div>

          {/* CARD 3: REGIONAL SETTINGS (Date Format + Time Format) */}
          <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5">
            <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em] mb-4">
              Regional Settings
            </h2>

            {/* DATE FORMAT */}
            <div
              ref={dateFormatAnchorRef}
              className="relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[14.5px] font-extrabold text-white leading-snug">
                    Date Format
                  </h3>
                  <p className="text-[11.5px] font-mono-num text-[#8E8E93] leading-[1.35] mt-0.5">
                    {formatIsoDateDisplay(todaySampleIso, currentDateFormat)}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() =>
                    setOpenSettingsDropdown((prev) =>
                      prev === 'dateFormat' ? null : 'dateFormat'
                    )
                  }
                  className="h-[36px] px-3 rounded-[13px] bg-[#101010] border border-[#1E1E1E] hover:border-[#2C2C30] flex items-center gap-1.5 text-[12px] font-bold font-mono-num text-white shrink-0 transition-colors"
                >
                  <span>{currentDateFormat}</span>
                  <ChevronDown
                    size={13.5}
                    strokeWidth={2.3}
                    className={`text-[#9E9EA6] transition-transform duration-200 ${
                      openSettingsDropdown === 'dateFormat' ? 'rotate-180' : ''
                    }`}
                  />
                </motion.button>
              </div>

              <PortalDropdownMenu
                isOpen={openSettingsDropdown === 'dateFormat'}
                anchorRef={dateFormatAnchorRef}
                onClose={() => setOpenSettingsDropdown(null)}
                maxHeight={216}
                estimatedHeight={202}
              >
                {DATE_FORMATS.map((fmt) => {
                  const isSelected = currentDateFormat === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => {
                        updateSetting({ dateFormat: fmt });
                        triggerHaptic('light');
                        setOpenSettingsDropdown(null);
                      }}
                      className="w-full h-[38px] px-3 rounded-[12px] flex items-center justify-between text-[12.5px] font-bold transition-colors hover:bg-white/[0.06]"
                      style={{
                        backgroundColor: isSelected
                          ? `${accentColor}22`
                          : 'transparent',
                        color: isSelected
                          ? 'var(--text-primary)'
                          : 'var(--text-secondary)',
                      }}
                    >
                      <span className="font-mono-num">{fmt}</span>
                      <span className="inline-flex items-center gap-2">
                        <span className="text-[11px] font-mono-num text-[#7D7D85]">
                          {formatIsoDateDisplay(todaySampleIso, fmt)}
                        </span>
                        {isSelected && (
                          <Check
                            size={13.5}
                            strokeWidth={2.4}
                            style={{ color: accentColor }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </PortalDropdownMenu>
            </div>

            <div className="my-4.5 h-[1px] w-full bg-[#242424]" />

            {/* TIME FORMAT */}
            <div
              ref={timeFormatAnchorRef}
              className="relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[14.5px] font-extrabold text-white leading-snug">
                    Time Format
                  </h3>
                  <p className="text-[11.5px] font-mono-num text-[#8E8E93] leading-[1.35] mt-0.5">
                    {formatTimeDisplay('02:30 PM', currentTimeFormat)}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() =>
                    setOpenSettingsDropdown((prev) =>
                      prev === 'timeFormat' ? null : 'timeFormat'
                    )
                  }
                  className="h-[36px] px-3 rounded-[13px] bg-[#101010] border border-[#1E1E1E] hover:border-[#2C2C30] flex items-center gap-1.5 text-[12px] font-bold font-mono-num text-white shrink-0 transition-colors"
                >
                  <span>
                    {currentTimeFormat.startsWith('24') ? '24 Hour' : '12 Hour'}
                  </span>
                  <ChevronDown
                    size={13.5}
                    strokeWidth={2.3}
                    className={`text-[#9E9EA6] transition-transform duration-200 ${
                      openSettingsDropdown === 'timeFormat' ? 'rotate-180' : ''
                    }`}
                  />
                </motion.button>
              </div>

              <PortalDropdownMenu
                isOpen={openSettingsDropdown === 'timeFormat'}
                anchorRef={timeFormatAnchorRef}
                onClose={() => setOpenSettingsDropdown(null)}
                maxHeight={120}
                estimatedHeight={92}
              >
                {TIME_FORMATS.map((fmt) => {
                  const isSelected = currentTimeFormat === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => {
                        updateSetting({ timeFormat: fmt });
                        triggerHaptic('light');
                        setOpenSettingsDropdown(null);
                      }}
                      className="w-full h-[38px] px-3 rounded-[12px] flex items-center justify-between text-[12.5px] font-bold transition-colors hover:bg-white/[0.06]"
                      style={{
                        backgroundColor: isSelected
                          ? `${accentColor}22`
                          : 'transparent',
                        color: isSelected
                          ? 'var(--text-primary)'
                          : 'var(--text-secondary)',
                      }}
                    >
                      <span className="font-mono-num">{fmt}</span>
                      {isSelected && (
                        <Check
                          size={13.5}
                          strokeWidth={2.4}
                          style={{ color: accentColor }}
                        />
                      )}
                    </button>
                  );
                })}
              </PortalDropdownMenu>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (activeSheet === 'securityBackup') {
    const isAppLockEnabled = Boolean(
      activeSettings.appLockEnabled ||
        activeSettings.pinLock ||
        activeSettings.biometricLock
    );
    const activeMethod: 'pin' | 'fingerprint' | null = !isAppLockEnabled
      ? null
      : activeSettings.appLockMethod === 'fingerprint' ||
        activeSettings.biometricLock
      ? 'fingerprint'
      : activeSettings.appLockMethod === 'pin' || activeSettings.pinLock
      ? 'pin'
      : null;
    const hasConfiguredPin = Boolean(
      activeSettings.pinCode && activeSettings.pinCode.length >= 4
    );
    const isPinChecked = activeMethod === 'pin' && hasConfiguredPin;
    const currentAutoLock = activeSettings.autoLock || 'Immediately';
    const autoLockOptions = [
      'Immediately',
      'After 1 minute',
      'After 5 minutes',
      'After 15 minutes',
    ] as const;

    return (
      <motion.div
        ref={profileContainerRef}
        key="security-backup-screen"
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 18 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => setOpenAutoLockDropdown(false)}
        className="pb-[120px] pt-2 overflow-x-hidden"
      >
        {/* TOP HEADER */}
        <div className="pb-3.5 flex items-center gap-2.5 min-w-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic('light');
              setOpenAutoLockDropdown(false);
              collapsePinSectionImmediately();
              closeProfileSubView();
            }}
            aria-label="Back"
            className="w-9 h-9 rounded-full shrink-0 aspect-square flex items-center justify-center text-white hover:bg-white/[0.06] transition-colors"
          >
            <ArrowLeft size={19} strokeWidth={2.2} />
          </motion.button>
          <h1 className="text-[18px] font-bold text-white tracking-[-0.02em] leading-none truncate">
            Security &amp; Backup
          </h1>
        </div>

        <div className="space-y-4">
          {/* CARD 1: APP LOCK */}
          <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5">
            <div className="flex items-center justify-between gap-3.5">
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em]">
                  App Lock
                </h2>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isAppLockEnabled}
                onClick={() => {
                  if (isAppLockEnabled) {
                    collapsePinSectionImmediately();
                    if (activeMethod === 'pin' && hasConfiguredPin) {
                      openPinSetupModal('disable');
                    } else {
                      updateSetting({
                        appLockEnabled: false,
                        appLockMethod: undefined,
                        biometricLock: false,
                        pinLock: false,
                      });
                      triggerHaptic('light');
                      triggerBanner('App Lock disabled');
                    }
                  } else {
                    if (hasConfiguredPin) {
                      updateSetting({
                        appLockEnabled: true,
                        appLockMethod: 'pin',
                        pinLock: true,
                        biometricLock: false,
                      });
                      triggerHaptic('success');
                      triggerBanner('App Lock enabled (PIN)');
                    } else {
                      openPinSetupModal('setup');
                    }
                  }
                }}
                className="w-[48px] h-[28px] rounded-full p-[3px] flex items-center shrink-0 transition-colors duration-250 cursor-pointer"
                style={{
                  backgroundColor: isAppLockEnabled
                    ? accentColor
                    : 'var(--toggle-off)',
                }}
              >
                <motion.div
                  initial={false}
                  animate={{ x: isAppLockEnabled ? 20 : 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 460,
                    damping: 32,
                  }}
                  className="w-[22px] h-[22px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
                />
              </button>
            </div>

            <div className="my-4.5 h-[1px] w-full bg-[#242424]" />

            {/* EXCLUSIVE AUTHENTICATION METHOD SELECTOR */}
            <div>
              <p className="text-[12px] font-bold text-[#8E8E93] mb-3">
                Authentication Method (Choose One)
              </p>

              <div className="space-y-2.5">
                {/* OPTION A: PIN LOCK */}
                <div
                  className="rounded-[20px] p-3.5 border transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-inner)',
                    borderColor: 'var(--border-inner)',
                  }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      triggerHaptic('light');
                      if (isPinSectionExpanded) {
                        collapsePinSectionImmediately();
                        return;
                      }

                      expandPinSectionTemporarily();
                      if (hasConfiguredPin && activeMethod !== 'pin') {
                        updateSetting({
                          appLockEnabled: true,
                          appLockMethod: 'pin',
                          pinLock: true,
                          biometricLock: false,
                        });
                        triggerBanner('Switched to PIN Lock');
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        triggerHaptic('light');
                        if (isPinSectionExpanded) {
                          collapsePinSectionImmediately();
                          return;
                        }

                        expandPinSectionTemporarily();
                        if (hasConfiguredPin && activeMethod !== 'pin') {
                          updateSetting({
                            appLockEnabled: true,
                            appLockMethod: 'pin',
                            pinLock: true,
                            biometricLock: false,
                          });
                          triggerBanner('Switched to PIN Lock');
                        }
                      }
                    }}
                    className="flex items-center justify-between gap-3 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-[38px] h-[38px] rounded-[12px] flex items-center justify-center shrink-0 transition-colors"
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.05)',
                          color: accentColor,
                        }}
                      >
                        <Lock size={17} strokeWidth={2.1} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-extrabold text-white leading-tight">
                          PIN Lock
                        </h3>
                        <p className="text-[11px] text-[#8E8E93] mt-0.5 truncate">
                          {hasConfiguredPin
                            ? '4-digit security PIN configured'
                            : 'Create a 4-digit security PIN'}
                        </p>
                      </div>
                    </div>

                    <div
                      className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-200"
                      style={{
                        borderColor: isPinChecked ? accentColor : '#48484E',
                        backgroundColor: isPinChecked
                          ? accentColor
                          : 'transparent',
                      }}
                    >
                      {isPinChecked && (
                        <Check size={12} strokeWidth={2.8} color="#FFFFFF" />
                      )}
                    </div>
                  </div>

                  {/* EXPANDABLE PIN ACTION (Temporarily expands on tap and auto-collapses after 2.8s) */}
                  <SmoothCollapse isOpen={isPinSectionExpanded} durationMs={200}>
                    <div className="mt-3 pt-3 border-t border-[#222222]">
                      {hasConfiguredPin ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => openPinSetupModal('change')}
                          className="w-full h-[36px] rounded-[12px] text-[12px] font-extrabold text-white keep-white cursor-pointer"
                          style={{ backgroundColor: accentColor }}
                        >
                          Change PIN
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => openPinSetupModal('setup')}
                          className="w-full h-[36px] rounded-[12px] text-[12px] font-extrabold text-white keep-white cursor-pointer"
                          style={{ backgroundColor: accentColor }}
                        >
                          Create PIN
                        </motion.button>
                      )}
                    </div>
                  </SmoothCollapse>
                </div>

                {/* OPTION B: FINGERPRINT LOCK */}
                <div
                  className="rounded-[20px] p-3.5 border transition-colors"
                  style={{
                    backgroundColor:
                      activeMethod === 'fingerprint'
                        ? `${accentColor}12`
                        : 'var(--bg-inner)',
                    borderColor:
                      activeMethod === 'fingerprint'
                        ? accentColor
                        : 'var(--border-inner)',
                  }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={handleSelectFingerprintMethod}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectFingerprintMethod();
                      }
                    }}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-[38px] h-[38px] rounded-[12px] flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor:
                            activeMethod === 'fingerprint'
                              ? accentColor
                              : 'rgba(255,255,255,0.05)',
                          color:
                            activeMethod === 'fingerprint'
                              ? '#FFFFFF'
                              : accentColor,
                        }}
                      >
                        <Fingerprint size={18} strokeWidth={2.1} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-extrabold text-white leading-tight">
                          Fingerprint Lock
                        </h3>
                        <p className="text-[11px] text-[#8E8E93] mt-0.5 truncate">
                          {isBiometricBusy
                            ? 'Verifying with system biometric prompt...'
                            : 'Use device native biometric sensor'}
                        </p>
                      </div>
                    </div>

                    <div
                      className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                      style={{
                        borderColor:
                          activeMethod === 'fingerprint'
                            ? accentColor
                            : '#48484E',
                        backgroundColor:
                          activeMethod === 'fingerprint'
                            ? accentColor
                            : 'transparent',
                      }}
                    >
                      {activeMethod === 'fingerprint' && (
                        <Check size={12} strokeWidth={2.8} color="#FFFFFF" />
                      )}
                    </div>
                  </div>

                  <SmoothCollapse isOpen={Boolean(biometricMessage)} durationMs={190}>
                    <div className="mt-2.5 pt-2.5 border-t border-[#222222] flex items-start gap-2 text-[11px] font-semibold text-[#F59E0B] leading-snug">
                      <AlertTriangle
                        size={13.5}
                        className="shrink-0 mt-0.5 text-[#F59E0B]"
                      />
                      <span>{biometricMessage}</span>
                    </div>
                  </SmoothCollapse>
                </div>
              </div>
            </div>

            <div className="my-4.5 h-[1px] w-full bg-[#242424]" />

            {/* INACTIVITY AUTO-LOCK TIMEOUT */}
            <div
              ref={autoLockAnchorRef}
              className="relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[14px] font-extrabold text-white leading-snug">
                    Auto-Lock Timeout
                  </h3>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setOpenAutoLockDropdown((prev) => !prev)}
                  className="h-[36px] px-3 rounded-[13px] bg-[#101010] border border-[#1E1E1E] hover:border-[#2C2C30] flex items-center gap-1.5 text-[12px] font-bold text-white shrink-0 transition-colors"
                >
                  <span>{currentAutoLock}</span>
                  <ChevronDown
                    size={13.5}
                    strokeWidth={2.3}
                    className={`text-[#9E9EA6] transition-transform duration-200 ${
                      openAutoLockDropdown ? 'rotate-180' : ''
                    }`}
                  />
                </motion.button>
              </div>

              <PortalDropdownMenu
                isOpen={openAutoLockDropdown}
                anchorRef={autoLockAnchorRef}
                onClose={() => setOpenAutoLockDropdown(false)}
                maxHeight={184}
                estimatedHeight={168}
              >
                {autoLockOptions.map((opt) => {
                  const isSelected = currentAutoLock === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        updateSetting({ autoLock: opt });
                        triggerHaptic('light');
                        setOpenAutoLockDropdown(false);
                      }}
                      className="w-full h-[38px] px-3 rounded-[12px] flex items-center justify-between text-[12.5px] font-bold transition-colors hover:bg-white/[0.06]"
                      style={{
                        backgroundColor: isSelected
                          ? `${accentColor}22`
                          : 'transparent',
                        color: isSelected
                          ? 'var(--text-primary)'
                          : 'var(--text-secondary)',
                      }}
                    >
                      <span>{opt}</span>
                      {isSelected && (
                        <Check
                          size={13.5}
                          strokeWidth={2.4}
                          style={{ color: accentColor }}
                        />
                      )}
                    </button>
                  );
                })}
              </PortalDropdownMenu>
            </div>
          </div>

          {/* CARD 2: BACKUP & RESTORE */}
          <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em] mb-1">
                  Backup &amp; Restore
                </h2>
                <p className="text-[11.5px] text-[#8E8E93] leading-[1.35]">
                  Includes wallets, transactions, categories, budgets, goals,
                  theme &amp; preferences
                </p>
              </div>
              <motion.button
                type="button"
                aria-label="Share backup"
                whileTap={{ scale: 0.92 }}
                onClick={handleShareBackup}
                className="w-[44px] h-[44px] rounded-[14px] flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${accentColor}1E` }}
              >
                <Share2 size={18} style={{ color: accentColor }} strokeWidth={2.1} />
              </motion.button>
            </div>

            <div className="space-y-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={handleExportBackup}
                className="w-full bg-[#101010] border border-[#1E1E1E] hover:border-[#2C2C30] rounded-[18px] px-4 py-3.5 flex items-center justify-between transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-[38px] h-[38px] rounded-[12px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${accentColor}1E` }}
                  >
                    <Download
                      size={17.5}
                      style={{ color: accentColor }}
                      strokeWidth={2.1}
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-extrabold text-white leading-tight">
                      Backup Data
                    </h3>
                  </div>
                </div>
                <ChevronRight size={15} className="text-[#737373] shrink-0" />
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={handlePickRestore}
                className="w-full bg-[#101010] border border-[#1E1E1E] hover:border-[#2C2C30] rounded-[18px] px-4 py-3.5 flex items-center justify-between transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-[38px] h-[38px] rounded-[12px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${accentColor}1E` }}
                  >
                    <Upload
                      size={17.5}
                      style={{ color: accentColor }}
                      strokeWidth={2.1}
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-extrabold text-white leading-tight">
                      Restore Backup
                    </h3>
                  </div>
                </div>
                <ChevronRight size={15} className="text-[#737373] shrink-0" />
              </motion.button>
            </div>
          </div>

          {/* CARD 4: CLEAR DATA */}
          <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5">
            <h2 className="text-[15px] font-extrabold text-white tracking-[-0.02em] mb-1">
              Clear Data
            </h2>
            <p className="text-[11.5px] text-[#8E8E93] leading-[1.35] mb-4">
              Permanently erase all transactions, wallets, budgets, and goals
              from this device
            </p>

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => {
                triggerHaptic('warning');
                setDeleteConfirmText('');
                setActiveSheet('clearDataConfirm');
              }}
              className="w-full h-[46px] rounded-[18px] bg-[#281418] border border-[#F53E5F]/35 hover:bg-[#32181D] text-[#F53E5F] text-[13.5px] font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 size={16.5} strokeWidth={2.2} />
              <span>Clear Data</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    );
  }

  /* ============================================================================
   * DEDICATED ABOUT POCKETFY FULL-PAGE VIEW
   * ========================================================================== */
  if (activeSheet === 'about') {
    return (
      <motion.div
        ref={profileContainerRef}
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 18 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-4 pb-[120px] pt-1 overflow-x-hidden"
      >
        {/* Top Back Navigation Header */}
        <div className="flex items-center gap-3 px-1 py-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              triggerHaptic('light');
              closeProfileSubView();
            }}
            className="w-9 h-9 rounded-full shrink-0 aspect-square flex items-center justify-center text-white hover:bg-white/[0.06] transition-colors"
            aria-label="Back to Profile"
          >
            <ArrowLeft size={19} strokeWidth={2.3} />
          </motion.button>
          <h2 className="text-[18px] font-extrabold text-white tracking-[-0.02em]">
            About Pocketfy
          </h2>
        </div>

        {/* 1. HERO CARD */}
        <motion.div
          whileTap={{ scale: 0.992 }}
          onClick={() => triggerHaptic('light')}
          className="bg-[#171717] border border-[#232323] rounded-[30px] p-6 cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-[52px] h-[52px] rounded-[16px] bg-[#101010] border border-[#1E1E1E] flex items-center justify-center shrink-0">
              <PocketfyLogoIcon size={30} color="#ef4056" />
            </div>
            <div className="min-w-0">
              <h3
                data-no-i18n="true"
                className="pocketfy-brand-logo text-[20px] font-extrabold text-white tracking-[-0.02em] leading-tight"
              >
                Pocket<span style={{ color: '#F53E5F' }}>fy</span>
              </h3>
              <p className="text-[12.5px] font-mono-num text-[#8E8E93] font-medium mt-0.5">
                Version {APP_VERSION} (Stable)
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3.5 text-[13.5px] font-medium text-[#9A9AA0] leading-relaxed">
            <p>
              Pocketfy is a modern personal finance and expense tracking application designed to help users manage income, expenses, wallets, budgets, and savings through a clean, intuitive, and distraction-free experience.
            </p>
            <p>
              Built using Google&apos;s Material 3 Expressive design language, Pocketfy focuses on smooth performance, beautiful animations, premium interactions, and a highly customizable user experience.
            </p>
            <p>
              Pocketfy is completely free to use and stores all your data locally on your device, giving you complete privacy and full control over your finances.
            </p>
          </div>
        </motion.div>

        {/* 2. INFORMATION CARD */}
        <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5 space-y-3">
          <h3 className="text-[15.5px] font-extrabold text-white tracking-[-0.01em] px-0.5">
            Information
          </h3>

          <div className="space-y-2">
            {[
              { label: 'Current Version', value: APP_VERSION, mono: true },
              { label: 'Release Channel', value: 'Stable', mono: false },
              { label: 'Platform', value: 'Android', mono: false },
              { label: 'Database', value: 'Local Storage', mono: false },
            ].map((row) => (
              <div
                key={row.label}
                className="bg-[#101010] border border-[#1E1E1E] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3"
              >
                <span className="text-[13px] font-medium text-[#8E8E93]">
                  {row.label}
                </span>
                <span
                  className={`text-[13px] font-extrabold text-white ${
                    row.mono ? 'font-mono-num' : ''
                  }`}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 3. VERSION CARD */}
        <div className="bg-[#171717] border border-[#232323] rounded-[30px] p-5 space-y-3">
          <div className="flex items-center justify-between gap-3 px-0.5">
            <h3 className="text-[15.5px] font-extrabold text-white tracking-[-0.01em]">
              Version
            </h3>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                if (isCheckingVersion) return;
                triggerHaptic('light');
                if (versionCheckTimeoutRef.current) {
                  window.clearTimeout(versionCheckTimeoutRef.current);
                }
                if (versionHideTimeoutRef.current) {
                  window.clearTimeout(versionHideTimeoutRef.current);
                }
                setShowVersionStatusBox(false);
                setIsCheckingVersion(true);

                void checkForUpdate().then((r) => {
                  setIsCheckingVersion(false);
                  if (r.status === 'update') {
                    setLatestVersion(r.info.version);
                    triggerHaptic('success');
                    window.dispatchEvent(
                      new CustomEvent(SHOW_UPDATE_EVENT, { detail: r.info })
                    );
                    return;
                  }
                  setVersionMsg(
                    r.status === 'latest'
                      ? "You're using the latest version."
                      : 'Could not check for updates. Check your internet.'
                  );
                  setShowVersionStatusBox(true);
                  triggerHaptic(r.status === 'latest' ? 'success' : 'warning');
                  versionHideTimeoutRef.current = window.setTimeout(() => {
                    setShowVersionStatusBox(false);
                  }, 2500);
                });
              }}
              aria-label="Check for updates"
              className="w-[52px] h-[36px] rounded-full flex items-center justify-center text-white keep-white shrink-0 border-0 outline-none focus:outline-none transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              <motion.span
                animate={{ rotate: isCheckingVersion ? 360 : 0 }}
                transition={
                  isCheckingVersion
                    ? { duration: 0.65, ease: 'linear', repeat: Infinity }
                    : { duration: 0.2 }
                }
                className="inline-flex items-center justify-center"
              >
                <RefreshCw size={16} strokeWidth={2.2} />
              </motion.span>
            </motion.button>
          </div>

          <div className="space-y-2.5">
            <div className="bg-[#101010] border border-[#1E1E1E] rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium text-[#8E8E93]">
                Current Version
              </span>
              <span className="text-[13px] font-extrabold font-mono-num text-white">
                {APP_VERSION}
              </span>
            </div>

            <div className="bg-[#101010] border border-[#1E1E1E] rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium text-[#8E8E93]">
                Latest Version
              </span>
              <span className="text-[13px] font-extrabold font-mono-num text-white">
                {latestVersion}
              </span>
            </div>
          </div>
        </div>

        {/* Floating Version Check Success SnackBar / Toast */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {showVersionStatusBox && (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 16, scale: 0.96 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    bottom: 'calc(108px + var(--sa-bottom, env(safe-area-inset-bottom, 0px)))',
                  }}
                  className="fixed left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-48px)] max-w-[336px] bg-[#171717] border border-[#28282C] rounded-[18px] px-4 py-3.5 shadow-[0_14px_36px_rgba(0,0,0,0.65)] flex items-center gap-3 pointer-events-none"
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${accentColor}22` }}
                  >
                    <Check
                      size={13.5}
                      strokeWidth={2.6}
                      style={{ color: accentColor }}
                    />
                  </div>
                  <span className="text-[13px] font-bold text-white leading-snug">
                    {versionMsg}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}
      </motion.div>
    );
  }

  return (
    <div
      ref={profileContainerRef}
      className="space-y-4 pb-[120px] pt-2 overflow-x-hidden"
    >
      {/* PROFILE HEADER CARD */}
      <motion.div
        custom={0}
        initial="hidden"
        animate={isActive ? 'visible' : 'hidden'}
        variants={cardFade}
        className="bg-[#171717] border border-[#242424] rounded-[30px] p-6 flex items-center justify-between will-change-[transform,opacity]"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-[52px] h-[52px] rounded-full bg-[#36191E] flex items-center justify-center shrink-0 overflow-hidden">
            {activeSettings.avatarUrl ? (
              <img
                src={activeSettings.avatarUrl}
                alt={activeSettings.userName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              renderAvatarGlyph(activeSettings.avatarPreset || 'user', 22)
            )}
          </div>
          <h2 className="text-[18px] font-extrabold text-white tracking-[-0.02em] truncate">
            {activeSettings.userName}
          </h2>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={openEditProfileSheet}
          aria-label="Edit Profile"
          className="w-[40px] h-[40px] rounded-full text-white inline-flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(245,62,95,0.24)] transition-opacity hover:opacity-95"
          style={{ backgroundColor: accentColor }}
        >
          <Pencil size={18} strokeWidth={2.1} />
        </motion.button>
      </motion.div>

      {/* UNIFIED SETTINGS & SECURITY CARD */}
      <motion.div
        custom={1}
        initial="hidden"
        animate={isActive ? 'visible' : 'hidden'}
        variants={cardFade}
        className="w-full bg-[#171717] border border-[#242424] rounded-[30px] p-2 flex flex-col will-change-[transform,opacity]"
      >
        <motion.button
          whileTap={{ scale: 0.985 }}
          type="button"
          onClick={() => {
            triggerHaptic('light');
            openProfileSubView('settings');
          }}
          className="w-full h-[60px] rounded-[22px] px-4 text-left bg-transparent hover:bg-white/[0.03] active:bg-white/[0.06] border-0 outline-none focus:outline-none focus-visible:outline-none ring-0 flex items-center justify-between transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0 pr-2">
            <div className="w-[40px] h-[40px] rounded-[13px] bg-[#121212] flex items-center justify-center shrink-0">
              <Settings
                size={18}
                style={{ color: accentColor }}
                strokeWidth={2}
              />
            </div>
            <h3 className="text-[15px] font-bold text-white leading-none">
              Settings
            </h3>
          </div>
          <ChevronRight size={16} className="text-[#737373] shrink-0" />
        </motion.button>

        <div className="mx-4 my-1 h-[1px] bg-[#222225]" />

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="button"
          onClick={() => {
            triggerHaptic('light');
            openProfileSubView('securityBackup');
          }}
          className="w-full h-[60px] rounded-[22px] px-4 text-left bg-transparent hover:bg-white/[0.03] active:bg-white/[0.06] border-0 outline-none focus:outline-none focus-visible:outline-none ring-0 flex items-center justify-between transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0 pr-2">
            <div className="w-[40px] h-[40px] rounded-[13px] bg-[#121212] flex items-center justify-center shrink-0">
              <ShieldCheck
                size={18}
                style={{ color: accentColor }}
                strokeWidth={2}
              />
            </div>
            <h3 className="text-[15px] font-bold text-white leading-none">
              Security &amp; Backup
            </h3>
          </div>
          <ChevronRight size={16} className="text-[#737373] shrink-0" />
        </motion.button>
      </motion.div>

      {/* ABOUT POCKETFY CARD */}
      <motion.button
        custom={2}
        initial="hidden"
        animate={isActive ? 'visible' : 'hidden'}
        variants={cardFade}
        whileTap={{ scale: 0.985 }}
        type="button"
        onClick={() => {
          triggerHaptic('light');
          openProfileSubView('about');
        }}
        className="w-full text-left bg-[#171717] border border-[#242424] hover:bg-[#1B1B1B] rounded-[30px] p-6 flex items-center justify-between transition-colors will-change-[transform,opacity]"
      >
        <div className="flex items-center gap-3.5 min-w-0 pr-2">
          <div className="w-[40px] h-[40px] rounded-[13px] bg-[#121212] flex items-center justify-center shrink-0">
            <InfoCircle size={20} style={{ color: accentColor }} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-bold text-white leading-tight">
              About Pocketfy
            </h3>
            <p className="text-[11.5px] text-[#8E8E8E] font-medium truncate mt-0.5">
              Version {APP_VERSION} (Stable)
            </p>
          </div>
        </div>
        <ChevronRight size={16} className="text-[#737373] shrink-0" />
      </motion.button>

      {/* DEVELOPER CARD */}
      <motion.div
        custom={3}
        initial="hidden"
        animate={isActive ? 'visible' : 'hidden'}
        variants={cardFade}
        className="bg-[#171717] border border-[#242424] rounded-[30px] p-6 will-change-[transform,opacity]"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-[40px] h-[40px] rounded-[13px] bg-[#121212] flex items-center justify-center shrink-0">
            <Code2 size={16.5} style={{ color: accentColor }} strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-[11.5px] text-[#8E8E8E] font-medium">
              Developer
            </p>
            <h3 className="text-[15.5px] font-extrabold text-white leading-tight mt-0.5">
              Anik
            </h3>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {/* GitHub */}
          <motion.a
            whileTap={{ scale: 0.985 }}
            href="https://github.com/aonexyz"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHaptic('light')}
            className="bg-[#121212] border border-[#1C1C1C] hover:bg-[#181818] rounded-[17px] px-3.5 py-3 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-[37px] h-[37px] rounded-[11px] flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Github size={16.5} strokeWidth={2} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-white leading-tight">
                  GitHub
                </p>
                <p className="text-[11px] font-mono-num text-[#8E8E8E] mt-0.5">
                  @aonexyz
                </p>
              </div>
            </div>
            <ExternalLink size={14} className="text-[#737373]" />
          </motion.a>

          {/* X */}
          <motion.a
            whileTap={{ scale: 0.985 }}
            href="https://x.com/aone_xyz"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHaptic('light')}
            className="bg-[#121212] border border-[#1C1C1C] hover:bg-[#181818] rounded-[17px] px-3.5 py-3 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-[37px] h-[37px] rounded-[11px] flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <XSocial size={15} strokeWidth={2} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-white leading-tight">
                  X
                </p>
                <p className="text-[11px] font-mono-num text-[#8E8E8E] mt-0.5">
                  @aone_xyz
                </p>
              </div>
            </div>
            <ExternalLink size={14} className="text-[#737373]" />
          </motion.a>

          {/* Discord */}
          <motion.a
            whileTap={{ scale: 0.985 }}
            href="https://discord.com/users/1302137920932548608"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHaptic('light')}
            className="bg-[#121212] border border-[#1C1C1C] hover:bg-[#181818] rounded-[17px] px-3.5 py-3 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-[37px] h-[37px] rounded-[11px] flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Discord size={16.5} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-white leading-tight">
                  Discord
                </p>
                <p className="text-[11px] font-mono-num text-[#8E8E8E] mt-0.5">
                  @aone_xyz
                </p>
              </div>
            </div>
            <ExternalLink size={14} className="text-[#737373]" />
          </motion.a>
        </div>
      </motion.div>

      <input
        ref={importInputRef}
        type="file"
        onChange={handleImportBackup}
        className="hidden"
      />

      {/* Status Toast Banner */}
      <AnimatePresence>
        {statusBanner && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-3.5 left-1/2 -translate-x-1/2 z-50 bg-[#171717] border border-[#2A2A2A] text-white text-[12px] font-bold px-3.5 py-2 rounded-full shadow-2xl"
          >
            {statusBanner}
          </motion.div>
        )}
      </AnimatePresence>

      {/* PORTALED PROFILE SHEETS & MODALS */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>

      {/* PIN LOCK CREATE / CONFIRM / CHANGE / DISABLE MODAL */}
      <AnimatePresence>
        {activeSheet === 'pinModal' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[360px] bg-[#171717] border border-[#262626] rounded-[28px] p-5 will-change-[transform,opacity]"
            >
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-[17px] font-extrabold text-white">
                  {pinDialogMode === 'disable'
                    ? 'Disable PIN Lock'
                    : pinDialogMode === 'change'
                    ? 'Change Security PIN'
                    : 'Set Up PIN Lock'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveSheet('securityBackup')}
                  className="w-7 h-7 rounded-full bg-[#222222] flex items-center justify-center text-[#A0A0A6] hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>

              <p className="text-[12px] text-[#8E8E93]">
                {pinStep === 'verifyCurrent'
                  ? 'Enter your current 4-digit PIN to verify your identity.'
                  : pinStep === 'create'
                  ? 'Create a 4-digit security PIN.'
                  : 'Re-enter your 4-digit PIN to confirm.'}
              </p>

              {/* 4 PIN Indicators + Hidden/Overlay Numeric Input (4 digits only) */}
              <div
                onClick={() => pinInputRef.current?.focus()}
                className="relative mt-4 bg-[#101010] border border-[#262626] focus-within:border-[#38383E] rounded-[18px] py-4 px-4 flex flex-col items-center justify-center cursor-text transition-colors"
              >
                <div className="flex items-center justify-center gap-4">
                  {Array.from({ length: 4 }).map((_, idx) => {
                    const filled = idx < pinDraft.length;
                    return (
                      <motion.div
                        key={idx}
                        animate={{
                          scale: filled ? 1.14 : 1,
                          backgroundColor: filled
                            ? accentColor
                            : 'rgba(255,255,255,0.12)',
                          borderColor: filled
                            ? accentColor
                            : 'rgba(255,255,255,0.24)',
                        }}
                        transition={{ duration: 0.15 }}
                        className="w-3.5 h-3.5 rounded-full border"
                        style={{
                          boxShadow: filled
                            ? `0 0 12px ${accentColor}66`
                            : 'none',
                        }}
                      />
                    );
                  })}
                </div>

                <input
                  ref={pinInputRef}
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoFocus
                  maxLength={4}
                  value={pinDraft}
                  onChange={(e) => {
                    const nextVal = e.target.value
                      .replace(/\D/g, '')
                      .slice(0, 4);
                    setPinDraft(nextVal);
                    setPinError(null);
                  }}
                  aria-label="4-digit PIN"
                  className=" inset-0 w-full h-full opacity-0 cursor-text"
                  style={{ position: 'absolute' }}
                />
              </div>

              {pinError && (
                <p className="mt-2 text-center text-[11.5px] font-bold text-[#F53E5F]">
                  {pinError}
                </p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSheet('securityBackup')}
                  className="h-[42px] rounded-full bg-[#101010] border border-[#262626] text-white font-bold text-[12.5px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pinStep === 'verifyCurrent') {
                      if (!/^\d{4}$/.test(pinDraft)) {
                        triggerHaptic('warning');
                        setPinError('Please enter all 4 digits.');
                        return;
                      }
                      const expectedPin = (
                        activeSettings.pinCode || ''
                      ).slice(0, 4);
                      if (pinDraft !== expectedPin) {
                        triggerHaptic('warning');
                        setPinError('Incorrect current PIN.');
                        setPinDraft('');
                        return;
                      }
                      if (pinDialogMode === 'disable') {
                        updateSetting({
                          appLockEnabled: false,
                          appLockMethod: undefined,
                          pinLock: false,
                          pinCode: '',
                          pinLength: 4,
                        });
                        triggerHaptic('success');
                        setActiveSheet('securityBackup');
                        triggerBanner('PIN Lock disabled');
                        return;
                      }
                      setPinDraft('');
                      setPinStep('create');
                      return;
                    }

                    if (pinStep === 'create') {
                      if (!/^\d{4}$/.test(pinDraft)) {
                        triggerHaptic('warning');
                        setPinError('Please enter all 4 digits.');
                        return;
                      }
                      setPinFirstEntry(pinDraft);
                      setPinDraft('');
                      setPinStep('confirm');
                      return;
                    }

                    if (pinStep === 'confirm') {
                      if (!/^\d{4}$/.test(pinDraft)) {
                        triggerHaptic('warning');
                        setPinError('Please enter all 4 digits.');
                        return;
                      }
                      if (pinDraft !== pinFirstEntry) {
                        triggerHaptic('warning');
                        setPinError('PINs do not match. Try again.');
                        setPinDraft('');
                        return;
                      }
                      updateSetting({
                        appLockEnabled: true,
                        appLockMethod: 'pin',
                        pinLock: true,
                        biometricLock: false,
                        pinCode: pinDraft,
                        pinLength: 4,
                      });
                      triggerHaptic('success');
                      setActiveSheet('securityBackup');
                      triggerBanner(
                        pinDialogMode === 'change'
                          ? 'PIN updated successfully'
                          : 'PIN Lock enabled'
                      );
                    }
                  }}
                  className="h-[42px] rounded-full text-white font-extrabold text-[12.5px] keep-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {pinStep === 'verifyCurrent'
                    ? pinDialogMode === 'disable'
                      ? 'Verify & Disable'
                      : 'Next'
                    : pinStep === 'create'
                    ? 'Continue'
                    : 'Confirm PIN'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CLEAR DATA CONFIRMATION MODAL (Requires typing DELETE) */}
      <AnimatePresence>
        {activeSheet === 'clearDataConfirm' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[360px] bg-[#171717] border border-[#262626] rounded-[28px] p-5 text-center will-change-[transform,opacity]"
            >
              <div className="w-12 h-12 rounded-[16px] bg-[#2C161A] flex items-center justify-center text-[#F53E5F] mx-auto">
                <Trash2 size={20} />
              </div>
              <h3 className="mt-3 text-[17px] font-extrabold text-white">
                Clear All Pocketfy Data?
              </h3>
              <p className="mt-1.5 text-[12px] text-[#A6A6A6] leading-relaxed">
                This will permanently erase all wallets, transactions, budgets,
                and savings goals. <strong className="text-white">This action cannot be undone.</strong>
              </p>

              <div className="mt-4 text-left">
                <label className="block text-[11px] font-bold text-[#8E8E93] mb-1.5">
                  Type <span className="text-[#F53E5F] font-mono-num">DELETE</span> below to confirm:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full h-[42px] bg-[#101010] border border-[#262626] rounded-[14px] px-3.5 text-[13px] font-extrabold font-mono-num text-white placeholder-[#5E5E63] focus:outline-none"
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSheet('securityBackup')}
                  className="h-[42px] rounded-full bg-[#101010] border border-[#262626] text-white font-bold text-[12.5px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                  onClick={() => {
                    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
                      return;
                    }
                    if (onClearAllData) {
                      onClearAllData();
                    } else {
                      onResetApp?.();
                    }
                    setActiveSheet(null);
                    triggerBanner('All data cleared');
                  }}
                  className="h-[42px] rounded-full bg-[#F53E5F] text-white font-extrabold text-[12.5px] disabled:opacity-35 keep-white transition-opacity"
                >
                  Erase Data
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RESET APP CONFIRMATION MODAL */}
      <AnimatePresence>
        {activeSheet === 'resetConfirm' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[350px] bg-[#171717] border border-[#262626] rounded-[28px] p-5 text-center will-change-[transform,opacity]"
            >
              <div className="w-12 h-12 rounded-[16px] bg-[#2C161A] flex items-center justify-center text-[#F53E5F] mx-auto">
                <Trash2 size={20} />
              </div>
              <h3 className="mt-3 text-[17px] font-extrabold text-white">
                Are you sure you want to reset?
              </h3>
              <p className="mt-1.5 text-[12.5px] text-[#A6A6A6]">
                All local preferences and custom records will be restored to
                factory defaults.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSheet('settings')}
                  className="h-[40px] rounded-full bg-[#121212] border border-[#262626] text-white font-bold text-[12.5px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('pocketfy_v5_demo_store');
                    localStorage.removeItem('pocketfy_home_v2_store');
                    updateSetting({
                      userName: 'Anik',
                      accentColor: '#F53E5F',
                      currencySymbol: '৳',
                      currencyCode: 'BDT',
                      language: 'English',
                      themeMode: 'AMOLED Dark',
                    });
                    onResetApp?.();
                    setActiveSheet(null);
                    triggerBanner('App reset to defaults');
                  }}
                  className="h-[40px] rounded-full text-white font-bold text-[12.5px]"
                  style={{ backgroundColor: accentColor }}
                >
                  Reset
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

          </>,
          document.body
        )}
    </div>
  );
};
