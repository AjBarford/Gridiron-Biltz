/**
 * Franchise Hub — screens, layout, and click targets.
 * GameEngine calls these; the hub no longer lives inline.
 */

export type HubTab = 'home' | 'frontoffice' | 'team' | 'league';

export interface HubRect { id: string; x: number; y: number; w: number; h: number }

export interface HubView {
  teamName: string;
  abbr: string;
  primary: string;
  secondary: string;
  textColor: string;
  season: number;
  weekLabel: string;
  dateLabel: string;
  wins: number;
  losses: number;
  cap: number;
  coins: number;
  oppAbbr?: string;
  oppName?: string;
  oppPrimary?: string;
  oppWins?: number;
  oppLosses?: number;
  standings: { abbr: string; wins: number; losses: number; mine: boolean }[];
  news: string[];
  tab: HubTab;
  hovered?: string | null;
}

const ACTIONS = [
  { id: 'play', label: 'PLAY GAME', color: '#d4a017' },
  { id: 'sim', label: 'SIM WEEK', color: '#2c5282' },
  { id: 'practice', label: 'PRACTICE', color: '#276749' },
];

const SHORTS = [
  { id: 'trades', label: 'TRADE' },
  { id: 'depthchart', label: 'DEPTH' },
  { id: 'roster', label: 'ROSTER' },
  { id: 'stats', label: 'STATS' },
  { id: 'schedule', label: 'SCHEDULE' },
  { id: 'injuries', label: 'INJURIES' },
];

const TAB_ACTIONS: Record<Exclude<HubTab, 'home'>, { id: string; label: string }[]> = {
  frontoffice: [
    { id: 'trades', label: 'TRADE CENTER' },
    { id: 'freeagency', label: 'FREE AGENCY' },
    { id: 'draft', label: 'DRAFT BOARD' },
    { id: 'reset', label: 'SAVE SLOTS' },
  ],
  team: [
    { id: 'roster', label: 'ROSTER' },
    { id: 'depthchart', label: 'DEPTH CHART' },
    { id: 'injured_list', label: 'INJURIES' },
    { id: 'practice', label: 'PRACTICE' },
  ],
  league: [
    { id: 'standings', label: 'STANDINGS' },
    { id: 'schedule', label: 'SCHEDULE' },
    { id: 'stats', label: 'LEAGUE LEADERS' },
    { id: 'results', label: 'NEWS FEED' },
  ],
};

export function hubRects(W: number, _H: number, tab: HubTab = 'home'): HubRect[] {
  const rects: HubRect[] = [];
  const tabs = ['tab_home', 'tab_front', 'tab_team', 'tab_league'];
  tabs.forEach((id, i) => rects.push({ id, x: 16 + i * 158, y: 56, w: 150, h: 36 }));
  if (tab === 'home') {
    ACTIONS.forEach((a, i) => rects.push({ id: a.id, x: 28 + i * 158, y: 324, w: 144, h: 50 }));
    SHORTS.forEach((s, i) => rects.push({
      id: s.id,
      x: 544 + (i % 3) * 128,
      y: 258 + Math.floor(i / 3) * 44,
      w: 120,
      h: 40,
    }));
  } else {
    TAB_ACTIONS[tab].forEach((item, i) => rects.push({
      id: item.id,
      x: 32 + (i % 2) * 440,
      y: 170 + Math.floor(i / 2) * 70,
      w: 400,
      h: 56,
    }));
  }
  return rects;
}

/** Draw the hub. */
export function drawFranchiseHub(ctx: CanvasRenderingContext2D, W: number, H: number, v: HubView) {
  ctx.fillStyle = '#080e16';
  ctx.fillRect(0, 0, W, H);
  // Low-contrast pixel grid keeps the hub visually connected to the field.
  ctx.fillStyle = '#0b1420';
  for (let x = 0; x < W; x += 24) ctx.fillRect(x, 52, 1, H - 52);
  for (let y = 60; y < H; y += 24) ctx.fillRect(0, y, W, 1);

  ctx.fillStyle = '#111a28';
  ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = v.primary;
  ctx.fillRect(0, 0, 6, 52);
  ctx.fillStyle = v.secondary;
  ctx.fillRect(0, 50, W, 3);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px "Courier New",monospace';
  ctx.textAlign = 'left';
  ctx.fillText(v.teamName.toUpperCase(), 16, 24);
  ctx.fillStyle = v.secondary;
  ctx.font = 'bold 10px "Courier New",monospace';
  ctx.fillText('FRANCHISE HUB', 16, 40);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '11px "Courier New",monospace';
  ctx.fillText(`${v.season}  ·  ${v.weekLabel}`, 240, 22);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px "Courier New",monospace';
  ctx.fillText(`${v.wins}-${v.losses}`, 240, 40);
  ctx.fillStyle = '#7af68a';
  ctx.font = '11px "Courier New",monospace';
  ctx.fillText(`CAP $${v.cap}M`, 420, 30);
  ctx.fillStyle = v.secondary;
  ctx.fillText(`COINS ${v.coins.toLocaleString()}`, 560, 30);

  ctx.fillStyle = '#7c2834';
  ctx.fillRect(W - 90, 12, 76, 28);
  ctx.strokeStyle = '#ed6670';
  ctx.strokeRect(W - 89.5, 12.5, 75, 27);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px "Courier New",monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', W - 52, 30);

  const tabs = ['HOME', 'FRONT OFFICE', 'TEAM', 'LEAGUE'];
  const tabIds: HubTab[] = ['home', 'frontoffice', 'team', 'league'];
  tabs.forEach((t, i) => {
    const tx = 16 + i * 158;
    const active = v.tab === tabIds[i];
    if (active) { ctx.fillStyle = v.primary; ctx.fillRect(tx, 88, 150, 3); }
    ctx.fillStyle = active ? '#fff' : '#8a96a8';
    ctx.font = active ? 'bold 12px "Courier New",monospace' : '11px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(t, tx + 75, 80);
  });

  if (v.tab !== 'home') {
    drawTabPanel(ctx, v);
  } else {
    drawHome(ctx, v);
  }

  // News
  ctx.fillStyle = '#101820';
  ctx.fillRect(16, H - 78, W - 32, 64);
  ctx.strokeStyle = v.secondary;
  ctx.strokeRect(16.5, H - 77.5, W - 33, 63);
  ctx.fillStyle = v.secondary;
  ctx.font = 'bold 10px "Courier New",monospace';
  ctx.textAlign = 'left';
  ctx.fillText('NEWS', 26, H - 60);
  ctx.fillStyle = '#c8d0dc';
  ctx.font = '10px "Courier New",monospace';
  (v.news.length ? v.news : ['No news yet.']).slice(0, 3).forEach((n, i) => {
    ctx.fillText(n.slice(0, 110), 26, H - 44 + i * 14);
  });
}

function drawHome(ctx: CanvasRenderingContext2D, v: HubView) {
  ctx.fillStyle = '#141c28';
  ctx.fillRect(16, 104, 500, 210);
  ctx.strokeStyle = v.primary;
  ctx.lineWidth = 2;
  ctx.strokeRect(16.5, 104.5, 499, 209);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Courier New",monospace';
  ctx.textAlign = 'center';
  ctx.fillText(v.weekLabel.toUpperCase(), 266, 132);
  ctx.fillStyle = '#8a96a8';
  ctx.font = '11px "Courier New",monospace';
  ctx.fillText(v.dateLabel, 266, 150);

  ctx.fillStyle = '#090f18';
  ctx.fillRect(76, 160, 68, 68);
  ctx.fillStyle = v.primary;
  ctx.fillRect(80, 164, 60, 60);
  ctx.fillStyle = v.secondary;
  ctx.fillRect(80, 164, 60, 4);
  ctx.fillStyle = v.textColor;
  ctx.font = 'bold 14px "Courier New",monospace';
  ctx.fillText(v.abbr, 110, 200);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px "Courier New",monospace';
  ctx.fillText(v.teamName.toUpperCase().slice(0, 14), 110, 248);

  ctx.fillStyle = v.secondary;
  ctx.font = 'bold 22px "Courier New",monospace';
  ctx.fillText('VS', 266, 200);

  if (v.oppAbbr) {
    ctx.fillStyle = '#090f18';
    ctx.fillRect(388, 160, 68, 68);
    ctx.fillStyle = v.oppPrimary ?? '#334';
    ctx.fillRect(392, 164, 60, 60);
    ctx.fillStyle = v.secondary;
    ctx.fillRect(392, 164, 60, 4);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.fillText(v.oppAbbr, 422, 200);
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText((v.oppName ?? '').toUpperCase().slice(0, 14), 422, 248);
  } else {
    ctx.fillStyle = '#4a5568';
    ctx.font = '14px "Courier New",monospace';
    ctx.fillText('BYE', 422, 200);
  }

  ACTIONS.forEach((a, i) => {
    const ax = 28 + i * 158;
    const hov = v.hovered === a.id;
    const buttonY = 324 + (hov ? -3 : 0);
    ctx.fillStyle = '#070b11';
    ctx.fillRect(ax + 3, buttonY + 3, 144, 50);
    ctx.fillStyle = hov ? v.secondary : a.color;
    ctx.fillRect(ax, buttonY, 144, 50);
    ctx.strokeStyle = '#d9e2f0';
    ctx.lineWidth = hov ? 2 : 1;
    ctx.strokeRect(ax + 0.5, buttonY + 0.5, 143, 49);
    ctx.fillStyle = '#101827';
    ctx.fillRect(ax + 4, buttonY + 4, 4, 42);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(a.id === 'sim' && !v.oppAbbr ? 'ADVANCE WEEK' : a.label, ax + 76, 353 + (hov ? -3 : 0));
  });

  ctx.fillStyle = '#141c28';
  ctx.fillRect(530, 104, 414, 268);
  ctx.strokeStyle = '#2a3a50';
  ctx.strokeRect(530.5, 104.5, 413, 267);
  ctx.fillStyle = v.secondary;
  ctx.font = 'bold 12px "Courier New",monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DIVISION STANDINGS', 544, 126);
  v.standings.slice(0, 4).forEach((st, i) => {
    const y = 148 + i * 22;
    ctx.fillStyle = st.mine ? v.primary : '#c8d0dc';
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText(`${i + 1}  ${st.abbr}`, 548, y);
    ctx.fillStyle = '#8a96a8';
    ctx.fillText(`${st.wins}-${st.losses}`, 700, y);
  });
  ctx.fillStyle = v.secondary;
  ctx.font = 'bold 12px "Courier New",monospace';
  ctx.fillText('QUICK SHORTCUTS', 544, 248);
  SHORTS.forEach((s, i) => {
    const sx = 544 + (i % 3) * 128;
    const sy = 258 + Math.floor(i / 3) * 44;
    const hov = v.hovered === s.id;
    ctx.fillStyle = hov ? v.primary : '#1a2434';
    ctx.fillRect(sx, sy, 120, 40);
    ctx.strokeStyle = hov ? '#fff' : '#3a4a60';
    ctx.strokeRect(sx + 0.5, sy + 0.5, 119, 39);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, sx + 60, sy + 24);
  });
}

function drawTabPanel(ctx: CanvasRenderingContext2D, v: HubView) {
  if (v.tab === 'home') return;
  ctx.fillStyle = '#141c28';
  ctx.fillRect(16, 104, 928, 268);
  ctx.strokeStyle = v.primary;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16.5, 104.5, 927, 267);
  ctx.fillStyle = v.secondary;
  ctx.font = 'bold 16px "Courier New",monospace';
  ctx.textAlign = 'left';
  const title = v.tab === 'frontoffice' ? 'FRONT OFFICE' : v.tab === 'team' ? 'TEAM' : 'LEAGUE';
  ctx.fillText(title, 32, 132);
  const items = TAB_ACTIONS[v.tab];
  items.forEach(({ id, label }, i) => {
    const lx = 32 + (i % 2) * 440;
    const ly = 170 + Math.floor(i / 2) * 70;
    const hovered = v.hovered === id;
    ctx.fillStyle = hovered ? v.primary : '#1e2a3a';
    ctx.fillRect(lx, ly, 400, 56);
    ctx.strokeStyle = hovered ? v.secondary : '#3a4a60';
    ctx.strokeRect(lx + 0.5, ly + 0.5, 399, 55);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, lx + 16, ly + 34);
  });
}
