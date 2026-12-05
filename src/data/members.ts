import { GuildMember } from '../types/guild';

// Real registered members load dynamically from Supabase `public.profiles`.
export const INITIAL_MEMBERS: GuildMember[] = [];

export const COUNTRIES_LIST = [
  { name: 'India', flag: '🇮🇳' },
  { name: 'Canada', flag: '🇨🇦' },
  { name: 'Japan', flag: '🇯🇵' },
  { name: 'United Kingdom', flag: '🇬🇧' },
  { name: 'United States', flag: '🇺🇸' },
  { name: 'Brazil', flag: '🇧🇷' },
  { name: 'Germany', flag: '🇩🇪' },
  { name: 'UAE', flag: '🇦🇪' },
  { name: 'Kenya', flag: '🇰🇪' },
  { name: 'Australia', flag: '🇦🇺' },
  { name: 'South Korea', flag: '🇰🇷' },
  { name: 'France', flag: '🇫🇷' },
  { name: 'Singapore', flag: '🇸🇬' },
  { name: 'Mexico', flag: '🇲🇽' },
];
