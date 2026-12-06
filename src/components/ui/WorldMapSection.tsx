import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Sparkles, ArrowRight, MapPin } from 'lucide-react';
import { useGuild } from '../../context/GuildContext';
import { COUNTRIES_LIST } from '../../data/members';
import { lonLatToSvg, ringsToSvgPath, WORLD_LANDMASSES } from '../../data/worldMapGeo';
import { GuildProgressBar, GuildStarSpinner } from './GuildLoaders';

const MISSION_GOAL = 100;

type MapRegion = 'Global' | 'Americas' | 'Europe & Africa' | 'Asia-Pacific';

const REGION_VIEWBOX: Record<MapRegion, string> = {
  Global: '0 20 1000 450',
  Americas: '40 40 430 390',
  'Europe & Africa': '410 45 260 355',
  'Asia-Pacific': '570 50 410 385',
};

export const WorldMapSection: React.FC = () => {
  const { members, monthlyMissionProgress, initialHydrated, isHydrating } = useGuild();
  const [region, setRegion] = useState<MapRegion>('Global');
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);

  const landPaths = useMemo(
    () =>
      WORLD_LANDMASSES.map((shape) => ({
        id: shape.id,
        label: shape.label,
        d: ringsToSvgPath(shape.rings),
      })),
    [],
  );

  const countryHubs = useMemo(() => {
    const counts = new Map<
      string,
      { country: string; flag: string; count: number; latestUser: string }
    >();
    for (const m of members) {
      if (!m.isPublic) continue;
      const cur = counts.get(m.country);
      if (cur) {
        cur.count += 1;
      } else {
        counts.set(m.country, {
          country: m.country,
          flag: m.flag,
          count: 1,
          latestUser: m.username,
        });
      }
    }
    return Array.from(counts.values()).map((h) => {
      const meta = COUNTRIES_LIST.find((c) => c.name === h.country);
      const [svgX, svgY] = meta ? lonLatToSvg(meta.lon, meta.lat) : [500, 235];
      return {
        ...h,
        svgX,
        svgY,
        color: meta?.color ?? '#185ADB',
      };
    });
  }, [members]);

  const activeHub =
    countryHubs.find((h) => h.country === selectedCountry) || countryHubs[0] || null;

  const pct = Math.min(100, Math.round((monthlyMissionProgress / MISSION_GOAL) * 100));

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Global Guild Map */}
        <div className="lg:col-span-8 min-w-0 guild-card p-5 sm:p-6 bg-white flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#185ADB]">
                <Globe className="w-4 h-4" /> Live Global Network
                {(!initialHydrated || isHydrating) && (
                  <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[10px] font-bold text-[#185ADB] normal-case tracking-normal">
                    <GuildStarSpinner size="xs" label="Syncing map hubs" /> Syncing hubs...
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl font-black text-[#162447]">
                {countryHubs.length > 0
                  ? `GUILD MEMBERS ACROSS ${countryHubs.length} ${countryHubs.length === 1 ? 'COUNTRY' : 'COUNTRIES'}`
                  : 'GLOBAL GUILD MAP'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['Global', 'Americas', 'Europe & Africa', 'Asia-Pacific'] as MapRegion[]).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegion(r)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border whitespace-nowrap transition-colors cursor-pointer ${
                      region === r
                        ? 'bg-[#185ADB] text-white border-[#162447]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#DCE4F0] hover:border-[#185ADB]'
                    }`}
                  >
                    {r}
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Vector Equirectangular World Canvas */}
          <div className="relative w-full aspect-[2/1] rounded-2xl border-2 border-[#162447] overflow-hidden shadow-[0_4px_0_0_#E2E8F0] bg-gradient-to-b from-[#DCEEFF] via-[#EAF4FF] to-[#D6E9FF]">
            <svg
              viewBox={REGION_VIEWBOX[region]}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-full select-none"
              role="img"
              aria-label="Global Guild Base membership map"
            >
              <defs>
                <filter id="landShadow" x="-5%" y="-5%" width="110%" height="110%">
                  <feDropShadow dx="0" dy="2" stdDeviation="1.2" floodColor="#93B7E8" floodOpacity="0.45" />
                </filter>
              </defs>

              {/* Latitude & Longitude Graticule (every 30 deg) */}
              <g stroke="#C6DDF7" strokeWidth="0.7" strokeDasharray="3 3">
                {[30, 60, -30, -60].map((lat) => {
                  const [, y] = lonLatToSvg(0, lat);
                  return <line key={`lat-${lat}`} x1="0" y1={y} x2="1000" y2={y} />;
                })}
                {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => {
                  const [x] = lonLatToSvg(lon, 0);
                  return <line key={`lon-${lon}`} x1={x} y1="0" x2={x} y2="500" />;
                })}
              </g>
              {/* Equator & Prime Meridian subtle lines */}
              <line x1="0" y1="250" x2="1000" y2="250" stroke="#9EC2F2" strokeWidth="0.9" strokeDasharray="6 4" />
              <line x1="500" y1="0" x2="500" y2="500" stroke="#B6D3F6" strokeWidth="0.8" strokeDasharray="6 4" />

              {/* Accurate World Landmasses */}
              <g filter="url(#landShadow)">
                {landPaths.map((land) => (
                  <path
                    key={land.id}
                    d={land.d}
                    fill="#FFFDF8"
                    stroke="#6B9CE2"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                ))}
              </g>

              {/* Subtle connection arcs linking global member hubs */}
              {countryHubs.length >= 2 &&
                countryHubs.slice(0, 6).map((hub, idx) => {
                  const next = countryHubs[(idx + 1) % countryHubs.length];
                  if (next.country === hub.country) return null;
                  const midX = (hub.svgX + next.svgX) / 2;
                  const midY = Math.min(hub.svgY, next.svgY) - 24;
                  return (
                    <path
                      key={`arc-${hub.country}-${next.country}`}
                      d={`M${hub.svgX},${hub.svgY} Q${midX},${midY} ${next.svgX},${next.svgY}`}
                      fill="none"
                      stroke="#185ADB"
                      strokeOpacity="0.35"
                      strokeWidth="1.3"
                      strokeDasharray="4 4"
                    />
                  );
                })}

              {/* Interactive Member Country Pins anchored mathematically on SVG */}
              {countryHubs.map((hub) => {
                const isSelected = activeHub?.country === hub.country;
                const r = isSelected ? 10 : 7;
                return (
                  <g
                    key={hub.country}
                    transform={`translate(${hub.svgX}, ${hub.svgY})`}
                    onClick={() => setSelectedCountry(hub.country)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`${hub.country} (${hub.count} members)`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCountry(hub.country);
                      }
                    }}
                  >
                    {isSelected && (
                      <circle r="15" fill={hub.color} fillOpacity="0.25" className="animate-ping" />
                    )}
                    <circle
                      r={r}
                      fill={hub.color}
                      stroke="#162447"
                      strokeWidth="2"
                    />
                    <text
                      y={isSelected ? 3.5 : 2.8}
                      textAnchor="middle"
                      fontSize={isSelected ? '10' : '8'}
                    >
                      {hub.flag}
                    </text>
                    {isSelected && (
                      <g transform="translate(0, -18)">
                        <rect
                          x="-44"
                          y="-14"
                          width="88"
                          height="16"
                          rx="8"
                          fill="#162447"
                        />
                        <text
                          y="-3"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="8.5"
                          fontWeight="700"
                        >
                          {hub.country} ({hub.count})
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Bottom Inspector Overlay Card */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto sm:max-w-md bg-white/95 backdrop-blur-xs border-2 border-[#162447] rounded-2xl px-3.5 py-2.5 shadow-[0_3px_0_0_#162447]">
              {activeHub ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl shrink-0">{activeHub.flag}</span>
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-sm text-[#162447] truncate">
                        {activeHub.country}
                      </div>
                      <div className="text-xs text-[#475569] truncate">
                        Latest explorer: <strong>@{activeHub.latestUser}</strong>
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/members?country=${encodeURIComponent(activeHub.country)}`}
                    className="px-3 py-1 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#185ADB] text-xs font-extrabold shrink-0"
                  >
                    {activeHub.count} {activeHub.count === 1 ? 'member' : 'members'} →
                  </Link>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#334155]">
                    <MapPin className="w-4 h-4 text-[#185ADB] shrink-0" />
                    <span>No country pins yet — register to place your flag on the map!</span>
                  </div>
                  <Link
                    to="/join"
                    className="text-xs font-extrabold text-[#185ADB] hover:underline shrink-0"
                  >
                    Join →
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#64748B]">
            <span>Equirectangular coordinate projection · Click any pin to inspect hub members</span>
            <Link
              to="/members"
              className="text-[#185ADB] hover:underline inline-flex items-center gap-1"
            >
              Open Full Member Directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Great Guild Mission Card (real progress with Guild Star progress bar) */}
        <div className="lg:col-span-4 guild-brutal-card p-6 bg-[#FFFDF8] flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD43B] border border-[#162447] text-xs font-extrabold text-[#162447] mb-3">
              <Sparkles className="w-3.5 h-3.5" /> GREAT GUILD MISSION
            </div>
            <h3 className="font-display text-2xl font-black text-[#162447] leading-tight">
              BUILD 100 TOOLS &amp; QUESTS TOGETHER
            </h3>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              Every verified quest completion and guild project moves our shared community goal forward.
            </p>

            <div className="mt-5 p-4 rounded-2xl bg-[#FDF6E9] border-2 border-[#E5D8BF] space-y-2.5">
              <GuildProgressBar
                value={pct}
                label={`Verified Progress (${monthlyMissionProgress} / ${MISSION_GOAL})`}
              />
              <div className="flex items-center justify-between text-[11px] font-bold text-[#64748B]">
                <span>{pct}% complete</span>
                <span>Live database total</span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E8DEC8] flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#475569]">Ready to contribute?</span>
            <Link
              to="/quests"
              className="guild-pill-btn bg-[#FF7A1A] hover:bg-[#E86100] text-white px-4 py-2 text-xs border-2 border-[#162447] shadow-[0_2px_0_0_#162447]"
            >
              Take a Quest →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
