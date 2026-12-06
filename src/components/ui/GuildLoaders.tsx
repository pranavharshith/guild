import React from 'react';

export type GuildSpinnerSize = 'xs' | 'sm' | 'md' | 'lg';

const SPINNER_SIZE_CLASS: Record<GuildSpinnerSize, string> = {
  xs: 'w-4 h-4',
  sm: 'w-5 h-5',
  md: 'w-9 h-9',
  lg: 'w-16 h-16',
};

/**
 * Circular Guild Base Star crest spinner:
 * spins the golden Guild star crest inside an animated cobalt/sunshine circular progress arc.
 */
export const GuildStarSpinner: React.FC<{
  size?: GuildSpinnerSize;
  className?: string;
  label?: string;
}> = ({ size = 'sm', className = '', label }) => (
  <span
    role="status"
    aria-label={label || 'Loading'}
    className={`inline-flex items-center justify-center shrink-0 relative ${SPINNER_SIZE_CLASS[size]} ${className}`}
  >
    <svg viewBox="0 0 64 64" fill="none" className="w-full h-full overflow-visible" aria-hidden="true">
      {/* Subtle outer progress track */}
      <circle
        cx="32"
        cy="32"
        r="29"
        stroke="#DCE4F0"
        strokeWidth="4"
        fill="#185ADB"
      />
      {/* Spinning circular progress arc */}
      <g className="guild-star-orbit-ring">
        <circle
          cx="32"
          cy="32"
          r="29"
          stroke="#FFD43B"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
          className="guild-star-orbit-arc"
        />
      </g>
      {/* Inner Guild navy disc */}
      <circle cx="32" cy="32" r="22" fill="#0F2D6B" stroke="#162447" strokeWidth="2" />
      {/* Rotating Guild Base Star Symbol */}
      <g className="guild-star-core-spin">
        <path
          d="M32 14L36.6 25.4L49 26.4L39.4 34.4L42.5 46.5L32 39.8L21.5 46.5L24.6 34.4L15 26.4L27.4 25.4L32 14Z"
          fill="#FFD43B"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="32" r="3.8" fill="#FF7A1A" />
      </g>
    </svg>
  </span>
);

/**
 * Guild Base progress bar with spinning Guild Star badge indicator.
 * Omit `value` for an indeterminate smooth action bar, or pass `0-100` for a tracked bar.
 */
export const GuildProgressBar: React.FC<{
  value?: number;
  label?: string;
  compact?: boolean;
  className?: string;
}> = ({ value, label, compact = false, className = '' }) => {
  const isDeterminate = typeof value === 'number';
  const clamped = isDeterminate ? Math.max(0, Math.min(100, Math.round(value))) : undefined;

  return (
    <div className={`w-full ${className}`}>
      {(label || isDeterminate) && (
        <div className="flex items-center justify-between gap-2 mb-1.5 text-xs font-extrabold text-[#162447]">
          <span className="inline-flex items-center gap-2 min-w-0">
            <GuildStarSpinner size="xs" label={label || 'In progress'} />
            {label && <span className="truncate">{label}</span>}
          </span>
          {isDeterminate && (
            <span className="text-[#185ADB] shrink-0">{clamped}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-label={label || 'Guild Base progress'}
        className={`relative w-full overflow-hidden rounded-full border-2 border-[#162447] bg-[#EEF4FF] ${
          compact ? 'h-2.5' : 'h-3.5'
        }`}
      >
        {isDeterminate ? (
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#185ADB] via-[#38BDF8] to-[#FF7A1A] transition-[width] duration-300 ease-out"
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="guild-progress-sweep h-full w-2/5 rounded-full bg-gradient-to-r from-[#185ADB] via-[#FFD43B] to-[#FF7A1A]" />
        )}
      </div>
    </div>
  );
};

/**
 * Full-card neo-brutalist loading placeholder using the spinning Guild Star emblem.
 */
export const GuildLoadingCard: React.FC<{
  title?: string;
  subtitle?: string;
  progressLabel?: string;
}> = ({
  title = 'Loading Guild Base...',
  subtitle = 'Syncing live community data and passport state.',
  progressLabel = 'Syncing live Guild Base data...',
}) => (
  <div className="max-w-lg mx-auto px-4 py-14 text-center" role="status" aria-live="polite">
    <div className="guild-brutal-card p-7 sm:p-8 bg-white space-y-5">
      <div className="flex justify-center">
        <GuildStarSpinner size="lg" label={title} />
      </div>
      <div className="space-y-1.5">
        <h2 className="font-display font-black text-2xl text-[#162447]">{title}</h2>
        <p className="text-sm text-[#475569]">{subtitle}</p>
      </div>
      <GuildProgressBar label={progressLabel} />
    </div>
  </div>
);

/**
 * Global sticky action & sync indicator docked cleanly beneath the top Navbar.
 * Makes background network work and active user actions immediately visible without layout jumps.
 */
export const GuildGlobalProgressBanner: React.FC<{
  activeLabel: string | null;
  isHydrating: boolean;
}> = ({ activeLabel, isHydrating }) => {
  const visible = Boolean(activeLabel || isHydrating);
  if (!visible) return null;

  const displayLabel = activeLabel || 'Syncing Guild Base...';

  return (
    <div
      className="fixed top-[72px] left-0 right-0 z-40 pointer-events-none"
      aria-live="polite"
      role="status"
    >
      {/* Slim indeterminate progress bar flush under sticky Navbar — zero layout shift */}
      <div className="h-1 w-full bg-[#E2E8F0]/80 overflow-hidden">
        <div className="guild-progress-sweep h-full w-2/5 bg-gradient-to-r from-[#185ADB] via-[#FFD43B] to-[#FF7A1A]" />
      </div>

      {/* Crisp floating pill showing exact current action with spinning Guild Star */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-end pt-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447] text-xs font-extrabold text-[#162447]">
          <GuildStarSpinner size="xs" label={displayLabel} />
          <span>{displayLabel}</span>
        </div>
      </div>
    </div>
  );
};
