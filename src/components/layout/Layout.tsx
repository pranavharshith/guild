import React from 'react';
import { AlertCircle, CheckCircle2, Sparkles, WifiOff, X } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useGuild } from '../../context/GuildContext';
import { GuildGlobalProgressBanner } from '../ui/GuildLoaders';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lastError, clearError, isOnline, liveToasts, dismissToast, activeActionLabel, isHydrating } =
    useGuild();

  return (
    <div className="min-h-screen flex flex-col bg-cream-canvas">
      <Navbar />
      <GuildGlobalProgressBanner activeLabel={activeActionLabel} isHydrating={isHydrating} />
      {!isOnline && (
        <div className="bg-[#FFFBEB] border-b-2 border-[#FDE68A] px-4 py-2 text-xs sm:text-sm font-bold text-[#92400E]">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            You are currently offline — viewing cached Guild Base data. Network actions will resume automatically once reconnected.
          </div>
        </div>
      )}
      {lastError && (
        <div className="bg-[#FEF2F2] border-b-2 border-[#FCA5A5] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#B91C1C]">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {lastError}
            </span>
            <button
              type="button"
              onClick={clearError}
              className="p-1 rounded-full hover:bg-[#FEE2E2] cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      <main className="flex-1">{children}</main>
      <Footer />

      {/* Live Realtime Toast Stack */}
      {liveToasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-xs w-full pointer-events-none">
          {liveToasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-2xl border-2 border-[#162447] shadow-[0_4px_0_0_#162447] p-3.5 flex items-start gap-2.5 ${
                toast.tone === 'xp'
                  ? 'bg-[#FFD43B] text-[#162447]'
                  : toast.tone === 'success'
                    ? 'bg-[#ECFDF5] text-[#065F46]'
                    : 'bg-white text-[#162447]'
              }`}
            >
              {toast.tone === 'xp' ? (
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#185ADB]" />
              )}
              <div className="flex-1 min-w-0 text-xs">
                <div className="font-display font-black">{toast.title}</div>
                {toast.detail && <div className="opacity-90 mt-0.5 line-clamp-2">{toast.detail}</div>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="p-0.5 rounded-full hover:bg-black/10 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
