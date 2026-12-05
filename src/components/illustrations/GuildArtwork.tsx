import React from 'react';

/** Guild Base Starburst Crest Logo */
export const GuildLogoMark: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#185ADB" stroke="#162447" strokeWidth="3.5" />
    <circle cx="32" cy="32" r="22" fill="#0F2D6B" />
    <path
      d="M32 13L36.8 25.2L50 26.2L39.8 34.8L43.1 47.7L32 40.6L20.9 47.7L24.2 34.8L14 26.2L27.2 25.2L32 13Z"
      fill="#FFD43B"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="32" r="4" fill="#FF7A1A" />
  </svg>
);

/** Friendly Blue Guild Robot Mascot (from Home "There is a place for you here" card) */
export const GuildMascotBot: React.FC<{ className?: string }> = ({ className = 'w-32 h-36' }) => (
  <svg viewBox="0 0 160 180" fill="none" className={className} aria-hidden="true">
    {/* Antenna */}
    <line x1="80" y1="14" x2="80" y2="30" stroke="#162447" strokeWidth="4" strokeLinecap="round" />
    <circle cx="80" cy="12" r="6" fill="#FFD43B" stroke="#162447" strokeWidth="3" />
    {/* Head */}
    <rect x="40" y="28" width="80" height="58" rx="26" fill="#3B82F6" stroke="#162447" strokeWidth="4" />
    {/* Ears */}
    <rect x="30" y="47" width="12" height="20" rx="6" fill="#FF7A1A" stroke="#162447" strokeWidth="3.5" />
    <rect x="118" y="47" width="12" height="20" rx="6" fill="#FF7A1A" stroke="#162447" strokeWidth="3.5" />
    {/* Face Visor */}
    <rect x="50" y="39" width="60" height="36" rx="14" fill="#0F2D6B" stroke="#162447" strokeWidth="3" />
    {/* Happy Eyes */}
    <circle cx="67" cy="55" r="5" fill="#7DD3FC" />
    <circle cx="93" cy="55" r="5" fill="#7DD3FC" />
    <circle cx="68.5" cy="53.5" r="1.8" fill="#FFFFFF" />
    <circle cx="94.5" cy="53.5" r="1.8" fill="#FFFFFF" />
    <path d="M74 64C76.5 67 83.5 67 86 64" stroke="#FFD43B" strokeWidth="3" strokeLinecap="round" />
    {/* Body */}
    <rect x="46" y="90" width="68" height="54" rx="22" fill="#E8F1FF" stroke="#162447" strokeWidth="4" />
    {/* Chest Star Badge */}
    <circle cx="80" cy="116" r="14" fill="#185ADB" stroke="#162447" strokeWidth="2.5" />
    <path d="M80 107L82.4 113.1L89 113.6L83.9 117.8L85.5 124.2L80 120.7L74.5 124.2L76.1 117.8L71 113.6L77.6 113.1L80 107Z" fill="#FFD43B" />
    {/* Waving Left Arm */}
    <path d="M46 105C30 96 22 82 26 68" stroke="#162447" strokeWidth="10" strokeLinecap="round" />
    <path d="M46 105C30 96 22 82 26 68" stroke="#3B82F6" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="25" cy="66" r="8" fill="#FFD43B" stroke="#162447" strokeWidth="3" />
    {/* Right Arm */}
    <path d="M114 106C128 112 132 124 128 134" stroke="#162447" strokeWidth="10" strokeLinecap="round" />
    <path d="M114 106C128 112 132 124 128 134" stroke="#3B82F6" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="128" cy="135" r="7" fill="#FFD43B" stroke="#162447" strokeWidth="3" />
    {/* Feet */}
    <rect x="54" y="142" width="20" height="16" rx="8" fill="#185ADB" stroke="#162447" strokeWidth="3.5" />
    <rect x="86" y="142" width="20" height="16" rx="8" fill="#185ADB" stroke="#162447" strokeWidth="3.5" />
    {/* Sparkles */}
    <path d="M138 38L140 44L146 46L140 48L138 54L136 48L130 46L136 44L138 38Z" fill="#FFD43B" />
  </svg>
);

/** Golden Trophy Illustration for Quest Board Header */
export const TrophyBannerArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-36' }) => (
  <svg viewBox="0 0 220 170" fill="none" className={className} aria-hidden="true">
    {/* Confetti / Stars */}
    <circle cx="32" cy="40" r="6" fill="#38BDF8" />
    <circle cx="185" cy="32" r="5" fill="#FF7A1A" />
    <path d="M46 112L50 120L58 122L50 124L46 132L42 124L34 122L42 120L46 112Z" fill="#FFD43B" />
    <path d="M180 94L183 101L190 103L183 105L180 112L177 105L170 103L177 101L180 94Z" fill="#34D399" />
    {/* Handles */}
    <path d="M68 46H46C40 46 38 66 48 76C54 82 64 82 70 80" stroke="#162447" strokeWidth="10" strokeLinecap="round" />
    <path d="M68 46H46C40 46 38 66 48 76C54 82 64 82 70 80" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M152 46H174C180 46 182 66 172 76C166 82 156 82 150 80" stroke="#162447" strokeWidth="10" strokeLinecap="round" />
    <path d="M152 46H174C180 46 182 66 172 76C166 82 156 82 150 80" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
    {/* Cup */}
    <path
      d="M66 32H154V66C154 92 135 110 110 110C85 110 66 92 66 66V32Z"
      fill="#FFD43B"
      stroke="#162447"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    {/* Cup Rim */}
    <rect x="60" y="24" width="100" height="14" rx="7" fill="#FFE066" stroke="#162447" strokeWidth="4" />
    {/* Star Emblem on Cup */}
    <path
      d="M110 50L114.8 61.2L127 62.2L117.7 70.1L120.6 82L110 75.5L99.4 82L102.3 70.1L93 62.2L105.2 61.2L110 50Z"
      fill="#FF7A1A"
      stroke="#162447"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Stem & Pedestal */}
    <rect x="100" y="109" width="20" height="22" fill="#F59E0B" stroke="#162447" strokeWidth="4" />
    <rect x="74" y="130" width="72" height="22" rx="6" fill="#185ADB" stroke="#162447" strokeWidth="4" />
    <rect x="86" y="137" width="48" height="8" rx="4" fill="#FFD43B" />
  </svg>
);

/** Calendar Banner Art for Events Page */
export const EventsCalendarArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-36' }) => (
  <svg viewBox="0 0 220 170" fill="none" className={className} aria-hidden="true">
    <circle cx="30" cy="48" r="10" fill="#FFD43B" opacity="0.6" />
    <circle cx="192" cy="118" r="12" fill="#34D399" opacity="0.5" />
    {/* Calendar Card */}
    <rect x="44" y="28" width="132" height="114" rx="18" fill="#FFFFFF" stroke="#162447" strokeWidth="4.5" />
    <path d="M44 46C44 36.0589 52.0589 28 62 28H158C167.941 28 176 36.0589 176 46V64H44V46Z" fill="#FF7A1A" stroke="#162447" strokeWidth="4.5" />
    {/* Rings */}
    <rect x="74" y="16" width="12" height="24" rx="6" fill="#185ADB" stroke="#162447" strokeWidth="3.5" />
    <rect x="134" y="16" width="12" height="24" rx="6" fill="#185ADB" stroke="#162447" strokeWidth="3.5" />
    {/* Calendar Grid */}
    <rect x="62" y="78" width="22" height="18" rx="5" fill="#E9F2FF" />
    <rect x="99" y="78" width="22" height="18" rx="5" fill="#FFD43B" stroke="#162447" strokeWidth="2.5" />
    <rect x="136" y="78" width="22" height="18" rx="5" fill="#E9F2FF" />
    <rect x="62" y="106" width="22" height="18" rx="5" fill="#D1FAE5" />
    <rect x="99" y="106" width="22" height="18" rx="5" fill="#E9F2FF" />
    <rect x="136" y="106" width="22" height="18" rx="5" fill="#FFE4D6" />
    {/* Floating Star */}
    <path d="M180 28L184 37L193 39L184 41L180 50L176 41L167 39L176 37L180 28Z" fill="#FFD43B" stroke="#162447" strokeWidth="2" />
  </svg>
);

/** Golden Botanical Tree Art for Member Directory */
export const DirectoryTreeArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-36' }) => (
  <svg viewBox="0 0 220 170" fill="none" className={className} aria-hidden="true">
    {/* Trunk & Branches */}
    <path d="M110 148V74" stroke="#162447" strokeWidth="10" strokeLinecap="round" />
    <path d="M110 108L78 82" stroke="#162447" strokeWidth="7" strokeLinecap="round" />
    <path d="M110 100L144 76" stroke="#162447" strokeWidth="7" strokeLinecap="round" />
    {/* Leaves */}
    <ellipse cx="110" cy="44" rx="22" ry="26" fill="#FFD43B" stroke="#162447" strokeWidth="3.5" />
    <ellipse cx="66" cy="68" rx="20" ry="18" transform="rotate(-24 66 68)" fill="#34D399" stroke="#162447" strokeWidth="3.5" />
    <ellipse cx="154" cy="68" rx="20" ry="18" transform="rotate(24 154 68)" fill="#FF7A1A" stroke="#162447" strokeWidth="3.5" />
    <ellipse cx="86" cy="48" rx="14" ry="16" transform="rotate(-12 86 48)" fill="#38BDF8" stroke="#162447" strokeWidth="3" />
    <ellipse cx="136" cy="48" rx="14" ry="16" transform="rotate(12 136 48)" fill="#FFD43B" stroke="#162447" strokeWidth="3" />
    {/* Ground */}
    <path d="M62 148H158" stroke="#162447" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

/** Ranks Crest & Mountain Summit Illustration */
export const RanksCrestArt: React.FC<{ className?: string }> = ({ className = 'w-40 h-36' }) => (
  <svg viewBox="0 0 180 160" fill="none" className={className} aria-hidden="true">
    {/* Laurel Wreath */}
    <path d="M40 112C24 88 26 56 48 36" stroke="#10B981" strokeWidth="10" strokeLinecap="round" />
    <path d="M140 112C156 88 154 56 132 36" stroke="#10B981" strokeWidth="10" strokeLinecap="round" />
    {/* Shield */}
    <path
      d="M52 34H128V84C128 112 90 132 90 132C90 132 52 112 52 84V34Z"
      fill="#FFD43B"
      stroke="#162447"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M64 46H116V82C116 102 90 116 90 116C90 116 64 102 64 82V46Z"
      fill="#185ADB"
    />
    <path
      d="M90 56L95.5 68.5L109 69.8L98.8 78.6L101.8 92L90 84.8L78.2 92L81.2 78.6L71 69.8L84.5 68.5L90 56Z"
      fill="#FFD43B"
      stroke="#FFFFFF"
      strokeWidth="2"
    />
  </svg>
);

export const MountainSummitArt: React.FC<{ className?: string }> = ({ className = 'w-full h-80' }) => (
  <svg viewBox="0 0 420 360" fill="none" className={className} aria-hidden="true">
    {/* Sky Glow */}
    <circle cx="210" cy="145" r="120" fill="#E9F2FF" />
    {/* Clouds */}
    <rect x="44" y="92" width="84" height="28" rx="14" fill="#FFFFFF" stroke="#DCE4F0" strokeWidth="2.5" />
    <rect x="292" y="132" width="90" height="28" rx="14" fill="#FFFFFF" stroke="#DCE4F0" strokeWidth="2.5" />
    {/* Back Mountain */}
    <path d="M24 330L135 162L245 330H24Z" fill="#93C5FD" stroke="#162447" strokeWidth="4" strokeLinejoin="round" />
    {/* Main Summit */}
    <path d="M110 330L235 84L380 330H110Z" fill="#2563EB" stroke="#162447" strokeWidth="4.5" strokeLinejoin="round" />
    {/* Snow Cap */}
    <path d="M235 84L198 158L222 146L238 164L254 148L276 158L235 84Z" fill="#FFFFFF" stroke="#162447" strokeWidth="3.5" strokeLinejoin="round" />
    {/* Summit Flag */}
    <line x1="235" y1="84" x2="235" y2="34" stroke="#162447" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M235 36L284 49L235 64V36Z" fill="#FF7A1A" stroke="#162447" strokeWidth="3.5" strokeLinejoin="round" />
    {/* Sparkling Star */}
    <path d="M312 62L316 72L326 75L316 78L312 88L308 78L298 75L308 72L312 62Z" fill="#FFD43B" stroke="#162447" strokeWidth="2" />
  </svg>
);

/** Globe Illustration for Join Page */
export const JoinGlobeArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-36' }) => (
  <svg viewBox="0 0 220 170" fill="none" className={className} aria-hidden="true">
    <circle cx="110" cy="86" r="56" fill="#38BDF8" stroke="#162447" strokeWidth="4.5" />
    <path d="M84 52C94 52 104 62 98 76C92 90 112 96 108 112C104 124 88 128 76 116C64 104 68 60 84 52Z" fill="#34D399" stroke="#162447" strokeWidth="3" />
    <path d="M126 48C144 54 156 76 148 96C140 114 126 112 122 98C118 84 114 58 126 48Z" fill="#34D399" stroke="#162447" strokeWidth="3" />
    <ellipse cx="110" cy="86" rx="76" ry="22" transform="rotate(-18 110 86)" stroke="#FFD43B" strokeWidth="4" strokeDasharray="8 6" />
    <path d="M168 38L171 46L179 48L171 50L168 58L165 50L157 48L165 46L168 38Z" fill="#FFD43B" stroke="#162447" strokeWidth="2" />
    <circle cx="44" cy="48" r="6" fill="#FF7A1A" />
  </svg>
);

/** Quest Card Mini Artwork by IconType */
export const QuestArtIcon: React.FC<{
  iconType: 'palette' | 'code' | 'handshake' | 'book' | 'globe' | 'gamepad';
  className?: string;
}> = ({ iconType, className = 'w-20 h-20' }) => {
  switch (iconType) {
    case 'palette':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path
            d="M48 14C28 14 14 29 14 48C14 66 28 80 46 80C53 80 57 75 57 70C57 66 54 63 54 59C54 54 58 51 64 51H70C79 51 84 44 84 36C84 22 68 14 48 14Z"
            fill="#FFF7ED"
            stroke="#162447"
            strokeWidth="3.5"
          />
          <circle cx="34" cy="36" r="6" fill="#FF6B6B" stroke="#162447" strokeWidth="2" />
          <circle cx="52" cy="28" r="6" fill="#FFD43B" stroke="#162447" strokeWidth="2" />
          <circle cx="67" cy="36" r="5.5" fill="#34D399" stroke="#162447" strokeWidth="2" />
          <circle cx="31" cy="55" r="6" fill="#38BDF8" stroke="#162447" strokeWidth="2" />
          <path d="M58 66L78 46" stroke="#FF7A1A" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );
    case 'code':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="20" width="68" height="48" rx="10" fill="#185ADB" stroke="#162447" strokeWidth="3.5" />
          <rect x="20" y="26" width="56" height="36" rx="6" fill="#0F2D6B" />
          <path d="M36 38L28 44L36 50" stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M60 38L68 44L60 50" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M51 35L45 53" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="8" y="70" width="80" height="8" rx="4" fill="#DCE4F0" stroke="#162447" strokeWidth="3" />
        </svg>
      );
    case 'handshake':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <circle cx="48" cy="48" r="34" fill="#FFE8CC" stroke="#162447" strokeWidth="3" />
          <path d="M22 48L36 36L50 48L62 36L74 48L60 62L48 54L36 62L22 48Z" fill="#FF9F43" stroke="#162447" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M40 50L48 56L56 50" stroke="#162447" strokeWidth="3" strokeLinecap="round" />
          <path d="M48 22L50 27L55 29L50 31L48 36L46 31L41 29L46 27L48 22Z" fill="#FFD43B" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M16 26C28 22 40 24 48 30V72C40 66 28 64 16 68V26Z" fill="#FFFFFF" stroke="#162447" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M80 26C68 22 56 24 48 30V72C56 66 68 64 80 68V26Z" fill="#FFFBEB" stroke="#162447" strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="25" y1="38" x2="39" y2="40" stroke="#185ADB" strokeWidth="3" strokeLinecap="round" />
          <line x1="25" y1="48" x2="39" y2="50" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          <path d="M64 38L66.5 44L73 45L68 49.5L69.5 56L64 52.5L58.5 56L60 49.5L55 45L61.5 44L64 38Z" fill="#FFD43B" stroke="#162447" strokeWidth="2" />
        </svg>
      );
    case 'globe':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <circle cx="48" cy="48" r="30" fill="#38BDF8" stroke="#162447" strokeWidth="3.5" />
          <path d="M32 34C40 34 44 44 38 54C32 62 24 54 24 44C24 38 28 34 32 34Z" fill="#34D399" stroke="#162447" strokeWidth="2.5" />
          <path d="M56 30C66 34 72 48 64 60C56 68 50 56 52 44C53 36 52 32 56 30Z" fill="#34D399" stroke="#162447" strokeWidth="2.5" />
          <ellipse cx="48" cy="48" rx="40" ry="12" transform="rotate(-20 48 48)" stroke="#FFD43B" strokeWidth="3.5" />
        </svg>
      );
    case 'gamepad':
    default:
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="30" width="64" height="38" rx="18" fill="#185ADB" stroke="#162447" strokeWidth="3.5" />
          <path d="M32 43V55M26 49H38" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <circle cx="62" cy="44" r="4" fill="#FFD43B" />
          <circle cx="70" cy="52" r="4" fill="#34D399" />
        </svg>
      );
  }
};

/** Distinct Illustrated Avatars for Members */
export const MemberAvatar: React.FC<{ avatarId: string; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }> = ({
  avatarId,
  size = 'md',
  className = '',
}) => {
  const palettes: Record<string, { bg: string; hair: string; shirt: string; skin: string; accent: string }> = {
    lunaraven: { bg: '#EDE9FE', hair: '#4C1D95', shirt: '#7C3AED', skin: '#FDE6D8', accent: '#F472B6' },
    zenith: { bg: '#DBEAFE', hair: '#1E293B', shirt: '#185ADB', skin: '#D99B72', accent: '#38BDF8' },
    devarjun: { bg: '#FEF3C7', hair: '#162447', shirt: '#FF7A1A', skin: '#C6865A', accent: '#FFD43B' },
    sakuradev: { bg: '#FCE7F3', hair: '#312E81', shirt: '#EC4899', skin: '#FCE5D8', accent: '#F9A8D4' },
    rizwen: { bg: '#D1FAE5', hair: '#0F172A', shirt: '#059669', skin: '#D59B76', accent: '#34D399' },
    meera: { bg: '#FFEDD5', hair: '#1E1B4B', shirt: '#EA580C', skin: '#BD7E56', accent: '#FDBA74' },
    mateosol: { bg: '#E0F2FE', hair: '#451A03', shirt: '#0284C7', skin: '#D49A73', accent: '#FACC15' },
    elenav: { bg: '#FEF9C3', hair: '#92400E', shirt: '#2563EB', skin: '#FDE5D4', accent: '#FB7185' },
    kai: { bg: '#E0E7FF', hair: '#334155', shirt: '#4F46E5', skin: '#F8D9C6', accent: '#34D399' },
    pranav: { bg: '#DBEAFE', hair: '#162447', shirt: '#185ADB', skin: '#CF9268', accent: '#FF7A1A' },
  };
  const p = palettes[avatarId] || palettes.pranav;

  const sizeClass =
    size === 'sm' ? 'w-9 h-9' : size === 'md' ? 'w-12 h-12' : size === 'lg' ? 'w-16 h-16' : 'w-20 h-20';

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-2 border-[#162447] shrink-0 shadow-sm ${className}`}
      style={{ backgroundColor: p.bg }}
    >
      <svg viewBox="0 0 80 80" fill="none" className="w-full h-full">
        {/* Shoulders */}
        <path d="M14 80C16 62 27 54 40 54C53 54 64 62 66 80H14Z" fill={p.shirt} stroke="#162447" strokeWidth="3" />
        {/* Hair Back */}
        <circle cx="40" cy="34" r="21" fill={p.hair} />
        {/* Face */}
        <circle cx="40" cy="37" r="16" fill={p.skin} stroke="#162447" strokeWidth="2.5" />
        {/* Hair Fringe */}
        <path d="M23 34C24 21 34 17 44 19C52 20 57 26 57 34C50 28 33 27 23 34Z" fill={p.hair} />
        {/* Eyes & Smile */}
        <circle cx="34" cy="37" r="2.2" fill="#162447" />
        <circle cx="46" cy="37" r="2.2" fill="#162447" />
        <path d="M35 44C37.5 46.5 42.5 46.5 45 44" stroke="#162447" strokeWidth="2.2" strokeLinecap="round" />
        {/* Accessory Sparkle */}
        <circle cx="62" cy="18" r="4" fill={p.accent} />
      </svg>
    </div>
  );
};
