import React from 'react';
import { Award, CheckCircle2, Crown, History, ShieldCheck, Sparkles, Star, Trophy } from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import {
  ACHIEVEMENT_BADGES,
  getNextRankForXp,
  getRankForXp,
  RANK_TIERS,
} from '../data/ranks';
import {
  MemberAvatar,
  MountainSummitArt,
  RanksCrestArt,
} from '../components/illustrations/GuildArtwork';
import { GuildProgressBar } from '../components/ui/GuildLoaders';
import { RoleBadge } from '../components/ui/RoleBadge';
import { GUILD_ROLE_META, ROLE_ORDER } from '../lib/permissions';

export const RanksPage: React.FC = () => {
  const { currentUser, members, xpTransactions } = useGuild();
  const userXp = currentUser?.xp ?? 0;
  const currentRank = getRankForXp(userXp);
  const nextRank = getNextRankForXp(userXp);

  const progressPct = nextRank
    ? Math.min(
        100,
        Math.round(((userXp - currentRank.minXp) / (nextRank.minXp - currentRank.minXp)) * 100),
      )
    : 100;

  const hallOfFameMembers = members
    .filter((m) => m.isPublic && m.xp >= 1000)
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 3);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 space-y-10">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
            RANKS &amp; ACHIEVEMENTS
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#475569] mt-1">
            Contribute. Grow. Be Legendary.
          </p>
          <p className="text-xs font-bold text-[#64748B] mt-2 max-w-xl">
            Contribution-based progression — recognition comes from verified quest reviews, helping newcomers, and shipping projects, never client-side edits or popularity contests.
          </p>
        </div>
        <RanksCrestArt className="w-36 h-32 sm:w-44 sm:h-36 shrink-0" />
      </div>

      {/* Main 2-Column Ranks Ladder + Summit Mountain Artwork */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3.5">
          {RANK_TIERS.map((tier, idx) => {
            const isCurrent = currentUser && currentRank.name === tier.name;
            const isUnlocked = currentUser && userXp >= tier.minXp;
            return (
              <div
                key={tier.name}
                className={`guild-card p-4 sm:p-5 flex items-center justify-between gap-4 transition-all ${
                  isCurrent
                    ? 'border-[#185ADB] bg-[#EFF6FF] ring-2 ring-[#185ADB]/20'
                    : 'bg-white'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className="w-14 h-14 rounded-2xl border-2 border-[#162447] flex items-center justify-center shrink-0 shadow-[0_3px_0_0_#162447]"
                    style={{ backgroundColor: tier.color }}
                  >
                    <Star className="w-7 h-7 text-white fill-[#FFD43B]" />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display font-black text-xl text-[#162447]">{tier.name}</h2>
                      {isCurrent && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#185ADB] text-white text-[11px] font-extrabold">
                          Your Rank
                        </span>
                      )}
                      {!isCurrent && isUnlocked && (
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#475569] mt-0.5">{tier.requirement}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {tier.perks.slice(0, 2).map((perk) => (
                        <span
                          key={perk}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FDF6E9] text-[#475569]"
                        >
                          {perk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-display font-black text-sm text-[#162447]">Tier {idx + 1}</div>
                  <div className="text-xs font-extrabold text-[#185ADB]">
                    {tier.minXp.toLocaleString()} XP
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="guild-card p-6 bg-white flex flex-col items-center">
            <MountainSummitArt className="w-full h-72" />
            {currentUser && (
              <div className="w-full mt-4 p-4 rounded-2xl bg-[#FDF6E9] border-2 border-[#E8DEC8]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#162447] mb-2">
                  <span className="inline-flex items-center gap-2">
                    Current: {currentRank.name} ({userXp.toLocaleString()} XP)
                    <RoleBadge role={currentUser.role} hideMember={false} compact />
                  </span>
                  {nextRank ? (
                    <span className="text-[#185ADB]">
                      Next: {nextRank.name} ({nextRank.minXp.toLocaleString()} XP)
                    </span>
                  ) : (
                    <span className="text-[#7C3AED]">Max Rank Reached!</span>
                  )}
                </div>
                <GuildProgressBar
                  value={progressPct}
                  label={
                    nextRank
                      ? `Rank Progress (${currentRank.name} → ${nextRank.name})`
                      : 'Rank Progress (Guild Legend Summit)'
                  }
                />
              </div>
            )}
          </div>

          {/* XP Contribution Ledger */}
          <div className="guild-card p-5 bg-white">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-display font-black text-lg text-[#162447] flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#185ADB]" /> XP Contribution Ledger
              </h3>
              <span className="text-[10px] font-extrabold text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Verified
              </span>
            </div>
            {!currentUser ? (
              <p className="text-xs text-[#64748B]">
                Sign in to view your personal verified XP transaction history.
              </p>
            ) : xpTransactions.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No verified XP entries yet. Complete a quest to earn your first contribution points!
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {xpTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-2.5 rounded-xl bg-[#FDF6E9] border border-[#E8DEC8] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#162447]">{tx.description}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {tx.sourceType} · {tx.createdAt}
                      </div>
                    </div>
                    <span className="font-display font-black text-sm text-[#16A34A] shrink-0">
                      +{tx.amount} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Guild Governance Roles & Permissions Matrix */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Crown className="w-6 h-6 text-[#F59E0B]" />
            <h2 className="font-display font-black uppercase text-2xl text-[#162447]">
              GUILD ROLES &amp; GOVERNANCE PERMISSIONS
            </h2>
          </div>
          <span className="text-xs font-bold text-[#64748B]">
            Founding member becomes Guildmaster · Managed from My Base → Governance
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ROLE_ORDER.map((roleKey) => {
            const meta = GUILD_ROLE_META[roleKey];
            return (
              <div key={roleKey} className="guild-card p-5 bg-white space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <RoleBadge role={roleKey} hideMember={false} />
                    <span className="text-[11px] font-extrabold text-[#64748B]">
                      Authority Tier {meta.tier}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {meta.description}
                  </p>
                </div>
                <ul className="space-y-1.5 pt-2 border-t border-[#EEF2F7]">
                  {meta.powers.map((power) => (
                    <li key={power} className="flex items-start gap-1.5 text-xs font-semibold text-[#162447]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{power}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Badges */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-6 h-6 text-[#FF7A1A]" />
          <h2 className="font-display font-black uppercase text-2xl text-[#162447]">
            ACHIEVEMENT BADGES
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENT_BADGES.map((badge) => (
            <div key={badge.id} className="guild-card p-5 bg-white flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE68A] flex items-center justify-center text-2xl shrink-0">
                {badge.icon}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-extrabold text-base text-[#162447]">
                    {badge.name}
                  </h3>
                  <span className="text-[11px] font-extrabold text-[#D97706] bg-[#FEF3C7] px-2 py-0.5 rounded-full">
                    +{badge.xpBonus} XP
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#475569] mt-1">{badge.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* The Hall of Fame (Real Contributors) */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-[#185ADB]" />
            <h2 className="font-display font-black uppercase text-2xl text-[#162447]">
              THE HALL OF FAME
            </h2>
          </div>
          <span className="text-xs font-bold text-[#64748B] inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#FF7A1A]" /> Verified contributors (1,000+ XP)
          </span>
        </div>

        {hallOfFameMembers.length === 0 ? (
          <div className="guild-card p-6 bg-white text-sm text-[#475569]">
            The Hall of Fame fills automatically as real members earn 1,000+ verified XP through quests and collaborative projects.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {hallOfFameMembers.map((m) => (
              <div key={m.id} className="guild-brutal-card p-5 bg-[#FFFDF8] flex flex-col justify-between">
                <div>
                  <span className="inline-block px-3 py-0.5 rounded-full bg-[#FFD43B] border border-[#162447] text-[11px] font-extrabold text-[#162447]">
                    {m.rank}
                  </span>
                  <h3 className="font-display font-black text-lg text-[#162447] mt-3">
                    {m.xp.toLocaleString()} Verified XP
                  </h3>
                  <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
                    {m.bio || `${m.questsCompleted} verified quests · ${m.projectsJoined} active projects.`}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E8DEC8] flex items-center gap-2.5">
                  <MemberAvatar avatarId={m.avatarId} size="sm" />
                  <div className="text-xs">
                    <div className="font-extrabold text-[#162447]">{m.username}</div>
                    <div className="text-[#64748B]">
                      {m.flag} {m.country}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
