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
      <circle cx="32" cy="32" r="29" stroke="#DCE4F0" strokeWidth="4" fill="#185ADB" />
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
      <circle cx="32" cy="32" r="22" fill="#0F2D6B" stroke="#162447" strokeWidth="2" />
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
          {isDeterminate && <span className="text-[#185ADB] shrink-0">{clamped}%</span>}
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

export type WidgetSyncPhase = 'idle' | 'saving' | 'propagating' | 'synced';

/**
 * Widget-local progress panel rendered directly inside the interacting widget:
 * combines the spinning Guild Star crest with an animated 3-bar pulse equalizer and clear phase label.
 */
export const GuildWidgetProgress: React.FC<{
  phase: WidgetSyncPhase;
  savingLabel?: string;
  propagatingLabel?: string;
  syncedLabel?: string;
  className?: string;
}> = ({
  phase,
  savingLabel = 'Applying change...',
  propagatingLabel = 'Syncing gradually to Guild...',
  syncedLabel = 'Updated & synced ✓',
  className = '',
}) => {
  if (phase === 'idle') return null;

  const isDone = phase === 'synced';
  const label =
    phase === 'saving'
      ? savingLabel
      : phase === 'propagating'
        ? propagatingLabel
        : syncedLabel;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl border-2 px-3 py-2 space-y-1.5 transition-colors ${
        isDone
          ? 'bg-[#ECFDF5] border-[#22C55E] text-[#15803D]'
          : 'bg-[#F8FAFF] border-[#BFDBFE] text-[#162447]'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
        <span className="inline-flex items-center gap-2 min-w-0">
          {!isDone ? (
            <GuildStarSpinner size="xs" label={label} />
          ) : (
            <span className="w-4 h-4 rounded-full bg-[#22C55E] text-white inline-flex items-center justify-center text-[10px]">
              ✓
            </span>
          )}
          <span className="truncate">{label}</span>
        </span>
        {!isDone && (
          <span className="inline-flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
            <span className="w-1 bg-[#185ADB] rounded-full animate-pulse h-2" />
            <span className="w-1 bg-[#FFD43B] rounded-full animate-pulse h-3" style={{ animationDelay: '150ms' }} />
            <span className="w-1 bg-[#FF7A1A] rounded-full animate-pulse h-2.5" style={{ animationDelay: '300ms' }} />
          </span>
        )}
      </div>
      {!isDone && (
        <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
          <div
            className={
              phase === 'saving'
                ? 'h-full w-1/2 rounded-full bg-gradient-to-r from-[#185ADB] to-[#38BDF8] transition-all duration-300'
                : 'guild-progress-sweep h-full w-2/5 rounded-full bg-gradient-to-r from-[#185ADB] via-[#FFD43B] to-[#FF7A1A]'
            }
          />
        </div>
      )}
    </div>
  );
};

/**
 * Widget-local skeleton placeholder while a section loads its initial database rows.
 */
export const GuildWidgetSkeleton: React.FC<{
  label?: string;
  rows?: number;
}> = ({ label = 'Loading section...', rows = 3 }) => (
  <div className="guild-card p-6 bg-white space-y-4" role="status" aria-live="polite">
    <div className="flex items-center justify-between gap-3">
      <div className="inline-flex items-center gap-2.5 text-sm font-extrabold text-[#162447]">
        <GuildStarSpinner size="sm" label={label} />
        <span>{label}</span>
      </div>
      <div className="inline-flex items-center gap-1" aria-hidden="true">
        <span className="w-2 h-2 rounded-full bg-[#185ADB] animate-bounce" />
        <span className="w-2 h-2 rounded-full bg-[#FFD43B] animate-bounce" style={{ animationDelay: '120ms' }} />
        <span className="w-2 h-2 rounded-full bg-[#FF7A1A] animate-bounce" style={{ animationDelay: '240ms' }} />
      </div>
    </div>
    <div className="space-y-2.5 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 rounded-2xl bg-[#F1F5F9] border border-[#E2E8F0]"
          style={{ opacity: 1 - i * 0.18 }}
        />
      ))}
    </div>
  </div>
);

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
