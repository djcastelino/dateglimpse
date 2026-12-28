import {MoonPhaseInfo} from './capsuleMath';

export interface CapsuleCardPayload {
  isoDate: string;
  longDate: string;
  dayOfWeek: string;
  eraLabel: string;
  moon: MoonPhaseInfo;
  daysElapsed: number;
  topEvent?: string | null;
  topEventYear?: number | null;
  weatherLine?: string | null;
  cityLabel?: string | null;
  notableBook?: string | null;
  notableBookAuthor?: string | null;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawMoon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  phaseRatio: number
) {
  ctx.save();
  // Dark lunar disc
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#1f232c';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#daaf4c';
  ctx.stroke();

  // Lit side clip
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.clip();

  const cosP = Math.cos(phaseRatio * 2 * Math.PI);
  const isWaxing = phaseRatio <= 0.5;
  ctx.fillStyle = '#f5e8c2';

  // Draw illuminated half hemisphere
  ctx.beginPath();
  if (isWaxing) {
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
  } else {
    ctx.arc(cx, cy, r, Math.PI / 2, -Math.PI / 2, false);
  }
  ctx.closePath();
  ctx.fill();

  // Terminator ellipse overlay
  const rx = Math.abs(cosP) * r;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, r, 0, 0, Math.PI * 2);
  const crescent = (isWaxing && phaseRatio < 0.25) || (!isWaxing && phaseRatio > 0.75);
  ctx.fillStyle = crescent ? '#1f232c' : '#f5e8c2';
  ctx.fill();

  ctx.restore();
}

/**
 * Generates a 1080x1350 (4:5 magazine-style) Time Capsule PNG card client-side
 * using HTML5 Canvas — zero server or API cost.
 */
export async function renderCapsuleCardBlob(payload: CapsuleCardPayload): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback fonts are fine
    }
  }

  // Warm archival parchment background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f8f4ea');
  bg.addColorStop(0.55, '#f2ece0');
  bg.addColorStop(1, '#e7dfd0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal paper fibers
  ctx.strokeStyle = 'rgba(20, 20, 19, 0.03)';
  ctx.lineWidth = 1;
  for (let y = 100; y < H; y += 34) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(W - 64, y);
    ctx.stroke();
  }

  // Double archival border
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, W - 124, H - 124);

  // Header ribbon
  ctx.fillStyle = '#daaf4c';
  ctx.fillRect(96, 102, 10, 62);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText('DATE TIME CAPSULE', 124, 128);
  ctx.fillStyle = '#57534e';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText(payload.eraLabel.toUpperCase(), 124, 158);

  // Main Date Headline
  ctx.fillStyle = '#141413';
  ctx.font = '600 66px "Fraunces", Georgia, serif';
  ctx.fillText(payload.longDate, 96, 252);

  ctx.fillStyle = '#8e6134';
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${payload.dayOfWeek}  •  ${payload.daysElapsed.toLocaleString()} days ago`,
    96,
    300
  );

  // Moon Phase Banner
  const moonBoxY = 342;
  ctx.fillStyle = '#141413';
  ctx.fillRect(96, moonBoxY, W - 192, 168);
  drawMoon(ctx, 186, moonBoxY + 84, 52, payload.moon.phaseRatio);

  ctx.fillStyle = '#daaf4c';
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillText('LUNAR PHASE ON THIS DATE', 274, moonBoxY + 62);
  ctx.fillStyle = '#faf9f7';
  ctx.font = '600 40px "Fraunces", Georgia, serif';
  ctx.fillText(payload.moon.phaseName, 274, moonBoxY + 112);
  ctx.fillStyle = '#d6d3cd';
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.fillText(`${payload.moon.illuminationPct}% illuminated`, 274, moonBoxY + 144);

  let y = moonBoxY + 228;

  // Top Historic Event
  if (payload.topEvent) {
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '600 20px "IBM Plex Mono", monospace';
    ctx.fillText(
      payload.topEventYear ? `HISTORIC HEADLINE  •  ${payload.topEventYear}` : 'HISTORIC HEADLINE',
      96,
      y
    );
    y += 40;
    ctx.fillStyle = '#141413';
    ctx.font = '500 32px "Fraunces", Georgia, serif';
    const eventLines = wrapText(ctx, payload.topEvent, W - 192).slice(0, 4);
    for (const line of eventLines) {
      ctx.fillText(line, 96, y);
      y += 44;
    }
    y += 28;
  }

  // Divider
  ctx.strokeStyle = '#d4ccb9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, y);
  ctx.lineTo(W - 96, y);
  ctx.stroke();
  y += 48;

  // Two-column compact section: Weather + Book
  const hasWeather = Boolean(payload.weatherLine && payload.cityLabel);
  if (hasWeather) {
    ctx.fillStyle = '#0f766e';
    ctx.font = '600 19px "IBM Plex Mono", monospace';
    ctx.fillText(`WEATHER  •  ${payload.cityLabel!.toUpperCase()}`.slice(0, 38), 96, y);
    y += 38;
    ctx.fillStyle = '#141413';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(payload.weatherLine!, 96, y);
    y += 62;
  }

  if (payload.notableBook) {
    ctx.fillStyle = '#9a3412';
    ctx.font = '600 19px "IBM Plex Mono", monospace';
    ctx.fillText('NOTABLE BOOK PUBLISHED THAT YEAR', 96, y);
    y += 38;
    ctx.fillStyle = '#141413';
    ctx.font = '500 30px "Fraunces", Georgia, serif';
    const bText = payload.notableBookAuthor
      ? `${payload.notableBook} — ${payload.notableBookAuthor}`
      : payload.notableBook;
    for (const line of wrapText(ctx, bText, W - 192).slice(0, 3)) {
      ctx.fillText(line, 96, y);
      y += 40;
    }
  }

  // Footer
  ctx.strokeStyle = '#cfc7b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, H - 140);
  ctx.lineTo(W - 96, H - 140);
  ctx.stroke();

  ctx.fillStyle = '#141413';
  ctx.font = '600 24px "Fraunces", Georgia, serif';
  ctx.fillText('DateGlimpse', 96, H - 90);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  const urlText = `dateglimpse.com/capsule/${payload.isoDate}`;
  const tw = ctx.measureText(urlText).width;
  ctx.fillText(urlText, W - 96 - tw, H - 90);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function downloadCapsuleCardPng(payload: CapsuleCardPayload): Promise<boolean> {
  const blob = await renderCapsuleCardBlob(payload);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dateglimpse-capsule-${payload.isoDate}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
