import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Menu, MoreHorizontal, Search, Sparkles, Trophy, UserPlus, X } from 'lucide-react';
import { useGuild } from '../../context/GuildContext';
import { GuildLogoMark, MemberAvatar } from '../illustrations/GuildArtwork';
import { CommandPalette } from '../ui/CommandPalette';

const PRIMARY_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/guild-hall', label: 'Guild Hall' },
  { to: '/quests', label: 'Quests' },
  { to: '/projects', label: 'Projects' },
  { to: '/events', label: 'Events' },
  { to: '/members', label: 'Members' },
];

const MORE_LINKS = [
  { to: '/ranks', label: 'Ranks & Achievements', icon: Trophy },
  { to: '/my-base', label: 'My Base Dashboard', icon: Sparkles },
];

export const Navbar: React.FC = () => {
  const { currentUser, notifications, markAllNotificationsRead, onlineCount } = useGuild();
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    setMoreOpen(false);
    setNotifOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setMoreOpen(false);
        setNotifOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FDF6E9]/92 backdrop-blur-md border-b border-[#E8DEC8]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 group shrink-0 whitespace-nowrap">
            <GuildLogoMark className="w-9 h-9 sm:w-10 sm:h-10 transition-transform group-hover:rotate-6 shrink-0" />
            <div className="leading-none">
              <span className="font-display font-black text-base sm:text-lg tracking-tight text-[#162447] block">
                GUILD
              </span>
              <span className="font-display font-black text-base sm:text-lg tracking-tight text-[#185ADB] block -mt-1">
                BASE
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0" aria-label="Main navigation">
            {PRIMARY_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-2.5 xl:px-3.5 py-2 rounded-full text-[13px] xl:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#185ADB] text-white shadow-xs'
                      : 'text-[#1E293B] hover:bg-[#EFE4CF]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="relative shrink-0" ref={moreRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMoreOpen((v) => !v);
                }}
                className={`px-2.5 xl:px-3 py-2 rounded-full text-[13px] xl:text-sm font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                  moreOpen ? 'bg-[#EFE4CF] text-[#162447]' : 'text-[#1E293B] hover:bg-[#EFE4CF]'
                }`}
                aria-label="More pages"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
              >
                <MoreHorizontal className="w-4 h-4 shrink-0" />
                <span>More</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  aria-label="More Guild Base pages"
                  className="absolute right-0 mt-2 w-60 bg-white border-2 border-[#162447] rounded-2xl shadow-[0_6px_0_0_#162447] p-2 z-50"
                >
                  {MORE_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setMoreOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#162447] hover:bg-[#EFF6FF] hover:text-[#185ADB] transition-colors"
                      >
                        <Icon className="w-4 h-4 text-[#185ADB] shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                  <Link
                    to="/join"
                    role="menuitem"
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#185ADB] hover:bg-[#EFF6FF] transition-colors border-t border-[#EEF2F7] mt-1 pt-2.5"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    {currentUser ? 'Invite & Account Access' : 'Join / Sign In'}
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Live Presence Counter (wide desktop only so header stays spacious) */}
            <div
              className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#86EFAC] text-[11px] font-extrabold text-[#15803D] whitespace-nowrap shrink-0"
              title="Explorers connected in real time"
            >
              <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
              {onlineCount} online
            </div>

            {/* Quick Global Search (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="w-9 h-9 xl:w-auto xl:px-3 xl:py-1.5 rounded-full bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] flex items-center justify-center gap-1.5 text-xs font-bold text-[#475569] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              aria-label="Global search (Ctrl+K)"
              title="Search Guild Base (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-[#185ADB] shrink-0" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden xl:inline px-1.5 py-0.2 rounded bg-[#F1F5F9] text-[10px] font-extrabold text-[#64748B]">
                ⌘K
              </kbd>
            </button>

            {currentUser ? (
              <>
                {/* Notifications */}
                <div className="relative shrink-0" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      setNotifOpen((v) => !v);
                    }}
                    className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] flex items-center justify-center text-[#162447] transition-colors cursor-pointer"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FF7A1A] text-white text-[11px] font-extrabold flex items-center justify-center border-2 border-[#FDF6E9]">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-80 max-w-sm bg-white border-2 border-[#162447] rounded-2xl shadow-[0_6px_0_0_#162447] p-3 z-50">
                      <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#EEF2F7]">
                        <span className="font-display font-extrabold text-sm text-[#162447]">
                          Notifications
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            void markAllNotificationsRead();
                          }}
                          className="text-xs font-bold text-[#185ADB] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="text-xs text-[#64748B] py-3 text-center">No notifications yet.</p>
                        ) : (
                          notifications.slice(0, 5).map((n) => (
                            <div
                              key={n.id}
                              className={`p-2.5 rounded-xl text-xs ${
                                n.read ? 'bg-[#F8FAFC]' : 'bg-[#EFF6FF] border border-[#BFDBFE]'
                              }`}
                            >
                              <div className="font-bold text-[#162447]">{n.title}</div>
                              <div className="text-[#475569] mt-0.5">{n.detail}</div>
                              <div className="text-[10px] text-[#94A3B8] mt-1">{n.timeAgo}</div>
                            </div>
                          ))
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/my-base');
                        }}
                        className="w-full mt-2.5 py-2 rounded-xl bg-[#FDF6E9] hover:bg-[#F5E8D0] text-xs font-bold text-[#162447] cursor-pointer"
                      >
                        Open My Base →
                      </button>
                    </div>
                  )}
                </div>

                {/* User Pill -> My Base */}
                <Link
                  to="/my-base"
                  title={`${currentUser.username} (${currentUser.xp.toLocaleString()} XP) — Open My Base`}
                  className="flex items-center gap-2 p-1 sm:pl-1.5 sm:pr-3 sm:py-1 rounded-full bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] transition-colors whitespace-nowrap shrink-0"
                >
                  <MemberAvatar avatarId={currentUser.avatarId} size="sm" className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
                  <div className="hidden sm:block text-left leading-tight min-w-0 max-w-[115px] xl:max-w-[145px]">
                    <div className="text-xs font-extrabold text-[#162447] truncate">
                      {currentUser.username}
                    </div>
                    <div className="text-[10px] font-bold text-[#185ADB] truncate">
                      {currentUser.xp.toLocaleString()} XP
                    </div>
                  </div>
                </Link>
              </>
            ) : (
              <Link
                to="/join"
                className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white px-3.5 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm shadow-[0_3px_0_0_#162447] border-2 border-[#162447] whitespace-nowrap shrink-0"
              >
                Join the Guild
              </Link>
            )}

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border-2 border-[#DCE4F0] flex items-center justify-center text-[#162447] shrink-0 cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#FFFDF8] border-t-2 border-[#E8DEC8] px-4 py-4 space-y-1.5">
            {[
              ...PRIMARY_LINKS,
              ...MORE_LINKS,
              { to: '/join', label: currentUser ? 'Account & Invite' : 'Join the Guild' },
            ].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-4 py-2.5 rounded-xl text-sm font-bold ${
                      isActive ? 'bg-[#185ADB] text-white' : 'text-[#162447] hover:bg-[#FDF6E9]'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ),
            )}
          </div>
        )}
      </header>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};
