import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Menu, MoreHorizontal, Search, Sparkles, Trophy, Users, X } from 'lucide-react';
import { useGuild } from '../../context/GuildContext';
import { GuildLogoMark, MemberAvatar } from '../illustrations/GuildArtwork';
import { CommandPalette } from '../ui/CommandPalette';

const PRIMARY_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/guild-hall', label: 'Guild Hall' },
  { to: '/quests', label: 'Quests' },
  { to: '/projects', label: 'Projects' },
  { to: '/events', label: 'Events' },
];

const MORE_LINKS = [
  { to: '/members', label: 'Member Directory', icon: Users },
  { to: '/ranks', label: 'Ranks & Achievements', icon: Trophy },
];

export const Navbar: React.FC = () => {
  const { currentUser, notifications, markAllNotificationsRead, onlineCount } = useGuild();
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FDF6E9]/92 backdrop-blur-md border-b border-[#E8DEC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <GuildLogoMark className="w-10 h-10 transition-transform group-hover:rotate-6" />
            <div className="leading-none">
              <span className="font-display font-black text-lg tracking-tight text-[#162447] block">
                GUILD
              </span>
              <span className="font-display font-black text-lg tracking-tight text-[#185ADB] block -mt-1">
                BASE
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {PRIMARY_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-full text-sm font-bold transition-colors ${
                    isActive
                      ? 'bg-[#185ADB] text-white shadow-xs'
                      : 'text-[#1E293B] hover:bg-[#EFE4CF]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <NavLink
              to="/members"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-full text-sm font-bold transition-colors ${
                  isActive ? 'bg-[#185ADB] text-white shadow-xs' : 'text-[#1E293B] hover:bg-[#EFE4CF]'
                }`
              }
            >
              Members
            </NavLink>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                onBlur={() => setTimeout(() => setMoreOpen(false), 180)}
                className="px-3 py-2 rounded-full text-sm font-bold text-[#1E293B] hover:bg-[#EFE4CF] inline-flex items-center gap-1 cursor-pointer"
                aria-label="More pages"
              >
                <MoreHorizontal className="w-4 h-4" />
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {moreOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border-2 border-[#162447] rounded-2xl shadow-[0_6px_0_0_#162447] p-2 z-50">
                  {MORE_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMoreOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#162447] hover:bg-[#EFF6FF] hover:text-[#185ADB] transition-colors"
                      >
                        <Icon className="w-4 h-4 text-[#185ADB]" />
                        {item.label}
                      </Link>
                    );
                  })}
                  <Link
                    to="/my-base"
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#162447] hover:bg-[#FFF7ED] hover:text-[#FF7A1A] transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-[#FF7A1A]" />
                    My Base Dashboard
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Live Presence Counter */}
            <div
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#86EFAC] text-[11px] font-extrabold text-[#15803D]"
              title="Explorers connected in real time"
            >
              <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
              {onlineCount} online
            </div>

            {/* Quick Global Search (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="w-9 h-9 sm:w-auto sm:px-3 sm:py-1.5 rounded-full bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] flex items-center justify-center gap-1.5 text-xs font-bold text-[#475569] cursor-pointer transition-colors"
              aria-label="Global search (Ctrl+K)"
              title="Search Guild Base (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-[#185ADB]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline px-1.5 py-0.2 rounded bg-[#F1F5F9] text-[10px] font-extrabold text-[#64748B]">
                ⌘K
              </kbd>
            </button>

            {currentUser ? (
              <>
                {/* Notifications */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    className="relative w-10 h-10 rounded-full bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] flex items-center justify-center text-[#162447] transition-colors cursor-pointer"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FF7A1A] text-white text-[11px] font-extrabold flex items-center justify-center border-2 border-[#FDF6E9]">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border-2 border-[#162447] rounded-2xl shadow-[0_6px_0_0_#162447] p-3 z-50">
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
                  className="hidden sm:flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] transition-colors"
                >
                  <MemberAvatar avatarId={currentUser.avatarId} size="sm" className="w-8 h-8" />
                  <div className="text-left leading-tight">
                    <div className="text-xs font-extrabold text-[#162447]">{currentUser.username}</div>
                    <div className="text-[10px] font-bold text-[#185ADB]">
                      {currentUser.xp.toLocaleString()} XP
                    </div>
                  </div>
                </Link>
              </>
            ) : (
              <Link
                to="/join"
                className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white px-5 py-2.5 text-sm shadow-[0_3px_0_0_#162447] border-2 border-[#162447]"
              >
                Join the Guild
              </Link>
            )}

            {currentUser && (
              <Link
                to="/join"
                className="hidden md:inline-flex guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white px-4 py-2 text-xs font-extrabold shadow-[0_2px_0_0_#162447] border border-[#162447]"
              >
                Join / Invite
              </Link>
            )}

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden w-10 h-10 rounded-full bg-white border-2 border-[#DCE4F0] flex items-center justify-center text-[#162447] cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#FFFDF8] border-t-2 border-[#E8DEC8] px-4 py-4 space-y-1.5">
            {[...PRIMARY_LINKS, ...MORE_LINKS, { to: '/my-base', label: 'My Base' }, { to: '/join', label: 'Join the Guild' }].map(
              (link) => (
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
