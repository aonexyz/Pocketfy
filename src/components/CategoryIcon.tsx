import React from 'react';
import {
  AlertTriangle,
  Award,
  Baby,
  Banknote,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Camera,
  Car,
  Clapperboard,
  Coffee,
  Coins,
  CreditCard,
  Dumbbell,
  FileText,
  Film,
  Flame,
  Folder,
  Gamepad2,
  Gem,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  HeartHandshake,
  HeartPulse,
  Home,
  IceCreamCone,
  Landmark,
  Laptop,
  Music,
  Package,
  PawPrint,
  Percent,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  Receipt,
  Repeat,
  Rocket,
  Salad,
  Scissors,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sofa,
  Sparkles,
  Stethoscope,
  Store,
  Tag,
  Target,
  Ticket,
  TrainFront,
  TrendingUp,
  Umbrella,
  Users,
  Utensils,
  Wallet,
  Watch,
  Wifi,
  Wine,
  Wrench,
  Zap,
} from './PocketfyIcons';

export const MATERIAL_CATEGORY_ICONS = [
  'folder',
  'tag',
  'target',
  'utensils',
  'pizza',
  'coffee',
  'salad',
  'ice-cream',
  'wine',
  'shopping-cart',
  'shopping-bag',
  'shirt',
  'gem',
  'watch',
  'bus',
  'car',
  'bike',
  'train',
  'plane',
  'flame',
  'home',
  'sofa',
  'building',
  'file-text',
  'receipt',
  'zap',
  'wifi',
  'smartphone',
  'laptop',
  'headphones',
  'camera',
  'clapperboard',
  'gamepad',
  'music',
  'ticket',
  'heart-pulse',
  'stethoscope',
  'pill',
  'dumbbell',
  'sparkles',
  'scissors',
  'graduation-cap',
  'book-open',
  'briefcase',
  'banknote',
  'coins',
  'wallet',
  'credit-card',
  'landmark',
  'piggy-bank',
  'trending-up',
  'percent',
  'store',
  'gift',
  'users',
  'baby',
  'paw-print',
  'heart-handshake',
  'shield',
  'umbrella',
  'wrench',
  'hammer',
  'package',
  'globe',
  'rocket',
  'award',
  'alert-triangle',
  'repeat',
] as const;

export const CATEGORY_ICON_DEFAULT_NAMES: Record<
  (typeof MATERIAL_CATEGORY_ICONS)[number],
  string
> = {
  folder: 'General',
  tag: 'Tags',
  target: 'Target',
  utensils: 'Food',
  pizza: 'Pizza',
  coffee: 'Coffee',
  salad: 'Salad',
  'ice-cream': 'Ice Cream',
  wine: 'Drinks',
  'shopping-cart': 'Groceries',
  'shopping-bag': 'Shopping',
  shirt: 'Clothing',
  gem: 'Jewelry',
  watch: 'Watch',
  bus: 'Transport',
  car: 'Car',
  bike: 'Bike',
  train: 'Train',
  plane: 'Travel',
  flame: 'Fuel',
  home: 'Rent',
  sofa: 'Furniture',
  building: 'Housing',
  'file-text': 'Bills',
  receipt: 'Taxes',
  zap: 'Utilities',
  wifi: 'Internet',
  smartphone: 'Phone',
  laptop: 'Electronics',
  headphones: 'Audio',
  camera: 'Photography',
  clapperboard: 'Entertainment',
  gamepad: 'Gaming',
  music: 'Music',
  ticket: 'Events',
  'heart-pulse': 'Health',
  stethoscope: 'Medical',
  pill: 'Pharmacy',
  dumbbell: 'Fitness',
  sparkles: 'Beauty',
  scissors: 'Salon',
  'graduation-cap': 'Education',
  'book-open': 'Books',
  briefcase: 'Office',
  banknote: 'Salary',
  coins: 'Cashback',
  wallet: 'Allowance',
  'credit-card': 'Card Payment',
  landmark: 'Banking',
  'piggy-bank': 'Savings',
  'trending-up': 'Investment',
  percent: 'Commission',
  store: 'Business',
  gift: 'Gift',
  users: 'Family',
  baby: 'Kids',
  'paw-print': 'Pets',
  'heart-handshake': 'Charity',
  shield: 'Insurance',
  umbrella: 'Protection',
  wrench: 'Maintenance',
  hammer: 'Repairs',
  package: 'Miscellaneous',
  globe: 'Online',
  rocket: 'Startup',
  award: 'Scholarship',
  'alert-triangle': 'Emergency',
  repeat: 'Subscriptions',
};

interface CategoryIconProps {
  icon: string;
  color: string;
  emoji?: string;
  useEmoji?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const CategoryGlyph: React.FC<{
  icon: string;
  size?: number;
  emoji?: string;
  useEmoji?: boolean;
}> = React.memo(({ icon, size = 18, emoji, useEmoji }) => {
    if (useEmoji && emoji) {
      return (
        <span
          className="leading-none select-none inline-flex items-center justify-center"
          style={{ fontSize: `${Math.round(size)}px` }}
        >
          {emoji}
        </span>
      );
    }
    const stroke = 2;
    switch (icon) {
      case 'folder':
        return <Folder size={size} strokeWidth={stroke} />;
      case 'tag':
        return <Tag size={size} strokeWidth={stroke} />;
      case 'target':
      case 'budget':
        return <Target size={size} strokeWidth={stroke} />;
      case 'utensils':
        return <Utensils size={size} strokeWidth={stroke} />;
      case 'pizza':
        return <Pizza size={size} strokeWidth={stroke} />;
      case 'coffee':
        return <Coffee size={size} strokeWidth={stroke} />;
      case 'salad':
        return <Salad size={size} strokeWidth={stroke} />;
      case 'ice-cream':
        return <IceCreamCone size={size} strokeWidth={stroke} />;
      case 'wine':
        return <Wine size={size} strokeWidth={stroke} />;
      case 'bus':
        return <Bus size={size} strokeWidth={stroke} />;
      case 'car':
        return <Car size={size} strokeWidth={stroke} />;
      case 'bike':
        return <Bike size={size} strokeWidth={stroke} />;
      case 'train':
        return <TrainFront size={size} strokeWidth={stroke} />;
      case 'plane':
        return <Plane size={size} strokeWidth={stroke} />;
      case 'flame':
        return <Flame size={size} strokeWidth={stroke} />;
      case 'home':
        return <Home size={size} strokeWidth={stroke} />;
      case 'sofa':
        return <Sofa size={size} strokeWidth={stroke} />;
      case 'building':
        return <Building2 size={size} strokeWidth={stroke} />;
      case 'file-text':
      case 'file_text':
        return <FileText size={size} strokeWidth={stroke} />;
      case 'receipt':
        return <Receipt size={size} strokeWidth={stroke} />;
      case 'shopping-bag':
      case 'shopping_bag':
        return <ShoppingBag size={size} strokeWidth={stroke} />;
      case 'shopping-cart':
      case 'shopping_cart':
        return <ShoppingCart size={size} strokeWidth={stroke} />;
      case 'shirt':
        return <Shirt size={size} strokeWidth={stroke} />;
      case 'gem':
        return <Gem size={size} strokeWidth={stroke} />;
      case 'watch':
        return <Watch size={size} strokeWidth={stroke} />;
      case 'heart-pulse':
      case 'heart_pulse':
        return <HeartPulse size={size} strokeWidth={stroke} />;
      case 'stethoscope':
        return <Stethoscope size={size} strokeWidth={stroke} />;
      case 'pill':
        return <Pill size={size} strokeWidth={stroke} />;
      case 'dumbbell':
        return <Dumbbell size={size} strokeWidth={stroke} />;
      case 'wifi':
        return <Wifi size={size} strokeWidth={stroke} />;
      case 'smartphone':
        return <Smartphone size={size} strokeWidth={stroke} />;
      case 'laptop':
        return <Laptop size={size} strokeWidth={stroke} />;
      case 'headphones':
        return <Headphones size={size} strokeWidth={stroke} />;
      case 'camera':
        return <Camera size={size} strokeWidth={stroke} />;
      case 'users':
        return <Users size={size} strokeWidth={stroke} />;
      case 'baby':
        return <Baby size={size} strokeWidth={stroke} />;
      case 'paw-print':
        return <PawPrint size={size} strokeWidth={stroke} />;
      case 'clapperboard':
        return <Clapperboard size={size} strokeWidth={stroke} />;
      case 'film':
        return <Film size={size} strokeWidth={stroke} />;
      case 'gamepad':
        return <Gamepad2 size={size} strokeWidth={stroke} />;
      case 'music':
        return <Music size={size} strokeWidth={stroke} />;
      case 'ticket':
        return <Ticket size={size} strokeWidth={stroke} />;
      case 'graduation-cap':
      case 'graduation_cap':
        return <GraduationCap size={size} strokeWidth={stroke} />;
      case 'book-open':
      case 'book_open':
        return <BookOpen size={size} strokeWidth={stroke} />;
      case 'briefcase':
        return <Briefcase size={size} strokeWidth={stroke} />;
      case 'banknote':
        return <Banknote size={size} strokeWidth={stroke} />;
      case 'store':
        return <Store size={size} strokeWidth={stroke} />;
      case 'repeat':
        return <Repeat size={size} strokeWidth={stroke} />;
      case 'gift':
        return <Gift size={size} strokeWidth={stroke} />;
      case 'wallet':
        return <Wallet size={size} strokeWidth={stroke} />;
      case 'piggy-bank':
      case 'piggy_bank':
      case 'save-money':
        return <PiggyBank size={size} strokeWidth={stroke} />;
      case 'zap':
        return <Zap size={size} strokeWidth={stroke} />;
      case 'trending-up':
      case 'trending_up':
        return <TrendingUp size={size} strokeWidth={stroke} />;
      case 'sparkles':
        return <Sparkles size={size} strokeWidth={stroke} />;
      case 'scissors':
        return <Scissors size={size} strokeWidth={stroke} />;
      case 'shield':
        return <Shield size={size} strokeWidth={stroke} />;
      case 'umbrella':
        return <Umbrella size={size} strokeWidth={stroke} />;
      case 'heart-handshake':
      case 'heart_handshake':
        return <HeartHandshake size={size} strokeWidth={stroke} />;
      case 'alert-triangle':
        return <AlertTriangle size={size} strokeWidth={stroke} />;
      case 'percent':
        return <Percent size={size} strokeWidth={stroke} />;
      case 'package':
        return <Package size={size} strokeWidth={stroke} />;
      case 'coins':
        return <Coins size={size} strokeWidth={stroke} />;
      case 'landmark':
        return <Landmark size={size} strokeWidth={stroke} />;
      case 'award':
        return <Award size={size} strokeWidth={stroke} />;
      case 'credit-card':
      case 'credit_card':
        return <CreditCard size={size} strokeWidth={stroke} />;
      case 'wrench':
        return <Wrench size={size} strokeWidth={stroke} />;
      case 'hammer':
        return <Hammer size={size} strokeWidth={stroke} />;
      case 'globe':
        return <Globe size={size} strokeWidth={stroke} />;
      case 'rocket':
        return <Rocket size={size} strokeWidth={stroke} />;
      default:
        return <Folder size={size} strokeWidth={stroke} />;
    }
  });

export const CategoryIcon: React.FC<CategoryIconProps> = React.memo(
  ({ icon, color, emoji, useEmoji, size = 'md' }) => {
    const dimensions =
      size === 'sm'
        ? 'w-[30px] h-[30px] rounded-[9px]'
        : size === 'lg'
        ? 'w-[41px] h-[41px] rounded-[13px]'
        : size === 'xl'
        ? 'w-[44px] h-[44px] rounded-[14px]'
        : 'w-[38px] h-[38px] rounded-[12px]';

    const iconSize =
      size === 'sm' ? 14.5 : size === 'lg' ? 18.5 : size === 'xl' ? 20 : 17.5;

    const emojiClass =
      size === 'sm'
        ? 'text-[14px]'
        : size === 'lg'
        ? 'text-[18px]'
        : size === 'xl'
        ? 'text-[20px]'
        : 'text-[17px]';

    return (
      <div
        className={`${dimensions} flex items-center justify-center text-white shrink-0 select-none`}
        style={{ backgroundColor: color }}
      >
        {useEmoji && emoji ? (
          <span className={`${emojiClass} leading-none`}>{emoji}</span>
        ) : (
          <CategoryGlyph icon={icon} size={iconSize} />
        )}
      </div>
    );
  }
);
