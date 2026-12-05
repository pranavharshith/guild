import React from 'react';
import { Link } from 'react-router-dom';
import { GuildLogoMark } from '../illustrations/GuildArtwork';

export const Footer: React.FC = () => {
  return (
    <footer className="relative mt-16 overflow-hidden">
      {/* Layered Playful Blue Waves matching the reference image */}
      <div className="w-full overflow-hidden leading-none pointer-events-none">
        <svg viewBox="0 0 1440 90" className="w-full h-12 sm:h-16 block" preserveAspectRatio="none">
          <path
            d="M0,48 C240,95 480,10 720,44 C960,78 1200,14 1440,48 L1440,90 L0,90 Z"
            fill="#4BA3E3"
            opacity="0.35"
          />
          <path
            d="M0,58 C320,12 640,92 960,46 C1180,15 1320,40 1440,56 L1440,90 L0,90 Z"
            fill="#0F3478"
          />
        </svg>
      </div>

      <div className="bg-[#0F3478] text-white pt-4 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-white/15">
            <div className="flex items-center gap-3">
              <GuildLogoMark className="w-10 h-10" />
              <div>
                <div className="font-display font-black text-lg tracking-wide">GUILD BASE</div>
                <p className="text-xs text-blue-200">
                  Nobody needs to be invited. You join because you want to be part of something.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-semibold text-blue-100">
              <Link
                to="/"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-[#FFD43B] transition-colors"
              >
                About
              </Link>
              <Link
                to="/ranks"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-[#FFD43B] transition-colors"
              >
                Rules & Ranks
              </Link>
              <Link
                to="/guild-hall"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-[#FFD43B] transition-colors"
              >
                Guild Hall
              </Link>
              <Link
                to="/events"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-[#FFD43B] transition-colors"
              >
                Events
              </Link>
              <Link
                to="/join"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-[#FFD43B] transition-colors"
              >
                Contact & Join
              </Link>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-3">
              <a
                href="https://github.com/pranavharshith/guild"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#185ADB] flex items-center justify-center text-xs font-bold transition-colors"
                aria-label="GitHub Repository"
              >
                GH
              </a>
              <Link
                to="/guild-hall"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#FF7A1A] flex items-center justify-center text-xs font-bold transition-colors"
                aria-label="Community Discord"
              >
                DC
              </Link>
              <Link
                to="/events"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#34D399] hover:text-[#162447] flex items-center justify-center text-xs font-bold transition-colors"
                aria-label="Global Stream"
              >
                YT
              </Link>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-200/80">
            <span>© {new Date().getFullYear()} Guild Base — A home for people across the world.</span>
            <span>Open community · Cross-border collaboration · Built together</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
