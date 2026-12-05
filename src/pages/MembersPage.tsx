import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Search, Sparkles, UserPlus } from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { GuildMember } from '../types/guild';
import { DirectoryTreeArt, MemberAvatar } from '../components/illustrations/GuildArtwork';
import { Modal } from '../components/ui/Modal';

export const MembersPage: React.FC = () => {
  const { members } = useGuild();
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'active' | 'xp' | 'quests'>('active');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedMember, setSelectedMember] = useState<GuildMember | null>(null);
  const [invitedNames, setInvitedNames] = useState<string[]>([]);

  const countries = useMemo(
    () => ['All', ...Array.from(new Set(members.map((m) => m.country))).sort()],
    [members],
  );

  const skills = useMemo(
    () => ['All', ...Array.from(new Set(members.flatMap((m) => m.skills))).sort()],
    [members],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => {
        if (countryFilter !== 'All' && m.country !== countryFilter) return false;
        if (skillFilter !== 'All' && !m.skills.includes(skillFilter)) return false;
        if (availableOnly && !m.availableForTeam) return false;
        if (q) {
          const hay = `${m.username} ${m.country} ${m.skills.join(' ')} ${m.interests.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'xp') return b.xp - a.xp;
        if (sortBy === 'quests') return b.questsCompleted - a.questsCompleted;
        return b.xp + b.eventsAttended * 50 - (a.xp + a.eventsAttended * 50);
      });
  }, [members, search, countryFilter, skillFilter, availableOnly, sortBy]);

  const handleInvite = (username: string) => {
    if (!invitedNames.includes(username)) {
      setInvitedNames((prev) => [...prev, username]);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 mb-6">
        <div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
            MEMBER DIRECTORY
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#475569] mt-1">
            Find your people.
          </p>
          <p className="text-xs font-bold text-[#64748B] mt-2">
            Showing {filtered.length} of {members.length} featured guild members across{' '}
            {countries.length - 1} countries
          </p>
        </div>
        <DirectoryTreeArt className="w-40 h-32 sm:w-48 sm:h-36 shrink-0" />
      </div>

      {/* Search & Filters */}
      <div className="guild-card p-4 sm:p-5 bg-white mb-7 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, country, skills..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            aria-label="Filter by country"
            className="px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs sm:text-sm font-bold text-[#162447] bg-white"
          >
            {countries.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Countries' : c}
              </option>
            ))}
          </select>

          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            aria-label="Filter by skill"
            className="px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs sm:text-sm font-bold text-[#162447] bg-white"
          >
            {skills.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Skills' : s}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'active' | 'xp' | 'quests')}
            aria-label="Sort members"
            className="px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs sm:text-sm font-bold text-[#162447] bg-white"
          >
            <option value="active">Sort: Most Active</option>
            <option value="xp">Sort: Highest XP</option>
            <option value="quests">Sort: Most Quests</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#162447] cursor-pointer ml-auto">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="accent-[#185ADB] w-4 h-4"
            />
            Available for teams
          </label>
        </div>
      </div>

      {/* 3-Column Member Cards Grid matching the picture */}
      {filtered.length === 0 ? (
        <div className="guild-card p-10 text-center bg-white">
          <p className="font-display font-bold text-lg text-[#162447]">
            No members match those filters yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCountryFilter('All');
              setSkillFilter('All');
              setAvailableOnly(false);
            }}
            className="mt-3 guild-pill-btn bg-[#185ADB] text-white px-5 py-2 text-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((member) => (
            <article
              key={member.id}
              onClick={() => setSelectedMember(member)}
              className="guild-card guild-card-interactive p-6 bg-white text-center flex flex-col items-center cursor-pointer"
            >
              <MemberAvatar avatarId={member.avatarId} size="xl" />

              <h2 className="font-display font-black text-xl text-[#162447] mt-3">
                {member.username}
              </h2>
              <div className="text-xs font-bold text-[#475569] mt-0.5">
                {member.flag} {member.country}
              </div>

              <div className="text-xs font-bold text-[#64748B] mt-2">
                {member.skills.join(' • ')}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <span className="font-display font-black text-base text-[#162447]">
                  {member.xp >= 1000 ? `${(member.xp / 1000).toFixed(1)}K XP` : `${member.xp} XP`}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#185ADB] text-[11px] font-extrabold">
                  {member.rank}
                </span>
              </div>

              {member.availableForTeam && (
                <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#16A34A]">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" /> Open to team up
                </span>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Member Profile Modal */}
      <Modal
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        maxWidth="max-w-lg"
      >
        {selectedMember && (
          <div className="text-center space-y-4">
            <div className="flex flex-col items-center">
              <MemberAvatar avatarId={selectedMember.avatarId} size="xl" />
              <h3 className="font-display font-black text-2xl text-[#162447] mt-3">
                {selectedMember.username}
              </h3>
              <p className="text-sm font-bold text-[#475569]">
                {selectedMember.flag} {selectedMember.country} · {selectedMember.rank} (Level{' '}
                {selectedMember.level})
              </p>
            </div>

            <p className="text-sm text-[#334155] bg-[#FDF6E9] p-4 rounded-2xl border border-[#E8DEC8]">
              {selectedMember.bio}
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-[#EFF6FF]">
                <div className="font-display font-black text-lg text-[#185ADB]">
                  {selectedMember.xp.toLocaleString()}
                </div>
                <div className="text-[11px] font-bold text-[#64748B]">XP</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#ECFDF5]">
                <div className="font-display font-black text-lg text-[#10B981]">
                  {selectedMember.questsCompleted}
                </div>
                <div className="text-[11px] font-bold text-[#64748B]">Quests</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF7ED]">
                <div className="font-display font-black text-lg text-[#FF7A1A]">
                  {selectedMember.projectsJoined}
                </div>
                <div className="text-[11px] font-bold text-[#64748B]">Projects</div>
              </div>
            </div>

            <div className="text-left space-y-2">
              <div className="text-xs font-extrabold uppercase text-[#64748B]">Skills & Interests</div>
              <div className="flex flex-wrap gap-1.5">
                {[...selectedMember.skills, ...selectedMember.interests].map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-white border border-[#DCE4F0] text-xs font-bold text-[#162447]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="text-left space-y-2">
              <div className="text-xs font-extrabold uppercase text-[#64748B] flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-[#F59E0B]" /> Badges Earned
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedMember.badges.map((b) => (
                  <span
                    key={b}
                    className="px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-xs font-bold text-[#B45309] inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> {b.replace('-', ' ')}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2">
              {invitedNames.includes(selectedMember.username) ? (
                <div className="w-full guild-pill-btn bg-[#DCFCE7] text-[#15803D] border-2 border-[#22C55E] py-3 text-sm">
                  <CheckCircle2 className="w-4 h-4" /> Collaboration Invite Sent!
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleInvite(selectedMember.username)}
                  className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white py-3 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                >
                  <UserPlus className="w-4 h-4" /> Invite to Collaborate
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
