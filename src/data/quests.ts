import { Quest } from '../types/guild';

export const INITIAL_QUESTS: Quest[] = [
  {
    id: 'quest-design-48h',
    title: 'Design something in 48 hours',
    shortTitle: 'Design a cool odyssey UI (48h)',
    description: 'Show your creativity and build something awesome.',
    fullBrief:
      'Pick any everyday object, app screen, or micro-world and reimagine it with bold colors, clear hierarchy, and playful energy in 48 hours. Sketches, Figma boards, CSS prototypes, or 3D renders all count!',
    category: 'Creative',
    xp: 500,
    joinedCount: 5200,
    maxSlots: 5500,
    deadlineIso: '2026-12-22T23:59:00Z',
    durationLabel: '48 Hours',
    featuredColor: 'blue',
    iconType: 'palette',
    deliverables: [
      '1–3 visual frames or live prototype link',
      'Short 3-sentence design note on what inspired it',
    ],
  },
  {
    id: 'quest-web-tool',
    title: 'Build a useful web tool',
    shortTitle: 'Build a useful tool in Python',
    description: 'Create a simple tool that helps the community.',
    fullBrief:
      'Build a focused, genuinely helpful utility — a timezone converter, color contrast checker, study timer, markdown formatter, or CLI script in Python/JS. Keep it small, documented, and ready for others to try.',
    category: 'Technical',
    xp: 450,
    joinedCount: 3800,
    maxSlots: 4000,
    deadlineIso: '2026-12-28T23:59:00Z',
    durationLabel: '7 Days',
    featuredColor: 'mint',
    iconType: 'code',
    deliverables: [
      'Working repository or live demo link',
      'Brief README explaining how another member can use it',
    ],
  },
  {
    id: 'quest-welcome-5',
    title: 'Welcome 5 new members',
    shortTitle: 'Welcome 5 new members',
    description: 'Help grow our guild!',
    fullBrief:
      'Head over to the Guild Hall Introductions tab, greet 5 newcomers with genuine curiosity about what they are excited to build or learn, and point them to a quest or project that matches their interests.',
    category: 'Social',
    xp: 300,
    joinedCount: 1100,
    durationLabel: 'Ongoing',
    featuredColor: 'orange',
    iconType: 'handshake',
    deliverables: [
      'Reply warmly to 5 newcomer intros in Guild Hall',
      'Share one helpful resource or quest suggestion',
    ],
  },
  {
    id: 'quest-teach-new',
    title: 'Teach something new',
    description: 'Share your knowledge with others.',
    fullBrief:
      'Write a crisp mini-guide, record a 3-minute walkthrough, or host an informal micro-session teaching one concept you love — from CSS Grid tricks and origami geometry to audio mixing or Git workflows.',
    category: 'Knowledge',
    xp: 350,
    joinedCount: 980,
    durationLabel: 'Flexible',
    iconType: 'book',
    deliverables: [
      'Written guide, visual cheat-sheet, or short video link',
      'One practical takeaway exercise for learners',
    ],
  },
  {
    id: 'quest-cross-border',
    title: 'Collaborate across borders',
    description: 'Team up with someone from another country.',
    fullBrief:
      'Pair up with a guild member living in a different country and timezone! Co-create a tiny artifact together — a dual-language zine page, a tiny web widget, a soundscape, or a photo essay comparing your cities.',
    category: 'Community',
    xp: 600,
    joinedCount: 1420,
    maxSlots: 1500,
    deadlineIso: '2026-12-31T23:59:00Z',
    durationLabel: '14 Days',
    iconType: 'globe',
    deliverables: [
      'Co-authored output credited to both members',
      '1 reflection note on collaborating across timezones',
    ],
  },
  {
    id: 'quest-playtest-sprint',
    title: 'Playtest & review 3 projects',
    description: 'Give thoughtful, actionable feedback to guild builders.',
    fullBrief:
      'Visit the Projects board, test 3 active community creations, and leave constructive, encouraging feedback covering what felt delightful and one concrete improvement idea.',
    category: 'Community',
    xp: 280,
    joinedCount: 740,
    maxSlots: 741, // Almost full — great to demonstrate atomic last-slot protection!
    durationLabel: 'Flexible',
    iconType: 'gamepad',
    deliverables: [
      'Feedback comments on 3 different guild projects',
      'Highlight 1 bug or UX polish suggestion',
    ],
  },
];
