import {DispatchMessage, LiveDispatch} from '../types/playground';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Generates a crisp 1080x1920 9:16 Vintage Telegram Share Card PNG client-side
 * (100% offline HTML5 Canvas, zero server or API cost).
 */
export async function downloadTelegramCard(
  dispatch: LiveDispatch,
  message: DispatchMessage
): Promise<void> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Ensure web fonts are loaded when available
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  // Aged archival cream paper background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f8f4ea');
  bg.addColorStop(0.5, '#f2ecde');
  bg.addColorStop(1, '#e8dfd0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle paper fiber lines
  ctx.strokeStyle = 'rgba(20, 20, 19, 0.03)';
  ctx.lineWidth = 1;
  for (let y = 160; y < H; y += 36) {
    ctx.beginPath();
    ctx.moveTo(72, y);
    ctx.lineTo(W - 72, y);
    ctx.stroke();
  }

  // Double archival border
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 5;
  ctx.strokeRect(56, 56, W - 112, H - 112);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, 72, W - 144, H - 144);

  // Top gold accent ribbon
  ctx.fillStyle = '#daaf4c';
  ctx.fillRect(108, 128, 12, 76);

  // Header metadata
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText(dispatch.channelLabel.toUpperCase(), 142, 160);

  ctx.fillStyle = '#57534e';
  ctx.font = '500 26px "IBM Plex Mono", monospace';
  ctx.fillText(`ARCHIVE DISPATCH  •  ${dispatch.displayDate.toUpperCase()}`, 142, 198);

  // Divider
  ctx.strokeStyle = '#cfc7b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(108, 250);
  ctx.lineTo(W - 108, 250);
  ctx.stroke();

  // Dispatch title
  ctx.fillStyle = '#141413';
  ctx.font = '600 54px "Fraunces", Georgia, serif';
  const titleLines = wrapCanvasText(ctx, dispatch.title, W - 216);
  let y = 330;
  for (const line of titleLines.slice(0, 3)) {
    ctx.fillText(line, 108, y);
    y += 66;
  }

  // Sender & Timestamp pill box
  y += 28;
  ctx.fillStyle = '#141413';
  ctx.fillRect(108, y, W - 216, 118);
  ctx.fillStyle = '#daaf4c';
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillText(`TIME  ${message.timestamp}`, 144, y + 48);
  ctx.fillStyle = '#faf9f7';
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${message.sender}  —  ${message.role}`.slice(0, 48), 144, y + 92);

  // Quote body
  y += 210;
  ctx.fillStyle = '#141413';
  ctx.font = '500 52px "Fraunces", Georgia, serif';
  const quoteLines = wrapCanvasText(ctx, `“${message.text}”`, W - 216);
  const maxQuoteLines = 9;
  for (const line of quoteLines.slice(0, maxQuoteLines)) {
    ctx.fillText(line, 108, y);
    y += 72;
  }

  // Hidden Context callout box near bottom
  const boxY = Math.max(y + 56, 1340);
  ctx.fillStyle = 'rgba(30, 58, 138, 0.08)';
  ctx.fillRect(108, boxY, W - 216, 260);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(108, boxY, 8, 260);

  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.fillText('HIDDEN CONTEXT', 148, boxY + 54);

  ctx.fillStyle = '#292524';
  ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
  const ctxLines = wrapCanvasText(ctx, message.hiddenContext, W - 300);
  let cy = boxY + 108;
  for (const line of ctxLines.slice(0, 4)) {
    ctx.fillText(line, 148, cy);
    cy += 44;
  }

  // Footer watermark + source
  ctx.strokeStyle = '#cfc7b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(108, H - 182);
  ctx.lineTo(W - 108, H - 182);
  ctx.stroke();

  ctx.fillStyle = '#141413';
  ctx.font = '600 34px "Fraunces", Georgia, serif';
  ctx.fillText('DateGlimpse', 108, H - 122);

  ctx.fillStyle = '#57534e';
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillText(`dateglimpse.com/dispatches/${dispatch.slug}`, 340, H - 124);

  const link = document.createElement('a');
  link.download = `dateglimpse-${dispatch.slug}-${message.id}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}
