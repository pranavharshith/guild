import { ActivityItem, GuildPost, PollOption } from '../types/guild';

// Real posts, replies, and activity items are populated from live Supabase tables.
export const INITIAL_POSTS: GuildPost[] = [];

export const INITIAL_ACTIVITY: ActivityItem[] = [];

export const INITIAL_POLL_OPTIONS: PollOption[] = [
  { id: 'poll-game', label: 'Game Night', votes: 0 },
  { id: 'poll-hack', label: 'Hackathon', votes: 0 },
  { id: 'poll-art', label: 'Art Contest', votes: 0 },
  { id: 'poll-other', label: 'Other', votes: 0 },
];
