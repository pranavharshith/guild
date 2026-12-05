import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useGuild } from '../../context/GuildContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lastError, clearError } = useGuild();

  return (
    <div className="min-h-screen flex flex-col bg-cream-canvas">
      <Navbar />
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
    </div>
  );
};
