import { GuildMember } from '../types/guild';

// Real registered members load dynamically from Supabase `public.profiles`.
export const INITIAL_MEMBERS: GuildMember[] = [];

export interface CountryMeta {
  name: string;
  flag: string;
  lat: number;
  lon: number;
  ianaTimezone: string;
  color: string;
}

export const COUNTRIES_LIST: CountryMeta[] = [
  { name: 'India', flag: '🇮🇳', lat: 21, lon: 78, ianaTimezone: 'Asia/Kolkata', color: '#FF7A1A' },
  { name: 'Canada', flag: '🇨🇦', lat: 56, lon: -96, ianaTimezone: 'America/Toronto', color: '#FF7A1A' },
  { name: 'Japan', flag: '🇯🇵', lat: 36, lon: 138, ianaTimezone: 'Asia/Tokyo', color: '#EC4899' },
  { name: 'United Kingdom', flag: '🇬🇧', lat: 54, lon: -2, ianaTimezone: 'Europe/London', color: '#185ADB' },
  { name: 'United States', flag: '🇺🇸', lat: 39, lon: -98, ianaTimezone: 'America/New_York', color: '#185ADB' },
  { name: 'Brazil', flag: '🇧🇷', lat: -14, lon: -51, ianaTimezone: 'America/Sao_Paulo', color: '#34D399' },
  { name: 'Germany', flag: '🇩🇪', lat: 51, lon: 10, ianaTimezone: 'Europe/Berlin', color: '#FFD43B' },
  { name: 'UAE', flag: '🇦🇪', lat: 24, lon: 54, ianaTimezone: 'Asia/Dubai', color: '#38BDF8' },
  { name: 'Kenya', flag: '🇰🇪', lat: 0, lon: 38, ianaTimezone: 'Africa/Nairobi', color: '#34D399' },
  { name: 'Australia', flag: '🇦🇺', lat: -25, lon: 133, ianaTimezone: 'Australia/Sydney', color: '#185ADB' },
  { name: 'South Korea', flag: '🇰🇷', lat: 36, lon: 128, ianaTimezone: 'Asia/Seoul', color: '#185ADB' },
  { name: 'France', flag: '🇫🇷', lat: 46, lon: 2, ianaTimezone: 'Europe/Paris', color: '#FF7A1A' },
  { name: 'Singapore', flag: '🇸🇬', lat: 1.3, lon: 103.8, ianaTimezone: 'Asia/Singapore', color: '#34D399' },
  { name: 'Mexico', flag: '🇲🇽', lat: 23, lon: -102, ianaTimezone: 'America/Mexico_City', color: '#34D399' },
  { name: 'Nigeria', flag: '🇳🇬', lat: 9, lon: 8, ianaTimezone: 'Africa/Lagos', color: '#22C55E' },
  { name: 'South Africa', flag: '🇿🇦', lat: -29, lon: 24, ianaTimezone: 'Africa/Johannesburg', color: '#F59E0B' },
  { name: 'Egypt', flag: '🇪🇬', lat: 26, lon: 30, ianaTimezone: 'Africa/Cairo', color: '#FFD43B' },
  { name: 'Spain', flag: '🇪🇸', lat: 40, lon: -4, ianaTimezone: 'Europe/Madrid', color: '#FF7A1A' },
  { name: 'Italy', flag: '🇮🇹', lat: 42, lon: 12, ianaTimezone: 'Europe/Rome', color: '#22C55E' },
  { name: 'Netherlands', flag: '🇳🇱', lat: 52, lon: 5, ianaTimezone: 'Europe/Amsterdam', color: '#FF7A1A' },
  { name: 'Sweden', flag: '🇸🇪', lat: 62, lon: 15, ianaTimezone: 'Europe/Stockholm', color: '#38BDF8' },
  { name: 'Poland', flag: '🇵🇱', lat: 52, lon: 19, ianaTimezone: 'Europe/Warsaw', color: '#EC4899' },
  { name: 'Indonesia', flag: '🇮🇩', lat: -2, lon: 118, ianaTimezone: 'Asia/Jakarta', color: '#FF7A1A' },
  { name: 'Philippines', flag: '🇵🇭', lat: 13, lon: 122, ianaTimezone: 'Asia/Manila', color: '#185ADB' },
  { name: 'Vietnam', flag: '🇻🇳', lat: 16, lon: 106, ianaTimezone: 'Asia/Ho_Chi_Minh', color: '#F59E0B' },
  { name: 'Argentina', flag: '🇦🇷', lat: -34, lon: -64, ianaTimezone: 'America/Argentina/Buenos_Aires', color: '#38BDF8' },
  { name: 'Colombia', flag: '🇨🇴', lat: 4, lon: -74, ianaTimezone: 'America/Bogota', color: '#FFD43B' },
  { name: 'New Zealand', flag: '🇳🇿', lat: -41, lon: 174, ianaTimezone: 'Pacific/Auckland', color: '#34D399' },
];

export function projectLatLonToPercent(lat: number, lon: number): { x: number; y: number } {
  const x = Math.max(4, Math.min(96, ((lon + 180) / 360) * 100));
  const y = Math.max(8, Math.min(92, ((90 - lat) / 180) * 100));
  return { x, y };
}
