import type { NFLTeam } from './types';

type ScorebugTeam = Pick<NFLTeam, 'abbr' | 'primary' | 'secondary' | 'textColor'>;

const MARK_CACHE_LIMIT = 64;
const markImages = new Map<string, HTMLImageElement>();

function safeSvgColor(value: string, fallback: string): string {
  if (/^#[\da-f]{3,8}$/i.test(value)) return value;
  if (/^hsl\(\s*[\d.]+\s*,\s*[\d.]+%\s*,\s*[\d.]+%\s*\)$/i.test(value)) return value;
  return fallback;
}

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  })[character] ?? character);
}

function makeTeamMark(team: ScorebugTeam): HTMLImageElement {
  const abbr = escapeXml(team.abbr.slice(0, 3).toUpperCase());
  const primary = safeSvgColor(team.primary, '#14203a');
  const secondary = safeSvgColor(team.secondary, '#e6c64a');
  const textColor = safeSvgColor(team.textColor, '#ffffff');

  // Upgraded 2D retro-pixel shield with layered dual borders and stadium crest depth
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32" shape-rendering="crispEdges">
    <path d="M2 2h28v15L16 30 2 17z" fill="#020408"/>
    <path d="M3 3h26v14L16 28 3 17z" fill="${secondary}" stroke="${textColor}" stroke-width="1"/>
    <path d="M5 5h22v12L16 25 5 17z" fill="${primary}"/>
    <path d="M5 5h22v3H5z" fill="rgba(255,255,255,0.18)"/>
    <path d="M16 6v17" stroke="${secondary}" stroke-width="2" stroke-dasharray="2 1"/>
    <rect x="7" y="11" width="18" height="8" fill="rgba(0,0,0,0.45)"/>
    <text x="16" y="17" text-anchor="middle" fill="${textColor}" font-family="monospace" font-size="7" font-weight="900" letter-spacing="0.5">${abbr}</text>
  </svg>`;

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return image;
}

/** Draws a cached, team-colored SVG shield at pixel-art HUD scale. */
export function drawScorebugMark(
  ctx: CanvasRenderingContext2D,
  team: ScorebugTeam,
  x: number,
  y: number,
  size: number,
): void {
  const key = `${team.abbr}|${team.primary}|${team.secondary}|${team.textColor}`;
  let image = markImages.get(key);

  if (!image) {
    image = makeTeamMark(team);
    markImages.set(key, image);
    if (markImages.size > MARK_CACHE_LIMIT) {
      const oldest = markImages.keys().next().value;
      if (oldest !== undefined) markImages.delete(oldest);
    }
  }

  if (image.complete && image.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, x, y, size, size);
    ctx.restore();
    return;
  }

  // Polished retro fallback while SVG asset loads asynchronously
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#020408';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = safeSvgColor(team.secondary, '#e6c64a');
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
  ctx.fillStyle = safeSvgColor(team.primary, '#14203a');
  ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
  ctx.fillStyle = safeSvgColor(team.textColor, '#ffffff');
  ctx.font = `bold ${Math.max(7, Math.floor(size * 0.28))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(team.abbr.slice(0, 3).toUpperCase(), x + size / 2, y + size / 2);
  ctx.restore();
}