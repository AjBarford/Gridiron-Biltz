/**
 * Depth Chart — canvas drawer used by GameEngine.
 * Cards per position, tabs: Offense / Defense / Special Teams.
 */

export type DepthSide = 'offense' | 'defense' | 'special';

export interface DepthPlayer {
  num: number;
  name: string;
  ovr?: number;
}

export interface DepthSlot {
  label: string;
  starter?: DepthPlayer;
  backups: DepthPlayer[];
}

export interface DepthChartView {
  side: DepthSide;
  primary: string;
  slots: DepthSlot[];
}

const SIDES: DepthSide[] = ['offense', 'defense', 'special'];
const SIDE_LABEL: Record<DepthSide, string> = {
  offense: 'OFFENSE', defense: 'DEFENSE', special: 'SPECIAL TEAMS',
};

export function drawDepthChart(
  ctx: CanvasRenderingContext2D,
  W: number, H: number,
  v: DepthChartView,
) {
  const grad = ctx.createRadialGradient(W / 2, 0, 40, W / 2, H / 2, W);
  grad.addColorStop(0, '#14301c');
  grad.addColorStop(1, '#0a1018');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Tabs
  const tabs = SIDES;
  const tabW = 130, tabH = 28, gap = 6;
  const total = tabs.length * tabW + (tabs.length - 1) * gap;
  const x0 = (W - total) / 2;
  tabs.forEach((s, i) => {
    const tx = x0 + i * (tabW + gap);
    const active = s === v.side;
    ctx.fillStyle = active ? '#fff' : 'transparent';
    ctx.beginPath(); ctx.roundRect(tx, 18, tabW, tabH, 14); ctx.fill();
    ctx.fillStyle = active ? '#111' : '#8a96a8';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(SIDE_LABEL[s], tx + tabW / 2, 37);
  });

  // Cards
  const cols = Math.min(5, Math.max(1, v.slots.length));
  const cardW = 140, cardH = 150, cGap = 16;
  const gridW = cols * cardW + (cols - 1) * cGap;
  const gx = (W - gridW) / 2;
  v.slots.forEach((slot, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = gx + col * (cardW + cGap);
    const y = 70 + row * (cardH + 36);
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 10px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(slot.label, x + cardW / 2, y);

    ctx.fillStyle = '#1c2838';
    ctx.beginPath(); ctx.roundRect(x, y + 8, cardW, cardH, 8); ctx.fill();
    ctx.strokeStyle = slot.starter ? '#d4af37' : '#2a3a50';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 9, cardW - 2, cardH - 2);

    if (!slot.starter) {
      ctx.fillStyle = '#556';
      ctx.font = '11px "Courier New",monospace';
      ctx.fillText('Empty', x + cardW / 2, y + 80);
      return;
    }
    const ovr = slot.starter.ovr ?? 70;
    ctx.fillStyle = ovr >= 85 ? '#2ecc71' : ovr >= 75 ? '#f1c40f' : '#e67e22';
    ctx.beginPath(); ctx.arc(x + cardW - 20, y + 26, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#062';
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.fillText(String(ovr), x + cardW - 20, y + 30);

    ctx.fillStyle = '#243044';
    ctx.fillRect(x + 8, y + 22, cardW - 16, 60);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(slot.starter.name.slice(0, 14), x + 10, y + 100);
    slot.backups.slice(0, 2).forEach((b, bi) => {
      ctx.fillStyle = '#8a96a8';
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText(b.name.slice(0, 12), x + 10, y + 118 + bi * 14);
      ctx.textAlign = 'right';
      ctx.fillText(String(b.ovr ?? ''), x + cardW - 10, y + 118 + bi * 14);
      ctx.textAlign = 'left';
    });
  });
}
