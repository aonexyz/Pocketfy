import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Home, PieChart, Plus, User, Wallet } from './PocketfyIcons';
import { ActiveTab } from '../types';
import { triggerHaptic } from './PocketfyCalendarModal';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenAddTransaction: () => void;
  accentColor: string;
}

const DOCK_PILL_TRANSITION = {
  duration: 0.44,
  ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
};

const DOCK_ICON_TRANSITION = {
  duration: 0.38,
  ease: [0.215, 0.61, 0.355, 1] as [number, number, number, number],
};

const TABS: ActiveTab[] = ['home', 'wallets', 'analytics', 'profile'];

export const BottomNav: React.FC<BottomNavProps> = React.memo(
  ({ activeTab, onSelectTab, onOpenAddTransaction, accentColor }) => {
    const navRef = useRef<HTMLElement | null>(null);
    const buttonRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
      home: null,
      wallets: null,
      analytics: null,
      profile: null,
    });
    const [pillOffsets, setPillOffsets] = useState<Record<ActiveTab, number>>({
      home: 12,
      wallets: 79,
      analytics: 213,
      profile: 280,
    });

    useLayoutEffect(() => {
      const updateOffsets = () => {
        const next: Record<ActiveTab, number> = {
          home: 12,
          wallets: 79,
          analytics: 213,
          profile: 280,
        };
        let valid = false;
        for (const t of TABS) {
          const btn = buttonRefs.current[t];
          if (btn && btn.offsetWidth > 0) {
            next[t] = btn.offsetLeft;
            valid = true;
          }
        }
        if (valid) {
          setPillOffsets((prev) => {
            if (
              prev.home === next.home &&
              prev.wallets === next.wallets &&
              prev.analytics === next.analytics &&
              prev.profile === next.profile
            ) {
              return prev;
            }
            return next;
          });
        }
      };

      updateOffsets();
      const rafId = window.requestAnimationFrame(updateOffsets);
      const observer = new ResizeObserver(updateOffsets);
      if (navRef.current) {
        observer.observe(navRef.current);
      }
      window.addEventListener('resize', updateOffsets);
      return () => {
        window.cancelAnimationFrame(rafId);
        observer.disconnect();
        window.removeEventListener('resize', updateOffsets);
      };
    }, []);

    const activeX = pillOffsets[activeTab] ?? pillOffsets.home;

    const renderTabButton = (
      tab: ActiveTab,
      label: string,
      IconComponent: React.FC<{ size?: number; strokeWidth?: number }>
    ) => {
      const isActive = activeTab === tab;
      return (
        <motion.button
          key={tab}
          ref={(el) => {
            buttonRefs.current[tab] = el;
          }}
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={DOCK_ICON_TRANSITION}
          onClick={() => {
            triggerHaptic('light');
            onSelectTab(tab);
          }}
          aria-label={label}
          aria-current={isActive ? 'page' : undefined}
          className="relative z-10 w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 select-none focus:outline-none cursor-pointer"
        >
          <motion.span
            initial={false}
            animate={{
              scale: isActive ? 1.08 : 1,
              y: isActive ? -0.5 : 0,
              opacity: isActive ? 1 : 0.68,
            }}
            transition={DOCK_ICON_TRANSITION}
            className="flex items-center justify-center will-change-[transform,opacity] transition-colors duration-300 ease-out"
            style={{
              color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
            }}
          >
            <IconComponent size={17.5} strokeWidth={isActive ? 2.25 : 2} />
          </motion.span>
        </motion.button>
      );
    };

    return (
      <div
        dir="ltr"
        className="absolute bottom-0 left-0 right-0 z-30 pointer-events-none flex justify-center"
        style={{
          paddingLeft: 'calc(36px + var(--sa-left, env(safe-area-inset-left, 0px)))',
          paddingRight: 'calc(36px + var(--sa-right, env(safe-area-inset-right, 0px)))',
          paddingBottom: 'calc(36px + var(--sa-bottom, env(safe-area-inset-bottom, 0px)))',
        }}
      >
        <nav
          ref={navRef}
          dir="ltr"
          aria-label="Primary Bottom Navigation"
          className="relative pointer-events-auto w-full max-w-[336px] h-[58px] bg-[#141414]/95 backdrop-blur-xl border border-[#252528] rounded-full px-3 flex items-center justify-between gap-3 shadow-[0_16px_42px_rgba(0,0,0,0.92)]"
        >
          {/* Persistent 60fps GPU-Accelerated Sliding Active Indicator */}
          <motion.div
            initial={false}
            animate={{ x: activeX }}
            transition={DOCK_PILL_TRANSITION}
            className="absolute left-0 top-[6px] w-[44px] h-[44px] rounded-full pointer-events-none will-change-transform shadow-[0_4px_14px_rgba(245,62,95,0.28)]"
            style={{ backgroundColor: accentColor }}
          />

          {renderTabButton('home', 'Home', Home)}
          {renderTabButton('wallets', 'Wallets', Wallet)}

          {/* Center FAB (+) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.03 }}
            transition={DOCK_ICON_TRANSITION}
            onClick={() => {
              triggerHaptic('medium');
              onOpenAddTransaction();
            }}
            aria-label="Add Transaction"
            className="relative z-10 w-[44px] h-[44px] rounded-full flex items-center justify-center text-white shadow-[0_5px_16px_rgba(245,62,95,0.32)] shrink-0 will-change-transform keep-white cursor-pointer"
            style={{ backgroundColor: accentColor }}
          >
            <Plus size={19.5} strokeWidth={2.3} />
          </motion.button>

          {renderTabButton('analytics', 'Analytics', PieChart)}
          {renderTabButton('profile', 'Profile', User)}
        </nav>
      </div>
    );
  }
);
