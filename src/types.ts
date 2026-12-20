export type TransactionType = 'income' | 'expense' | 'transfer';

export type RepeatFrequency =
  | 'None'
  | 'Once'
  | 'Daily'
  | 'Weekly'
  | 'Monthly'
  | 'Yearly';

export type WalletTypeOption =
  | 'Cash'
  | 'Bank'
  | 'Mobile Banking'
  | 'Credit Card'
  | 'Debit Card'
  | 'Savings'
  | 'Investment'
  | 'Business'
  | 'Freelance'
  | 'Payoneer'
  | 'Wise'
  | 'Crypto'
  | 'Web3 Wallet'
  | 'Pocket'
  | 'Emergency'
  | 'Travel'
  | 'Salary'
  | 'Loan / Debt'
  | 'Family / Shared'
  | 'Card'
  | 'Bkash'
  | 'Nagad'
  | 'Rocket'
  | 'PayPal'
  | 'Crypto Wallet'
  | 'Custom Wallet';

export interface Wallet {
  id: string;
  name: string;
  type: WalletTypeOption;
  balance: number;
  openingBalance?: number;
  color: string;
  icon?: string;
  currency?: string;
  description?: string;
  accountReference?: string;
  createdDate?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  emoji?: string;
  useEmoji?: boolean;
  color: string;
  isIncome?: boolean;
  budgetLimit?: number;
  isArchived?: boolean;
  sortOrder?: number;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  walletId: string;
  walletName: string;
  toWalletId?: string;
  toWalletName?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm AM/PM
  note?: string;
  tags?: string[];
  repeatFrequency?: RepeatFrequency;
  reminderTime?: string; // hh:mm AM/PM
  reminderDate?: string; // yyyy-MM-dd
  updatedAt?: string;
}

export type BudgetPeriodType = 'overallMonthly' | 'weekly' | 'category';

export interface Budget {
  id: string;
  categoryId: string;
  categoryName: string;
  limit: number;
  periodType?: BudgetPeriodType;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  contributionAmount?: number;
  deadline?: string;
  color?: string;
  emoji?: string;
  icon?: string;
  notes?: string;
}

export interface UserSettings {
  userName: string;
  username?: string;
  email?: string;
  phone?: string;
  birthDate?: string;
  avatarUrl?: string;
  avatarPreset?: string;
  themeMode?: 'AMOLED Dark' | 'Dark' | 'Light' | 'System';
  fontStyle?: 'Default' | 'Monospace' | 'Comic Sans';
  currencySymbol: string;
  currencyCode?: string;
  accentColor: string;
  language: string;
  dateFormat?: string;
  timeFormat?: string;
  notifications?: boolean;
  hapticFeedback?: boolean;
  appLockEnabled?: boolean;
  appLockMethod?: 'pin' | 'fingerprint';
  biometricLock: boolean;
  biometricCredentialId?: string;
  pinLock?: boolean;
  pinCode?: string;
  pinLength?: 4 | 6;
  autoLock?: string;
  autoBackup?: boolean;
  hasCompletedOnboarding?: boolean;
}

export type AnalyticsPeriod = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';
export type ActiveTab = 'home' | 'wallets' | 'analytics' | 'profile';
