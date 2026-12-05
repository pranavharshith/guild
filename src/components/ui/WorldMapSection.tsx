import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Sparkles, ArrowRight } from 'lucide-react';
import { useGuild } from '../../context/GuildContext';

interface MapHub {
  id: string;
  country: string;
  flag: string;
  city: string;
  x: number; // percentage
  y: number; // percentage
  membersCount: string;
  highlight: string;
  color: string;
}

const WORLD_HUBS: MapHub[] = [
  {
    id: 'ca',
    country: 'Canada',
    flag: '🇨🇦',
    city: 'Vancouver & Toronto',
    x: 20,
    y: 33,
    membersCount: '18.4K',
    highlight: 'LunaRaven & 42 active quests',
    color: '#FF7A1A',
  },
  {
    id: 'br',
    country: 'Brazil',
    flag: '🇧🇷',
    city: 'São Paulo',
    x: 32,
    y: 68,
    membersCount: '14.2K',
    highlight: 'MateoSol leading Interconnect Hub',
    color: '#34D399',
  },
  {
    id: 'uk',
    country: 'United Kingdom',
    flag: '🇬🇧',
    city: 'London',
    x: 47,
    y: 28,
    membersCount: '21.9K',
    highlight: 'Kai hosting weekly CLI jams',
    color: '#185ADB',
  },
  {
    id: 'de',
    country: 'Germany',
    flag: '🇩🇪',
    city: 'Berlin',
    x: 52,
    y: 32,
    membersCount: '16.8K',
    highlight: 'ElenaV curating Guild Archive',
    color: '#FFD43B',
  },
  {
    id: 'ke',
    country: 'Kenya',
    flag: '🇰🇪',
    city: 'Nairobi',
    x: 57,
    y: 58,
    membersCount: '9.6K',
    highlight: 'Offline-first study circles',
    color: '#34D399',
  },
  {
    id: 'ae',
    country: 'UAE',
    flag: '🇦🇪',
    city: 'Dubai',
    x: 61,
    y: 44,
    membersCount: '8.1K',
    highlight: 'Rizwen running DevOps clinics',
    color: '#38BDF8',
  },
  {
    id: 'in',
    country: 'India',
    flag: '🇮🇳',
    city: 'Bengaluru & Hyderabad',
    x: 69,
    y: 48,
    membersCount: '52.4K',
    highlight: 'Zenith, DevArjun, Meera & Buildathon squads',
    color: '#FF7A1A',
  },
  {
    id: 'jp',
    country: 'Japan',
    flag: '🇯🇵',
    city: 'Tokyo & Osaka',
    x: 84,
    y: 38,
    membersCount: '24.7K',
    highlight: 'SakuraDev hosting Creative Showcases',
    color: '#EC4899',
  },
  {
    id: 'au',
    country: 'Australia',
    flag: '🇦🇺',
    city: 'Melbourne',
    x: 85,
    y: 74,
    membersCount: '11.3K',
    highlight: 'Weekend ocean-front co-working',
    color: '#185ADB',
  },
];

export const WorldMapSection: React.FC = () => {
  const { monthlyMissionProgress } = useGuild();
  const [activeHub, setActiveHub] = useState<MapHub>(WORLD_HUBS[6]); // India default

  const pct = Math.min(100, Math.round((monthlyMissionProgress / 10000) * 100));

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Global Guild Map */}
        <div className="lg:col-span-8 guild-card p-6 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#185ADB]">
                <Globe className="w-4 h-4" /> Live Global Network
              </div>
              <h2 className="font-display text-2xl font-black text-[#162447]">
                GUILD MEMBERS ACROSS 120+ COUNTRIES
              </h2>
            </div>
            <Link
              to="/members"
              className="text-sm font-bold text-[#185ADB] hover:underline inline-flex items-center gap-1"
            >
              Explore Directory <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="relative w-full aspect-[16/8] rounded-2xl bg-[#EBF4FF] border-2 border-[#DCE4F0] overflow-hidden">
            {/* Stylized World Continents SVG */}
            <svg viewBox="0 0 1000 500" className="w-full h-full object-cover" aria-hidden="true">
              {/* Latitude/Longitude subtle lines */}
              <g stroke="#CFE0F7" strokeWidth="1" strokeDasharray="4 4">
                <line x1="0" y1="125" x2="1000" y2="125" />
                <line x1="0" y1="250" x2="1000" y2="250" />
                <line x1="0" y1="375" x2="1000" y2="375" />
                <line x1="250" y1="0" x2="250" y2="500" />
                <line x1="500" y1="0" x2="500" y2="500" />
                <line x1="750" y1="0" x2="750" y2="500" />
              </g>
              {/* North America */}
              <path
                d="M110,95 Q180,75 260,105 L285,155 Q245,205 215,245 L170,235 Q130,190 100,150 Z"
                fill="#FFFFFF"
                stroke="#9EC2F2"
                strokeWidth="3"
              />
              {/* South America */}
              <path
                d="M250,270 Q315,260 350,315 L330,405 Q295,445 270,425 L245,330 Z"
                fill="#FFFFFF"
                stroke="#9EC2F2"
                strokeWidth="3"
              />
              {/* Europe */}
              <path
                d="M445,95 Q525,75 570,115 L560,175 Q505,195 450,175 Z"
                fill="#FFFFFF"
                stroke="#9EC2F2"
                strokeWidth="3"
              />
              {/* Africa */}
              <path
                d="M455,205 Q540,195 590,255 L565,380 Q515,415 475,355 L445,260 Z"
                fill="#FFFFFF"
                stroke="#9EC2F2"
                strokeWidth="3"
              />
              {/* Asia */}
              <path
                d="M575,95 Q730,65 865,125 L850,245 Q770,295 675,270 L585,215 Z"
                fill="#FFFFFF"
                stroke="#9EC2F2"
                strokeWidth="3"
              />
              {/* Australia */}
              <path
                d="M785,325 Q865,310 900,365 L875,420 Q805,425 780,375 Z"
                fill="#FFFFFF"
                stroke="#9EC2F2"
                strokeWidth="3"
              />
              {/* Cross-border Collaboration Arcs */}
              <path d="M200,165 Q445,45 690,240" stroke="#185ADB" strokeWidth="2" strokeDasharray="6 6" opacity="0.45" fill="none" />
              <path d="M320,340 Q515,180 840,190" stroke="#FF7A1A" strokeWidth="2" strokeDasharray="6 6" opacity="0.45" fill="none" />
            </svg>

            {/* Interactive Map Pins */}
            {WORLD_HUBS.map((hub) => {
              const isSelected = activeHub.id === hub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setActiveHub(hub)}
                  style={{ left: `${hub.x}%`, top: `${hub.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none`}
                  aria-label={`${hub.country} hub`}
                >
                  <span
                    className={`absolute inset-0 rounded-full animate-ping opacity-40`}
                    style={{ backgroundColor: hub.color }}
                  />
                  <span
                    className={`relative flex items-center justify-center rounded-full border-2 border-[#162447] transition-transform ${
                      isSelected ? 'w-8 h-8 scale-110 shadow-md' : 'w-6 h-6 hover:scale-110'
                    }`}
                    style={{ backgroundColor: hub.color }}
                  >
                    <span className="text-[11px] leading-none">{hub.flag}</span>
                  </span>
                </button>
              );
            })}

            {/* Selected Hub Floating Pill */}
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-white/95 backdrop-blur-xs border-2 border-[#162447] rounded-2xl px-4 py-3 shadow-[0_4px_0_0_#162447]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{activeHub.flag}</span>
                  <div>
                    <div className="font-display font-extrabold text-sm text-[#162447]">
                      {activeHub.country} · {activeHub.city}
                    </div>
                    <div className="text-xs text-[#475569]">{activeHub.highlight}</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#185ADB] text-xs font-extrabold shrink-0">
                  {activeHub.membersCount}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Guild-Wide Monthly Mission Card */}
        <div className="lg:col-span-4 guild-brutal-card p-6 bg-[#FFFDF8] flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD43B] border border-[#162447] text-xs font-extrabold text-[#162447] mb-3">
              <Sparkles className="w-3.5 h-3.5" /> GUILD-WIDE MISSION
            </div>
            <h3 className="font-display text-2xl font-black text-[#162447] leading-tight">
              DECEMBER GLOBAL BUILD SPRINT
            </h3>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              Everyone works toward one shared monthly goal: complete <strong>10,000</strong> quests & cross-border collaborations together to unlock the Winter Archive Showcase!
            </p>

            <div className="mt-5 p-4 rounded-2xl bg-[#FDF6E9] border-2 border-[#E5D8BF]">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#162447] mb-2">
                <span>Community Progress</span>
                <span className="text-[#185ADB]">{monthlyMissionProgress.toLocaleString()} / 10,000</span>
              </div>
              <div className="w-full h-4 rounded-full bg-white border-2 border-[#162447] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#185ADB] via-[#38BDF8] to-[#34D399] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-[#64748B]">
                <span>{pct}% complete</span>
                <span>Every quest & project adds +25 to +80</span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E8DEC8] flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#475569]">Want to boost the meter?</span>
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
