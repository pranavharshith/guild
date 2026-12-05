import { GuildProject } from '../types/guild';

export const INITIAL_PROJECTS: GuildProject[] = [
  {
    id: 'proj-meadow',
    title: 'Meadow — 3D Social Garden',
    tagline: 'A cozy browser-based 3D garden where guild members plant ideas together.',
    description:
      'Meadow is an open-source Three.js & WebAudio sanctuary where members from around the world plant virtual trees when they ship quests, leave voice postcards, and hang out in sunlit clearings.',
    domain: 'Web',
    status: 'Open',
    image: './images/project-meadow.jpg',
    memberCount: 24,
    crossBorder: true,
    lookingFor: ['3D Modeler', 'React / Three.js Dev', 'Ambient Sound Designer'],
    tags: ['Three.js', 'WebAudio', 'Social', 'Open Source'],
    teamMembers: [
      { name: 'LunaRaven', role: 'Creative Lead', country: 'Canada', flag: '🇨🇦', avatarId: 'lunaraven' },
      { name: 'SakuraDev', role: 'Shader Artist', country: 'Japan', flag: '🇯🇵', avatarId: 'sakuradev' },
      { name: 'DevArjun', role: 'Frontend Architecture', country: 'India', flag: '🇮🇳', avatarId: 'devarjun' },
    ],
    tasks: [
      { id: 't1', title: 'Build interactive lantern light cycle', status: 'done', assignee: 'SakuraDev' },
      { id: 't2', title: 'Add multiplayer cursor fireflies', status: 'doing', assignee: 'DevArjun' },
      { id: 't3', title: 'Design 6 botanical badge seedlings', status: 'todo', assignee: 'Open' },
    ],
    comments: [
      {
        id: 'c1',
        author: 'LunaRaven',
        avatarId: 'lunaraven',
        countryFlag: '🇨🇦',
        text: 'Just pushed the wooden bridge assets! Looking for someone to tune spatial audio near the waterfall.',
        createdAt: '2h ago',
      },
    ],
  },
  {
    id: 'proj-optix',
    title: 'OptiX — Offline Transfer',
    tagline: 'Zero-internet peer-to-peer file & study packet transfer over local mesh.',
    description:
      'OptiX helps students and makers in low-connectivity regions share code bundles, PDFs, and design kits instantaneously using WebRTC local discovery and QR handshakes.',
    domain: 'Mobile',
    status: 'In Progress',
    image: './images/project-optix.jpg',
    memberCount: 16,
    crossBorder: true,
    lookingFor: ['Mobile UI Designer', 'WebRTC Tester'],
    tags: ['WebRTC', 'Offline-First', 'PWA', 'Accessibility'],
    teamMembers: [
      { name: 'Zenith', role: 'Protocol Architect', country: 'India', flag: '🇮🇳', avatarId: 'zenith' },
      { name: 'Rizwen', role: 'Infra & Packaging', country: 'UAE', flag: '🇦🇪', avatarId: 'rizwen' },
    ],
    tasks: [
      { id: 't4', title: 'QR peer-pairing handshake', status: 'done', assignee: 'Zenith' },
      { id: 't5', title: 'Chunked binary transfer resume', status: 'doing', assignee: 'Rizwen' },
      { id: 't6', title: 'Dark/light high-contrast transfer screen', status: 'todo', assignee: 'Open' },
    ],
    comments: [
      {
        id: 'c2',
        author: 'Zenith',
        avatarId: 'zenith',
        countryFlag: '🇮🇳',
        text: 'Tested 120MB bundle transfer between two Android phones in 11 seconds! Next up: iOS Safari fallback.',
        createdAt: '5h ago',
      },
    ],
  },
  {
    id: 'proj-interconnect',
    title: 'Interconnect Hub',
    tagline: 'A collaborative cosmic co-op game where players link stations across timezones.',
    description:
      'Built during the Guild Global Jam, Interconnect Hub pairs two players from opposite sides of the planet to launch supply rockets and solve asynchronous orbital puzzles.',
    domain: 'Game',
    status: 'Open',
    image: './images/project-interconnect.jpg',
    memberCount: 32,
    crossBorder: true,
    lookingFor: ['Gameplay Programmer', 'Pixel / Vector Illustrator', 'Narrative Writer'],
    tags: ['Godot', 'Co-op', 'Multiplayer', 'Storytelling'],
    teamMembers: [
      { name: 'Meera', role: 'Systems & Telemetry', country: 'India', flag: '🇮🇳', avatarId: 'meera' },
      { name: 'MateoSol', role: 'Game Feel & Physics', country: 'Brazil', flag: '🇧🇷', avatarId: 'mateosol' },
    ],
    tasks: [
      { id: 't7', title: 'Orbital trajectory preview arc', status: 'done', assignee: 'MateoSol' },
      { id: 't8', title: 'Cross-timezone relay mission logs', status: 'doing', assignee: 'Meera' },
      { id: 't9', title: 'Compose upbeat launchpad synth loop', status: 'todo', assignee: 'Open' },
    ],
    comments: [
      {
        id: 'c3',
        author: 'MateoSol',
        avatarId: 'mateosol',
        countryFlag: '🇧🇷',
        text: 'Playtest build v0.4 is live! Jump in if you want to help balance Mission 3.',
        createdAt: '1d ago',
      },
    ],
  },
  {
    id: 'proj-creature',
    title: 'Creature Fusion AI',
    tagline: 'Sketch two friendly creatures and watch community lore bring their fusion to life.',
    description:
      'A playful creative playground combining hand-drawn SVG parts, procedural trait cards, and collaborative worldbuilding stories written by guild members.',
    domain: 'Game',
    status: 'In Progress',
    image: './images/project-creature.jpg',
    memberCount: 20,
    crossBorder: false,
    lookingFor: ['Illustrator', 'Prompt & Lore Writer'],
    tags: ['Creative AI', 'Canvas', 'Worldbuilding'],
    teamMembers: [
      { name: 'SakuraDev', role: 'Art Direction', country: 'Japan', flag: '🇯🇵', avatarId: 'sakuradev' },
      { name: 'Kai', role: 'Backend Pipeline', country: 'UK', flag: '🇬🇧', avatarId: 'kai' },
    ],
    tasks: [
      { id: 't10', title: 'Modular creature trait SVG combiner', status: 'done', assignee: 'SakuraDev' },
      { id: 't11', title: 'Shareable trading card export', status: 'doing', assignee: 'Kai' },
    ],
    comments: [],
  },
  {
    id: 'proj-atlas',
    title: 'Guild World Clock Atlas',
    tagline: 'Visual overlap planner for international teams across 120+ countries.',
    description:
      'Completed by a 5-country guild squad! Shows golden overlap windows, local greetings, and cultural holidays so cross-border teams never miss a beat.',
    domain: 'Web',
    status: 'Completed',
    image: './images/project-meadow.jpg',
    memberCount: 11,
    crossBorder: true,
    lookingFor: [],
    tags: ['TypeScript', 'Timezones', 'Community Tool'],
    teamMembers: [
      { name: 'DevArjun', role: 'Core Maintainer', country: 'India', flag: '🇮🇳', avatarId: 'devarjun' },
      { name: 'ElenaV', role: 'UX Research', country: 'Germany', flag: '🇩🇪', avatarId: 'elenav' },
    ],
    tasks: [
      { id: 't12', title: 'Ship v1.0 to Guild Archive', status: 'done', assignee: 'DevArjun' },
      { id: 't13', title: 'Add 40+ timezone presets', status: 'done', assignee: 'ElenaV' },
    ],
    comments: [],
  },
];
