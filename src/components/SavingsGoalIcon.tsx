import React from 'react';
import { PiggyBank } from './PocketfyIcons';

export interface SavingsGoalIconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Unified Lucide PiggyBank icon for Pocketfy Savings Goals.
 * Ensures identical stroke width, rounded caps/joins, and proportions across the app.
 */
export const SavingsGoalIcon: React.FC<SavingsGoalIconProps> = React.memo(
  ({ size = 18, strokeWidth = 2, className = '', style }) => {
    return (
      <PiggyBank
        size={size}
        strokeWidth={strokeWidth}
        className={`shrink-0 ${className}`}
        style={style}
        aria-hidden="true"
      />
    );
  }
);
