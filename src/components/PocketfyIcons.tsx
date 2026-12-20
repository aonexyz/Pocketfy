import React from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import {
  Add01Icon,
  Airplane01Icon,
  Alert02Icon,
  Archive01Icon,
  ArrowDataTransferHorizontalIcon,
  ArrowDown01Icon,
  ArrowDown02Icon,
  ArrowLeft01Icon,
  ArrowLeft02Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  Award01Icon,
  Baby01Icon,
  BankIcon,
  BicycleIcon,
  Bone01Icon,
  BookOpen01Icon,
  Briefcase01Icon,
  Building03Icon,
  Bus01Icon,
  Calendar03Icon,
  Camera01Icon,
  Cancel01Icon,
  Car01Icon,
  Cash01Icon,
  ChartLineData01Icon,
  Clock01Icon,
  Coffee01Icon,
  Coins01Icon,
  ComputerTerminal01Icon,
  Copy01Icon,
  CpuIcon,
  CreditCardIcon,
  CrownIcon,
  Delete02Icon,
  Diamond02Icon,
  Download01Icon,
  DrinkIcon,
  Dumbbell01Icon,
  Eraser01Icon,
  FavouriteIcon,
  File02Icon,
  Film01Icon,
  FingerPrintIcon,
  FireIcon,
  Folder01Icon,
  GameController01Icon,
  GiftIcon,
  GithubIcon,
  Globe02Icon,
  HammerIcon,
  HardDriveIcon,
  HashtagIcon,
  HeadphonesIcon,
  Home01Icon,
  IceCream01Icon,
  Invoice01Icon,
  JusticeScale01Icon,
  LaptopIcon,
  LinkSquare02Icon,
  LockPasswordIcon,
  Medicine02Icon,
  Moon02Icon,
  Mortarboard02Icon,
  MusicNote01Icon,
  NewTwitterIcon,
  Notification01Icon,
  PackageIcon,
  PaintBoardIcon,
  PencilEdit02Icon,
  PercentCircleIcon,
  PieChartIcon as HugePieChartIcon,
  PiggyBankIcon,
  Pizza01Icon,
  PrinterIcon,
  RepeatIcon,
  Restaurant01Icon,
  Rocket01Icon,
  RotateLeft01Icon,
  SaladIcon,
  Scissor01Icon,
  Search01Icon,
  SecurityCheckIcon,
  SentIcon,
  Settings01Icon,
  ShapesIcon,
  Share08Icon,
  Shield01Icon,
  ShoppingBag01Icon,
  ShoppingCart01Icon,
  SlidersHorizontalIcon,
  SmartPhone01Icon,
  SmartPhone02Icon,
  SmileIcon,
  Sofa01Icon,
  SourceCodeIcon,
  SparklesIcon,
  StarIcon,
  Stethoscope02Icon,
  Store01Icon,
  Sun03Icon,
  TShirtIcon,
  Tag01Icon,
  Target03Icon,
  Ticket01Icon,
  Tick02Icon,
  Train01Icon,
  UmbrellaIcon,
  Upload01Icon,
  UserGroupIcon,
  UserIcon,
  Wallet01Icon,
  Watch01Icon,
  Wifi01Icon,
  Wrench01Icon,
  ZapIcon,
} from '@hugeicons/core-free-icons';

export interface PocketfyIconProps {
  size?: number | string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
  color?: string;
}

function createHugeIcon(
  iconData: IconSvgElement,
  displayName: string
): React.FC<PocketfyIconProps> {
  const Component: React.FC<PocketfyIconProps> = React.memo(
    ({ size = 18, strokeWidth = 2, className = '', style, color }) => (
      <HugeiconsIcon
        icon={iconData}
        size={size}
        strokeWidth={strokeWidth}
        color={color || 'currentColor'}
        className={`shrink-0 ${className}`}
        style={style}
      />
    )
  );
  Component.displayName = displayName;
  return Component;
}

// Navigation & Core Actions
export const Home = createHugeIcon(Home01Icon, 'Home');
export const Wallet = createHugeIcon(Wallet01Icon, 'Wallet');
export const PieChart = createHugeIcon(HugePieChartIcon, 'PieChart');
export const User = createHugeIcon(UserIcon, 'User');
export const Plus = createHugeIcon(Add01Icon, 'Plus');
export const Search = createHugeIcon(Search01Icon, 'Search');
export const X = createHugeIcon(Cancel01Icon, 'X');
export const Check = createHugeIcon(Tick02Icon, 'Check');
export const SlidersHorizontal = createHugeIcon(
  SlidersHorizontalIcon,
  'SlidersHorizontal'
);

// Chevrons & Directional Arrows
export const ChevronLeft = createHugeIcon(ArrowLeft01Icon, 'ChevronLeft');
export const ChevronRight = createHugeIcon(ArrowRight01Icon, 'ChevronRight');
export const ChevronUp = createHugeIcon(ArrowUp01Icon, 'ChevronUp');
export const ChevronDown = createHugeIcon(ArrowDown01Icon, 'ChevronDown');
export const ArrowLeft = createHugeIcon(ArrowLeft02Icon, 'ArrowLeft');
export const ArrowUp = createHugeIcon(ArrowUp02Icon, 'ArrowUp');
export const ArrowDown = createHugeIcon(ArrowDown02Icon, 'ArrowDown');
export const ArrowLeftRight = createHugeIcon(
  ArrowDataTransferHorizontalIcon,
  'ArrowLeftRight'
);

// Common UI & Record Actions
export const Calendar = createHugeIcon(Calendar03Icon, 'Calendar');
export const Clock = createHugeIcon(Clock01Icon, 'Clock');
export const Trash2 = createHugeIcon(Delete02Icon, 'Trash2');
export const Pencil = createHugeIcon(PencilEdit02Icon, 'Pencil');
const RefreshGlyph: React.FC<PocketfyIconProps> = React.memo(
  ({ size = 18, strokeWidth = 2.2, className = '', style, color }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ color: color || 'currentColor', ...style }}
    >
      <path
        d="M4.45 11.2A7.7 7.7 0 0 1 19.2 9M19.2 4.6V9H14.8"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.55 12.8A7.7 7.7 0 0 1 4.8 15M4.8 19.4V15H9.2"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
);
RefreshGlyph.displayName = 'RefreshCw';

export const RotateCcw = RefreshGlyph;
export const RefreshCw = RefreshGlyph;
export const Copy = createHugeIcon(Copy01Icon, 'Copy');
export const Archive = createHugeIcon(Archive01Icon, 'Archive');
export const Share2 = createHugeIcon(Share08Icon, 'Share2');
export const Printer = createHugeIcon(PrinterIcon, 'Printer');
export const Download = createHugeIcon(Download01Icon, 'Download');
export const Upload = createHugeIcon(Upload01Icon, 'Upload');
export const Send = createHugeIcon(SentIcon, 'Send');
export const ExternalLink = createHugeIcon(LinkSquare02Icon, 'ExternalLink');

// Categories, Finance & Lifestyle
export const Folder = createHugeIcon(Folder01Icon, 'Folder');
export const Tag = createHugeIcon(Tag01Icon, 'Tag');
export const Target = createHugeIcon(Target03Icon, 'Target');
export const Utensils = createHugeIcon(Restaurant01Icon, 'Utensils');
export const Pizza = createHugeIcon(Pizza01Icon, 'Pizza');
export const Coffee = createHugeIcon(Coffee01Icon, 'Coffee');
export const Salad = createHugeIcon(SaladIcon, 'Salad');
export const IceCreamCone = createHugeIcon(IceCream01Icon, 'IceCreamCone');
export const Wine = createHugeIcon(DrinkIcon, 'Wine');
export const Bus = createHugeIcon(Bus01Icon, 'Bus');
export const Car = createHugeIcon(Car01Icon, 'Car');
export const Bike = createHugeIcon(BicycleIcon, 'Bike');
export const TrainFront = createHugeIcon(Train01Icon, 'TrainFront');
export const Plane = createHugeIcon(Airplane01Icon, 'Plane');
export const Flame = createHugeIcon(FireIcon, 'Flame');
export const Sofa = createHugeIcon(Sofa01Icon, 'Sofa');
export const Building2 = createHugeIcon(Building03Icon, 'Building2');
export const FileText = createHugeIcon(File02Icon, 'FileText');
export const Receipt = createHugeIcon(Invoice01Icon, 'Receipt');
export const ShoppingBag = createHugeIcon(ShoppingBag01Icon, 'ShoppingBag');
export const ShoppingCart = createHugeIcon(ShoppingCart01Icon, 'ShoppingCart');
export const Shirt = createHugeIcon(TShirtIcon, 'Shirt');
export const Gem = createHugeIcon(Diamond02Icon, 'Gem');
export const Watch = createHugeIcon(Watch01Icon, 'Watch');
export const HeartPulse = createHugeIcon(FavouriteIcon, 'HeartPulse');
export const HeartHandshake = createHugeIcon(FavouriteIcon, 'HeartHandshake');
export const Stethoscope = createHugeIcon(Stethoscope02Icon, 'Stethoscope');
export const Pill = createHugeIcon(Medicine02Icon, 'Pill');
export const Dumbbell = createHugeIcon(Dumbbell01Icon, 'Dumbbell');
export const Wifi = createHugeIcon(Wifi01Icon, 'Wifi');
export const Smartphone = createHugeIcon(SmartPhone01Icon, 'Smartphone');
export const Laptop = createHugeIcon(LaptopIcon, 'Laptop');
export const Headphones = createHugeIcon(HeadphonesIcon, 'Headphones');
export const Camera = createHugeIcon(Camera01Icon, 'Camera');
export const Clapperboard = createHugeIcon(Film01Icon, 'Clapperboard');
export const Film = createHugeIcon(Film01Icon, 'Film');
export const Gamepad2 = createHugeIcon(GameController01Icon, 'Gamepad2');
export const Music = createHugeIcon(MusicNote01Icon, 'Music');
export const Ticket = createHugeIcon(Ticket01Icon, 'Ticket');
export const GraduationCap = createHugeIcon(Mortarboard02Icon, 'GraduationCap');
export const BookOpen = createHugeIcon(BookOpen01Icon, 'BookOpen');
export const Briefcase = createHugeIcon(Briefcase01Icon, 'Briefcase');
export const Banknote = createHugeIcon(Cash01Icon, 'Banknote');
export const Coins = createHugeIcon(Coins01Icon, 'Coins');
export const CreditCard = createHugeIcon(CreditCardIcon, 'CreditCard');
export const Landmark = createHugeIcon(BankIcon, 'Landmark');
export const PiggyBank = createHugeIcon(PiggyBankIcon, 'PiggyBank');
export const TrendingUp = createHugeIcon(ChartLineData01Icon, 'TrendingUp');
export const Percent = createHugeIcon(PercentCircleIcon, 'Percent');
export const Store = createHugeIcon(Store01Icon, 'Store');
export const Gift = createHugeIcon(GiftIcon, 'Gift');
export const Users = createHugeIcon(UserGroupIcon, 'Users');
export const Baby = createHugeIcon(Baby01Icon, 'Baby');
export const PawPrint = createHugeIcon(Bone01Icon, 'PawPrint');
export const Shield = createHugeIcon(Shield01Icon, 'Shield');
export const ShieldCheck = createHugeIcon(SecurityCheckIcon, 'ShieldCheck');
export const Umbrella = createHugeIcon(UmbrellaIcon, 'Umbrella');
export const Wrench = createHugeIcon(Wrench01Icon, 'Wrench');
export const Hammer = createHugeIcon(HammerIcon, 'Hammer');
export const Package = createHugeIcon(PackageIcon, 'Package');
export const Globe = createHugeIcon(Globe02Icon, 'Globe');
export const Rocket = createHugeIcon(Rocket01Icon, 'Rocket');
export const Award = createHugeIcon(Award01Icon, 'Award');
export const AlertTriangle = createHugeIcon(Alert02Icon, 'AlertTriangle');
export const Repeat = createHugeIcon(RepeatIcon, 'Repeat');
export const Zap = createHugeIcon(ZapIcon, 'Zap');
export const Scissors = createHugeIcon(Scissor01Icon, 'Scissors');

// Settings, Profile & Picker Icons
export const Bell = createHugeIcon(Notification01Icon, 'Bell');
export const Lock = createHugeIcon(LockPasswordIcon, 'Lock');
export const Moon = createHugeIcon(Moon02Icon, 'Moon');
export const Sun = createHugeIcon(Sun03Icon, 'Sun');
export const Sparkles = createHugeIcon(SparklesIcon, 'Sparkles');
export const Smile = createHugeIcon(SmileIcon, 'Smile');
export const Shapes = createHugeIcon(ShapesIcon, 'Shapes');
export const Settings = createHugeIcon(Settings01Icon, 'Settings');
export const Star = createHugeIcon(StarIcon, 'Star');
export const Crown = createHugeIcon(CrownIcon, 'Crown');
export const Fingerprint = createHugeIcon(FingerPrintIcon, 'Fingerprint');
export const Vibrate = createHugeIcon(SmartPhone02Icon, 'Vibrate');
export const Eraser = createHugeIcon(Eraser01Icon, 'Eraser');
export const HardDrive = createHugeIcon(HardDriveIcon, 'HardDrive');
export const Scale = createHugeIcon(JusticeScale01Icon, 'Scale');
export const Palette = createHugeIcon(PaintBoardIcon, 'Palette');
export const Cpu = createHugeIcon(CpuIcon, 'Cpu');
export const Hash = createHugeIcon(HashtagIcon, 'Hash');
export const Github = createHugeIcon(GithubIcon, 'Github');
export const Terminal = createHugeIcon(ComputerTerminal01Icon, 'Terminal');
export const Code2 = createHugeIcon(SourceCodeIcon, 'Code2');
export const XSocial = createHugeIcon(NewTwitterIcon, 'XSocial');

export const Discord: React.FC<PocketfyIconProps> = React.memo(
  ({ size = 18, className = '', style, color }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ color: color || 'currentColor', ...style }}
    >
      <path
        d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
        fill="currentColor"
      />
    </svg>
  )
);
Discord.displayName = 'Discord';

export const PocketfyLogoIcon: React.FC<{
  size?: number | string;
  color?: string;
  className?: string;
}> = React.memo(({ size = 20, color = '#ef4056', className = '' }) => {
  const computedWidth =
    typeof size === 'number'
      ? Math.round(size * (512 / 456.2) * 100) / 100
      : size;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 28 512 456.2"
      width={computedWidth}
      height={size}
      className={`shrink-0 block ${className}`}
      aria-label="Pocketfy Logo"
    >
      <path
        d="M402.2 218.3 280.1 333.1c-6.1 6.4-14.5 10-23.4 9.9-9.4.2-18.4-3.3-25.1-9.9L111.3 218.3c-13.5-14.1-13.5-36.2 0-50.3 13.4-12.6 35.9-14.4 49.4 0l96 92.5 97.9-92.5c12.6-14.4 35-12.6 47.9 0 12.6 14.4 12.6 35.9 0 50.3M464.1 28H49.4C22.7 27.4.6 48.5 0 75.2v153.9c0 139.1 114.8 255 256.8 255 140.7-.4 254.7-114.3 255.2-255V75.5c.1-26.1-20.9-47.4-47.1-47.6-.2 0-.5 0-.8.1"
        fill={color}
        fillRule="evenodd"
        clipRule="evenodd"
      />
    </svg>
  );
});
PocketfyLogoIcon.displayName = 'PocketfyLogoIcon';

export const InfoCircle: React.FC<PocketfyIconProps> = React.memo(
  ({ size = 18, className = '', style, color }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ color: color || 'currentColor', ...style }}
    >
      <circle cx="12" cy="12" r="9.1" stroke="currentColor" strokeWidth="2.2" />
      <path d="M12 16.6V11.2" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      <circle cx="12" cy="7.9" r="1.3" fill="currentColor" />
    </svg>
  )
);
InfoCircle.displayName = 'InfoCircle';

export const Info: React.FC<PocketfyIconProps> = React.memo(
  ({ size = 18, strokeWidth = 2, className = '', style, color }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ color: color || 'currentColor', ...style }}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
      <path
        d="M12 16V11.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <circle cx="12" cy="8.25" r="1" fill="currentColor" />
    </svg>
  )
);
Info.displayName = 'Info';

