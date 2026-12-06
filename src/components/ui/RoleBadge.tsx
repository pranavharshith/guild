import React from 'react';
import { Crown, Shield, ShieldAlert, Star, User } from 'lucide-react';
import { GuildRole } from '../../types/guild';
import { GUILD_ROLE_META, normalizeGuildRole } from '../../lib/permissions';

export const RoleBadge: React.FC<{
  role?: GuildRole | string | null;
  hideMember?: boolean;
  compact?: boolean;
}> = ({ role, hideMember = true, compact = false }) => {
  const normalized = normalizeGuildRole(role);
  if (hideMember && normalized === 'member') return null;

  const meta = GUILD_ROLE_META[normalized];
  const Icon =
    normalized === 'guildmaster'
      ? Crown
      : normalized === 'submaster'
        ? ShieldAlert
        : normalized === 'moderator'
          ? Shield
          : normalized === 'reviewer'
            ? Star
            : User;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-extrabold whitespace-nowrap ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder} ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      }`}
      title={meta.description}
    >
      <Icon className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      {meta.label}
    </span>
  );
};
