import { CoverStyleConfig, EbookProject, PedagogicalDiagram } from '../types';
import { loadImageElement, resolveMediaAsset } from './mediaLibrary';

export interface ThemePalette {
  bg: string;
  bgSecondary: string;
  accent: string;
  accentSoft: string;
  text: string;
  textMuted: string;
  spineBg: string;
  isLightCover: boolean;
}

export const COVER_THEMES: Record<CoverStyleConfig['theme'], ThemePalette> = {
  'ivory-terracotta': {
    bg: '#F7F3EB',
    bgSecondary: '#EDE4D3',
    accent: '#C2410C',
    accentSoft: '#FDBA74',
    text: '#18181B',
    textMuted: '#57534E',
    spineBg: '#9A3412',
    isLightCover: true,
  },
  'obsidian-gold': {
    bg: '#121318',
    bgSecondary: '#1E2029',
    accent: '#D97706',
    accentSoft: '#FCD34D',
    text: '#FAF9F6',
    textMuted: '#A8A29E',
    spineBg: '#090A0D',
    isLightCover: false,
  },
  'cobalt-edition': {
    bg: '#0F172A',
    bgSecondary: '#1E293B',
    accent: '#0284C7',
    accentSoft: '#7DD3FC',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    spineBg: '#0B1120',
    isLightCover: false,
  },
  'emerald-atelier': {
    bg: '#0C1F1A',
    bgSecondary: '#14332B',
    accent: '#059669',
    accentSoft: '#6EE7B7',
    text: '#F4FBF8',
    textMuted: '#A7C4BB',
    spineBg: '#071411',
    isLightCover: false,
  },
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 4): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawImageCoverCrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const imgRatio = img.width / img.height;
  const targetRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 3;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export async function renderFlatCoverCanvas(project: EbookProject): Promise<HTMLCanvasElement> {
  const W = 900;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const palette = COVER_THEMES[project.cover.theme] || COVER_THEMES['ivory-terracotta'];

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Bande éditoriale supérieure
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 0, W, 16);

  // Étiquette collection
  ctx.fillStyle = palette.textMuted;
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((project.cover.editionLabel || 'ÉDITION PROFESSIONNELLE').toUpperCase(), 72, 86);

  // Badge éditorial
  ctx.fillStyle = palette.accent;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText((project.cover.badgeText || '70+ PAGES').toUpperCase(), 72, 126);

  // Ligne de séparation fine
  ctx.strokeStyle = palette.isLightCover ? 'rgba(24,24,27,0.14)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 152);
  ctx.lineTo(W - 72, 152);
  ctx.stroke();

  // Grand titre serif
  ctx.fillStyle = palette.text;
  ctx.font = '700 68px "Fraunces", Georgia, serif';
  const titleLines = wrapLines(ctx, project.bible.title, W - 144, 3);
  let y = 240;
  for (const line of titleLines) {
    ctx.fillText(line, 72, y);
    y += 78;
  }

  // Sous-titre
  y += 10;
  ctx.fillStyle = palette.textMuted;
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  const subLines = wrapLines(ctx, project.bible.subtitle, W - 144, 3);
  for (const line of subLines) {
    ctx.fillText(line, 72, y);
    y += 38;
  }

  // Cadre portrait personne réelle intégré
  const photoTop = Math.max(y + 34, 520);
  const photoH = 540;
  const photoW = W - 144;
  try {
    const asset = resolveMediaAsset(project.cover.coverImageId, project.customImages);
    const img = await loadImageElement(asset.src);
    ctx.save();
    drawRoundedRect(ctx, 72, photoTop, photoW, photoH, 16);
    ctx.clip();
    drawImageCoverCrop(ctx, img, 72, photoTop, photoW, photoH);

    // Voile subtil en bas de photo pour contraste
    const grad = ctx.createLinearGradient(0, photoTop + photoH * 0.55, 0, photoTop + photoH);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(10,10,12,0.75)');
    ctx.fillStyle = grad;
    ctx.fillRect(72, photoTop, photoW, photoH);
    ctx.restore();

    // Liseré fin autour de la photo
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 72, photoTop, photoW, photoH, 16);
    ctx.stroke();
  } catch {
    ctx.fillStyle = palette.bgSecondary;
    drawRoundedRect(ctx, 72, photoTop, photoW, photoH, 16);
    ctx.fill();
  }

  // Signature Auteur & Éditeur en bas
  ctx.fillStyle = palette.text;
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(project.bible.authorName || 'Éditions VIGIA', 72, H - 102);

  ctx.fillStyle = palette.textMuted;
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Guide Complet · Sommaire & Illustrations Pédagogiques', 72, H - 64);

  return canvas;
}

export async function render3DBookCoverCanvas(project: EbookProject): Promise<HTMLCanvasElement> {
  const W = 1400;
  const H = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const palette = COVER_THEMES[project.cover.theme] || COVER_THEMES['ivory-terracotta'];

  // Fond studio neutre dégradé
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 80, W * 0.5, H * 0.5, W * 0.7);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(1, '#E7E3DA');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Ombre portée réaliste sous le livre
  ctx.save();
  ctx.translate(W * 0.52, H * 0.91);
  ctx.scale(1, 0.24);
  const shadowGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, 460);
  shadowGrad.addColorStop(0, 'rgba(15, 15, 20, 0.42)');
  shadowGrad.addColorStop(0.6, 'rgba(15, 15, 20, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(15, 15, 20, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 460, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const flatCover = await renderFlatCoverCanvas(project);

  // Coordonnées 3D du livre incliné (perspective gauche-avant)
  // Tranche à gauche (x=290..385), Face avant (x=385..985), Tranche pages épaisses à droite (x=985..1055)
  const spineLeftX = 310;
  const frontLeftX = 405;
  const frontRightX = 995;
  const pageEdgeRightX = 1058;

  const spineTopY = 128;
  const frontTopLeftY = 98;
  const frontTopRightY = 154;
  const pageTopRightY = 172;

  const spineBottomY = 956;
  const frontBottomLeftY = 986;
  const frontBottomRightY = 934;
  const pageBottomRightY = 912;

  // 1. Tranche du livre (gauche)
  const spineGrad = ctx.createLinearGradient(spineLeftX, 0, frontLeftX, 0);
  spineGrad.addColorStop(0, palette.spineBg);
  spineGrad.addColorStop(0.65, palette.accent);
  spineGrad.addColorStop(1, palette.spineBg);
  ctx.fillStyle = spineGrad;
  ctx.beginPath();
  ctx.moveTo(spineLeftX, spineTopY);
  ctx.lineTo(frontLeftX, frontTopLeftY);
  ctx.lineTo(frontLeftX, frontBottomLeftY);
  ctx.lineTo(spineLeftX, spineBottomY);
  ctx.closePath();
  ctx.fill();

  // Titre vertical sur la tranche
  ctx.save();
  ctx.translate((spineLeftX + frontLeftX) / 2 + 6, (spineTopY + spineBottomY) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(project.bible.title.slice(0, 32), 0, 8);
  ctx.restore();

  // 2. Bloc épaisseur des 70+ pages (tranche papier à droite)
  const paperGrad = ctx.createLinearGradient(frontRightX, 0, pageEdgeRightX, 0);
  paperGrad.addColorStop(0, '#D6D0C4');
  paperGrad.addColorStop(0.4, '#FAF8F3');
  paperGrad.addColorStop(1, '#CFC8BA');
  ctx.fillStyle = paperGrad;
  ctx.beginPath();
  ctx.moveTo(frontRightX, frontTopRightY + 14);
  ctx.lineTo(pageEdgeRightX, pageTopRightY + 14);
  ctx.lineTo(pageEdgeRightX, pageBottomRightY - 14);
  ctx.lineTo(frontRightX, frontBottomRightY - 14);
  ctx.closePath();
  ctx.fill();

  // Lignes fines de feuillets sur la tranche droite
  ctx.strokeStyle = 'rgba(120,113,108,0.22)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 7; i++) {
    const px = frontRightX + ((pageEdgeRightX - frontRightX) * i) / 8;
    const pyTop = frontTopRightY + 14 + ((pageTopRightY - frontTopRightY) * i) / 8;
    const pyBot = frontBottomRightY - 14 + ((pageBottomRightY - frontBottomRightY) * i) / 8;
    ctx.beginPath();
    ctx.moveTo(px, pyTop);
    ctx.lineTo(px, pyBot);
    ctx.stroke();
  }

  // 3. Projection perspective colonne par colonne de la couverture plate sur le trapèze avant
  const cols = frontRightX - frontLeftX;
  for (let i = 0; i < cols; i++) {
    const t = i / cols;
    const sx = (t * flatCover.width) | 0;
    const sw = Math.max(1, Math.ceil(flatCover.width / cols));
    const dyTop = frontTopLeftY + (frontTopRightY - frontTopLeftY) * t;
    const dyBot = frontBottomLeftY + (frontBottomRightY - frontBottomLeftY) * t;
    ctx.drawImage(flatCover, sx, 0, sw, flatCover.height, frontLeftX + i, dyTop, 1.5, dyBot - dyTop);
  }

  // Reflet brillant de reliure + rainure charnière
  const hingeGrad = ctx.createLinearGradient(frontLeftX, 0, frontLeftX + 26, 0);
  hingeGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
  hingeGrad.addColorStop(0.35, 'rgba(255,255,255,0.18)');
  hingeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hingeGrad;
  ctx.beginPath();
  ctx.moveTo(frontLeftX, frontTopLeftY);
  ctx.lineTo(frontLeftX + 26, frontTopLeftY + 2.5);
  ctx.lineTo(frontLeftX + 26, frontBottomLeftY - 2.5);
  ctx.lineTo(frontLeftX, frontBottomLeftY);
  ctx.closePath();
  ctx.fill();

  return canvas;
}

export async function renderPromoKitCanvas(
  project: EbookProject,
  format: '16:9' | '9:16'
): Promise<HTMLCanvasElement> {
  const isWide = format === '16:9';
  const W = isWide ? 1920 : 1080;
  const H = isWide ? 1080 : 1920;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const palette = COVER_THEMES[project.cover.theme] || COVER_THEMES['ivory-terracotta'];

  // Fond éditorial premium sombre/riche pour faire ressortir le mockup et la photo
  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, W, H);

  const photoId = isWide ? project.cover.promo16x9ImageId : project.cover.promo9x16ImageId;
  try {
    const media = resolveMediaAsset(photoId, project.customImages);
    const photo = await loadImageElement(media.src);
    ctx.save();
    ctx.globalAlpha = 0.28;
    drawImageCoverCrop(ctx, photo, 0, 0, W, H);
    ctx.restore();
  } catch {
    // Fallback gradient only
  }

  // Voile directionnel pour garantie de lisibilité WCAG
  const overlay = ctx.createLinearGradient(0, 0, isWide ? W : 0, isWide ? 0 : H);
  overlay.addColorStop(0, 'rgba(13, 15, 18, 0.94)');
  overlay.addColorStop(0.55, 'rgba(13, 15, 18, 0.82)');
  overlay.addColorStop(1, 'rgba(13, 15, 18, 0.90)');
  ctx.fillStyle = overlay;
  ctx.fillRect(0, 0, W, H);

  const book3D = await render3DBookCoverCanvas(project);

  if (isWide) {
    // === FORMAT 16:9 (1920x1080) ===
    // Colonne gauche : Copywriting commercial cohérent
    const leftX = 110;
    const colW = 860;

    // Ligne badge
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, leftX, 110, 390, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText((project.cover.badgeText || 'ÉDITION 70+ PAGES').toUpperCase(), leftX + 26, 141);

    // Titre commercial
    ctx.fillStyle = '#FAF9F6';
    ctx.font = '700 76px "Fraunces", Georgia, serif';
    const tLines = wrapLines(ctx, project.bible.title, colW, 2);
    let y = 255;
    for (const l of tLines) {
      ctx.fillText(l, leftX, y);
      y += 88;
    }

    // Accroche
    y += 8;
    ctx.fillStyle = '#E7E5E4';
    ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
    const hookLines = wrapLines(ctx, project.cover.promoHook || project.bible.corePromise, colW, 3);
    for (const l of hookLines) {
      ctx.fillText(l, leftX, y);
      y += 46;
    }

    // 3 bénéfices clés
    y += 30;
    const benefits = project.cover.promoBenefits?.length
      ? project.cover.promoBenefits.slice(0, 3)
      : project.marketing.marketingPitch.keyBenefits.slice(0, 3);
    for (const b of benefits) {
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(leftX + 12, y - 9, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D6D3D1';
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      const bLines = wrapLines(ctx, b, colW - 44, 1);
      ctx.fillText(bLines[0] || b, leftX + 36, y);
      y += 50;
    }

    // Bouton CTA + Prix
    const ctaY = 850;
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, leftX, ctaY, 560, 88, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(project.cover.promoCta || project.bible.ctaText, leftX + 36, ctaY + 55);

    // Colonne droite : Couverture 3D + Vignette photo humaine nette
    // Carte photo humaine en arrière-plan droit
    try {
      const media = resolveMediaAsset(project.cover.promo16x9ImageId, project.customImages);
      const photo = await loadImageElement(media.src);
      ctx.save();
      drawRoundedRect(ctx, 1140, 120, 670, 440, 22);
      ctx.clip();
      drawImageCoverCrop(ctx, photo, 1140, 120, 670, 440);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 1140, 120, 670, 440, 22);
      ctx.stroke();
    } catch {
      // ignore
    }

    // Livre 3D détouré visuellement sur fond propre à droite
    ctx.save();
    drawRoundedRect(ctx, 1020, 220, 820, 740, 28);
    ctx.clip();
    ctx.drawImage(book3D, 990, 210, 880, 720);
    ctx.restore();
  } else {
    // === FORMAT 9:16 (1080x1920) ===
    const pad = 84;
    const maxW = W - pad * 2;

    // Badge centré haut
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, W / 2 - 220, 96, 440, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText((project.cover.badgeText || 'ÉDITION 70+ PAGES').toUpperCase(), W / 2, 130);

    // Titre
    ctx.fillStyle = '#FAF9F6';
    ctx.font = '700 72px "Fraunces", Georgia, serif';
    const tLines = wrapLines(ctx, project.bible.title, maxW, 2);
    let y = 240;
    for (const l of tLines) {
      ctx.fillText(l, W / 2, y);
      y += 84;
    }

    // Accroche
    ctx.fillStyle = '#E7E5E4';
    ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
    const hLines = wrapLines(ctx, project.cover.promoHook || project.bible.corePromise, maxW, 2);
    y += 10;
    for (const l of hLines) {
      ctx.fillText(l, W / 2, y);
      y += 44;
    }

    // Vignette portrait réelle en haut du visuel central
    ctx.textAlign = 'left';
    try {
      const media = resolveMediaAsset(project.cover.promo9x16ImageId, project.customImages);
      const photo = await loadImageElement(media.src);
      ctx.save();
      drawRoundedRect(ctx, 110, 480, W - 220, 430, 24);
      ctx.clip();
      drawImageCoverCrop(ctx, photo, 110, 480, W - 220, 430);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 110, 480, W - 220, 430, 24);
      ctx.stroke();
    } catch {
      // ignore
    }

    // Livre 3D centré chevauchant élégamment
    ctx.save();
    drawRoundedRect(ctx, 150, 770, W - 300, 620, 28);
    ctx.clip();
    ctx.drawImage(book3D, 120, 760, W - 240, 640);
    ctx.restore();

    // Bénéfices
    let by = 1475;
    const benefits = (project.cover.promoBenefits?.length
      ? project.cover.promoBenefits
      : project.marketing.marketingPitch.keyBenefits
    ).slice(0, 3);
    for (const b of benefits) {
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(pad + 14, by - 9, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5F5F4';
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      const line = wrapLines(ctx, b, maxW - 44, 1)[0] || b;
      ctx.fillText(line, pad + 40, by);
      by += 54;
    }

    // CTA pleine largeur en bas
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, pad, 1710, maxW, 110, 20);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(project.cover.promoCta || project.bible.ctaText, W / 2, 1776);
    ctx.textAlign = 'left';
  }

  return canvas;
}

export function renderPedagogicalDiagramCanvas(
  diagram: PedagogicalDiagram,
  theme: CoverStyleConfig['theme'] = 'ivory-terracotta'
): HTMLCanvasElement {
  const W = 1200;
  const H = 620;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const palette = COVER_THEMES[theme] || COVER_THEMES['ivory-terracotta'];

  ctx.fillStyle = '#FAF8F3';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#E5DFD3';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 18);
  ctx.stroke();

  // En-tête du diagramme
  ctx.fillStyle = palette.accent;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(`ILLUSTRATION PÉDAGOGIQUE · ${(diagram.type || 'PROCESS').toUpperCase()}`, 48, 62);

  ctx.fillStyle = '#18181B';
  ctx.font = '700 34px "Fraunces", Georgia, serif';
  ctx.fillText(diagram.title, 48, 108);

  const items = (diagram.items || []).slice(0, 6);
  const count = Math.max(1, items.length);

  if (diagram.type === 'pyramid') {
    const startY = 155;
    const totalH = 380;
    const stepH = totalH / count;
    items.forEach((item, i) => {
      const widthRatio = 0.42 + (i / Math.max(1, count - 1)) * 0.48;
      const boxW = (W - 140) * widthRatio;
      const boxX = (W - boxW) / 2;
      const boxY = startY + i * stepH;
      ctx.fillStyle = i === 0 ? palette.accent : i % 2 === 1 ? '#EDE6D8' : '#E2D9C8';
      drawRoundedRect(ctx, boxX, boxY + 4, boxW, stepH - 12, 12);
      ctx.fill();

      ctx.fillStyle = i === 0 ? '#FFFFFF' : '#18181B';
      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${item.metric} — ${item.label}`, W / 2, boxY + stepH / 2 - 4);
      ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = i === 0 ? 'rgba(255,255,255,0.88)' : '#57534E';
      ctx.fillText(item.detail.slice(0, 68), W / 2, boxY + stepH / 2 + 20);
    });
    ctx.textAlign = 'left';
  } else if (diagram.type === 'matrix' || diagram.type === 'comparison') {
    const cols = 2;
    const rows = Math.ceil(count / 2);
    const cellW = (W - 126) / cols;
    const cellH = Math.min(185, 380 / Math.max(1, rows));
    items.forEach((item, i) => {
      const c = i % 2;
      const r = Math.floor(i / 2);
      const x = 48 + c * (cellW + 30);
      const y = 155 + r * (cellH + 20);

      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, x, y, cellW, cellH, 14);
      ctx.fill();
      ctx.strokeStyle = c === 0 ? palette.accent : '#D6CFC2';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = palette.accent;
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(item.metric.toUpperCase(), x + 22, y + 36);

      ctx.fillStyle = '#18181B';
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(item.label, x + 22, y + 72);

      ctx.fillStyle = '#57534E';
      ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
      const lines = wrapLines(ctx, item.detail, cellW - 44, 3);
      let ly = y + 106;
      for (const l of lines) {
        ctx.fillText(l, x + 22, ly);
        ly += 25;
      }
    });
  } else {
    // process / timeline / metrics horizontal cards
    const gap = 22;
    const cardW = (W - 96 - gap * (count - 1)) / count;
    const cardY = 165;
    const cardH = 355;

    items.forEach((item, i) => {
      const x = 48 + i * (cardW + gap);
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, x, cardY, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = i === 0 ? palette.accent : '#D6CFC2';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Pastille haut
      ctx.fillStyle = palette.accent;
      drawRoundedRect(ctx, x + 20, cardY + 22, cardW - 40, 36, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(item.metric.slice(0, 18), x + 32, cardY + 46);

      ctx.fillStyle = '#18181B';
      ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
      const lLines = wrapLines(ctx, item.label, cardW - 40, 2);
      let ly = cardY + 98;
      for (const l of lLines) {
        ctx.fillText(l, x + 20, ly);
        ly += 29;
      }

      ctx.fillStyle = '#57534E';
      ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
      const dLines = wrapLines(ctx, item.detail, cardW - 40, 5);
      ly += 14;
      for (const l of dLines) {
        ctx.fillText(l, x + 20, ly);
        ly += 26;
      }

      // Flèche entre étapes
      if (i < count - 1) {
        ctx.fillStyle = palette.accent;
        ctx.font = '700 26px sans-serif';
        ctx.fillText('→', x + cardW + 3, cardY + cardH / 2);
      }
    });
  }

  // Légende bas
  ctx.fillStyle = '#57534E';
  ctx.font = 'italic 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(diagram.caption || '', 48, H - 36);

  return canvas;
}
