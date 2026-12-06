import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GuildMember } from '../../types/guild';
import { MemberAvatar } from '../illustrations/GuildArtwork';
import { RoleBadge } from './RoleBadge';

const MENTION_REGEX = /(^|[\s(])@([A-Za-z0-9_.-]{2,32})/g;

/**
 * Extracts unique mentioned usernames (`@username`) from plain text, preserving clean casing or lowercase keys.
 */
export function extractMentions(text: string): string[] {
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  const re = new RegExp(MENTION_REGEX.source, 'g');
  while ((match = re.exec(text)) !== null) {
    if (match[2]) {
      found.add(match[2]);
    }
  }
  return Array.from(found).slice(0, 8);
}

/**
 * Renders plain text with interactive `@username` Guild Passport links (`/#/members?member=...`).
 * Never uses HTML injection.
 */
export const MentionText: React.FC<{
  text: string;
  members?: GuildMember[];
  className?: string;
}> = ({ text, members = [], className = '' }) => {
  const parts = useMemo(() => {
    const out: ({ kind: 'text'; value: string } | { kind: 'mention'; username: string; display: string })[] = [];
    const re = /@([A-Za-z0-9_.-]{2,32})/g;
    let lastIdx = 0;
    let m: RegExpExecArray | null;

    while ((m = re.exec(text)) !== null) {
      if (m.index > lastIdx) {
        out.push({ kind: 'text', value: text.slice(lastIdx, m.index) });
      }
      const rawHandle = m[1];
      const matched = members.find((mem) => mem.username.toLowerCase() === rawHandle.toLowerCase());
      out.push({
        kind: 'mention',
        username: matched?.username || rawHandle,
        display: `@${matched?.username || rawHandle}`,
      });
      lastIdx = m.index + m[0].length;
    }

    if (lastIdx < text.length) {
      out.push({ kind: 'text', value: text.slice(lastIdx) });
    }
    return out;
  }, [text, members]);

  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.kind === 'text' ? (
          <React.Fragment key={i}>{part.value}</React.Fragment>
        ) : (
          <Link
            key={`${part.username}-${i}`}
            to={`/members?member=${encodeURIComponent(part.username)}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#185ADB] border border-[#BFDBFE] font-extrabold text-[0.92em] transition-colors"
            title={`Open @${part.username}'s Guild Passport`}
          >
            {part.display}
          </Link>
        ),
      )}
    </span>
  );
};

interface MentionComposerInputProps {
  value: string;
  onChange: (next: string) => void;
  members: GuildMember[];
  placeholder?: string;
  ariaLabel?: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  className?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

/**
 * Input / textarea with live `@username` autocomplete popover for tagging Guild members.
 */
export const MentionComposerInput: React.FC<MentionComposerInputProps> = ({
  value,
  onChange,
  members,
  placeholder,
  ariaLabel,
  multiline = false,
  rows = 3,
  maxLength = 2000,
  className = '',
  onKeyDown,
}) => {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [caretPos, setCaretPos] = useState<number>(value.length);
  const [activeIdx, setActiveIdx] = useState(0);
  const [closedQuery, setClosedQuery] = useState<string | null>(null);

  const mentionMatch = useMemo(() => {
    const before = value.slice(0, caretPos);
    const m = before.match(/(^|[\s(])@([A-Za-z0-9_.-]{0,24})$/);
    if (!m) return null;
    return {
      query: m[2],
      startIndex: before.length - m[2].length - 1,
    };
  }, [value, caretPos]);

  const suggestions = useMemo(() => {
    if (!mentionMatch || closedQuery === mentionMatch.query) return [];
    const q = mentionMatch.query.toLowerCase();
    return members
      .filter(
        (m) =>
          m.isPublic &&
          (q === '' ||
            m.username.toLowerCase().includes(q) ||
            m.displayName.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [members, mentionMatch, closedQuery]);

  const insertMention = (username: string) => {
    if (!mentionMatch) return;
    const prefix = value.slice(0, mentionMatch.startIndex);
    const suffix = value.slice(caretPos);
    const nextValue = `${prefix}@${username} ${suffix}`;
    const nextCursor = prefix.length + username.length + 2;
    onChange(nextValue.slice(0, maxLength));
    setClosedQuery(null);
    setActiveIdx(0);
    window.requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextCursor, nextCursor);
        setCaretPos(nextCursor);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const chosen = suggestions[activeIdx] || suggestions[0];
        if (chosen) insertMention(chosen.username);
        return;
      }
      if (e.key === 'Escape' && mentionMatch) {
        e.preventDefault();
        setClosedQuery(mentionMatch.query);
        return;
      }
    }
    onKeyDown?.(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setClosedQuery(null);
    setActiveIdx(0);
    setCaretPos(e.target.selectionStart ?? e.target.value.length);
    onChange(e.target.value);
  };

  const handleSelect = (e: React.SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    setCaretPos(target.selectionStart ?? target.value.length);
  };

  return (
    <div className="relative flex-1 w-full">
      {multiline ? (
        <textarea
          ref={(el) => {
            inputRef.current = el;
          }}
          rows={rows}
          maxLength={maxLength}
          value={value}
          onChange={handleChange}
          onSelect={handleSelect}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className={className}
        />
      ) : (
        <input
          ref={(el) => {
            inputRef.current = el;
          }}
          type="text"
          maxLength={maxLength}
          value={value}
          onChange={handleChange}
          onSelect={handleSelect}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className={className}
        />
      )}

      {suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Mention guild member"
          className="absolute left-0 bottom-full mb-1.5 z-50 w-72 max-w-[90vw] rounded-2xl border-2 border-[#162447] bg-white shadow-[0_5px_0_0_#162447] p-1.5 space-y-0.5"
        >
          <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
            Tag Guild Member (@username)
          </div>
          {suggestions.map((mem, idx) => (
            <button
              key={mem.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                insertMention(mem.username);
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs cursor-pointer transition-colors ${
                idx === activeIdx ? 'bg-[#EFF6FF] text-[#185ADB]' : 'hover:bg-[#FDF6E9] text-[#162447]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <MemberAvatar avatarId={mem.avatarId} size="sm" className="w-6 h-6 shrink-0" />
                <span className="truncate font-bold">
                  @{mem.username} <span className="font-normal text-[#64748B]">{mem.flag}</span>
                </span>
              </span>
              <RoleBadge role={mem.role} compact />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
