import type { GreetingCardData, PhotoItem } from '../types';

export const GREETING_CARD_ID = 'special-greeting-card';

export const DEFAULT_GREETING_CARD: GreetingCardData = {
  title: '圣诞快乐',
  message: '愿极光下的每一片雪花，\n都替我捎去温柔的祝福。\n愿你平安喜乐，岁岁常安，\n在新的一年里闪闪发光。',
  signature: '— 祝你冬日安好',
};

/**
 * Generates cohesive glacial ice-blue, silver, and winter-night Polaroid illustrations locally via Canvas
 * so the tree looks curated and harmonious with the pale blue crystal theme on first load.
 */
function renderCardArtwork(
  variant: 'starlight' | 'frostpine' | 'celestial' | 'snowglobe' | 'crystal' | 'aurora'
): string {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createRadialGradient(size * 0.5, size * 0.42, 16, size * 0.5, size * 0.5, size * 0.74);
  if (variant === 'frostpine') {
    bg.addColorStop(0, '#2a628f');
    bg.addColorStop(0.55, '#0e2844');
    bg.addColorStop(1, '#050b16');
  } else if (variant === 'celestial') {
    bg.addColorStop(0, '#3a6f9e');
    bg.addColorStop(0.55, '#132740');
    bg.addColorStop(1, '#060c18');
  } else if (variant === 'aurora') {
    bg.addColorStop(0, '#2d7a9e');
    bg.addColorStop(0.5, '#0d263d');
    bg.addColorStop(1, '#040914');
  } else if (variant === 'crystal') {
    bg.addColorStop(0, '#4682b4');
    bg.addColorStop(0.48, '#162d49');
    bg.addColorStop(1, '#050b16');
  } else if (variant === 'snowglobe') {
    bg.addColorStop(0, '#356a96');
    bg.addColorStop(0.55, '#10243b');
    bg.addColorStop(1, '#040914');
  } else {
    bg.addColorStop(0, '#315d8a');
    bg.addColorStop(0.52, '#0d1d33');
    bg.addColorStop(1, '#030712');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(186, 228, 255, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  let seed = variant.charCodeAt(0) * 137 + variant.charCodeAt(1) * 31;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 48; i++) {
    const x = 36 + rand() * (size - 72);
    const y = 36 + rand() * (size - 72);
    const r = 2 + rand() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const isWhite = rand() > 0.4;
    g.addColorStop(0, isWhite ? 'rgba(232, 247, 255, 0.38)' : 'rgba(124, 200, 255, 0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(size / 2, size / 2);

  if (variant === 'starlight') {
    const glow = ctx.createRadialGradient(0, -10, 4, 0, -10, 170);
    glow.addColorStop(0, 'rgba(240, 250, 255, 0.8)');
    glow.addColorStop(0.35, 'rgba(130, 205, 255, 0.32)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -10, 170, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#dff4ff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8 - Math.PI / 2;
      const rad = i % 4 === 0 ? 132 : i % 2 === 0 ? 78 : 24;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad - 10;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(182, 228, 255, 0.25)';
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'frostpine') {
    for (let i = 0; i < 4; i++) {
      const y = -108 + i * 54;
      const w = 52 + i * 38;
      ctx.beginPath();
      ctx.moveTo(0, y - 48);
      ctx.lineTo(w, y + 36);
      ctx.lineTo(-w, y + 36);
      ctx.closePath();
      ctx.fillStyle = `rgba(148, 212, 255, ${0.14 + i * 0.08})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 244, 255, 0.78)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -166, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'celestial') {
    for (let r = 0; r < 6; r++) {
      ctx.strokeStyle = `rgba(196, 232, 255, ${0.24 + r * 0.1})`;
      ctx.lineWidth = 2 + (r % 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 56 + r * 24, 18 + r * 14, -0.35 + r * 0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'snowglobe') {
    ctx.strokeStyle = 'rgba(216, 242, 255, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -14, 126, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(240, 250, 255, 0.9)';
    for (let i = 0; i < 30; i++) {
      const sx = (rand() - 0.5) * 190;
      const sy = -14 + (rand() - 0.5) * 190;
      if (Math.hypot(sx, sy + 14) < 112) {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5 + rand() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(156, 214, 255, 0.28)';
    ctx.strokeStyle = '#cdeaff';
    ctx.fillRect(-74, 114, 148, 26);
    ctx.strokeRect(-74, 114, 148, 26);
  } else if (variant === 'crystal') {
    // Delicate 6-fold snowflake crystal
    ctx.strokeStyle = '#e6f6ff';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -135);
      ctx.moveTo(0, -56);
      ctx.lineTo(-26, -82);
      ctx.moveTo(0, -56);
      ctx.lineTo(26, -82);
      ctx.moveTo(0, -96);
      ctx.lineTo(-22, -118);
      ctx.moveTo(0, -96);
      ctx.lineTo(22, -118);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    const grad = ctx.createLinearGradient(-190, -110, 190, 40);
    grad.addColorStop(0, 'rgba(120, 200, 255, 0.06)');
    grad.addColorStop(0.5, 'rgba(165, 226, 255, 0.52)');
    grad.addColorStop(1, 'rgba(200, 240, 255, 0.06)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-210, -30);
    ctx.bezierCurveTo(-110, -145, 40, -10, 210, -125);
    ctx.lineTo(210, 10);
    ctx.bezierCurveTo(60, 70, -80, -60, -210, 35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e8f6ff';
    ctx.beginPath();
    ctx.arc(92, -118, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c233a';
    ctx.beginPath();
    ctx.arc(104, -126, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return canvas.toDataURL('image/jpeg', 0.9);
}

export function createDefaultPhotos(): PhotoItem[] {
  return [
    { id: 'default-starlight', url: renderCardArtwork('starlight'), caption: 'Glacial Starlight' },
    { id: 'default-frostpine', url: renderCardArtwork('frostpine'), caption: 'Frosted Pine' },
    { id: 'default-celestial', url: renderCardArtwork('celestial'), caption: 'Silver Orbit' },
    { id: 'default-snowglobe', url: renderCardArtwork('snowglobe'), caption: 'First Snowfall' },
    { id: 'default-crystal', url: renderCardArtwork('crystal'), caption: 'Winter Crystal' },
    { id: 'default-aurora', url: renderCardArtwork('aurora'), caption: 'Ice Aurora' },
  ];
}

export function buildPolaroidCanvas(img: HTMLImageElement | null, caption: string): HTMLCanvasElement {
  const w = 512;
  const h = 620;
  const padX = 32;
  const padTop = 32;
  const photoW = w - padX * 2;
  const photoH = 452;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Clean warm-ivory matte Polaroid frame
  const paper = ctx.createLinearGradient(0, 0, w, h);
  paper.addColorStop(0, '#f2f1ee');
  paper.addColorStop(1, '#dfe3ea');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148, 168, 196, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#0e1a2d';
  ctx.fillRect(padX, padTop, photoW, photoH);

  if (img && img.width > 0 && img.height > 0) {
    const imgRatio = img.width / img.height;
    const boxRatio = photoW / photoH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (imgRatio > boxRatio) {
      sw = img.height * boxRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / boxRatio;
      sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, padX, padTop, photoW, photoH);
  }

  ctx.strokeStyle = 'rgba(24, 42, 68, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, padTop, photoW, photoH);

  const trimmed = (caption || 'Winter Memory').slice(0, 26);
  ctx.fillStyle = '#253244';
  ctx.font = 'italic 600 32px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(trimmed, w / 2, padTop + photoH + (h - (padTop + photoH)) * 0.5);

  return canvas;
}

function wrapGreetingLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.trim() === '') {
      lines.push('');
      if (lines.length >= maxLines) break;
      continue;
    }

    let current = '';
    for (const char of Array.from(para)) {
      const test = current + char;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        // Avoid splitting Latin words right in the middle when there's a recent space
        const lastSpace = current.lastIndexOf(' ');
        if (lastSpace > current.length * 0.55 && /[A-Za-z0-9]/.test(char)) {
          lines.push(current.slice(0, lastSpace).trimEnd());
          current = current.slice(lastSpace + 1) + char;
        } else {
          lines.push(current.trimEnd());
          current = char === ' ' ? '' : char;
        }
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (lines.length >= maxLines) break;
    if (current.length > 0) {
      lines.push(current.trimEnd());
      if (lines.length >= maxLines) break;
    }
  }

  return lines.slice(0, maxLines);
}

function drawMiniGoldStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function buildGreetingCardCanvas(data: GreetingCardData): HTMLCanvasElement {
  const w = 512;
  const h = 620;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Warm cream-ivory parchment base matching holiday stationery
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#fcf8ef');
  bg.addColorStop(0.5, '#f6efe0');
  bg.addColorStop(1, '#ebe0cb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft warm center luminosity
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.44, 24, w * 0.5, h * 0.46, w * 0.65);
  glow.addColorStop(0, 'rgba(255, 252, 242, 0.72)');
  glow.addColorStop(1, 'rgba(218, 198, 160, 0.16)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Subtle scattered champagne-gold snow specks
  let seed = 20261225;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 28; i++) {
    const sx = 34 + rand() * (w - 68);
    const sy = 34 + rand() * (h - 68);
    const sr = 1.2 + rand() * 2.4;
    ctx.fillStyle = `rgba(196, 158, 86, ${0.09 + rand() * 0.12})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Double embossed champagne-gold border
  ctx.strokeStyle = 'rgba(182, 140, 68, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.strokeStyle = 'rgba(182, 140, 68, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // Delicate diamond corner flourishes
  ctx.fillStyle = '#b98d44';
  const corners = [
    [30, 30],
    [w - 30, 30],
    [30, h - 30],
    [w - 30, h - 30],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 5);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Top gold star + filigree divider
  const starY = 82;
  ctx.strokeStyle = 'rgba(182, 140, 68, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(116, starY);
  ctx.lineTo(w / 2 - 28, starY);
  ctx.moveTo(w / 2 + 28, starY);
  ctx.lineTo(w - 116, starY);
  ctx.stroke();

  ctx.fillStyle = '#c99b42';
  drawMiniGoldStar(ctx, w / 2, starY, 15, 6.5);
  ctx.fillStyle = '#d8b46a';
  drawMiniGoldStar(ctx, w / 2 - 44, starY, 5.5, 2.5);
  drawMiniGoldStar(ctx, w / 2 + 44, starY, 5.5, 2.5);

  // Card Title
  const titleText = (data.title || '圣诞快乐').trim().slice(0, 20);
  ctx.fillStyle = '#5c3c18';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleFontSize = titleText.length > 10 ? 34 : 42;
  ctx.font = `700 ${titleFontSize}px "Cormorant Garamond", "Songti SC", "STSong", Georgia, serif`;
  ctx.fillText(titleText, w / 2, 148);

  // Tiny crimson berry accent dot + gold underline
  ctx.strokeStyle = 'rgba(182, 140, 68, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 78, 188);
  ctx.lineTo(w / 2 - 12, 188);
  ctx.moveTo(w / 2 + 12, 188);
  ctx.lineTo(w / 2 + 78, 188);
  ctx.stroke();
  ctx.fillStyle = '#a83c3c';
  ctx.beginPath();
  ctx.arc(w / 2, 188, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Multi-line wrapped message (supports both Chinese and English cleanly)
  const rawMessage = (data.message || '').trim() || '愿你平安喜乐，岁岁常安。';
  const maxWidth = w - 118;
  const bodyFontSize = rawMessage.length > 96 ? 21 : rawMessage.length > 62 ? 23 : 26;
  const lineHeight = bodyFontSize * 1.62;
  ctx.font = `500 ${bodyFontSize}px "Cormorant Garamond", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", serif`;
  ctx.fillStyle = '#3b2d21';
  const maxLines = Math.floor(252 / lineHeight);
  const lines = wrapGreetingLines(ctx, rawMessage, maxWidth, Math.max(4, maxLines));

  const blockHeight = lines.length * lineHeight;
  const areaCenterY = 332;
  let lineY = areaCenterY - blockHeight / 2 + lineHeight / 2;
  for (const line of lines) {
    if (line) {
      ctx.fillText(line, w / 2, lineY);
    }
    lineY += lineHeight;
  }

  // Bottom delicate divider
  ctx.strokeStyle = 'rgba(182, 140, 68, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(86, 488);
  ctx.lineTo(w - 86, 488);
  ctx.stroke();

  // Sender signature aligned bottom-right
  const sigText = (data.signature || '').trim().slice(0, 24);
  if (sigText) {
    ctx.fillStyle = '#6c4d28';
    ctx.textAlign = 'right';
    ctx.font = 'italic 600 24px "Cormorant Garamond", "PingFang SC", "Hiragino Sans GB", Georgia, serif';
    ctx.fillText(sigText, w - 68, 532);
  }

  // Subtle holiday label bottom-left
  ctx.fillStyle = 'rgba(146, 114, 66, 0.65)';
  ctx.textAlign = 'left';
  ctx.font = 'italic 500 17px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Noël Lumière · Card', 64, 532);

  return canvas;
}
