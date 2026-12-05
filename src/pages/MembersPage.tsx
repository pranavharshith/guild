import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Coffee,
  Globe2,
  Search,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { computeCollaboratorMatches, pickOpenTableMatch } from '../lib/guildUtils';
import { GuildMember } from '../types/guild';
import { DirectoryTreeArt, MemberAvatar } from '../components/illustrations/GuildArtwork';
import { Modal } from '../components/ui/Modal';

export const MembersPage: React.FC = () => {
  const { currentUser, members, updateProfile } = useGuild();
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'active' | 'xp' | 'quests'>('active');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showMatching, setShowMatching] = useState(true);
  const [selectedMember, setSelectedMember] = useState<GuildMember | null>(null);
  const [invitedNames, setInvitedNames] = useState<string[]>([]);

  const publicMembers = useMemo(() => members.filter((m) => m.isPublic), [members]);

  const countries = useMemo(
    () => ['All', ...Array.from(new Set(publicMembers.map((m) => m.country))).sort()],
    [publicMembers],
  );

  const skills = useMemo(
    () => ['All', ...Array.from(new Set(publicMembers.flatMap((m) => m.skills))).sort()],
    [publicMembers],
  );

  const crossBorderMatches = useMemo(
    () => computeCollaboratorMatches(currentUser, publicMembers, 3),
    [currentUser, publicMembers],
  );

  const openTableMatch = useMemo(
    () => pickOpenTableMatch(currentUser, publicMembers),
    [currentUser, publicMembers],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publicMembers
      .filter((m) => {
        if (countryFilter !== 'All' && m.country !== countryFilter) return false;
        if (skillFilter !== 'All' && !m.skills.includes(skillFilter)) return false;
        if (availableOnly && !m.availableForTeam) return false;
        if (q) {
          const hay =
            `${m.username} ${m.country} ${m.skills.join(' ')} ${m.interests.join(' ')} ${m.languages.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'xp') return b.xp - a.xp;
        if (sortBy === 'quests') return b.questsCompleted - a.questsCompleted;
        return b.xp + b.eventsAttended * 50 - (a.xp + a.eventsAttended * 50);
      });
  }, [publicMembers, search, countryFilter, skillFilter, availableOnly, sortBy]);

  const handleInvite = (username: string) => {
    if (!invitedNames.includes(username)) {
      setInvitedNames((prev) => [...prev, username]);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
            MEMBER DIRECTORY
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#475569] mt-1">
            Find your people across borders.
          </p>
          <p className="text-xs font-bold text-[#64748B] mt-2">
            Showing {filtered.length} public profiles across {countries.length - 1} countries
          </p>
        </div>
        <DirectoryTreeArt className="w-40 h-32 sm:w-48 sm:h-36 shrink-0" />
      </div>

      {/* Cross-Border Collaboration Engine + The Open Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 guild-card p-5 bg-[#EFF6FF] border-[#BFDBFE]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-[#185ADB]" />
              <h2 className="font-display font-black text-lg text-[#162447]">
                Cross-Border Collaborator Matches
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowMatching((v) => !v)}
              className="text-xs font-extrabold text-[#185ADB] hover:underline cursor-pointer"
            >
              {showMatching ? 'Hide' : 'Show'}
            </button>
          </div>
          {showMatching && (
            crossBorderMatches.length === 0 ? (
              <p className="text-xs sm:text-sm text-[#475569]">
                Collaborator matches will appear here automatically as members from other countries join the Guild.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {crossBorderMatches.map(({ member, score, reasons }) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className="text-left p-3.5 rounded-2xl bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <MemberAvatar avatarId={member.avatarId} size="sm" />
                      <div className="min-w-0">
                        <div className="font-display font-extrabold text-sm text-[#162447] truncate">
                          {member.username}
                        </div>
                        <div className="text-[11px] font-bold text-[#64748B]">
                          {member.flag} {member.country}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-extrabold">
                        {score}% Match
                      </span>
                      <div className="text-[11px] text-[#475569] line-clamp-2">
                        {reasons.slice(0, 2).join(' · ')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )
          )}
        </div>

        {/* The Open Table (Weekly 1:1 Chat Matchmaking) */}
        <div className="lg:col-span-4 guild-brutal-card p-5 bg-[#FFFDF8] flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFD43B] border border-[#162447] text-[11px] font-extrabold text-[#162447] mb-2">
              <Coffee className="w-3.5 h-3.5" /> THE OPEN TABLE
            </div>
            <h3 className="font-display font-black text-lg text-[#162447]">
              Weekly 1:1 Global Pairing
            </h3>
            {currentUser?.openTableOptedIn && openTableMatch ? (
              <div className="mt-2.5 p-3 rounded-2xl bg-[#FDF6E9] border border-[#E8DEC8] space-y-1.5">
                <div className="flex items-center gap-2">
                  <MemberAvatar avatarId={openTableMatch.partnerAvatarId} size="sm" />
                  <div className="text-xs">
                    <div className="font-extrabold text-[#162447]">
                      Paired with {openTableMatch.partnerUsername} {openTableMatch.partnerFlag}
                    </div>
                    <div className="text-[#64748B]">{openTableMatch.weekLabel}</div>
                  </div>
                </div>
                <p className="text-[11px] text-[#475569]">{openTableMatch.prompt}</p>
              </div>
            ) : (
              <p className="text-xs text-[#475569] mt-1">
                Opt in to get paired once a week for a friendly 15-minute chat with a guild member from another country.
              </p>
            )}
          </div>
          {currentUser && (
            <button
              type="button"
              onClick={() => updateProfile({ openTableOptedIn: !currentUser.openTableOptedIn })}
              className={`mt-3 w-full guild-pill-btn py-2 text-xs border-2 ${
                currentUser.openTableOptedIn
                  ? 'bg-[#DCFCE7] text-[#15803D] border-[#22C55E]'
                  : 'bg-[#185ADB] text-white border-[#162447]'
              }`}
            >
              {currentUser.openTableOptedIn ? 'Opted In ✓ (Pause)' : 'Join This Week’s Open Table'}
            </button>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="guild-card p-4 sm:p-5 bg-white space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, country, skills, interests, or language..."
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

      {/* 3-Column Member Cards Grid */}
      {filtered.length === 0 ? (
        <div className="guild-card p-10 text-center bg-white">
          {publicMembers.length === 0 ? (
            <>
              <p className="font-display font-bold text-lg text-[#162447]">
                No public guild members have registered yet — be the first explorer!
              </p>
              <Link
                to="/join"
                className="mt-4 inline-flex guild-pill-btn bg-[#185ADB] text-white px-5 py-2 text-sm"
              >
                Join the Guild
              </Link>
            </>
          ) : (
            <>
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
            </>
          )}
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

      {/* Guild Passport Modal */}
      <Modal
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title="Guild Passport"
        subtitle={selectedMember ? `Verified Contribution Portfolio · Member since ${selectedMember.joinedDate}` : ''}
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
              <p className="text-xs font-semibold text-[#64748B] mt-1">
                Languages: {selectedMember.languages.join(', ')}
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
                <div className="text-[11px] font-bold text-[#64748B]">Verified XP</div>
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
              <div className="text-xs font-extrabold uppercase text-[#64748B]">Skills &amp; Interests</div>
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
                <Award className="w-3.5 h-3.5 text-[#F59E0B]" /> Unlocked Milestones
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
