import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Compass, FolderKanban, MessageSquare, Search, Users, X } from 'lucide-react';
import { useGuild } from '../../context/GuildContext';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResultItem {
  id: string;
  kind: 'Quest' | 'Project' | 'Event' | 'Member' | 'Post';
  title: string;
  subtitle: string;
  to: string;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const { quests, projects, events, members, posts } = useGuild();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const items: SearchResultItem[] = [
      ...quests.map((item) => ({
        id: `q-${item.id}`,
        kind: 'Quest' as const,
        title: item.title,
        subtitle: `${item.category} · +${item.xp} XP`,
        to: '/quests',
      })),
      ...projects.map((item) => ({
        id: `p-${item.id}`,
        kind: 'Project' as const,
        title: item.title,
        subtitle: `${item.domain} · ${item.status}`,
        to: '/projects',
      })),
      ...events.map((item) => ({
        id: `e-${item.id}`,
        kind: 'Event' as const,
        title: item.title,
        subtitle: `${item.category} · ${item.format}`,
        to: '/events',
      })),
      ...members
        .filter((m) => m.isPublic)
        .map((m) => ({
          id: `m-${m.id}`,
          kind: 'Member' as const,
          title: `${m.flag} ${m.username}`,
          subtitle: `${m.country} · ${m.skills.slice(0, 3).join(', ')}`,
          to: '/members',
        })),
      ...posts.slice(0, 15).map((p) => ({
        id: `post-${p.id}`,
        kind: 'Post' as const,
        title: p.content.slice(0, 72) + (p.content.length > 72 ? '...' : ''),
        subtitle: `${p.author} in ${p.tab}`,
        to: '/guild-hall',
      })),
    ];

    if (!q) return items.slice(0, 8);
    return items
      .filter((i) => `${i.kind} ${i.title} ${i.subtitle}`.toLowerCase().includes(q))
      .slice(0, 10);
  }, [query, quests, projects, events, members, posts]);

  if (!open) return null;

  const iconFor = (kind: SearchResultItem['kind']) => {
    switch (kind) {
      case 'Quest':
        return <Compass className="w-4 h-4 text-[#FF7A1A]" />;
      case 'Project':
        return <FolderKanban className="w-4 h-4 text-[#185ADB]" />;
      case 'Event':
        return <Calendar className="w-4 h-4 text-[#16A34A]" />;
      case 'Member':
        return <Users className="w-4 h-4 text-[#7C3AED]" />;
      case 'Post':
        return <MessageSquare className="w-4 h-4 text-[#0284C7]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#162447]/55 backdrop-blur-xs pt-16 sm:pt-24 px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Guild Search"
    >
      <div
        className="w-full max-w-xl bg-white border-2 border-[#162447] rounded-3xl shadow-[0_8px_0_0_#162447] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b-2 border-[#EEF2F7] bg-[#FFFDF8]">
          <Search className="w-5 h-5 text-[#185ADB] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search quests, projects, members, events, or posts..."
            className="flex-1 bg-transparent text-sm font-semibold text-[#162447] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#EFE4CF] text-[#64748B] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-8 text-center text-xs font-bold text-[#64748B]">
              No matches found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigate(item.to);
                  onClose();
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-2xl hover:bg-[#EFF6FF] transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#F8FAFC] border border-[#DCE4F0] flex items-center justify-center shrink-0">
                    {iconFor(item.kind)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#162447] truncate">{item.title}</div>
                    <div className="text-[11px] font-medium text-[#64748B] truncate">{item.subtitle}</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#FDF6E9] border border-[#E8DEC8] text-[10px] font-extrabold text-[#162447] shrink-0">
                  {item.kind}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
