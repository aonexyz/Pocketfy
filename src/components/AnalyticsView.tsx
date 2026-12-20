import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Download,
  FileText,
  PieChart as PieChartIcon,
  Printer,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from './PocketfyIcons';
import { AnalyticsPeriod, Category, Transaction, Wallet } from '../types';
import { formatCurrency } from '../data/defaults';
import { AnimatedCurrency } from './AnimatedCurrency';
import { PocketfyDropdown } from './PocketfyDropdown';
import {
  formatIsoDateDisplay,
  getDeviceTodayIso,
  PocketfyCalendarModal,
  triggerHaptic,
} from './PocketfyCalendarModal';
import { CategoryGlyph } from './CategoryIcon';
import { ConfirmResetModal } from './ConfirmDeleteModal';
import { SmoothCollapse } from './SmoothCollapse';

interface AnalyticsViewProps {
  period: AnalyticsPeriod;
  onChangePeriod: (p: AnalyticsPeriod) => void;
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  currencySymbol: string;
  accentColor: string;
  onExport: (format: 'CSV' | 'Excel' | 'PDF') => void;
  isActive?: boolean;
  resetSignal?: number;
}

const ANALYTICS_CARD_VARIANTS = {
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

const CATEGORY_COLOR_MAP: Record<string, string> = {
  food: '#F97316', // Orange
  dining: '#FB923C', // Warm Orange
  groceries: '#22C55E', // Emerald Green
  coffee: '#F59E0B', // Amber
  transport: '#3B82F6', // Blue
  fuel: '#2563EB', // Royal Blue
  shopping: '#A855F7', // Purple
  clothing: '#C084FC', // Soft Purple
  rent: '#EF4444', // Red
  housing: '#EF4444', // Red
  health: '#10B981', // Green
  medical: '#10B981', // Green
  fitness: '#14B8A6', // Teal
  bills: '#EAB308', // Yellow
  utilities: '#EAB308', // Yellow
  internet: '#FACC15', // Bright Yellow
  entertainment: '#06B6D4', // Cyan
  movies: '#06B6D4', // Cyan
  gaming: '#0891B2', // Deep Cyan
  travel: '#0EA5E9', // Sky Blue
  education: '#6366F1', // Indigo
  subscriptions: '#8B5CF6', // Violet
  personal: '#EC4899', // Pink
  gifts: '#F43F5E', // Rose
  family: '#F97316', // Orange
  insurance: '#10B981', // Green
  taxes: '#EF4444', // Red
  salary: '#10B981', // Green
  freelance: '#3B82F6', // Blue
  business: '#8B5CF6', // Purple
  bonus: '#F59E0B', // Amber
  gift: '#EC4899', // Pink
  investment: '#06B6D4', // Cyan
};

const FALLBACK_CHART_PALETTE = [
  '#F97316', // Orange
  '#3B82F6', // Blue
  '#A855F7', // Purple
  '#EF4444', // Red
  '#10B981', // Green
  '#EAB308', // Yellow
  '#06B6D4', // Cyan
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#14B8A6', // Teal
  '#F59E0B', // Amber
  '#84CC16', // Lime
];

function resolveCategoryChartColor(
  categoryId: string,
  categoryName: string,
  index: number,
  categoryObj?: Category
): string {
  const idKey = categoryId.toLowerCase().trim();
  const nameKey = categoryName.toLowerCase().trim();

  if (CATEGORY_COLOR_MAP[idKey]) return CATEGORY_COLOR_MAP[idKey];
  if (CATEGORY_COLOR_MAP[nameKey]) return CATEGORY_COLOR_MAP[nameKey];

  for (const [key, color] of Object.entries(CATEGORY_COLOR_MAP)) {
    if (nameKey.includes(key) || idKey.includes(key)) {
      return color;
    }
  }

  if (
    categoryObj?.color &&
    categoryObj.color.toUpperCase() !== '#F53E5F' &&
    categoryObj.color.toUpperCase() !== '#FF3B5C'
  ) {
    return categoryObj.color;
  }

  return FALLBACK_CHART_PALETTE[index % FALLBACK_CHART_PALETTE.length];
}

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleInDegrees: number
) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

function createDonutSlicePath(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  const clampedSweep = Math.min(359.99, Math.max(0.01, endAngle - startAngle));
  const actualEnd = startAngle + clampedSweep;

  const startOuter = polarToCartesian(cx, cy, outerRadius, actualEnd);
  const endOuter = polarToCartesian(cx, cy, outerRadius, startAngle);
  const startInner = polarToCartesian(cx, cy, innerRadius, actualEnd);
  const endInner = polarToCartesian(cx, cy, innerRadius, startAngle);

  const largeArcFlag = clampedSweep <= 180 ? '0' : '1';

  return [
    'M',
    startOuter.x,
    startOuter.y,
    'A',
    outerRadius,
    outerRadius,
    0,
    largeArcFlag,
    0,
    endOuter.x,
    endOuter.y,
    'L',
    endInner.x,
    endInner.y,
    'A',
    innerRadius,
    innerRadius,
    0,
    largeArcFlag,
    1,
    startInner.x,
    startInner.y,
    'Z',
  ].join(' ');
}

interface DonutSliceData {
  id: string;
  name: string;
  amount: number;
  count: number;
  color: string;
  percentage: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
}

interface CategoryBreakdownDonutProps {
  slices: DonutSliceData[];
  totalAmount: number;
  breakdownMode: 'expense' | 'income';
  selectedCategoryId: string | null;
  onSelectCategoryId: React.Dispatch<React.SetStateAction<string | null>>;
  currencySymbol: string;
  isActive: boolean;
  animationTriggerKey: string;
}

const easeOutCubic = (t: number): number => {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
};

const easeOutQuart = (t: number): number => {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 4);
};

const easeInOutCubic = (t: number): number => {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
};

const CountUpPercent: React.FC<{
  value: number;
  active: boolean;
  delayMs: number;
  resetKey: string;
}> = ({ value, active, delayMs, resetKey }) => {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!active) {
      setShown(0);
      return;
    }
    setShown(0);
    let raf = 0;
    let start = 0;
    const duration = 1100;
    const timer = window.setTimeout(() => {
      start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setShown(value * easeInOutCubic(t));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [value, active, delayMs, resetKey]);
  return <>{shown.toFixed(1)}%</>;
};

const CategoryBreakdownDonut: React.FC<CategoryBreakdownDonutProps> = React.memo(
  ({
    slices,
    totalAmount,
    breakdownMode,
    selectedCategoryId,
    onSelectCategoryId,
    currencySymbol,
    isActive,
    animationTriggerKey,
  }) => {
    const svgRef = useRef<SVGSVGElement | null>(null);

    // Master 2550ms entrance / tab-switch timeline (0 -> 1)
    const [entranceRawT, setEntranceRawT] = useState(0);
    // Smooth +6px outer-radius expansion map per slice
    const [radiusExtras, setRadiusExtras] = useState<Record<string, number>>({});
    const radiusExtrasRef = useRef<Record<string, number>>({});
    // Smooth count-up progress when inspecting a tapped slice (0 -> 1)
    const [selectCountT, setSelectCountT] = useState(1);

    // Sequential 2550ms clockwise sweep & track scale-in animation
    useEffect(() => {
      if (!isActive || slices.length === 0) {
        setEntranceRawT(0);
        return;
      }

      let rafId = 0;
      const durationMs = 2550;
      const startTime = performance.now();
      setEntranceRawT(0);

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const nextT = Math.min(1, elapsed / durationMs);
        setEntranceRawT(nextT);
        if (nextT < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [isActive, animationTriggerKey, slices.length]);

    // Smoothly animate outer radius (+6px) for tapped slice and return unselected slices to 0
    useEffect(() => {
      const ids = Array.from(
        new Set([
          ...slices.map((s) => s.id),
          ...Object.keys(radiusExtrasRef.current),
        ])
      );
      const startVals: Record<string, number> = {};
      const targetVals: Record<string, number> = {};
      let needsAnim = false;

      ids.forEach((id) => {
        const from = radiusExtrasRef.current[id] ?? 0;
        const to = selectedCategoryId === id ? 6 : 0;
        startVals[id] = from;
        targetVals[id] = to;
        if (Math.abs(to - from) > 0.01) {
          needsAnim = true;
        }
      });

      if (!needsAnim) return;

      let rafId = 0;
      const durationMs = 260;
      const startTime = performance.now();

      const tick = (now: number) => {
        const raw = Math.min(1, (now - startTime) / durationMs);
        const eased = easeOutCubic(raw);
        const next: Record<string, number> = {};
        ids.forEach((id) => {
          next[id] =
            startVals[id] + (targetVals[id] - startVals[id]) * eased;
        });
        radiusExtrasRef.current = next;
        setRadiusExtras(next);
        if (raw < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [selectedCategoryId, slices]);

    // Animate center readout number & percentage share when selecting a slice
    useEffect(() => {
      if (!selectedCategoryId) {
        setSelectCountT(1);
        return;
      }

      let rafId = 0;
      const durationMs = 420;
      const startTime = performance.now();
      setSelectCountT(0);

      const tick = (now: number) => {
        const raw = Math.min(1, (now - startTime) / durationMs);
        setSelectCountT(easeOutQuart(raw));
        if (raw < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [selectedCategoryId]);

    const activeSlice = useMemo(() => {
      if (!selectedCategoryId) return null;
      return slices.find((item) => item.id === selectedCategoryId) || null;
    }, [slices, selectedCategoryId]);

    // Phase 1: Subtle dark track ring scales smoothly 0.85 -> 1.0
    const trackT = easeOutCubic(Math.min(1, entranceRawT / 0.14));
    const trackScale = 0.85 + 0.15 * trackT;
    const trackOpacity = trackT;

    // Phase 2: Sequential clockwise sweep from top (-90deg) over 2550ms with easeInOutCubic
    const sweepProgress = easeInOutCubic(
      Math.max(0, (entranceRawT - 0.03) / 0.97)
    );
    const currentSweepAngle = sweepProgress * 360;

    // Generous circular geometry in 300x300 viewBox (centered at 150, 150) filling container cleanly
    const cx = 150;
    const cy = 150;
    const innerR = 92;
    const baseOuterR = 136;
    const trackR = (innerR + baseOuterR) / 2; // 114
    const ringThickness = baseOuterR - innerR; // 44

    const handleSvgClick = useCallback(
      (e: React.MouseEvent<SVGSVGElement>) => {
        if (!svgRef.current || slices.length === 0) return;
        const rect = svgRef.current.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const scaleX = 300 / rect.width;
        const scaleY = 300 / rect.height;
        const svgX = (e.clientX - rect.left) * scaleX;
        const svgY = (e.clientY - rect.top) * scaleY;
        const dx = svgX - cx;
        const dy = svgY - cy;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 0deg at 12 o'clock (-90deg standard polar), increasing clockwise [0, 360)
        let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        if (angle < 0) angle += 360;

        const matched = slices.find(
          (slice) => angle >= slice.startAngle && angle <= slice.endAngle
        );

        const isMatchedSelected =
          Boolean(matched) && matched?.id === selectedCategoryId;
        const hitOuterRadius = isMatchedSelected
          ? baseOuterR + 10
          : baseOuterR + 4;

        // Tapping inside center hole or outside ring resets selection back to full total
        if (!matched || distance < innerR || distance > hitOuterRadius) {
          if (selectedCategoryId !== null) {
            triggerHaptic('light');
            onSelectCategoryId(null);
          }
          return;
        }

        triggerHaptic('light');
        onSelectCategoryId((prev) => (prev === matched.id ? null : matched.id));
      },
      [slices, selectedCategoryId, onSelectCategoryId]
    );

    // Synchronized live count-up values for center readout
    const displayedAmount = activeSlice
      ? Math.round(activeSlice.amount * selectCountT)
      : Math.round(totalAmount * sweepProgress);

    const displayedPctValue = activeSlice
      ? activeSlice.percentage * selectCountT
      : 100 * sweepProgress;

    const targetCenterVal = activeSlice ? activeSlice.amount : totalAmount;
    const formattedLen = formatCurrency(targetCenterVal, currencySymbol).length;
    const amountSizeClass =
      formattedLen > 13
        ? 'text-[16.5px]'
        : formattedLen > 10
        ? 'text-[19.5px]'
        : formattedLen > 8
        ? 'text-[23px]'
        : 'text-[26px]';

    const hasSelection = activeSlice !== null;
    const gapDeg = slices.length > 1 ? 1.8 : 0;

    return (
      <div className="mt-5 mb-4 flex items-center justify-center">
        <div className="relative w-[288px] h-[288px] sm:w-[300px] sm:h-[300px] max-w-full aspect-square flex items-center justify-center select-none">
          <svg
            ref={svgRef}
            viewBox="0 0 300 300"
            onClick={handleSvgClick}
            className="w-full h-full overflow-visible cursor-pointer"
          >
            {/* Subtle dark circular track ring scaling in (0.85 -> 1.0), no outer border */}
            <circle
              cx={cx}
              cy={cy}
              r={trackR}
              fill="none"
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth={ringThickness}
              style={{
                opacity: trackOpacity,
                transform: `scale(${trackScale})`,
                transformOrigin: `${cx}px ${cy}px`,
              }}
            />

            {/* Sequential clockwise-sweeping category slices */}
            {slices.map((slice) => {
              const targetStart = slice.startAngle + gapDeg / 2;
              const targetEnd = Math.max(
                targetStart + 0.5,
                slice.endAngle - gapDeg / 2
              );

              if (currentSweepAngle <= targetStart + 0.05) {
                return null;
              }

              const drawnEnd = Math.min(targetEnd, currentSweepAngle);
              const extraR = radiusExtras[slice.id] ?? 0;
              const outerR = baseOuterR + extraR;
              const isSelected = activeSlice?.id === slice.id;

              const dPath = createDonutSlicePath(
                cx,
                cy,
                innerR,
                outerR,
                targetStart,
                drawnEnd
              );

              return (
                <path
                  key={slice.id}
                  d={dPath}
                  fill={slice.color}
                  style={{
                    opacity: !hasSelection || isSelected ? 1 : 0.36,
                    transition: 'opacity 200ms ease',
                    filter: isSelected
                      ? `drop-shadow(0 0 12px ${slice.color}55)`
                      : 'none',
                  }}
                />
              );
            })}
          </svg>

          {/* Synchronized Center Interactive Readout */}
          <div className="absolute inset-0 m-auto w-[168px] h-[168px] rounded-full flex flex-col items-center justify-center text-center px-2 pointer-events-none">
            <AnimatePresence mode="wait">
              {activeSlice ? (
                <motion.div
                  key={activeSlice.id}
                  initial={{ opacity: 0, scale: 0.92, y: 3 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: -3 }}
                  transition={{ duration: 0.18 }}
                  className="w-full flex flex-col items-center justify-center"
                >
                  <div className="flex items-center justify-center gap-1.5 max-w-[144px]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: activeSlice.color,
                      }}
                    />
                    <span className="text-[12.5px] font-bold text-white truncate">
                      {activeSlice.name}
                    </span>
                  </div>
                  <span
                    dir="ltr"
                    data-no-i18n="true"
                    className={`mt-1.5 ${amountSizeClass} font-extrabold font-mono-num text-white leading-none tracking-[-0.03em] whitespace-nowrap`}
                  >
                    {formatCurrency(displayedAmount, currencySymbol)}
                  </span>
                  <span
                    data-no-i18n="true"
                    className="mt-2 px-2.5 py-[3px] rounded-full text-[11px] font-extrabold font-mono-num"
                    style={{
                      backgroundColor: `${activeSlice.color}24`,
                      color: activeSlice.color,
                    }}
                  >
                    {displayedPctValue.toFixed(1)}%
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key={`total-overview-${breakdownMode}`}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.18 }}
                  className="w-full flex flex-col items-center justify-center"
                >
                  <span className="text-[12px] text-[#8E8E8E] font-medium">
                    {breakdownMode === 'income' ? 'Income' : 'Expense'}
                  </span>
                  <span
                    dir="ltr"
                    data-no-i18n="true"
                    className={`mt-1.5 ${amountSizeClass} font-extrabold font-mono-num text-white leading-none tracking-[-0.03em] whitespace-nowrap`}
                  >
                    {formatCurrency(displayedAmount, currencySymbol)}
                  </span>
                  <span className="mt-2 text-[10.5px] font-mono-num text-[#737373]">
                    {`${
                      sweepProgress >= 0.999
                        ? '100%'
                        : `${displayedPctValue.toFixed(1)}%`
                    } Total`}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }
);
CategoryBreakdownDonut.displayName = 'CategoryBreakdownDonut';

function shiftIsoDateDays(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return [
    dt.getFullYear(),
    String(dt.getMonth() + 1).padStart(2, '0'),
    String(dt.getDate()).padStart(2, '0'),
  ].join('-');
}

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatCompactMonthDay(iso: string): string {
  if (!iso || iso.length < 10) return iso;
  const [, mStr, dStr] = iso.split('-');
  const mIdx = Math.max(0, Math.min(11, (parseInt(mStr, 10) || 1) - 1));
  return `${SHORT_MONTH_NAMES[mIdx]} ${dStr}`;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = React.memo(
  ({
    period,
    onChangePeriod,
    transactions: propTransactions,
    wallets: propWallets,
    categories,
    currencySymbol,
    accentColor,
    onExport,
    isActive = true,
    resetSignal = 0,
  }) => {
    const baseWallets = useMemo<Wallet[]>(() => {
      const isUntouchedZero =
        propWallets.length === 1 &&
        propWallets[0].id === 'wallet_1' &&
        propWallets[0].balance === 0 &&
        propTransactions.length === 0;

      if (isUntouchedZero) {
        return [
          {
            ...propWallets[0],
            balance: 9800,
          },
        ];
      }
      return propWallets;
    }, [propWallets, propTransactions]);

    const baseTransactions = useMemo<Transaction[]>(() => {
      return propTransactions;
    }, [propTransactions]);

    const [showFilters, setShowFilters] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [walletFilter, setWalletFilter] = useState('All');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [typeFilter, setTypeFilter] = useState<'All' | 'income' | 'expense'>(
      'All'
    );
    const [breakdownMode, setBreakdownMode] = useState<'expense' | 'income'>(
      'expense'
    );
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [pickingDateField, setPickingDateField] = useState<
      null | 'from' | 'to'
    >(null);
    const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
    const [exportSheetFormat, setExportSheetFormat] = useState<
      null | 'CSV' | 'Excel' | 'PDF'
    >(null);
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
      null
    );

    useEffect(() => {
      if (!resetSignal) return;
      setShowFilters(false);
      setIsExportMenuOpen(false);
      setExportSheetFormat(null);
      setShowResetConfirm(false);
      setPickingDateField(null);
      setSelectedCategoryId(null);
    }, [resetSignal]);

    // Sync breakdown toggle when global filter explicitly locks to income or expense
    useEffect(() => {
      if (typeFilter === 'income') {
        setBreakdownMode('income');
      } else if (typeFilter === 'expense') {
        setBreakdownMode('expense');
      }
    }, [typeFilter]);

    const todayIso = getDeviceTodayIso();

    // Determine effective anchor date so Daily / Weekly / Monthly / Yearly tabs always show accurate period data
    const anchorDate = useMemo(() => {
      if (baseTransactions.length === 0) return todayIso;
      const hasToday = baseTransactions.some((t) => t.date === todayIso);
      if (hasToday) return todayIso;
      const latest = baseTransactions.reduce(
        (max, t) => (t.date > max ? t.date : max),
        baseTransactions[0].date
      );
      return latest || todayIso;
    }, [baseTransactions, todayIso]);

    // Normalize custom date range if both From Date and To Date are chosen
    const normalizedDateRange = useMemo(() => {
      if (dateFrom && dateTo && dateFrom > dateTo) {
        return { from: dateTo, to: dateFrom };
      }
      return { from: dateFrom, to: dateTo };
    }, [dateFrom, dateTo]);

    const hasCustomDateRange = Boolean(
      normalizedDateRange.from || normalizedDateRange.to
    );

    const activeFilterCount = useMemo(() => {
      let count = 0;
      if (searchQuery.trim()) count++;
      if (walletFilter !== 'All') count++;
      if (categoryFilter !== 'All') count++;
      if (typeFilter !== 'All') count++;
      if (dateFrom) count++;
      if (dateTo) count++;
      return count;
    }, [
      searchQuery,
      walletFilter,
      categoryFilter,
      typeFilter,
      dateFrom,
      dateTo,
    ]);

    const handleResetFilters = useCallback(() => {
      setSearchQuery('');
      setWalletFilter('All');
      setCategoryFilter('All');
      setTypeFilter('All');
      setDateFrom('');
      setDateTo('');
      setSelectedCategoryId(null);
    }, []);

    const formatShortIso = useCallback((iso: string, _includeYear = true) => {
      if (!iso) return '';
      return formatIsoDateDisplay(iso);
    }, []);

    // Period date window when custom date filters are not overriding
    const periodDateBounds = useMemo(() => {
      if (period === 'Daily') {
        const targetDate = baseTransactions.some((t) => t.date === todayIso)
          ? todayIso
          : anchorDate;
        return {
          start: targetDate,
          end: targetDate,
          label: formatShortIso(targetDate, true),
        };
      }
      if (period === 'Weekly') {
        const start = shiftIsoDateDays(anchorDate, -6);
        const sameYear = start.slice(0, 4) === anchorDate.slice(0, 4);
        return {
          start,
          end: anchorDate,
          label: `${formatShortIso(start, !sameYear)} – ${formatShortIso(anchorDate, true)}`,
        };
      }
      if (period === 'Monthly') {
        const ym = anchorDate.slice(0, 7);
        const [y, m] = ym.split('-').map(Number);
        const monthLabel = `${SHORT_MONTH_NAMES[(m || 1) - 1]} ${y}`;
        return {
          start: `${ym}-01`,
          end: `${ym}-31`,
          label: monthLabel,
        };
      }
      // Yearly
      const year = anchorDate.slice(0, 4);
      return {
        start: `${year}-01-01`,
        end: `${year}-12-31`,
        label: `Year ${year}`,
      };
    }, [period, anchorDate, todayIso, baseTransactions, formatShortIso]);

    // Previous period bounds for comparison badge on Period Expense
    const prevPeriodBounds = useMemo(() => {
      if (period === 'Daily') {
        const targetDate = baseTransactions.some((t) => t.date === todayIso)
          ? todayIso
          : anchorDate;
        const prevDay = shiftIsoDateDays(targetDate, -1);
        return {
          start: prevDay,
          end: prevDay,
          vsLabel: 'vs yesterday',
        };
      }
      if (period === 'Weekly') {
        const prevEnd = shiftIsoDateDays(anchorDate, -7);
        const prevStart = shiftIsoDateDays(anchorDate, -13);
        return {
          start: prevStart,
          end: prevEnd,
          vsLabel: 'vs last week',
        };
      }
      if (period === 'Monthly') {
        const [y, m] = anchorDate.slice(0, 7).split('-').map(Number);
        const prevDt = new Date(y, (m || 1) - 2, 1);
        const prevY = prevDt.getFullYear();
        const prevM = String(prevDt.getMonth() + 1).padStart(2, '0');
        return {
          start: `${prevY}-${prevM}-01`,
          end: `${prevY}-${prevM}-31`,
          vsLabel: 'vs last month',
        };
      }
      const prevYear = String(Number(anchorDate.slice(0, 4)) - 1);
      return {
        start: `${prevYear}-01-01`,
        end: `${prevYear}-12-31`,
        vsLabel: 'vs last year',
      };
    }, [period, anchorDate, todayIso, baseTransactions]);

    const filteredTransactions = useMemo(() => {
      return baseTransactions.filter((tx) => {
        const q = searchQuery.toLowerCase().trim();
        const matchSearch =
          !q ||
          tx.title.toLowerCase().includes(q) ||
          tx.categoryName.toLowerCase().includes(q) ||
          tx.walletName.toLowerCase().includes(q) ||
          (tx.note && tx.note.toLowerCase().includes(q));
        const matchWallet =
          walletFilter === 'All' ||
          tx.walletId === walletFilter ||
          tx.toWalletId === walletFilter;
        const matchCategory =
          categoryFilter === 'All' || tx.categoryId === categoryFilter;
        const matchType = typeFilter === 'All' || tx.type === typeFilter;

        let matchDate = true;
        if (hasCustomDateRange) {
          const matchFrom =
            !normalizedDateRange.from || tx.date >= normalizedDateRange.from;
          const matchTo =
            !normalizedDateRange.to || tx.date <= normalizedDateRange.to;
          matchDate = matchFrom && matchTo;
        } else {
          matchDate =
            tx.date >= periodDateBounds.start && tx.date <= periodDateBounds.end;
        }

        return (
          matchSearch &&
          matchWallet &&
          matchCategory &&
          matchType &&
          matchDate
        );
      });
    }, [
      baseTransactions,
      searchQuery,
      walletFilter,
      categoryFilter,
      typeFilter,
      hasCustomDateRange,
      normalizedDateRange,
      periodDateBounds,
    ]);

    const expenses = useMemo(
      () => filteredTransactions.filter((t) => t.type === 'expense'),
      [filteredTransactions]
    );
    const incomes = useMemo(
      () => filteredTransactions.filter((t) => t.type === 'income'),
      [filteredTransactions]
    );

    const periodIncome = useMemo(
      () => incomes.reduce((sum, t) => sum + t.amount, 0),
      [incomes]
    );
    const periodExpense = useMemo(
      () => expenses.reduce((sum, t) => sum + t.amount, 0),
      [expenses]
    );

    // Previous period expense comparison badge calculation
    const periodExpenseComparison = useMemo(() => {
      if (hasCustomDateRange) return null;
      const prevExpenses = baseTransactions.filter((tx) => {
        if (tx.type !== 'expense') return false;
        const matchWallet =
          walletFilter === 'All' ||
          tx.walletId === walletFilter ||
          tx.toWalletId === walletFilter;
        const matchCategory =
          categoryFilter === 'All' || tx.categoryId === categoryFilter;
        const matchDate =
          tx.date >= prevPeriodBounds.start && tx.date <= prevPeriodBounds.end;
        return matchWallet && matchCategory && matchDate;
      });
      const prevTotal = prevExpenses.reduce((s, t) => s + t.amount, 0);
      if (prevTotal <= 0) return null;
      const diffPct = Math.round(((periodExpense - prevTotal) / prevTotal) * 100);
      const isDecrease = diffPct <= 0;
      const arrow = isDecrease ? '↓' : '↑';
      return {
        badgeText: `${arrow} ${Math.abs(diffPct)}% ${prevPeriodBounds.vsLabel}`,
        isDecrease,
      };
    }, [
      hasCustomDateRange,
      baseTransactions,
      walletFilter,
      categoryFilter,
      prevPeriodBounds,
      periodExpense,
    ]);

    const largestExpenseTx = useMemo(() => {
      if (expenses.length === 0) return null;
      return expenses.reduce(
        (maxTx, t) => (t.amount > maxTx.amount ? t : maxTx),
        expenses[0]
      );
    }, [expenses]);

    const largestIncomeTx = useMemo(() => {
      if (incomes.length === 0) return null;
      return incomes.reduce(
        (maxTx, t) => (t.amount > maxTx.amount ? t : maxTx),
        incomes[0]
      );
    }, [incomes]);

    const largestExpense = largestExpenseTx?.amount || 0;
    const largestIncome = largestIncomeTx?.amount || 0;

    const largestExpenseCategoryName = useMemo(() => {
      if (!largestExpenseTx) return '';
      const cat = categories.find((c) => c.id === largestExpenseTx.categoryId);
      return cat?.name || largestExpenseTx.categoryName || largestExpenseTx.title;
    }, [largestExpenseTx, categories]);

    const largestIncomeCategoryName = useMemo(() => {
      if (!largestIncomeTx) return '';
      const cat = categories.find((c) => c.id === largestIncomeTx.categoryId);
      return cat?.name || largestIncomeTx.categoryName || largestIncomeTx.title;
    }, [largestIncomeTx, categories]);

    // Average Spend calculation & self-explanatory metric subtitle
    const averageSpendInfo = useMemo(() => {
      if (period === 'Daily') {
        const val =
          expenses.length > 0 ? Math.round(periodExpense / expenses.length) : 0;
        return { value: val, subtitle: 'Per transaction' };
      }
      if (period === 'Weekly') {
        return {
          value: Math.round(periodExpense / 7),
          subtitle: 'Per day',
        };
      }
      if (period === 'Monthly') {
        const [y, m] = anchorDate.slice(0, 7).split('-').map(Number);
        const daysInMonth = new Date(y, m || 1, 0).getDate() || 30;
        const isCurrentMonth = anchorDate.slice(0, 7) === todayIso.slice(0, 7);
        const activeDays = isCurrentMonth
          ? Math.max(1, parseInt(anchorDate.slice(8, 10), 10) || daysInMonth)
          : daysInMonth;
        return {
          value: Math.round(periodExpense / activeDays),
          subtitle: 'Per day',
        };
      }
      // Yearly
      return {
        value: Math.round(periodExpense / 365),
        subtitle: 'Per day',
      };
    }, [period, expenses.length, periodExpense, anchorDate, todayIso]);

    // Top Spending Category (#1 expense category & percentage share)
    const topSpendingInsight = useMemo(() => {
      if (expenses.length === 0 || periodExpense <= 0) return null;
      const map = new Map<string, { id: string; name: string; amount: number }>();
      expenses.forEach((tx) => {
        const cur = map.get(tx.categoryId);
        if (cur) {
          cur.amount += tx.amount;
        } else {
          map.set(tx.categoryId, {
            id: tx.categoryId,
            name: tx.categoryName,
            amount: tx.amount,
          });
        }
      });
      const sorted = Array.from(map.values()).sort((a, b) => b.amount - a.amount);
      if (sorted.length === 0) return null;
      const top = sorted[0];
      const cat =
        categories.find((c) => c.id === top.id) ||
        categories.find(
          (c) => c.name.trim().toLowerCase() === top.name.trim().toLowerCase()
        );
      const pct = ((top.amount / periodExpense) * 100).toFixed(1);
      return {
        name: cat?.name || top.name,
        pctText: `${pct}%`,
        amount: top.amount,
      };
    }, [expenses, periodExpense, categories]);

    // Savings Rate (((Income - Expense) / Income) * 100, clamped 0% to 100%)
    const savingsRateInsight = useMemo(() => {
      if (periodIncome <= 0) {
        return { rate: 0, text: '0% Saved', isPositive: false };
      }
      const rawRate = ((periodIncome - periodExpense) / periodIncome) * 100;
      const clamped = Math.max(0, Math.min(100, rawRate));
      const formattedRate =
        clamped % 1 === 0 ? clamped.toFixed(0) : clamped.toFixed(1);
      return {
        rate: clamped,
        text: `${formattedRate}% Saved`,
        isPositive: clamped > 0,
      };
    }, [periodIncome, periodExpense]);

    const categoryBreakdown = useMemo(() => {
      const sourceList = breakdownMode === 'income' ? incomes : expenses;
      const totalAmount = sourceList.reduce((s, t) => s + t.amount, 0);

      const map = new Map<
        string,
        { id: string; name: string; amount: number; count: number }
      >();
      sourceList.forEach((tx) => {
        const existing = map.get(tx.categoryId);
        if (existing) {
          existing.amount += tx.amount;
          existing.count += 1;
        } else {
          map.set(tx.categoryId, {
            id: tx.categoryId,
            name: tx.categoryName,
            amount: tx.amount,
            count: 1,
          });
        }
      });

      const sorted = Array.from(map.values()).sort(
        (a, b) => b.amount - a.amount
      );

      let currentAngle = 0;
      return sorted.map((item, idx) => {
        const catObj =
          categories.find((c) => c.id === item.id) ||
          categories.find(
            (c) =>
              c.name.trim().toLowerCase() === item.name.trim().toLowerCase()
          );
        const color = resolveCategoryChartColor(
          item.id,
          catObj?.name || item.name,
          idx,
          catObj
        );
        const pct = totalAmount > 0 ? (item.amount / totalAmount) * 100 : 0;
        const sweep = totalAmount > 0 ? (item.amount / totalAmount) * 360 : 0;
        const startAngle = currentAngle;
        const endAngle = currentAngle + sweep;
        const midAngle = startAngle + sweep / 2;
        currentAngle = endAngle;

        return {
          ...item,
          name: catObj?.name || item.name,
          category: catObj,
          color,
          percentage: pct,
          startAngle,
          endAngle,
          midAngle,
        };
      });
    }, [expenses, incomes, breakdownMode, categories]);

    const breakdownTotal = useMemo(
      () => categoryBreakdown.reduce((sum, item) => sum + item.amount, 0),
      [categoryBreakdown]
    );

    // Keep selectedCategoryId valid when data changes
    useEffect(() => {
      if (
        selectedCategoryId &&
        !categoryBreakdown.some((c) => c.id === selectedCategoryId)
      ) {
        setSelectedCategoryId(null);
      }
    }, [categoryBreakdown, selectedCategoryId]);

    const activeSlice = useMemo(() => {
      if (!selectedCategoryId) return null;
      return (
        categoryBreakdown.find((item) => item.id === selectedCategoryId) || null
      );
    }, [categoryBreakdown, selectedCategoryId]);

    const donutAnimationKey = useMemo(
      () =>
        `${period}|${anchorDate}|${breakdownMode}|${categoryBreakdown
          .map((s) => `${s.id}:${s.amount}`)
          .join(',')}`,
      [period, anchorDate, breakdownMode, categoryBreakdown]
    );

    // Dynamic comparison buckets for Income vs Expense & Cash Flow Trend based on selected period
    const comparisonBuckets = useMemo(() => {
      const [anchorY, anchorM] = anchorDate.split('-').map(Number);

      if (period === 'Daily') {
        return Array.from({ length: 6 }).map((_, idx) => {
          const iso = shiftIsoDateDays(anchorDate, -(5 - idx));
          const dayNum = iso.slice(8, 10);
          const dayTx = baseTransactions.filter((t) => t.date === iso);
          const inc = dayTx
            .filter((t) => t.type === 'income')
            .reduce((s, t) => s + t.amount, 0);
          const exp = dayTx
            .filter((t) => t.type === 'expense')
            .reduce((s, t) => s + t.amount, 0);
          return {
            key: iso,
            label: dayNum,
            income: inc,
            expense: exp,
            net: inc - exp,
            isCurrent: idx === 5,
          };
        });
      }

      if (period === 'Weekly') {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        return Array.from({ length: 6 }).map((_, idx) => {
          const iso = shiftIsoDateDays(anchorDate, -(5 - idx));
          const [y, m, d] = iso.split('-').map(Number);
          const dt = new Date(y, (m || 1) - 1, d || 1);
          const dayTx = baseTransactions.filter((t) => t.date === iso);
          const inc = dayTx
            .filter((t) => t.type === 'income')
            .reduce((s, t) => s + t.amount, 0);
          const exp = dayTx
            .filter((t) => t.type === 'expense')
            .reduce((s, t) => s + t.amount, 0);
          return {
            key: iso,
            label: dayNames[dt.getDay()],
            income: inc,
            expense: exp,
            net: inc - exp,
            isCurrent: idx === 5,
          };
        });
      }

      if (period === 'Yearly') {
        const quarters = [
          { label: 'Q1', start: `${anchorY}-01-01`, end: `${anchorY}-03-31`, mStart: 1, mEnd: 3 },
          { label: 'Q2', start: `${anchorY}-04-01`, end: `${anchorY}-06-30`, mStart: 4, mEnd: 6 },
          { label: 'Q3', start: `${anchorY}-07-01`, end: `${anchorY}-09-30`, mStart: 7, mEnd: 9 },
          { label: 'Q4', start: `${anchorY}-10-01`, end: `${anchorY}-12-31`, mStart: 10, mEnd: 12 },
        ];
        return quarters.map((q) => {
          const qTx = baseTransactions.filter(
            (t) => t.date >= q.start && t.date <= q.end
          );
          const inc = qTx
            .filter((t) => t.type === 'income')
            .reduce((s, t) => s + t.amount, 0);
          const exp = qTx
            .filter((t) => t.type === 'expense')
            .reduce((s, t) => s + t.amount, 0);
          const isCurrent = anchorM >= q.mStart && anchorM <= q.mEnd;
          return {
            key: q.label,
            label: q.label,
            income: inc,
            expense: exp,
            net: inc - exp,
            isCurrent,
          };
        });
      }

      // Monthly: 6 months ending at anchorDate's month
      return Array.from({ length: 6 }).map((_, idx) => {
        const offset = 5 - idx;
        const dt = new Date(anchorY, (anchorM || 1) - 1 - offset, 1);
        const y = dt.getFullYear();
        const m = dt.getMonth() + 1;
        const ym = `${y}-${String(m).padStart(2, '0')}`;
        const mTx = baseTransactions.filter((t) => t.date.startsWith(ym));
        const inc = mTx
          .filter((t) => t.type === 'income')
          .reduce((s, t) => s + t.amount, 0);
        const exp = mTx
          .filter((t) => t.type === 'expense')
          .reduce((s, t) => s + t.amount, 0);
        return {
          key: ym,
          label: SHORT_MONTH_NAMES[m - 1],
          income: inc,
          expense: exp,
          net: inc - exp,
          isCurrent: idx === 5,
        };
      });
    }, [period, anchorDate, baseTransactions]);

    const maxBucketValue = useMemo(() => {
      const m = comparisonBuckets.reduce(
        (max, b) => Math.max(max, b.income, b.expense),
        0
      );
      return m > 0 ? m : 1;
    }, [comparisonBuckets]);

    // Dynamic SVG path for Cash Flow Trend line & area
    const cashFlowChartCoords = useMemo(() => {
      const count = comparisonBuckets.length;
      const xStart = 18;
      const xEnd = 322;
      const yTop = 28;
      const yBottom = 112;
      const yMid = 70;

      const maxAbsNet = comparisonBuckets.reduce(
        (max, b) => Math.max(max, Math.abs(b.net)),
        0
      );

      const points = comparisonBuckets.map((b, i) => {
        const x =
          count > 1 ? xStart + ((xEnd - xStart) * i) / (count - 1) : 170;
        const normalized = maxAbsNet > 0 ? b.net / maxAbsNet : 0;
        const y = Math.round(yMid - normalized * ((yBottom - yTop) / 2));
        return {
          x,
          y,
          label: b.label,
          net: b.net,
          income: b.income,
          expense: b.expense,
          isCurrent: b.isCurrent,
        };
      });

      if (points.length === 0) {
        return { linePath: '', areaPath: '', points: [] };
      }

      let linePath = `M ${points[0].x} ${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const cpx1 = prev.x + (curr.x - prev.x) * 0.45;
        const cpx2 = prev.x + (curr.x - prev.x) * 0.55;
        linePath += ` C ${cpx1} ${prev.y}, ${cpx2} ${curr.y}, ${curr.x} ${curr.y}`;
      }

      const areaPath = `${linePath} L ${points[points.length - 1].x} 134 L ${points[0].x} 134 Z`;

      return { linePath, areaPath, points };
    }, [comparisonBuckets]);

    const [flowIdx, setFlowIdx] = useState<number | null>(null);
    useEffect(() => {
      setFlowIdx(null);
    }, [comparisonBuckets]);
    // Tap kora point 3.5 second pore nije nije hide hobe
    useEffect(() => {
      if (flowIdx === null) return;
      const timer = window.setTimeout(() => setFlowIdx(null), 3500);
      return () => window.clearTimeout(timer);
    }, [flowIdx]);
    const flowPoint =
      flowIdx !== null ? cashFlowChartCoords.points[flowIdx] ?? null : null;

    const netCashFlow = periodIncome - periodExpense;

    const periods: AnalyticsPeriod[] = ['Daily', 'Weekly', 'Monthly', 'Yearly'];

    const handleExportOptionSelect = (fmt: 'CSV' | 'Excel' | 'PDF') => {
      setIsExportMenuOpen(false);
      onExport(fmt);
      setExportSheetFormat(fmt);
    };

    const customDateRangeLabel = useMemo(() => {
      if (!hasCustomDateRange) return '';
      const fromStr = normalizedDateRange.from
        ? formatShortIso(
            normalizedDateRange.from,
            !normalizedDateRange.to ||
              normalizedDateRange.from.slice(0, 4) !==
                normalizedDateRange.to.slice(0, 4)
          )
        : 'Start';
      const toStr = normalizedDateRange.to
        ? formatShortIso(normalizedDateRange.to, true)
        : 'Now';
      return `${fromStr} – ${toStr}`;
    }, [hasCustomDateRange, normalizedDateRange, formatShortIso]);

    return (
      <div className="space-y-3.5 pb-[104px] overflow-x-hidden">
        {/* SCREEN HEADER — Compact Date Subtitle + Circular Export & Filter Icon Buttons */}
        <div className="pt-2 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[23px] font-extrabold text-white leading-[1.05] tracking-[-0.03em]">
              Analytics
            </h1>
            <p className="text-[10.5px] text-[#9A9AA2] font-medium mt-2 leading-none tracking-[-0.01em] flex items-center gap-1 truncate">
              <span className="font-semibold text-[#B4B4BC]">{period}</span>
              <span className="text-[#45454B]">&bull;</span>
              <span className="font-mono-num text-[#84848D] truncate">
                {hasCustomDateRange
                  ? customDateRangeLabel
                  : periodDateBounds.label}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Circular Export / Share Icon Button */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                triggerHaptic('light');
                setIsExportMenuOpen(true);
              }}
              aria-label="Export Reports"
              title="Export Reports"
              className="w-[34px] h-[34px] rounded-full bg-[#171717] border border-[#242424] text-[#B8B8C0] hover:text-white hover:border-[#303036] flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer"
            >
              <Download size={14.5} strokeWidth={2.1} />
            </motion.button>

            {/* Circular Filter Icon Button */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                triggerHaptic('light');
                setShowFilters((prev) => !prev);
              }}
              aria-label="Toggle Analytics Filters"
              className={`relative w-[34px] h-[34px] rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[#1E1417] border-[#F53E5F]/45 text-white'
                  : 'bg-[#171717] border-[#242424] text-[#B8B8C0] hover:text-white hover:border-[#303036]'
              }`}
            >
              <SlidersHorizontal
                size={14.5}
                strokeWidth={2.1}
                style={{
                  color:
                    showFilters || activeFilterCount > 0
                      ? accentColor
                      : undefined,
                }}
              />
              {activeFilterCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-extrabold font-mono-num text-white flex items-center justify-center border border-[#090909]"
                  style={{ backgroundColor: accentColor }}
                >
                  {activeFilterCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>

        {/* PERIOD SELECTOR — Smooth Animated Pill Tabs */}
        <div>
          <div className="inline-flex items-center bg-[#171717] border border-[#242424] rounded-full p-1 gap-1">
            {periods.map((p) => {
              const active = period === p;
              return (
                <motion.button
                  key={p}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    triggerHaptic('light');
                    onChangePeriod(p);
                    setSelectedCategoryId(null);
                  }}
                  className="relative px-3.5 py-[6px] rounded-full text-[11.5px] font-bold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    color: active ? '#FFFFFF' : '#A6A6A6',
                  }}
                >
                  {active && (
                    <motion.div
                      layoutId="analytics-period-active-pill"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full"
                      style={{
                        backgroundColor: accentColor,
                        boxShadow: `0 4px 14px ${accentColor}40`,
                      }}
                    />
                  )}
                  <span className="relative z-10">{p}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* REFINED COMPACT ANALYTICS FILTER CARD */}
        <SmoothCollapse
          isOpen={showFilters}
          durationMs={200}
          allowOverflowWhenOpen
          className="relative z-30"
        >
          <div className="bg-[#171717] border border-[#232323] rounded-[24px] p-3.5 space-y-2.5">
            {/* Row 1: Compact Search Box + Reset Button */}
            <div className="flex items-center gap-2">
              <label className="flex-1 h-[36px] bg-[#101010] border border-[#222225] focus-within:border-[#323238] rounded-[13px] px-3 flex items-center gap-2 transition-colors cursor-text">
                <Search
                  size={13.5}
                  strokeWidth={2}
                  className="text-[#787882] shrink-0"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search category, wallet, note..."
                  className="w-full bg-transparent text-[11.5px] font-medium text-white placeholder-[#6C6C75] leading-none focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="w-4 h-4 rounded-full bg-[#222226] flex items-center justify-center text-[#9E9EA6] hover:text-white shrink-0"
                  >
                    <X size={10} />
                  </button>
                )}
              </label>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowResetConfirm(true)}
                className="h-[36px] px-3 rounded-[13px] bg-[#101010] border border-[#222225] hover:border-[#323238] flex items-center gap-1.5 text-[11px] font-bold text-[#A1A1AA] hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <RotateCcw size={11.5} />
                <span>Reset</span>
              </motion.button>
            </div>

            {/* Row 2: 3 Compact Centered Dropdowns */}
            <div className="grid grid-cols-3 gap-2">
              <PocketfyDropdown
                value={walletFilter}
                defaultValue="All"
                options={[
                  { value: 'All', label: 'All Wallets' },
                  ...baseWallets.map((w) => ({
                    value: w.id,
                    label: w.name,
                  })),
                ]}
                accentColor={accentColor}
                compact
                align="left"
                onChange={setWalletFilter}
              />

              <PocketfyDropdown
                value={categoryFilter}
                defaultValue="All"
                options={[
                  { value: 'All', label: 'All Categories' },
                  ...categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                  })),
                ]}
                accentColor={accentColor}
                compact
                onChange={setCategoryFilter}
              />

              <PocketfyDropdown
                value={typeFilter}
                defaultValue="All"
                options={[
                  { value: 'All', label: 'All Types' },
                  { value: 'expense', label: 'Expense' },
                  { value: 'income', label: 'Income' },
                ]}
                accentColor={accentColor}
                compact
                align="right"
                onChange={(v) =>
                  setTypeFilter(v as 'All' | 'income' | 'expense')
                }
              />
            </div>

            {/* Row 3: Compact Single-Line Date Range Pills */}
            <div className="grid grid-cols-2 gap-2">
              <div
                onClick={() => setPickingDateField('from')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setPickingDateField('from');
                  }
                }}
                className={`h-[35px] bg-[#101010] hover:bg-[#141416] border rounded-[13px] px-2.5 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                  dateFrom
                    ? 'border-[#F53E5F]/45'
                    : 'border-[#222225] hover:border-[#303036]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Calendar
                    size={12}
                    className="text-[#787882] shrink-0"
                  />
                  <span className="text-[10.5px] font-semibold text-[#7E7E87] shrink-0">
                    From
                  </span>
                  <span className="text-[11px] font-bold font-mono-num text-white truncate">
                    {dateFrom ? formatShortIso(dateFrom, true) : 'Any'}
                  </span>
                </div>
                {dateFrom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDateFrom('');
                    }}
                    aria-label="Clear From Date"
                    className="w-4 h-4 rounded-full bg-[#222226] flex items-center justify-center text-[#A6A6A6] hover:text-white shrink-0"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>

              <div
                onClick={() => setPickingDateField('to')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setPickingDateField('to');
                  }
                }}
                className={`h-[35px] bg-[#101010] hover:bg-[#141416] border rounded-[13px] px-2.5 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                  dateTo
                    ? 'border-[#F53E5F]/45'
                    : 'border-[#222225] hover:border-[#303036]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Calendar
                    size={12}
                    className="text-[#787882] shrink-0"
                  />
                  <span className="text-[10.5px] font-semibold text-[#7E7E87] shrink-0">
                    To
                  </span>
                  <span className="text-[11px] font-bold font-mono-num text-white truncate">
                    {dateTo ? formatShortIso(dateTo, true) : 'Any'}
                  </span>
                </div>
                {dateTo && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDateTo('');
                    }}
                    aria-label="Clear To Date"
                    className="w-4 h-4 rounded-full bg-[#222226] flex items-center justify-center text-[#A6A6A6] hover:text-white shrink-0"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </SmoothCollapse>

        <PocketfyCalendarModal
          isOpen={pickingDateField !== null}
          selectedDate={
            (pickingDateField === 'from' ? dateFrom : dateTo) ||
            getDeviceTodayIso()
          }
          accentColor={accentColor}
          title={pickingDateField === 'from' ? 'From Date' : 'To Date'}
          onSelectDate={(iso) => {
            if (pickingDateField === 'from') {
              setDateFrom(iso);
            } else if (pickingDateField === 'to') {
              setDateTo(iso);
            }
          }}
          onClose={() => setPickingDateField(null)}
        />

        <ConfirmResetModal
          isOpen={showResetConfirm}
          accentColor={accentColor}
          onCancel={() => setShowResetConfirm(false)}
          onConfirm={() => {
            handleResetFilters();
            setShowResetConfirm(false);
          }}
        />

        {/* MAIN ANALYTICS CONTENT WITH SMOOTH TAB ANIMATION */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${period}-${normalizedDateRange.from}-${normalizedDateRange.to}-${walletFilter}-${categoryFilter}-${typeFilter}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            {filteredTransactions.length === 0 ? (
              <div className="bg-[#171717] border border-[#242424] rounded-[30px] py-9 px-6 flex flex-col items-center text-center">
                <div className="w-[52px] h-[52px] rounded-[18px] bg-[#2C161A] border border-[#F53E5F]/25 flex items-center justify-center text-[#F53E5F]">
                  <PieChartIcon size={23} strokeWidth={2} />
                </div>
                <h2 className="mt-3.5 text-[15.5px] font-extrabold text-white">
                  No analytics for this selection
                </h2>
                <p className="mt-1 text-[12px] text-[#A6A6A6] font-medium">
                  {activeFilterCount > 0
                    ? 'Try resetting your active filters or choosing another date range.'
                    : 'Start adding transactions to see your breakdown.'}
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(true)}
                    className="mt-4 h-[34px] px-4 rounded-full bg-[#222226] text-white text-[11.5px] font-bold hover:bg-[#2C2C32] transition-colors"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* SUMMARY CARDS — Enriched 2x2 Grid with Period Comparison & Largest Spike Captions */}
                <motion.div
                  custom={0}
                  initial="hidden"
                  animate={isActive ? 'visible' : 'hidden'}
                  variants={ANALYTICS_CARD_VARIANTS}
                  className="grid grid-cols-2 gap-3.5 will-change-[transform,opacity]"
                >
                  {/* Period Income */}
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    className="bg-[#171717] border border-[#242424] rounded-[26px] px-5 py-4 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11.5px] text-[#A6A6A6] font-medium">
                        Period Income
                      </p>
                      <p
                        className="mt-1.5 text-[18.5px] font-extrabold font-mono-num text-[#10B981] leading-none"
                        style={{ color: '#10B981' }}
                      >
                        <AnimatedCurrency
                          value={periodIncome}
                          symbol={currencySymbol}
                        />
                      </p>
                    </div>
                  </motion.div>

                  {/* Period Expense + Period Comparison Badge */}
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    className="bg-[#171717] border border-[#242424] rounded-[26px] px-5 py-4 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11.5px] text-[#A6A6A6] font-medium">
                        Period Expense
                      </p>
                      <p
                        className="mt-1.5 text-[18.5px] font-extrabold font-mono-num text-[#F53E5F] leading-none"
                        style={{ color: '#F53E5F' }}
                      >
                        <AnimatedCurrency
                          value={periodExpense}
                          symbol={currencySymbol}
                        />
                      </p>
                    </div>
                    {periodExpenseComparison && (
                      <div className="mt-2">
                        <span
                          className="inline-flex items-center px-2 py-[2.5px] rounded-full text-[10px] font-bold font-mono-num leading-none"
                          style={{
                            backgroundColor: periodExpenseComparison.isDecrease
                              ? 'rgba(16, 185, 129, 0.14)'
                              : 'rgba(245, 62, 95, 0.14)',
                            color: periodExpenseComparison.isDecrease
                              ? '#10B981'
                              : '#F53E5F',
                          }}
                        >
                          {periodExpenseComparison.badgeText}
                        </span>
                      </div>
                    )}
                  </motion.div>

                  {/* Largest Expense + Category & Date Caption */}
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    className="bg-[#171717] border border-[#242424] rounded-[26px] px-5 py-4 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11.5px] text-[#A6A6A6] font-medium">
                        Largest Expense
                      </p>
                      <p
                        className="mt-1.5 text-[18.5px] font-extrabold font-mono-num text-[#F53E5F] leading-none"
                        style={{ color: '#F53E5F' }}
                      >
                        <AnimatedCurrency
                          value={largestExpense}
                          symbol={currencySymbol}
                        />
                      </p>
                    </div>
                    {largestExpenseTx && (
                      <p className="mt-2 text-[10.5px] text-[#8E8E93] font-medium truncate leading-none">
                        <span>{largestExpenseCategoryName}</span>
                        <span className="mx-1 text-[#5E5E66]">&bull;</span>
                        <span className="font-mono-num">
                          {formatCompactMonthDay(largestExpenseTx.date)}
                        </span>
                      </p>
                    )}
                  </motion.div>

                  {/* Largest Income + Category & Date Caption */}
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    className="bg-[#171717] border border-[#242424] rounded-[26px] px-5 py-4 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11.5px] text-[#A6A6A6] font-medium">
                        Largest Income
                      </p>
                      <p
                        className="mt-1.5 text-[18.5px] font-extrabold font-mono-num text-[#10B981] leading-none"
                        style={{ color: '#10B981' }}
                      >
                        <AnimatedCurrency
                          value={largestIncome}
                          symbol={currencySymbol}
                        />
                      </p>
                    </div>
                    {largestIncomeTx && (
                      <p className="mt-2 text-[10.5px] text-[#8E8E93] font-medium truncate leading-none">
                        <span>{largestIncomeCategoryName}</span>
                        <span className="mx-1 text-[#5E5E66]">&bull;</span>
                        <span className="font-mono-num">
                          {formatCompactMonthDay(largestIncomeTx.date)}
                        </span>
                      </p>
                    )}
                  </motion.div>
                </motion.div>

                {/* AVERAGE SPEND CARD — With "Per day" / "Per transaction" Subtitle */}
                <motion.div
                  custom={1}
                  initial="hidden"
                  animate={isActive ? 'visible' : 'hidden'}
                  variants={ANALYTICS_CARD_VARIANTS}
                  whileTap={{ scale: 0.985 }}
                  className="bg-[#171717] border border-[#242424] rounded-[26px] px-5 py-4 flex items-center justify-between gap-3 will-change-[transform,opacity]"
                >
                  <div>
                    <p className="text-[11.5px] text-[#A6A6A6] font-medium">
                      Average Spend
                    </p>
                    <p className="mt-1.5 text-[18.5px] font-extrabold font-mono-num text-white leading-none">
                      <AnimatedCurrency
                        value={averageSpendInfo.value}
                        symbol={currencySymbol}
                      />
                    </p>
                    <p className="mt-1.5 text-[10.5px] text-[#8E8E93] font-medium leading-none">
                      {averageSpendInfo.subtitle}
                    </p>
                  </div>
                </motion.div>

                {/* 2-COLUMN SMART INSIGHTS ROW ("Top Spending" & "Savings Rate") */}
                <motion.div
                  custom={1.5}
                  initial="hidden"
                  animate={isActive ? 'visible' : 'hidden'}
                  variants={ANALYTICS_CARD_VARIANTS}
                  className="grid grid-cols-2 gap-3.5 will-change-[transform,opacity]"
                >
                  {/* Top Spending Card */}
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    className="bg-[#171717] border border-[#242424] rounded-[26px] px-5 py-4"
                  >
                    <p className="text-[11.5px] text-[#A6A6A6] font-medium">
                      Top Spending
                    </p>
                    {topSpendingInsight ? (
                      <p className="mt-1.5 text-[14.5px] font-extrabold text-white leading-snug truncate">
                        <span>{topSpendingInsight.name}</span>
                        <span className="mx-1.5 text-[#5E5E66]">&bull;</span>
                        <span
                          className="font-mono-num"
                          style={{ color: '#F53E5F' }}
                        >
                          {topSpendingInsight.pctText}
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[13.5px] font-bold text-[#73737B] leading-snug truncate">
                        —
                      </p>
                    )}
                  </motion.div>

                  {/* Savings Rate Card */}
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    className="bg-[#171717] border border-[#242424] rounded-[26px] px-5 py-4"
                  >
                    <p className="text-[11.5px] text-[#A6A6A6] font-medium">
                      Savings Rate
                    </p>
                    <p
                      className="mt-1.5 text-[15px] font-extrabold font-mono-num leading-snug truncate"
                      style={{
                        color: savingsRateInsight.isPositive
                          ? '#10B981'
                          : '#A6A6A6',
                      }}
                    >
                      {savingsRateInsight.text}
                    </p>
                  </motion.div>
                </motion.div>

                {/* CATEGORY BREAKDOWN — With Compact "Expense | Income" Segmented Toggle */}
                <motion.div
                  custom={2}
                  initial="hidden"
                  animate={isActive ? 'visible' : 'hidden'}
                  variants={ANALYTICS_CARD_VARIANTS}
                  className="bg-[#171717] border border-[#242424] rounded-[30px] px-5 py-5 sm:p-6 will-change-[transform,opacity]"
                >
                  <div className="flex flex-col">
                    <h2 className="text-[15.5px] font-bold text-white leading-tight truncate">
                      Category Breakdown
                    </h2>
                    <p className="text-[10.5px] text-[#7D7D85] mt-1 truncate">
                      Tap a slice to inspect &middot;{' '}
                      <span className="font-mono-num text-[#8E8E8E]">
                        {categoryBreakdown.length}{' '}
                        {categoryBreakdown.length === 1
                          ? 'Category'
                          : 'Categories'}
                      </span>
                    </p>

                    {/* Full-Width 50/50 Segmented Pill Toggle: Expense | Income */}
                    <div className="mt-3.5 grid grid-cols-2 items-center bg-[#101010] border border-[#242428] rounded-full p-[3px] w-full">
                      {(['expense', 'income'] as const).map((mode) => {
                        const active = breakdownMode === mode;
                        const label = mode === 'expense' ? 'Expense' : 'Income';
                        const pillColor =
                          mode === 'income' ? '#10B981' : accentColor;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              if (breakdownMode === mode) return;
                              triggerHaptic('light');
                              setBreakdownMode(mode);
                              setSelectedCategoryId(null);
                            }}
                            className="relative py-[6px] px-3 rounded-full text-[11.5px] font-extrabold transition-colors cursor-pointer select-none text-center truncate"
                            style={{
                              color: active ? '#FFFFFF' : '#8E8E93',
                            }}
                          >
                            {active && (
                              <motion.div
                                layoutId="category-breakdown-mode-pill"
                                transition={{
                                  type: 'spring',
                                  stiffness: 440,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-full"
                                style={{ backgroundColor: pillColor }}
                              />
                            )}
                            <span className="relative z-10">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {categoryBreakdown.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-[13px] font-bold text-[#8E8E93]">
                        {breakdownMode === 'income'
                          ? 'No income data for this period'
                          : 'No expense data for this period'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Sequential Clockwise Sweep Donut Chart with Synchronized Count-Up & Callouts */}
                      <CategoryBreakdownDonut
                        slices={categoryBreakdown}
                        totalAmount={breakdownTotal}
                        breakdownMode={breakdownMode}
                        selectedCategoryId={selectedCategoryId}
                        onSelectCategoryId={setSelectedCategoryId}
                        currencySymbol={currencySymbol}
                        isActive={isActive}
                        animationTriggerKey={donutAnimationKey}
                      />

                      <div className="h-[1px] bg-[#232323] mb-3" />

                      {/* Compact Category List with Custom Emoji & Vector Icon Support */}
                      <div className="space-y-1.5">
                        {categoryBreakdown.map((item, rowIdx) => {
                          const isSelected = activeSlice?.id === item.id;
                          return (
                            <motion.div
                              key={`${donutAnimationKey}|row|${item.id}`}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{
                                opacity: isActive ? 1 : 0,
                                y: isActive ? 0 : 10,
                              }}
                              transition={{
                                duration: 0.45,
                                delay: 0.15 + rowIdx * 0.14,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              onClick={() => {
                                triggerHaptic('light');
                                setSelectedCategoryId((prev) =>
                                  prev === item.id ? null : item.id
                                );
                              }}
                              whileTap={{ scale: 0.985 }}
                              className={`px-2 py-1.5 -mx-2 rounded-[14px] cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#202024] border border-[#2E2E34]'
                                  : 'hover:bg-[#1C1C20] border border-transparent'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div
                                    className="w-[22px] h-[22px] rounded-[7px] flex items-center justify-center shrink-0"
                                    style={{
                                      backgroundColor: `${item.color}22`,
                                      color: item.color,
                                    }}
                                  >
                                    {item.category?.useEmoji &&
                                    item.category?.emoji ? (
                                      <span className="text-[12.5px] leading-none select-none">
                                        {item.category.emoji}
                                      </span>
                                    ) : (
                                      <CategoryGlyph
                                        icon={item.category?.icon || 'utensils'}
                                        size={12}
                                      />
                                    )}
                                  </div>
                                  <span className="text-[11.5px] font-bold text-white leading-tight truncate">
                                    {item.name}
                                  </span>
                                </div>
                                <span className="text-[10.8px] font-mono-num text-[#A6A6A6] leading-tight shrink-0">
                                  <AnimatedCurrency
                                    value={item.amount}
                                    symbol={currencySymbol}
                                  />{' '}
                                  &middot;{' '}
                                  <span
                                    className="font-bold"
                                    style={{ color: item.color }}
                                  >
                                    <CountUpPercent
                                      value={item.percentage}
                                      active={isActive}
                                      delayMs={250 + rowIdx * 140}
                                      resetKey={donutAnimationKey}
                                    />
                                  </span>
                                </span>
                              </div>
                              <div className="mt-1.5 h-[5.5px] w-full bg-[#242428] rounded-full overflow-hidden">
                                <motion.div
                                  key={`${donutAnimationKey}|${item.id}`}
                                  initial={{ width: 0 }}
                                  animate={{
                                    width: isActive
                                      ? `${Math.min(100, item.percentage)}%`
                                      : 0,
                                  }}
                                  transition={{
                                    duration: 1.1,
                                    delay: 0.25 + rowIdx * 0.14,
                                    ease: [0.65, 0, 0.35, 1],
                                  }}
                                  className="h-full rounded-full"
                                  style={{
                                    backgroundColor: item.color,
                                  }}
                                />
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </motion.div>

                {/* INCOME VS EXPENSE — Dynamic Period Comparison Chart */}
                <motion.div
                  custom={3}
                  initial="hidden"
                  animate={isActive ? 'visible' : 'hidden'}
                  variants={ANALYTICS_CARD_VARIANTS}
                  className="bg-[#171717] border border-[#242424] rounded-[30px] p-6 will-change-[transform,opacity]"
                >
                  <h2 className="text-[15.5px] font-bold text-white">
                    Income vs Expense
                  </h2>

                  <div className="mt-2 flex items-center justify-between text-[11.5px]">
                    <span className="text-[#8E8E8E] font-medium">
                      {periodDateBounds.label} Summary
                    </span>
                    <div className="flex items-center gap-3 font-mono-num font-bold">
                      <span className="text-[#10B981]">
                        In:{' '}
                        <AnimatedCurrency
                          value={periodIncome}
                          symbol={currencySymbol}
                          showPlus
                        />
                      </span>
                      <span
                        className="text-[#F53E5F]"
                        style={{ color: '#F53E5F' }}
                      >
                        Out:{' '}
                        <AnimatedCurrency
                          value={periodExpense}
                          symbol={currencySymbol}
                          forceMinus
                        />
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 h-[146px] flex items-end justify-between px-0.5">
                    {comparisonBuckets.map((b, idx) => {
                      const incHeight =
                        b.income > 0
                          ? Math.max(
                              10,
                              Math.round((b.income / maxBucketValue) * 92)
                            )
                          : 4;
                      const expHeight =
                        b.expense > 0
                          ? Math.max(
                              10,
                              Math.round((b.expense / maxBucketValue) * 92)
                            )
                          : 4;
                      return (
                        <div
                          key={b.key}
                          className={`flex flex-col items-center justify-end px-2.5 pt-2.5 pb-2 rounded-[14px] h-full ${
                            b.isCurrent ? 'bg-[#222222]' : ''
                          }`}
                        >
                          <div className="flex items-end gap-1.5 flex-1">
                            <motion.div
                              initial={{ height: 4 }}
                              animate={{ height: incHeight }}
                              transition={{
                                duration: 0.52,
                                delay: idx * 0.04,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className="w-[8px] rounded-[4px]"
                              style={{
                                backgroundColor:
                                  b.income > 0 ? '#10B981' : '#3A3A3E',
                              }}
                            />
                            <motion.div
                              initial={{ height: 4 }}
                              animate={{ height: expHeight }}
                              transition={{
                                duration: 0.52,
                                delay: idx * 0.04 + 0.03,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className="w-[8px] rounded-[4px]"
                              style={{
                                backgroundColor:
                                  b.expense > 0 ? accentColor : '#3A3A3E',
                              }}
                            />
                          </div>
                          <span
                            className={`mt-2 text-[11px] font-mono-num ${
                              b.isCurrent
                                ? 'text-white font-bold'
                                : 'text-[#8E8E8E] font-medium'
                            }`}
                          >
                            {b.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>

                {/* CASH FLOW TREND — Curved Line & Gradient Chart */}
                <motion.div
                  custom={4}
                  initial="hidden"
                  animate={isActive ? 'visible' : 'hidden'}
                  variants={ANALYTICS_CARD_VARIANTS}
                  className="bg-[#171717] border border-[#242424] rounded-[30px] p-6 will-change-[transform,opacity]"
                >
                  <h2 className="text-[15.5px] font-bold text-white">
                    Cash Flow Trend
                  </h2>

                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-[11.5px] text-[#8E8E8E] font-medium">
                      {periodDateBounds.label} &middot; Net Cash Flow
                    </span>
                    <span
                      className={`text-[14.5px] font-extrabold font-mono-num ${
                        netCashFlow >= 0 ? 'text-[#10B981]' : 'text-[#F53E5F]'
                      }`}
                    >
                      <AnimatedCurrency
                        value={netCashFlow}
                        symbol={currencySymbol}
                        showPlus={netCashFlow > 0}
                        forceMinus={netCashFlow < 0}
                      />
                    </span>
                  </div>

                  <div className="h-[1px] bg-[#232323] my-3.5" />

                  <div
                    className="h-[36px] mb-1.5 rounded-[14px] bg-[#101010] border border-[#222226] px-3 flex items-center justify-between text-[11px] font-mono-num transition-opacity duration-200"
                    style={{
                      opacity: flowPoint ? 1 : 0,
                      pointerEvents: 'none',
                    }}
                  >
                    {flowPoint ? (
                      <>
                        <span className="font-extrabold text-white">
                          {flowPoint.label}
                        </span>
                        <span className="font-bold text-[#10B981]">
                          In +{formatCurrency(flowPoint.income, currencySymbol)}
                        </span>
                        <span className="font-bold text-[#F53E5F]">
                          Out -{formatCurrency(flowPoint.expense, currencySymbol)}
                        </span>
                        <span
                          className="font-extrabold"
                          style={{
                            color: flowPoint.net >= 0 ? '#10B981' : '#F53E5F',
                          }}
                        >
                          {flowPoint.net >= 0 ? '+' : '-'}
                          {formatCurrency(Math.abs(flowPoint.net), currencySymbol)}
                        </span>
                      </>
                    ) : null}
                  </div>

                  <div className="h-[128px] w-full">
                    <svg
                      viewBox="0 0 340 150"
                      className="w-full h-full overflow-visible"
                    >
                      <defs>
                        <linearGradient
                          id="analyticsCashflowGrad"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor={accentColor}
                            stopOpacity="0.30"
                          />
                          <stop
                            offset="100%"
                            stopColor={accentColor}
                            stopOpacity="0.0"
                          />
                        </linearGradient>
                      </defs>

                      <line
                        x1="12"
                        y1="30"
                        x2="328"
                        y2="30"
                        stroke="#242424"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1="12"
                        y1="70"
                        x2="328"
                        y2="70"
                        stroke="#242424"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1="12"
                        y1="110"
                        x2="328"
                        y2="110"
                        stroke="#242424"
                        strokeDasharray="3 3"
                      />

                      {cashFlowChartCoords.areaPath && (
                        <motion.path
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.45 }}
                          d={cashFlowChartCoords.areaPath}
                          fill="url(#analyticsCashflowGrad)"
                        />
                      )}

                      {cashFlowChartCoords.linePath && (
                        <motion.path
                          initial={{ pathLength: 0, opacity: 0.4 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{
                            duration: 0.65,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          d={cashFlowChartCoords.linePath}
                          fill="none"
                          stroke={accentColor}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      )}

                      {flowPoint && (
                        <line
                          x1={flowPoint.x}
                          x2={flowPoint.x}
                          y1="20"
                          y2="134"
                          stroke={accentColor}
                          strokeOpacity="0.45"
                          strokeDasharray="3 3"
                        />
                      )}

                      {cashFlowChartCoords.points.map((pt, i) => {
                        const selected = flowIdx === i;
                        return (
                          <g
                            key={pt.label}
                            onClick={() => {
                              triggerHaptic('light');
                              setFlowIdx((prev) => (prev === i ? null : i));
                            }}
                            style={{ cursor: 'pointer' }}
                          >
                            <circle cx={pt.x} cy={pt.y} r="16" fill="transparent" />
                            {selected && (
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r="9"
                                fill={accentColor}
                                fillOpacity="0.22"
                              />
                            )}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={selected ? '5' : pt.isCurrent ? '4.2' : '3'}
                              fill={
                                selected || pt.isCurrent ? accentColor : '#171717'
                              }
                              stroke={accentColor}
                              strokeWidth="2"
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </motion.div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Export Reports Modal / Bottom Sheet (Triggered by Top-Right Header Export Icon) */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {isExportMenuOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setIsExportMenuOpen(false)}
                  className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 overflow-hidden"
                >
                  <motion.div
                    initial={{ y: 32, scale: 0.96, opacity: 0 }}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    exit={{ y: 26, scale: 0.96, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[400px] bg-[#171717] border border-[#262626] rounded-t-[28px] sm:rounded-[28px] p-5 overflow-hidden"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-[16.5px] font-extrabold text-white">
                        Export Reports
                      </h3>
                      <button
                        type="button"
                        onClick={() => setIsExportMenuOpen(false)}
                        className="w-7 h-7 rounded-full bg-[#222226] flex items-center justify-center text-[#A6A6A6] hover:text-white cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <p className="text-[12px] text-[#8E8E93] mb-4">
                      Choose a format to export your analytics report
                    </p>

                    <div className="grid grid-cols-3 gap-2.5">
                      {(['CSV', 'Excel', 'PDF'] as const).map((fmt) => {
                        const isPrimary = fmt === 'PDF';
                        return (
                          <motion.button
                            key={fmt}
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => handleExportOptionSelect(fmt)}
                            className={`h-[46px] rounded-[16px] font-extrabold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                              isPrimary
                                ? 'text-white keep-white'
                                : 'bg-[#101010] border border-[#242428] hover:bg-[#19191D] text-white'
                            }`}
                            style={
                              isPrimary
                                ? { backgroundColor: accentColor }
                                : undefined
                            }
                          >
                            <FileText size={14} strokeWidth={2.2} />
                            <span>{fmt}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}

        {/* Export Share & Print Action Sheet */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {exportSheetFormat && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setExportSheetFormat(null)}
                  className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 overflow-hidden"
                >
                  <motion.div
                    initial={{ y: 32, scale: 0.96, opacity: 0 }}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    exit={{ y: 26, scale: 0.96, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[400px] bg-[#171717] border border-[#262626] rounded-t-[28px] sm:rounded-[28px] p-5 overflow-hidden"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[16.5px] font-extrabold text-white">
                        {exportSheetFormat} Report Ready
                      </h3>
                      <button
                        type="button"
                        onClick={() => setExportSheetFormat(null)}
                        className="w-7 h-7 rounded-full bg-[#202020] flex items-center justify-center text-[#A6A6A6] hover:text-white"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <p className="text-[12px] text-[#A6A6A6] mb-4">
                      Your monthly analytics report has been exported. You can
                      also share or print a copy.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.share) {
                            navigator
                              .share({
                                title: `Pocketfy ${period} Analytics`,
                                text: `Income: ${formatCurrency(periodIncome, currencySymbol)}, Expense: ${formatCurrency(periodExpense, currencySymbol)}`,
                              })
                              .catch(() => {});
                          }
                          setExportSheetFormat(null);
                        }}
                        className="h-[40px] rounded-[14px] bg-[#121212] border border-[#262626] text-white font-bold text-[12.5px] flex items-center justify-center gap-1.5"
                      >
                        <Share2 size={14} />
                        <span>Share</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          window.print();
                          setExportSheetFormat(null);
                        }}
                        className="h-[40px] rounded-[14px] text-white font-bold text-[12.5px] flex items-center justify-center gap-1.5"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Printer size={14} />
                        <span>Print</span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}
      </div>
    );
  }
);
