import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from './PocketfyIcons';

export interface DropdownOption {
  value: string;
  label: string;
  badge?: string;
}

export interface PortalDropdownMenuProps {
  isOpen: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  maxHeight?: number;
  estimatedHeight?: number;
  align?: 'left' | 'right' | 'full';
  className?: string;
  children: React.ReactNode;
}

const M3_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const PortalDropdownMenu: React.FC<PortalDropdownMenuProps> = ({
  isOpen,
  anchorRef,
  onClose,
  maxHeight = 236,
  estimatedHeight = 220,
  align = 'full',
  className = '',
  children,
}) => {
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
    width?: number;
    minWidth?: number;
    maxH: number;
    placeAbove: boolean;
  } | null>(null);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const el = anchorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      // Reserve bottom 108px for the floating BottomNav dock + safe-area
      const dockSafeBoundary = vh - 108;
      const spaceBelow = dockSafeBoundary - rect.bottom - 8;
      const spaceAbove = rect.top - 16;
      const targetH = Math.min(maxHeight, estimatedHeight);

      const placeAbove = spaceBelow < targetH && spaceAbove > spaceBelow;
      const maxH = placeAbove
        ? Math.min(maxHeight, Math.max(150, spaceAbove - 8))
        : Math.min(
            maxHeight,
            Math.max(150, spaceBelow > 130 ? spaceBelow : vh - rect.bottom - 24)
          );

      if (align === 'right') {
        setCoords({
          top: placeAbove ? undefined : rect.bottom + 7,
          bottom: placeAbove ? vh - rect.top + 7 : undefined,
          right: Math.max(12, vw - rect.right),
          minWidth: Math.max(176, rect.width),
          maxH,
          placeAbove,
        });
      } else if (align === 'left') {
        setCoords({
          top: placeAbove ? undefined : rect.bottom + 7,
          bottom: placeAbove ? vh - rect.top + 7 : undefined,
          left: Math.max(12, rect.left),
          minWidth: Math.max(176, rect.width),
          maxH,
          placeAbove,
        });
      } else {
        setCoords({
          top: placeAbove ? undefined : rect.bottom + 7,
          bottom: placeAbove ? vh - rect.top + 7 : undefined,
          left: rect.left,
          width: rect.width,
          maxH,
          placeAbove,
        });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, anchorRef, maxHeight, estimatedHeight, align]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Android back button popup ta bondho korbe
  useEffect(() => {
    if (!isOpen) return;
    const onBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('pocketfy:back', onBack);
    return () => window.removeEventListener('pocketfy:back', onBack);
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && coords && (
        <>
          <div
            className="fixed inset-0 z-[145]"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          />
          <motion.div
            role="listbox"
            initial={{
              opacity: 0,
              y: coords.placeAbove ? 6 : -6,
              scale: 0.97,
            }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: coords.placeAbove ? 6 : -6,
              scale: 0.97,
            }}
            transition={{ duration: 0.18, ease: M3_EASE }}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              right: coords.right,
              width: coords.width,
              minWidth: coords.minWidth,
              maxHeight: coords.maxH,
            }}
            onClick={(e) => e.stopPropagation()}
            className={`z-[150] bg-[#141416] border border-[#26262A] rounded-[18px] p-1.5 shadow-[0_16px_42px_rgba(0,0,0,0.82)] overflow-y-auto overflow-x-hidden no-scrollbar ${
              coords.placeAbove ? 'origin-bottom' : 'origin-top'
            } ${className}`}
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
};

export interface PocketfyDropdownProps {
  id?: string;
  value: string;
  defaultValue?: string;
  options: DropdownOption[];
  isOpen?: boolean;
  accentColor: string;
  onToggle?: (id: string) => void;
  onSelect?: (value: string) => void;
  onChange?: (value: string) => void;
  align?: 'left' | 'right' | 'full';
  size?: 'sm' | 'md';
  compact?: boolean;
  className?: string;
}

export const PocketfyDropdown: React.FC<PocketfyDropdownProps> = React.memo(
  ({
    id = 'dropdown',
    value,
    defaultValue,
    options,
    isOpen: controlledIsOpen,
    accentColor,
    onToggle,
    onSelect,
    onChange,
    align = 'full',
    size = 'md',
    compact = false,
    className = '',
  }) => {
    const [internalOpen, setInternalOpen] = useState(false);
    const isControlled = typeof controlledIsOpen === 'boolean';
    const isOpen = isControlled ? controlledIsOpen : internalOpen;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const selectedItemRef = useRef<HTMLButtonElement | null>(null);

    const selectedOption =
      options.find((o) => o.value === value) || options[0];
    const selectedLabel = selectedOption?.label || '';
    const isFiltered = defaultValue
      ? value !== defaultValue
      : value !== 'all' && value !== 'All';

    // Scroll active item into view smoothly when opening a long list
    useEffect(() => {
      if (isOpen && selectedItemRef.current) {
        selectedItemRef.current.scrollIntoView({
          block: 'nearest',
        });
      }
    }, [isOpen]);

    const handleTriggerClick = () => {
      if (isControlled && onToggle) {
        onToggle(id);
      } else {
        setInternalOpen((prev) => !prev);
      }
    };

    const handleClose = () => {
      if (isControlled && onToggle && isOpen) {
        onToggle(id);
      } else {
        setInternalOpen(false);
      }
    };

    const handleSelectOption = (nextVal: string) => {
      if (onSelect) {
        onSelect(nextVal);
      }
      if (onChange) {
        onChange(nextVal);
      }
      if (!isControlled) {
        setInternalOpen(false);
      }
    };

    const effectiveSize = compact ? 'sm' : size;

    const triggerHeightClass = compact
      ? 'h-[35px] px-2.5 rounded-[13px]'
      : effectiveSize === 'sm'
      ? 'h-[38px] px-3 rounded-[15px]'
      : 'h-[42px] px-3.5 rounded-[16px]';

    return (
      <div
        ref={containerRef}
        className={`relative w-full ${isOpen ? 'z-50' : 'z-10'} ${className}`}
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.18, ease: M3_EASE }}
          onClick={handleTriggerClick}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          className={`w-full ${triggerHeightClass} bg-[#101010] hover:bg-[#141416] flex items-center justify-between gap-1.5 transition-all duration-200 select-none cursor-pointer`}
          style={{
            backgroundColor: isFiltered ? `${accentColor}12` : undefined,
            border: isOpen
              ? '1px solid #323238'
              : isFiltered
              ? `1px solid ${accentColor}55`
              : '1px solid #222225',
          }}
        >
          <span
            className={`${
              compact
                ? 'text-[11.2px] text-center flex-1'
                : effectiveSize === 'sm'
                ? 'text-[11.8px] text-center flex-1'
                : 'text-[12.5px] text-left flex-1'
            } font-bold tracking-[-0.01em] truncate leading-none`}
            style={{
              color: isFiltered ? '#FFFFFF' : '#E4E4E7',
            }}
          >
            {selectedLabel}
          </span>

          <motion.span
            animate={{
              rotate: isOpen ? 180 : 0,
              color: isOpen || isFiltered ? '#FFFFFF' : '#7E7E87',
            }}
            transition={{ duration: 0.24, ease: M3_EASE }}
            className="flex items-center justify-center shrink-0"
          >
            <ChevronDown size={compact ? 13 : 14} strokeWidth={2.2} />
          </motion.span>
        </motion.button>

        <PortalDropdownMenu
          isOpen={isOpen}
          anchorRef={containerRef}
          onClose={handleClose}
          maxHeight={236}
          estimatedHeight={Math.min(236, options.length * 38 + 12)}
          align={align}
          className="space-y-0.5"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <motion.button
                key={opt.value}
                ref={isSelected ? selectedItemRef : null}
                role="option"
                aria-selected={isSelected}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => handleSelectOption(opt.value)}
                className={`w-full min-h-[34px] px-3 py-1.5 rounded-[11px] text-left text-[11.8px] font-bold tracking-[-0.01em] flex items-center justify-between gap-2 transition-colors select-none cursor-pointer ${
                  isSelected ? '' : 'hover:bg-white/[0.05]'
                }`}
                style={{
                  backgroundColor: isSelected
                    ? `${accentColor}22`
                    : 'transparent',
                  border: isSelected
                    ? `1px solid ${accentColor}45`
                    : '1px solid transparent',
                  color: isSelected ? '#FFFFFF' : '#D4D4D8',
                }}
              >
                <span className="truncate leading-tight">{opt.label}</span>
                {isSelected && (
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Check
                      size={10.5}
                      strokeWidth={3}
                      className="text-white"
                    />
                  </span>
                )}
              </motion.button>
            );
          })}
        </PortalDropdownMenu>
      </div>
    );
  }
);
