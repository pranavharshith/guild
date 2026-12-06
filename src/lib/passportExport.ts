/**
 * Generates and downloads a crisp PNG Guild Passport card via HTML5 Canvas (zero external deps).
 */
export function downloadGuildPassportPng(passport: {
  username: string;
  country: string;
  flag: string;
  rank: string;
  level: number;
  xp: number;
  questsCompleted: number;
  projectsJoined: number;
  skills: string[];
  joinedDate: string;
}): void {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm cream card background
  ctx.fillStyle = '#FDF6E9';
  ctx.fillRect(0, 0, 960, 540);

  // Outer neo-brutalist shadow & frame
  ctx.fillStyle = '#162447';
  ctx.fillRect(38, 38, 892, 472);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(28, 28, 892, 472);
  ctx.strokeStyle = '#162447';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, 892, 472);

  // Top Cobalt Banner
  ctx.fillStyle = '#185ADB';
  ctx.fillRect(28, 28, 892, 112);

  ctx.fillStyle = '#FFD43B';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('GUILD BASE · VERIFIED PASSPORT', 64, 72);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(passport.username, 64, 116);

  // XP Pill on right
  ctx.fillStyle = '#FFD43B';
  ctx.fillRect(680, 52, 206, 64);
  ctx.strokeStyle = '#162447';
  ctx.lineWidth = 3;
  ctx.strokeRect(680, 52, 206, 64);
  ctx.fillStyle = '#162447';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${passport.xp.toLocaleString()} XP`, 704, 92);

  // Rank & Country
  ctx.fillStyle = '#162447';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${passport.flag} ${passport.country}  ·  ${passport.rank} (Level ${passport.level})`, 64, 198);

  // Stats boxes
  const stats = [
    { label: 'Verified XP', val: passport.xp.toLocaleString(), bg: '#EFF6FF', fg: '#185ADB' },
    { label: 'Quests Shipped', val: String(passport.questsCompleted), bg: '#ECFDF5', fg: '#10B981' },
    { label: 'Active Projects', val: String(passport.projectsJoined), bg: '#FFF7ED', fg: '#FF7A1A' },
  ];
  stats.forEach((s, idx) => {
    const bx = 64 + idx * 280;
    ctx.fillStyle = s.bg;
    ctx.fillRect(bx, 232, 256, 104);
    ctx.strokeStyle = '#DCE4F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, 232, 256, 104);
    ctx.fillStyle = s.fg;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(s.val, bx + 20, 284);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(s.label, bx + 20, 314);
  });

  // Skills line
  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SKILLS & INTERESTS', 64, 382);
  ctx.fillStyle = '#162447';
  ctx.font = 'bold 20px sans-serif';
  const skillsLine = (passport.skills.length > 0 ? passport.skills : ['Global Explorer']).slice(0, 6).join('  •  ');
  ctx.fillText(skillsLine, 64, 416);

  // Footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Member since ${passport.joinedDate}  ·  pranavharshith.github.io/guild`, 64, 468);

  const link = document.createElement('a');
  link.download = `${passport.username.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}-guild-passport.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
