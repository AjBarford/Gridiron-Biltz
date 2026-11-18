import type { Play, PlayCategory, PlayTab } from "./types";

export interface PlayCallLayout {
  cx: number;
  cy: number;
  panX: number;
  panY: number;
  panW: number;
  panH: number;
  tabIds: PlayTab[];
  tabY: number;
  tabW: number;
  tabH: number;
  tabGap: number;
  tabsX0: number;
  ROW_H: number;
  VISIBLE: number;
  listX: number;
  listY: number;
  listW: number;
  listH: number;
  diagX: number;
  diagY: number;
  diagW: number;
  diagH: number;
}

export const PLAY_CATEGORY_ACCENT: Record<PlayCategory, string> = {
  run_inside: "#61d684",
  run_outside: "#91db62",
  short_pass: "#54c8f3",
  medium_pass: "#f3b64e",
  deep_pass: "#fa6d6d",
  screen: "#d68bf0",
  option: "#64dcc3",
};

export function playCategoryAccent(play: Play): string {
  return PLAY_CATEGORY_ACCENT[play.category ?? (play.isRun ? "run_inside" : "short_pass")];
}

export function getPlayCallLayout(
  width: number,
  height: number,
  userOnOffense: boolean,
  down: number,
): PlayCallLayout {
  const cx = width / 2;
  const cy = height / 2;
  const panW = Math.min(620, width - 28);
  const panH = userOnOffense && down === 4 ? 332 : 318;
  const panX = cx - panW / 2;
  const panY = cy - 142;
  const tabY = panY + 36;
  const tabW = Math.min(65, (panW - 24 - 7 * 4) / 8);
  const tabH = 22;
  const tabGap = 4;
  const tabIds: PlayTab[] = [
    "run", "short_pass", "medium_pass", "deep_pass",
    "screen", "option", "favorites", "recent",
  ];
  const tabsTotalW = tabIds.length * tabW + (tabIds.length - 1) * tabGap;
  const tabsX0 = cx - tabsTotalW / 2;
  const ROW_H = 46;
  const VISIBLE = 4;
  const listX = panX + 12;
  const listY = tabY + tabH + 12;
  const listW = Math.min(248, panW * 0.43);
  const listH = VISIBLE * ROW_H;
  const diagX = listX + listW + 12;
  const diagW = panX + panW - 12 - diagX;

  return {
    cx, cy, panX, panY, panW, panH,
    tabIds, tabY, tabW, tabH, tabGap, tabsX0,
    ROW_H, VISIBLE, listX, listY, listW, listH,
    diagX, diagY: listY, diagW, diagH: listH,
  };
}

/** Draw a compact, pixel-friendly play diagram without engine state. */
export function drawPlayDiagram(
  ctx: CanvasRenderingContext2D,
  play: Play,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  if (w <= 0 || h <= 0) return;
  const accent = playCategoryAccent(play);
  const inset = 4;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = "#102a1d";
  ctx.fillRect(x + inset, y + inset, w - inset * 2, h - inset * 2);

  // Alternating turf bands and hash marks keep the preview readable at game scale.
  ctx.fillStyle = "rgba(91,179,100,0.09)";
  for (let i = 0; i < 5; i += 2) {
    ctx.fillRect(x + inset, y + 24 + i * 25, w - inset * 2, 22);
  }
  ctx.strokeStyle = "rgba(226,245,223,0.16)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i += 1) {
    const lineX = x + inset + (w - inset * 2) * i / 5;
    ctx.beginPath();
    ctx.moveTo(lineX, y + 22);
    ctx.lineTo(lineX, y + h - inset);
    ctx.stroke();
  }

  const losY = y + h - 28;
  ctx.strokeStyle = "#e6e8d8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + inset, losY);
  ctx.lineTo(x + w - inset, losY);
  ctx.stroke();

  const midX = x + w / 2;
  const qb = { x: midX, y: losY + 10 };
  const rb = { x: midX - 20, y: losY + 17 };
  const left = { x: x + 18, y: losY };
  const right = { x: x + w - 18, y: losY };
  const slot = { x: midX + 28, y: losY };

  const player = (px: number, py: number, color: string, label?: string) => {
    ctx.fillStyle = "#08100d";
    ctx.fillRect(px - 4, py - 4, 9, 9);
    ctx.fillStyle = color;
    ctx.fillRect(px - 3, py - 3, 7, 7);
    if (label) {
      ctx.fillStyle = "#f2f7e8";
      ctx.font = 'bold 7px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(label, px, py - 7);
    }
  };

  const route = (points: { x: number; y: number }[], color = accent, dashed = false) => {
    if (points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "square";
    ctx.lineJoin = "miter";
    ctx.setLineDash(dashed ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(points[0]!.x, points[0]!.y);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i]!.x, points[i]!.y);
    }
    ctx.stroke();
    const end = points[points.length - 1]!;
    const prior = points[points.length - 2]!;
    const angle = Math.atan2(end.y - prior.y, end.x - prior.x);
    ctx.fillStyle = color;
    ctx.fillRect(end.x - 2, end.y - 2, 5, 5);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - 7 * Math.cos(angle - 0.48), end.y - 7 * Math.sin(angle - 0.48));
    ctx.lineTo(end.x - 7 * Math.cos(angle + 0.48), end.y - 7 * Math.sin(angle + 0.48));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  player(qb.x, qb.y, "#f1f2ea", "QB");
  player(rb.x, rb.y, "#93d67c", "RB");
  player(left.x, left.y, "#58c8f1");
  player(right.x, right.y, "#58c8f1");
  player(slot.x, slot.y, "#efb563");

  const routeUp = (origin: { x: number; y: number }, dx: number, dy: number) => [
    origin,
    { x: origin.x + dx * 0.34, y: origin.y - 10 },
    { x: origin.x + dx, y: origin.y + dy },
  ];

  switch (play.id) {
    case "mesh":
      route([left, { x: left.x + 24, y: losY - 12 }, { x: midX + 12, y: losY - 45 }]);
      route([right, { x: right.x - 24, y: losY - 12 }, { x: midX - 12, y: losY - 32 }], "#72e4c4");
      route([slot, { x: slot.x + 38, y: losY - 20 }, { x: midX + 18, y: losY - 20 }], "#efb563");
      break;
    case "flood":
      route([left, { x: left.x + 20, y: losY - 18 }, { x: left.x + 66, y: losY - 45 }]);
      route([right, { x: right.x - 18, y: losY - 25 }, { x: right.x - 28, y: y + 27 }], "#72e4c4");
      route([slot, { x: slot.x + 34, y: losY - 18 }, { x: slot.x + 66, y: losY - 18 }], "#efb563");
      break;
    case "stick":
      route([left, { x: left.x + 30, y: losY - 18 }, { x: left.x + 30, y: losY - 26 }]);
      route([right, { x: right.x - 28, y: losY - 18 }, { x: right.x - 28, y: losY - 26 }], "#72e4c4");
      route([slot, { x: slot.x + 36, y: losY - 18 }], "#efb563");
      break;
    default:
      if (play.category === "run_inside") {
        route([rb, { x: midX, y: losY - 14 }, { x: midX + 8, y: y + 28 }], "#93d67c");
      } else if (play.category === "run_outside") {
        route([rb, { x: rb.x + 36, y: losY - 6 }, { x: x + w - 14, y: losY - 45 }], "#93d67c");
      } else if (play.category === "short_pass") {
        route(routeUp(left, 40, -26));
        route(routeUp(right, -40, -26), "#72e4c4");
        route(routeUp(slot, 28, -16), "#efb563");
      } else if (play.category === "medium_pass") {
        route([left, { x: left.x + 40, y: losY - 18 }, { x: right.x - 16, y: y + h / 2 }]);
        route([right, { x: right.x - 38, y: losY - 18 }, { x: left.x + 16, y: y + h / 2 + 12 }], "#72e4c4");
        route(routeUp(slot, 20, -40), "#efb563");
      } else if (play.category === "deep_pass") {
        route([left, { x: left.x + 20, y: losY - 30 }, { x: left.x + 45, y: y + 22 }]);
        route([right, { x: right.x - 20, y: losY - 30 }, { x: right.x - 45, y: y + 22 }], "#72e4c4");
        route([slot, { x: slot.x + 10, y: losY - 42 }, { x: slot.x, y: y + 20 }], "#efb563");
      } else if (play.category === "screen") {
        route([qb, { x: rb.x + 8, y: losY + 5 }, { x: rb.x + 22, y: losY + 4 }], "#93d67c", true);
        route([left, { x: left.x + 45, y: losY - 24 }, { x: left.x + 75, y: y + 28 }]);
      } else {
        route([qb, { x: rb.x + 4, y: rb.y + 2 }], "#93d67c");
        route([qb, { x: midX + 18, y: losY - 10 }, { x: x + w - 16, y: losY - 38 }], "#f1f2ea", true);
      }
  }

  ctx.fillStyle = "rgba(3,8,7,0.78)";
  ctx.fillRect(x + 4, y + 4, w - 8, 18);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 4, y + 4, 3, 18);
  ctx.fillStyle = "#f4f4e9";
  ctx.font = 'bold 10px "Courier New",monospace';
  ctx.textAlign = "left";
  ctx.fillText(play.name.toUpperCase(), x + 12, y + 17);
  ctx.restore();
}
