import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Calendar,
  Code2,
  Gamepad2,
  Globe2,
  Handshake,
  Layers,
  Trophy,
  Users,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { GuildMascotBot, MemberAvatar } from '../components/illustrations/GuildArtwork';
import { GuildStarSpinner } from '../components/ui/GuildLoaders';
import { WorldMapSection } from '../components/ui/WorldMapSection';

export const HomePage: React.FC = () => {
  const {
    initialHydrated,
    isHydrating,
    quests,
    projects,
    members,
    events,
    activities,
    totalCompletedQuestsCount,
    supabaseConnected,
  } = useGuild();

  const featuredQuests = quests.slice(0, 3);
  const featuredProjects = projects.slice(0, 4);
  const upcomingEvents = events.filter((e) => !e.isPast).slice(0, 3);
  const publicMembers = members.filter((m) => m.isPublic);
  const uniqueCountriesCount = new Set(publicMembers.map((m) => m.country)).size;

  const stats = [
    {
      label: 'Members',
      value: String(publicMembers.length),
      sub: publicMembers.length === 1 ? 'public member profile' : 'public member profiles',
      icon: Users,
      iconBg: 'bg-[#FFF3E0]',
      iconColor: 'text-[#FF7A1A]',
    },
    {
      label: 'Projects',
      value: String(projects.length),
      sub: `${projects.filter((p) => p.status === 'Open').length} open for collaborators`,
      icon: Layers,
      iconBg: 'bg-[#E6FAF0]',
      iconColor: 'text-[#10B981]',
    },
    {
      label: 'Countries',
      value: String(uniqueCountriesCount),
      sub: uniqueCountriesCount > 0 ? 'represented by members' : 'ready for founding members',
      icon: Globe2,
      iconBg: 'bg-[#E8F1FF]',
      iconColor: 'text-[#185ADB]',
    },
    {
      label: 'Quests',
      value: String(quests.length),
      sub: `${totalCompletedQuestsCount} completed so far`,
      icon: Trophy,
      iconBg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#F59E0B]',
    },
  ];

  const questCardStyles = [
    {
      bg: 'bg-gradient-to-br from-[#2563EB] to-[#185ADB]',
      badge: 'bg-white/20 text-white',
      iconBg: 'bg-[#1D4ED8]/60',
      Icon: Gamepad2,
    },
    {
      bg: 'bg-gradient-to-br from-[#34D399] to-[#16A34A]',
      badge: 'bg-white/25 text-white',
      iconBg: 'bg-white/20',
      Icon: Code2,
    },
    {
      bg: 'bg-gradient-to-br from-[#FFA94D] to-[#F97316]',
      badge: 'bg-white/25 text-white',
      iconBg: 'bg-white/20',
      Icon: Handshake,
    },
  ];

  return (
    <div id="about-guild" className="pb-6">
      {/* 1. HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 min-w-0 space-y-5">
            <h1 className="font-display font-black uppercase tracking-tight leading-[0.95] text-5xl sm:text-6xl xl:text-[64px] text-[#162447]">
              THE WORLD
              <br />
              IS BIG.
              <br />
              <span className="text-[#FF7A1A]">BUILD SOMETHING</span>
              <br />
              <span className="text-[#FF7A1A]">IN IT.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#334155] font-medium max-w-md leading-relaxed">
              A global guild for curious people, creators, explorers and builders.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/guild-hall"
                className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white px-6 py-3.5 text-sm sm:text-base border-2 border-[#162447] shadow-[0_4px_0_0_#162447]"
              >
                ENTER THE GUILD <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/quests"
                className="guild-pill-btn bg-white hover:bg-[#FFF8EC] text-[#162447] px-6 py-3.5 text-sm sm:text-base border-2 border-[#162447] shadow-[0_4px_0_0_#DCE4F0]"
              >
                EXPLORE THE BASE
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-w-0 relative">
            <div className="relative rounded-3xl overflow-hidden border-2 border-[#DCE4F0] shadow-[0_14px_34px_-10px_rgba(24,90,219,0.18)] bg-[#E7F2FE]">
              <img
                src="./images/hero-island.jpg"
                alt="Explorers and robot mascot gazing at the floating Guild Base sky castle"
                fetchPriority="high"
                decoding="async"
                className="w-full h-auto object-cover aspect-[16/10]"
              />
              <div className="absolute top-3.5 right-3.5 px-3.5 py-1.5 rounded-full bg-white/95 border-2 border-[#162447] shadow-[0_3px_0_0_#162447] flex items-center gap-2 text-xs font-extrabold text-[#162447]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] animate-pulse" />
                {supabaseConnected ? 'Live Guild Database' : 'Open Community'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE GLOBAL ACTIVITY TICKER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-2">
        <div className="rounded-2xl bg-white border-2 border-[#DCE4F0] px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-[#185ADB] shrink-0">
            <Activity className="w-4 h-4" /> Live Pulse
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-5 gap-y-1 text-xs font-semibold text-[#334155] min-w-0 overflow-hidden">
            {activities.length === 0 ? (
              <span>Open for founding members — register, join a quest, or say hello in Guild Hall!</span>
            ) : (
              activities.slice(0, 3).map((act) => (
                <span key={act.id} className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                  <strong>{act.actor}</strong> {act.action}{' '}
                  {act.target && <strong className="text-[#185ADB]">{act.target}</strong>}
                  <span className="text-[#94A3B8]">({act.timeAgo})</span>
                </span>
              ))
            )}
          </div>
          <Link to="/guild-hall" className="text-xs font-extrabold text-[#185ADB] hover:underline shrink-0">
            Open Hall →
          </Link>
        </div>
      </section>

      {/* 2. THE GUILD IS ALIVE (Real Database Stats Strip) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-[#162447] tracking-tight">
            THE GUILD IS ALIVE
          </h2>
          {(!initialHydrated || isHydrating) && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#DCE4F0] text-xs font-bold text-[#185ADB]">
              <GuildStarSpinner size="xs" label="Syncing live stats" />
              Syncing live Guild Base data...
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="guild-card p-4 sm:p-5 flex items-center gap-4 bg-white">
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ${stat.iconBg} ${stat.iconColor} flex items-center justify-center shrink-0 border border-[#E2E8F0]`}
                >
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div>
                  <div className="font-display font-black text-2xl sm:text-3xl text-[#162447] leading-none">
                    {stat.value}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#162447] mt-1">{stat.label}</div>
                  <div className="text-[11px] font-semibold text-[#64748B]">{stat.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. PICK YOUR NEXT ADVENTURE (Featured Quests) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-[#162447] tracking-tight">
            PICK YOUR NEXT ADVENTURE
          </h2>
          <Link
            to="/quests"
            className="text-sm font-extrabold text-[#185ADB] hover:underline inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featuredQuests.length === 0 ? (
          <div className="guild-card p-6 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-extrabold text-lg text-[#162447]">
                No quests posted yet
              </h3>
              <p className="text-sm text-[#475569] mt-0.5">
                Sign in with your Guild Passport to propose the very first community quest!
              </p>
            </div>
            <Link
              to="/quests"
              className="guild-pill-btn bg-[#185ADB] text-white px-5 py-2.5 text-sm border-2 border-[#162447] shrink-0"
            >
              Open Quest Board →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredQuests.map((quest, idx) => {
              const style = questCardStyles[idx % questCardStyles.length];
              const CardIcon = style.Icon;
              return (
                <Link
                  key={quest.id}
                  to="/quests"
                  className={`${style.bg} rounded-3xl p-6 text-white border-2 border-[#162447] shadow-[0_6px_0_0_#162447] hover:-translate-y-1 transition-transform flex flex-col justify-between min-h-[188px]`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={`w-12 h-12 rounded-2xl ${style.iconBg} flex items-center justify-center`}>
                      <CardIcon className="w-6 h-6 text-white" />
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold">
                      +{quest.xp} XP
                    </span>
                  </div>

                  <div className="mt-4">
                    <h3 className="font-display font-extrabold text-xl leading-snug">
                      {quest.shortTitle || quest.title}
                    </h3>
                    <div className="mt-3 flex items-center gap-3 text-xs font-bold">
                      <span className={`px-3 py-1 rounded-full ${style.badge}`}>{quest.category}</span>
                      <span className="opacity-95 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> {quest.joinedCount} joined
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. BUILT BY THE GUILD + THERE IS A PLACE FOR YOU HERE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 min-w-0 flex flex-col">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-[#162447] tracking-tight">
                BUILT BY THE GUILD
              </h2>
              <Link
                to="/projects"
                className="text-sm font-extrabold text-[#185ADB] hover:underline inline-flex items-center gap-1"
              >
                View Projects <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {featuredProjects.length === 0 ? (
              <div className="guild-card p-6 bg-white flex-1 flex flex-col justify-center items-start gap-3">
                <h3 className="font-display font-extrabold text-lg text-[#162447]">
                  Ready for the first Guild Project
                </h3>
                <p className="text-sm text-[#475569]">
                  Launch a collaborative project and invite builders, designers, and makers across borders.
                </p>
                <Link
                  to="/projects"
                  className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs border-2 border-[#162447]"
                >
                  Launch a Project →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 flex-1">
                {featuredProjects.map((proj) => (
                  <Link
                    key={proj.id}
                    to="/projects"
                    className="guild-card guild-card-interactive overflow-hidden flex flex-col bg-white"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#E9F2FF]">
                      <img
                        src={proj.image || './images/projects-banner.jpg'}
                        alt={proj.title}
                        loading="lazy"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between">
                      <div className="font-display font-extrabold text-xs sm:text-sm text-[#162447] line-clamp-2">
                        {proj.title}
                      </div>
                      <div className="text-[11px] font-bold text-[#64748B] mt-1.5">
                        {proj.domain} · {proj.memberCount} {proj.memberCount === 1 ? 'builder' : 'builders'}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 min-w-0 flex items-end">
            <div className="w-full rounded-3xl bg-[#FFF3D6] border-2 border-[#162447] shadow-[0_6px_0_0_#162447] p-6 flex items-center justify-between gap-4">
              <div className="space-y-4">
                <h3 className="font-display font-black uppercase text-2xl sm:text-[26px] leading-tight text-[#162447]">
                  THERE IS A
                  <br />
                  PLACE FOR
                  <br />
                  YOU HERE.
                </h3>
                <Link
                  to="/join"
                  className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white px-5 py-3 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                >
                  JOIN THE GUILD <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <GuildMascotBot className="w-28 h-32 sm:w-32 sm:h-36 shrink-0" />
            </div>
          </div>
        </div>
      </section>

      {/* 5. WORLD MAP + MONTHLY MISSION */}
      <WorldMapSection />

      {/* 6. UPCOMING EVENTS STRIP + PEOPLE MAKE THE GUILD */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-[#162447] tracking-tight">
            UPCOMING GLOBAL EVENTS
          </h2>
          <Link
            to="/events"
            className="text-sm font-extrabold text-[#185ADB] hover:underline inline-flex items-center gap-1"
          >
            All Events <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {upcomingEvents.length === 0 ? (
          <div className="guild-card p-6 bg-white mb-12 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-extrabold text-lg text-[#162447]">
                No upcoming events scheduled yet
              </h3>
              <p className="text-sm text-[#475569] mt-0.5">
                Community workshops, hackathons, and game nights will appear here once scheduled.
              </p>
            </div>
            <Link
              to="/events"
              className="guild-pill-btn bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] text-[#162447] px-5 py-2 text-xs font-extrabold shrink-0"
            >
              View Calendar →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
            {upcomingEvents.map((evt) => (
              <Link
                key={evt.id}
                to="/events"
                className="guild-card guild-card-interactive p-4 bg-white flex items-center gap-4"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#FFF6EB] border-2 border-[#FED7AA] flex flex-col items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-[#EA580C]" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-black text-base text-[#162447] truncate">
                    {evt.title}
                  </div>
                  <div className="text-xs font-semibold text-[#64748B] truncate">
                    {evt.category} · {evt.attendeeCount}/{evt.capacity} going
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-[#162447] tracking-tight">
            PEOPLE MAKE THE GUILD
          </h2>
          <Link
            to="/members"
            className="text-sm font-extrabold text-[#185ADB] hover:underline inline-flex items-center gap-1"
          >
            Member Directory <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {publicMembers.length === 0 ? (
          <div className="guild-card p-6 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-extrabold text-lg text-[#162447]">
                Be one of the first explorers in the Member Directory
              </h3>
              <p className="text-sm text-[#475569] mt-0.5">
                Every member shown here is a real verified Guild Base account. Join now to claim your country pin!
              </p>
            </div>
            <Link
              to="/join"
              className="guild-pill-btn bg-[#185ADB] text-white px-5 py-2.5 text-sm border-2 border-[#162447] shrink-0"
            >
              Join as Founding Member →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {publicMembers.slice(0, 6).map((m) => (
              <Link
                key={m.id}
                to="/members"
                className="guild-card guild-card-interactive p-4 text-center flex flex-col items-center bg-white"
              >
                <MemberAvatar avatarId={m.avatarId} size="lg" />
                <div className="font-display font-extrabold text-sm text-[#162447] mt-2.5">
                  {m.username}
                </div>
                <div className="text-xs font-semibold text-[#64748B]">
                  {m.flag} {m.country}
                </div>
                <div className="mt-2 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#185ADB] text-[11px] font-extrabold">
                  {m.xp.toLocaleString()} XP
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
