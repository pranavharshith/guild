import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Coffee,
  Download,
  Globe2,
  Radio,
  Search,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { computeCollaboratorMatches, computeTimezoneOverlap, pickOpenTableMatch } from '../lib/guildUtils';
import { GuildMember } from '../types/guild';
import { DirectoryTreeArt, MemberAvatar } from '../components/illustrations/GuildArtwork';
import { Modal } from '../components/ui/Modal';
import {
  GuildLoadingCard,
  GuildStarSpinner,
  GuildWidgetProgress,
  WidgetSyncPhase,
} from '../components/ui/GuildLoaders';
import { RoleBadge } from '../components/ui/RoleBadge';
import { RealtimeRoomChat } from '../components/ui/RealtimeRoomChat';
import { downloadGuildPassportPng } from '../lib/passportExport';

export const MembersPage: React.FC = () => {
  const { currentUser, initialHydrated, members, updateProfile, sendCollaborationInvite } = useGuild();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState(() => searchParams.get('country') || 'All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'active' | 'xp' | 'quests'>('active');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showMatching, setShowMatching] = useState(true);
  const [selectedMember, setSelectedMember] = useState<GuildMember | null>(null);
  const [invitedIds, setInvitedIds] = useState<string[]>([]);
  const [inviteMessage, setInviteMessage] = useState('');
  const [invitingMemberId, setInvitingMemberId] = useState<string | null>(null);
  const [invitePhase, setInvitePhase] = useState<WidgetSyncPhase>('idle');
  const [openTableChatOpen, setOpenTableChatOpen] = useState(false);

  useEffect(() => {
    const paramCountry = searchParams.get('country');
    if (paramCountry) setCountryFilter(paramCountry);
  }, [searchParams]);

  useEffect(() => {
    const paramMember = searchParams.get('member');
    if (!paramMember || members.length === 0) return;
    const target = members.find(
      (m) => m.username.toLowerCase() === paramMember.trim().toLowerCase(),
    );
    if (target) {
      setSelectedMember(target);
    }
  }, [searchParams, members]);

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

  const handleInvite = async (member: GuildMember) => {
    setInvitingMemberId(member.id);
    setInvitePhase('saving');
    const res = await sendCollaborationInvite(
      member.id,
      inviteMessage.trim() || `Hey ${member.username}, would love to collaborate on a Guild project or quest!`,
    );
    setInvitingMemberId(null);
    if (!res.ok) {
      setInvitePhase('idle');
      return;
    }
    setInvitePhase('propagating');
    window.setTimeout(() => {
      setInvitePhase('synced');
      window.setTimeout(() => setInvitePhase('idle'), 1200);
    }, 450);
    if (!invitedIds.includes(member.id)) {
      setInvitedIds((prev) => [...prev, member.id]);
      setInviteMessage('');
    }
  };

  const timezoneOverlap = useMemo(() => {
    if (!selectedMember) return null;
    return computeTimezoneOverlap(currentUser?.country || 'Global', selectedMember.country);
  }, [currentUser?.country, selectedMember]);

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
          <p className="text-xs font-bold text-[#64748B] mt-2 inline-flex items-center gap-2">
            {!initialHydrated ? (
              <>
                <GuildStarSpinner size="xs" label="Loading members" /> Syncing public member profiles...
              </>
            ) : (
              `Showing ${filtered.length} public profiles across ${Math.max(0, countries.length - 1)} countries`
            )}
          </p>
        </div>
        <DirectoryTreeArt className="w-40 h-32 sm:w-48 sm:h-36 shrink-0" />
      </div>

      {!initialHydrated ? (
        <GuildLoadingCard
          title="Loading Member Directory..."
          subtitle="Syncing public Guild Passports, skills, and Open Table matches."
          progressLabel="Syncing Member Directory..."
        />
      ) : (
        <>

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

        {/* The Open Table (Weekly 1:1 Chat Matchmaking + Live Room) */}
        <div className="lg:col-span-4 guild-brutal-card p-5 bg-[#FFFDF8] flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFD43B] border border-[#162447] text-[11px] font-extrabold text-[#162447] mb-2">
              <Coffee className="w-3.5 h-3.5" /> THE OPEN TABLE
            </div>
            <h3 className="font-display font-black text-lg text-[#162447]">
              Weekly 1:1 Global Pairing
            </h3>
            {currentUser?.openTableOptedIn && openTableMatch ? (
              <div className="mt-2.5 p-3 rounded-2xl bg-[#FDF6E9] border border-[#E8DEC8] space-y-2">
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
                <button
                  type="button"
                  onClick={() => setOpenTableChatOpen(true)}
                  className="w-full guild-pill-btn bg-[#185ADB] text-white py-1.5 text-xs border border-[#162447]"
                >
                  <Radio className="w-3.5 h-3.5 text-[#34D399]" /> Open Live Table Chat
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#475569] mt-1">
                Opt in to get paired once a week for a friendly 15-minute live chat with a guild member from another country.
              </p>
            )}
          </div>
          {currentUser && (
            <button
              type="button"
              onClick={() => void updateProfile({ openTableOptedIn: !currentUser.openTableOptedIn })}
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

              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                <h2 className="font-display font-black text-xl text-[#162447]">
                  @{member.username}
                </h2>
                <RoleBadge role={member.role} compact />
              </div>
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
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <h3 className="font-display font-black text-2xl text-[#162447]">
                  @{selectedMember.username}
                </h3>
                <RoleBadge role={selectedMember.role} hideMember={false} />
              </div>
              <p className="text-sm font-bold text-[#475569] mt-0.5">
                {selectedMember.flag} {selectedMember.country} · {selectedMember.rank} (Level{' '}
                {selectedMember.level})
              </p>
              <p className="text-xs font-semibold text-[#64748B] mt-1">
                Languages: {selectedMember.languages.join(', ')}
              </p>
            </div>

            {timezoneOverlap && (
              <div className="p-2.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-bold text-[#185ADB] flex items-center justify-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {timezoneOverlap.summary}
              </div>
            )}

            <p className="text-sm text-[#334155] bg-[#FDF6E9] p-4 rounded-2xl border border-[#E8DEC8]">
              {selectedMember.bio || 'Exploring cross-border quests and collaborative projects.'}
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

            <div className="pt-2 space-y-2">
              {currentUser && currentUser.id !== selectedMember.id && (
                invitedIds.includes(selectedMember.id) ? (
                  <div className="w-full guild-pill-btn bg-[#DCFCE7] text-[#15803D] border-2 border-[#22C55E] py-3 text-sm">
                    <CheckCircle2 className="w-4 h-4" /> Collaboration Invite Sent!
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      maxLength={300}
                      value={inviteMessage}
                      onChange={(e) => setInviteMessage(e.target.value)}
                      placeholder="Optional note (e.g. Let's team up on a quest!)..."
                      className="w-full px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs bg-white"
                    />
                    <GuildWidgetProgress
                      phase={invitePhase}
                      savingLabel={`Sending invite to @${selectedMember.username}...`}
                      propagatingLabel="Delivering to their Notifications..."
                    />
                    <button
                      type="button"
                      disabled={invitingMemberId === selectedMember.id}
                      onClick={() => void handleInvite(selectedMember)}
                      className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-70 text-white py-3 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                    >
                      {invitingMemberId === selectedMember.id ? (
                        <>
                          <GuildStarSpinner size="xs" label="Sending invite" /> Sending Invite...
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" /> Invite to Collaborate
                        </>
                      )}
                    </button>
                  </div>
                )
              )}

              <button
                type="button"
                onClick={() =>
                  downloadGuildPassportPng({
                    username: selectedMember.username,
                    country: selectedMember.country,
                    flag: selectedMember.flag,
                    rank: selectedMember.rank,
                    level: selectedMember.level,
                    xp: selectedMember.xp,
                    questsCompleted: selectedMember.questsCompleted,
                    projectsJoined: selectedMember.projectsJoined,
                    skills: selectedMember.skills,
                    joinedDate: selectedMember.joinedDate,
                  })
                }
                className="w-full guild-pill-btn bg-[#FDF6E9] hover:bg-[#F5E8D0] text-[#162447] py-2.5 text-xs border-2 border-[#DCE4F0]"
              >
                <Download className="w-3.5 h-3.5 text-[#185ADB]" /> Download Passport Card (.png)
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Open Table Live Chat Modal */}
      <Modal
        open={openTableChatOpen}
        onClose={() => setOpenTableChatOpen(false)}
        title="The Open Table — Live Chat"
        subtitle={
          openTableMatch
            ? `1:1 Global Pairing with ${openTableMatch.partnerUsername} (${openTableMatch.partnerFlag} ${openTableMatch.partnerCountry})`
            : ''
        }
        maxWidth="max-w-lg"
      >
        {openTableMatch && currentUser && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
              <strong>Icebreaker:</strong> {openTableMatch.prompt}
            </div>
            <RealtimeRoomChat
              roomId={`opentable-${[currentUser.username, openTableMatch.partnerUsername].sort().join('-')}`}
              title="Open Table Room"
              subtitle="Live ephemeral 15-minute chat via Supabase Realtime"
            />
          </div>
        )}
      </Modal>
        </>
      )}
    </div>
  );
};
