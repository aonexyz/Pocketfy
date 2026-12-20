import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Search,
  Shapes,
  Smile,
  Trash2,
  X,
} from './PocketfyIcons';
import { Category } from '../types';
import {
  CATEGORY_ICON_DEFAULT_NAMES,
  CategoryGlyph,
  CategoryIcon,
  MATERIAL_CATEGORY_ICONS,
} from './CategoryIcon';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { triggerHaptic } from './PocketfyCalendarModal';

interface CategoriesViewProps {
  categories: Category[];
  currencySymbol: string;
  accentColor: string;
  initialOpenAddModal?: boolean;
  onClearInitialModal?: () => void;
  onBack: () => void;
  onAddCategory: (
    name: string,
    color: string,
    extra?: Partial<Category>
  ) => void;
  onUpdateCategory: (category: Category) => void;
  onDeleteCategory: (id: string) => void;
  onReorderCategory: (index: number, direction: 'up' | 'down') => void;
}

// 36 clearly distinguishable preset colors: Vibrant, Pastel/Light, Deep/Dark, and Neutral
export const PICK_COLOR_SWATCHES = [
  // Row 1: Vibrant Primary & Warm
  '#F53E5F', // Pocketfy Crimson
  '#EF4444', // Bright Red
  '#F97316', // Vibrant Orange
  '#F59E0B', // Golden Amber
  '#EAB308', // Sunshine Yellow
  '#84CC16', // Electric Lime

  // Row 2: Vibrant Cool & Jewel
  '#22C55E', // Fresh Green
  '#10B981', // Emerald
  '#14B8A6', // Tropical Teal
  '#06B6D4', // Bright Cyan
  '#0EA5E9', // Sky Blue
  '#3B82F6', // Royal Blue

  // Row 3: Vibrant Indigo, Purple & Pink
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#A855F7', // Orchid Purple
  '#D946EF', // Magenta Fuchsia
  '#EC4899', // Hot Pink
  '#E11D48', // Ruby Rose

  // Row 4: Soft & Pastel / Light Tones
  '#FDA4AF', // Pastel Rose
  '#FDBA74', // Soft Peach
  '#FDE047', // Buttercream Light
  '#86EFAC', // Pastel Mint
  '#5EEAD4', // Soft Aqua
  '#7DD3FC', // Baby Blue

  // Row 5: Pastel Lavender & Deep Rich Tones
  '#A5B4FC', // Periwinkle Pastel
  '#D8B4FE', // Soft Lavender
  '#F9A8D4', // Blush Pink
  '#9F1239', // Deep Burgundy
  '#9A3412', // Burnt Sienna
  '#065F46', // Deep Forest

  // Row 6: Dark & Neutral Tones
  '#1E3A8A', // Midnight Navy
  '#581C87', // Deep Plum
  '#64748B', // Cool Slate
  '#A8A29E', // Warm Stone
  '#44403C', // Espresso Brown
  '#27272A', // Charcoal Graphite
] as const;

const LIGHT_SWATCH_SET = new Set<string>([
  '#FDE047',
  '#86EFAC',
  '#5EEAD4',
  '#7DD3FC',
  '#FDA4AF',
  '#FDBA74',
  '#A5B4FC',
  '#D8B4FE',
  '#F9A8D4',
]);

export const EMOJI_PRESET_GRID = [
  '🍔',
  '🚕',
  '🏠',
  '💼',
  '🎓',
  '🛒',
  '🎮',
  '🏥',
  '🎁',
  '✈️',
  '📱',
  '💡',
  '☕',
  '🏋️',
  '🎬',
  '🐶',
  '💄',
  '👕',
] as const;

export interface CategoryFormModalProps {
  isOpen: boolean;
  editingCategory?: Category | null;
  defaultIsIncome?: boolean;
  currencySymbol?: string;
  accentColor: string;
  onClose: () => void;
  onSave: (
    name: string,
    color: string,
    extra: Partial<Category>,
    editingCategory?: Category | null
  ) => void;
}

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  editingCategory = null,
  defaultIsIncome = false,
  currencySymbol = '৳',
  accentColor,
  onClose,
  onSave,
}) => {
  const safeCurrency = currencySymbol || '৳';
  const [catName, setCatName] = useState<string>('');
  const [isNameManuallyEdited, setIsNameManuallyEdited] =
    useState<boolean>(false);
  const [budgetLimit, setBudgetLimit] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('#F53E5F');
  const [pickerMode, setPickerMode] = useState<'material' | 'emoji'>(
    'material'
  );
  // Default placeholder icon ('folder') and NO default pre-selected emoji ('')
  const [selectedIcon, setSelectedIcon] = useState<string>('folder');
  const [selectedEmoji, setSelectedEmoji] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingCategory) {
      setCatName(editingCategory.name);
      setIsNameManuallyEdited(true);
      setBudgetLimit(
        editingCategory.budgetLimit && editingCategory.budgetLimit > 0
          ? String(editingCategory.budgetLimit)
          : ''
      );
      setSelectedColor(editingCategory.color || '#F53E5F');
      setPickerMode(
        editingCategory.useEmoji && editingCategory.emoji ? 'emoji' : 'material'
      );
      setSelectedIcon(editingCategory.icon || 'folder');
      setSelectedEmoji(
        editingCategory.useEmoji && editingCategory.emoji
          ? editingCategory.emoji
          : ''
      );
    } else {
      setCatName('');
      setIsNameManuallyEdited(false);
      setBudgetLimit('');
      setSelectedColor('#F53E5F');
      setPickerMode('material');
      setSelectedIcon('folder');
      setSelectedEmoji('');
    }
  }, [isOpen, editingCategory, defaultIsIncome]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const limitNum = parseFloat(budgetLimit) || 0;
    const trimmedEmoji = selectedEmoji.trim();
    const shouldUseEmoji =
      pickerMode === 'emoji' && Boolean(trimmedEmoji.length > 0);

    onSave(
      catName.trim(),
      selectedColor,
      {
        icon: selectedIcon || 'folder',
        emoji: shouldUseEmoji ? trimmedEmoji : undefined,
        useEmoji: shouldUseEmoji,
        budgetLimit: limitNum,
        isIncome: editingCategory
          ? Boolean(editingCategory.isIncome)
          : defaultIsIncome,
      },
      editingCategory
    );
    onClose();
  };

  if (typeof document === 'undefined') return null;

  const hasSelectedEmoji =
    pickerMode === 'emoji' && selectedEmoji.trim().length > 0;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/78 backdrop-blur-sm p-4 overflow-y-auto"
          style={{
            paddingTop: 'max(16px, var(--sa-top, env(safe-area-inset-top, 0px)))',
            paddingBottom: 'max(16px, var(--sa-bottom, env(safe-area-inset-bottom, 0px)))',
          }}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[382px] min-[600px]:max-w-[460px] max-h-[85dvh] bg-[#171717] border border-[#262626] rounded-[30px] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden my-auto will-change-[transform,opacity]"
            style={{
              maxHeight:
                'min(85dvh, calc(100dvh - 32px - var(--sa-top, env(safe-area-inset-top, 0px)) - var(--sa-bottom, env(safe-area-inset-bottom, 0px))))',
            }}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h2 className="text-[17.5px] font-extrabold text-white tracking-[-0.02em]">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  onClose();
                }}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#222225] flex items-center justify-center text-[#A6A6A6] hover:text-white transition-colors shrink-0"
              >
                <X size={15} strokeWidth={2.2} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              {/* Scrollable Middle Content so Save Category Button is Never Cut Off */}
              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar space-y-2.5 pr-0.5">
                {/* Live Category Preview Squircle + Category Name Input */}
                <div className="flex items-center gap-3">
                  <motion.div
                    key={`${selectedColor}-${pickerMode}-${selectedIcon}-${selectedEmoji}`}
                    initial={{ scale: 0.92 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.16 }}
                    className="w-[44px] h-[44px] rounded-[15px] flex items-center justify-center text-white shrink-0 select-none"
                    style={{ backgroundColor: selectedColor }}
                  >
                    {hasSelectedEmoji ? (
                      <span className="text-[20px] leading-none">
                        {selectedEmoji.trim()}
                      </span>
                    ) : (
                      <CategoryGlyph
                        icon={selectedIcon || 'folder'}
                        size={19}
                      />
                    )}
                  </motion.div>

                  <input
                    type="text"
                    required
                    placeholder="Category Name"
                    value={catName}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setCatName(nextVal);
                      setIsNameManuallyEdited(nextVal.trim().length > 0);
                    }}
                    className="flex-1 h-[44px] bg-[#111113] border border-[#1E1E22] rounded-[16px] px-4 text-[13.5px] text-white placeholder-[#78787E] focus:outline-none focus:border-[#34343A]"
                  />
                </div>

                {/* Budget Limit Input */}
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder={`Budget Limit (${safeCurrency})`}
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  className="w-full h-[42px] bg-[#111113] border border-[#1E1E22] rounded-[16px] px-4 text-[13.5px] font-mono-num text-white placeholder-[#78787E] focus:outline-none focus:border-[#34343A]"
                />

                {/* Expanded Scrollable Pick Color Palette (36 distinguishable colors) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[12px] font-medium text-[#8E8E8E]">
                      Pick Color
                    </p>
                    <span className="text-[10.5px] font-mono-num text-[#686870]">
                      {PICK_COLOR_SWATCHES.length} Colors
                    </span>
                  </div>
                  <div className="grid grid-cols-6 min-[600px]:grid-cols-8 gap-2 max-h-[92px] overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar py-1 px-1">
                    {PICK_COLOR_SWATCHES.map((swatch) => {
                      const isSelected =
                        selectedColor.toUpperCase() === swatch.toUpperCase();
                      const isLight = LIGHT_SWATCH_SET.has(swatch);
                      return (
                        <motion.button
                          key={swatch}
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={() => setSelectedColor(swatch)}
                          aria-label={`Select color ${swatch}`}
                          className={`w-[34px] h-[34px] rounded-full flex items-center justify-center transition-all mx-auto shrink-0 ${
                            isSelected
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#171717]'
                              : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch }}
                        >
                          {isSelected && (
                            <Check
                              size={14}
                              strokeWidth={2.7}
                              className={
                                isLight ? 'text-[#111113]' : 'text-white'
                              }
                            />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Segmented Mode Switcher: Icons | Emoji Picker */}
                <div className="bg-[#111113] border border-[#1E1E22] rounded-full p-1 grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setPickerMode('material')}
                    className="h-[34px] rounded-full text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                    style={{
                      backgroundColor:
                        pickerMode === 'material' ? accentColor : 'transparent',
                      color: pickerMode === 'material' ? '#FFFFFF' : '#8E8E8E',
                    }}
                  >
                    <Shapes size={14} strokeWidth={2.1} />
                    <span>Icons</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickerMode('emoji')}
                    className="h-[34px] rounded-full text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                    style={{
                      backgroundColor:
                        pickerMode === 'emoji' ? accentColor : 'transparent',
                      color: pickerMode === 'emoji' ? '#FFFFFF' : '#8E8E8E',
                    }}
                  >
                    <Smile size={14} strokeWidth={2.1} />
                    <span>Emoji Picker</span>
                  </button>
                </div>

                {/* Single Smooth Scroll Container for Unified Icon Pack / Emoji Grid */}
                {pickerMode === 'material' ? (
                  <div className="h-[144px] overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar py-1.5 px-1">
                    <div className="grid grid-cols-6 min-[600px]:grid-cols-7 gap-2">
                      {MATERIAL_CATEGORY_ICONS.map((ic) => {
                        const isSelected = selectedIcon === ic;
                        return (
                          <motion.button
                            key={ic}
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => {
                              triggerHaptic('light');
                              setSelectedIcon(ic);
                              const defaultLabel =
                                CATEGORY_ICON_DEFAULT_NAMES[ic];
                              if (
                                defaultLabel &&
                                (!isNameManuallyEdited || !catName.trim())
                              ) {
                                setCatName(defaultLabel);
                              }
                            }}
                            className="w-[40px] h-[40px] rounded-[13px] flex items-center justify-center transition-colors mx-auto shrink-0"
                            style={{
                              backgroundColor: isSelected
                                ? selectedColor
                                : '#111113',
                              color: isSelected ? '#FFFFFF' : '#8E8E8E',
                            }}
                          >
                            <CategoryGlyph icon={ic} size={18} />
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Choose or type an emoji (optional)"
                        value={selectedEmoji}
                        onChange={(e) => setSelectedEmoji(e.target.value)}
                        className="w-full h-[38px] bg-[#111113] border border-[#1E1E22] rounded-[15px] pl-3.5 pr-8 text-[13px] text-white placeholder-[#78787E] focus:outline-none focus:border-[#34343A]"
                      />
                      {selectedEmoji && (
                        <button
                          type="button"
                          onClick={() => setSelectedEmoji('')}
                          aria-label="Clear emoji"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#222226] flex items-center justify-center text-[#9E9EA6] hover:text-white"
                        >
                          <X size={11} />
                        </button>
                      )}
                    </div>
                    <div className="h-[100px] overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar py-1.5 px-1">
                      <div className="grid grid-cols-6 min-[600px]:grid-cols-7 gap-2">
                        {EMOJI_PRESET_GRID.map((em) => {
                          const isSelected = selectedEmoji === em;
                          return (
                            <motion.button
                              key={em}
                              type="button"
                              whileTap={{ scale: 0.92 }}
                              onClick={() =>
                                setSelectedEmoji((prev) =>
                                  prev === em ? '' : em
                                )
                              }
                              className="w-[40px] h-[40px] rounded-[13px] flex items-center justify-center text-[18px] transition-colors mx-auto shrink-0"
                              style={{
                                backgroundColor: isSelected
                                  ? `${selectedColor}33`
                                  : '#111113',
                                border: isSelected
                                  ? `1px solid ${selectedColor}`
                                  : '1px solid transparent',
                              }}
                            >
                              {em}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Pinned Save Category Button — Always Visible & Reachable */}
              <div className="pt-2.5 shrink-0">
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.985 }}
                  className="w-full h-[45px] rounded-full text-white text-[13.5px] font-bold flex items-center justify-center shadow-[0_6px_20px_rgba(245,62,95,0.28)] cursor-pointer select-none"
                  style={{ backgroundColor: accentColor }}
                >
                  Save Category
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export const CategoriesView: React.FC<CategoriesViewProps> = React.memo(
  ({
    categories,
    currencySymbol,
    accentColor,
    initialOpenAddModal = false,
    onClearInitialModal,
    onBack,
    onAddCategory,
    onUpdateCategory,
    onDeleteCategory,
    onReorderCategory,
  }) => {
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [activeTypeTab, setActiveTypeTab] = useState<'expense' | 'income'>(
      'expense'
    );

    const [isModalOpen, setIsModalOpen] = useState<boolean>(initialOpenAddModal);
    const [editingCategory, setEditingCategory] = useState<Category | null>(
      null
    );
    const [deletingCategory, setDeletingCategory] = useState<Category | null>(
      null
    );

    useEffect(() => {
      if (initialOpenAddModal) {
        setEditingCategory(null);
        setIsModalOpen(true);
        if (onClearInitialModal) {
          onClearInitialModal();
        }
      }
    }, [initialOpenAddModal, onClearInitialModal]);

    const handleOpenAddModal = () => {
      triggerHaptic('medium');
      setEditingCategory(null);
      setIsModalOpen(true);
    };

    const handleOpenEditModal = (cat: Category) => {
      triggerHaptic('medium');
      setEditingCategory(cat);
      setIsModalOpen(true);
    };

    const handleSaveFromModal = (
      name: string,
      color: string,
      extra: Partial<Category>,
      editingCat?: Category | null
    ) => {
      if (editingCat) {
        onUpdateCategory({
          ...editingCat,
          name,
          color,
          ...extra,
        });
      } else {
        onAddCategory(name, color, extra);
      }
    };

    const filteredCategories = useMemo(() => {
      const q = searchQuery.toLowerCase().trim();
      return categories
        .map((cat, originalIndex) => ({ cat, originalIndex }))
        .filter(({ cat }) => {
          if (cat.isArchived || cat.id === 'transfer') return false;
          const isInc = Boolean(cat.isIncome);
          if (activeTypeTab === 'income' && !isInc) return false;
          if (activeTypeTab === 'expense' && isInc) return false;
          if (q && !cat.name.toLowerCase().includes(q)) return false;
          return true;
        });
    }, [categories, searchQuery, activeTypeTab]);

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
              Categories
            </h1>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={handleOpenAddModal}
            className="h-[36px] px-4 rounded-full text-white text-[12px] font-bold inline-flex items-center justify-center whitespace-nowrap shadow-[0_4px_14px_rgba(245,62,95,0.28)] gap-1"
            style={{ backgroundColor: accentColor }}
          >
            <span>Add Category</span>
            <Plus size={12} strokeWidth={2.8} className="shrink-0" />
          </motion.button>
        </div>

        {/* SEARCH BAR */}
        <div className="bg-[#171717] border border-[#232323] rounded-[22px] h-[44px] px-4 flex items-center gap-3">
          <Search size={16} className="text-[#78787E] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories..."
            aria-label="Search categories"
            className="w-full bg-transparent text-[13px] text-white placeholder-[#78787E] focus:outline-none"
          />
        </div>

        {/* EXPENSE / INCOME 50% / 50% SEGMENTED SWITCH */}
        <div className="mt-3 bg-[#171717] border border-[#232323] rounded-full p-1.5 relative grid grid-cols-2 items-center">
          <motion.div
            initial={false}
            animate={{
              x: activeTypeTab === 'expense' ? '0%' : '100%',
            }}
            transition={{
              type: 'spring',
              stiffness: 430,
              damping: 33,
              mass: 0.82,
            }}
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-full shadow-[0_4px_12px_rgba(245,62,95,0.25)]"
            style={{ backgroundColor: accentColor }}
          />
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setActiveTypeTab('expense');
            }}
            className="relative z-10 w-full h-[36px] rounded-full text-[13px] font-bold tracking-[-0.01em] flex items-center justify-center transition-colors duration-200"
            style={{
              color: activeTypeTab === 'expense' ? '#FFFFFF' : '#9A9A9E',
            }}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setActiveTypeTab('income');
            }}
            className="relative z-10 w-full h-[36px] rounded-full text-[13px] font-bold tracking-[-0.01em] flex items-center justify-center transition-colors duration-200"
            style={{
              color: activeTypeTab === 'income' ? '#FFFFFF' : '#9A9A9E',
            }}
          >
            Income
          </button>
        </div>

        {/* CATEGORY LIST CARDS */}
        <div className="mt-4 grid grid-cols-1 min-[600px]:grid-cols-2 gap-3">
          {filteredCategories.map(({ cat, originalIndex }, listIdx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={{ scale: 0.992 }}
              transition={{
                delay: 0.04 + Math.min(listIdx, 10) * 0.05,
                duration: 0.41,
                ease: [0.215, 0.61, 0.355, 1],
              }}
              className="bg-[#171717] border border-[#232323] rounded-[28px] px-4 py-3.5 flex items-center justify-between will-change-[transform,opacity]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <CategoryIcon
                  icon={cat.icon}
                  color={cat.color}
                  emoji={cat.emoji}
                  useEmoji={cat.useEmoji}
                  size="lg"
                />
                <span className="text-[14.5px] font-bold text-white truncate">
                  {cat.name}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  disabled={listIdx === 0}
                  onClick={() => onReorderCategory(originalIndex, 'up')}
                  aria-label={`Move ${cat.name} up`}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronUp size={16} strokeWidth={2} />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  disabled={listIdx === filteredCategories.length - 1}
                  onClick={() => onReorderCategory(originalIndex, 'down')}
                  aria-label={`Move ${cat.name} down`}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronDown size={16} strokeWidth={2} />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleOpenEditModal(cat)}
                  aria-label={`Edit ${cat.name}`}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-white transition-colors"
                >
                  <Pencil size={15.5} strokeWidth={2} />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    triggerHaptic('heavy');
                    setDeletingCategory(cat);
                  }}
                  aria-label={`Delete ${cat.name}`}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E8E] hover:text-[#F53E5F] hover:bg-white/[0.04] transition-colors"
                >
                  <Trash2 size={18.5} strokeWidth={2.1} />
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* VIEWPORT-PORTALED ADD / EDIT CATEGORY MODAL */}
        <CategoryFormModal
          isOpen={isModalOpen}
          editingCategory={editingCategory}
          defaultIsIncome={activeTypeTab === 'income'}
          currencySymbol={currencySymbol}
          accentColor={accentColor}
          onClose={() => {
            setIsModalOpen(false);
            setEditingCategory(null);
          }}
          onSave={handleSaveFromModal}
        />

        {/* REUSABLE DELETE CONFIRMATION MODAL */}
        <ConfirmDeleteModal
          isOpen={Boolean(deletingCategory)}
          title="Delete Category?"
          message={
            deletingCategory
              ? `Are you sure you want to permanently delete "${deletingCategory.name}"? This action cannot be undone.`
              : undefined
          }
          accentColor={accentColor}
          onCancel={() => setDeletingCategory(null)}
          onConfirm={() => {
            if (deletingCategory) {
              onDeleteCategory(deletingCategory.id);
            }
          }}
        />
      </div>
    );
  }
);
