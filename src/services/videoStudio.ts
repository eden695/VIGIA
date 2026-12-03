import { EbookProject, PromoVideoAsset } from '../types';
import { render3DBookCoverCanvas, COVER_THEMES } from './canvasRenderers';
import { loadImageElement, resolveMediaAsset } from './mediaLibrary';

export interface RenderedVideoResult {
  blob: Blob;
  url: string;
  mimeType: string;
  durationSec: number;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxW) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function pickSupportedMimeType(): string {
  const candidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

export async function renderRealPromoVideo(
  project: EbookProject,
  videoSpec: PromoVideoAsset,
  onProgress?: (pct: number) => void
): Promise<RenderedVideoResult> {
  const isWide = videoSpec.format === '16:9';
  const W = isWide ? 1280 : 720;
  const H = isWide ? 720 : 1280;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const palette = COVER_THEMES[project.cover.theme] || COVER_THEMES['ivory-terracotta'];

  // Précharger les visuels réels (couverture 3D + 2 photos personnes réelles)
  const book3D = await render3DBookCoverCanvas(project);
  const photoAInfo = resolveMediaAsset(
    isWide ? project.cover.promo16x9ImageId : project.cover.promo9x16ImageId,
    project.customImages
  );
  const photoBInfo = resolveMediaAsset(project.cover.coverImageId, project.customImages);

  const [imgA, imgB] = await Promise.all([
    loadImageElement(photoAInfo.src).catch(() => null),
    loadImageElement(photoBInfo.src).catch(() => null),
  ]);

  // Configuration Web Audio pour musique ambiante + Voix-off Gemini TTS si présente
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const dest = audioCtx.createMediaStreamDestination();

  let durationSec = 12;
  let ttsSource: AudioBufferSourceNode | null = null;

  if (videoSpec.audioBase64) {
    try {
      const arrayBuf = base64ToArrayBuffer(videoSpec.audioBase64);
      const decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));
      durationSec = Math.max(9, Math.min(35, Math.ceil(decoded.duration) + 1));
      ttsSource = audioCtx.createBufferSource();
      ttsSource.buffer = decoded;
      const ttsGain = audioCtx.createGain();
      ttsGain.gain.value = 1.0;
      ttsSource.connect(ttsGain);
      ttsGain.connect(dest);
    } catch {
      // fallback duration if decode fails
    }
  }

  // Lit harmonique studio doux pour rendre la vidéo vivante
  const padGain = audioCtx.createGain();
  padGain.gain.value = videoSpec.audioBase64 ? 0.06 : 0.14;
  padGain.connect(dest);

  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.value = 196; // G3
  osc2.frequency.value = 293.66; // D4
  osc1.connect(padGain);
  osc2.connect(padGain);

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeType = pickSupportedMimeType();
  const recorder = mimeType
    ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 3_500_000 })
    : new MediaRecorder(combinedStream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const scenes = videoSpec.scenes?.length
    ? videoSpec.scenes
    : [
        { badge: 'ÉDITION PRO 70+ PAGES', title: project.bible.title, subtitle: project.bible.subtitle },
        { badge: 'MÉTHODE COMPLÈTE', title: project.cover.promoHook, subtitle: project.bible.corePromise },
        { badge: 'TÉLÉCHARGER MAINTENANT', title: project.bible.ctaText, subtitle: project.bible.offerPrice },
      ];

  return new Promise((resolve, reject) => {
    let rafId = 0;
    const totalMs = durationSec * 1000;
    const startPerf = performance.now();

    recorder.onerror = (err) => {
      cancelAnimationFrame(rafId);
      audioCtx.close().catch(() => {});
      reject(err);
    };

    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      audioCtx.close().catch(() => {});
      const finalType = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: finalType });
      const url = URL.createObjectURL(blob);
      onProgress?.(100);
      resolve({ blob, url, mimeType: finalType, durationSec });
    };

    const drawFrame = (now: number) => {
      const elapsed = now - startPerf;
      const progress = Math.min(1, elapsed / totalMs);
      onProgress?.(Math.min(99, Math.round(progress * 100)));

      const sceneCount = scenes.length;
      const sceneFloat = progress * sceneCount;
      const sceneIdx = Math.min(sceneCount - 1, Math.floor(sceneFloat));
      const sceneLocalT = sceneFloat - sceneIdx;
      const scene = scenes[sceneIdx];

      // Fond sombre profond
      ctx.fillStyle = '#0E1015';
      ctx.fillRect(0, 0, W, H);

      // Photo humaine en mouvement Ken Burns selon scène
      const activeImg = sceneIdx % 2 === 0 ? imgA || imgB : imgB || imgA;
      if (activeImg) {
        ctx.save();
        ctx.globalAlpha = 0.36;
        const zoom = 1.04 + sceneLocalT * 0.08;
        const dw = W * zoom;
        const dh = H * zoom;
        const dx = -(dw - W) * (0.3 + sceneLocalT * 0.4);
        const dy = -(dh - H) * 0.5;
        ctx.drawImage(activeImg, dx, dy, dw, dh);
        ctx.restore();
      }

      // Dégradé dramatique lisible
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(13,15,18,0.72)');
      grad.addColorStop(0.5, 'rgba(13,15,18,0.48)');
      grad.addColorStop(1, 'rgba(13,15,18,0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Barre de progression en haut
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, 0, W, 6);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(0, 0, W * progress, 6);

      // Animation flottante du Livre 3D
      const floatOffset = Math.sin(elapsed * 0.003) * 10;
      const slideIn = Math.min(1, sceneLocalT * 3.2);
      const bookScale = 0.92 + slideIn * 0.08;

      if (isWide) {
        const bw = 560 * bookScale;
        const bh = 448 * bookScale;
        ctx.drawImage(book3D, W - bw - 44, (H - bh) / 2 + floatOffset, bw, bh);

        const padX = 76;
        const maxTextW = W - bw - 140;

        ctx.fillStyle = palette.accent;
        ctx.fillRect(padX, 130, 8, 42);
        ctx.fillStyle = '#FDBA74';
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillText(scene.badge.toUpperCase(), padX + 24, 158);

        ctx.fillStyle = '#FAF9F6';
        ctx.font = '700 50px "Fraunces", Georgia, serif';
        const titleLines = wrapTextLines(ctx, scene.title, maxTextW).slice(0, 3);
        let ty = 246;
        for (const l of titleLines) {
          ctx.fillText(l, padX, ty);
          ty += 60;
        }

        ctx.fillStyle = '#D6D3D1';
        ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapTextLines(ctx, scene.subtitle, maxTextW).slice(0, 3);
        ty += 16;
        for (const l of subLines) {
          ctx.fillText(l, padX, ty);
          ty += 36;
        }

        ctx.fillStyle = palette.accent;
        ctx.fillRect(padX, H - 135, 420, 64);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(project.bible.ctaText.slice(0, 34), padX + 26, H - 96);
      } else {
        const padX = 56;
        const maxTextW = W - padX * 2;

        ctx.textAlign = 'center';
        ctx.fillStyle = palette.accent;
        ctx.fillRect(W / 2 - 140, 88, 280, 40);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 17px "JetBrains Mono", monospace';
        ctx.fillText(scene.badge.slice(0, 26).toUpperCase(), W / 2, 114);

        ctx.fillStyle = '#FAF9F6';
        ctx.font = '700 48px "Fraunces", Georgia, serif';
        const tLines = wrapTextLines(ctx, scene.title, maxTextW).slice(0, 3);
        let ty = 205;
        for (const l of tLines) {
          ctx.fillText(l, W / 2, ty);
          ty += 58;
        }

        // Livre 3D centré
        const bw = 620 * bookScale;
        const bh = 496 * bookScale;
        ctx.drawImage(book3D, (W - bw) / 2, 430 + floatOffset, bw, bh);

        ctx.fillStyle = '#E7E5E4';
        ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
        const sLines = wrapTextLines(ctx, scene.subtitle, maxTextW).slice(0, 3);
        let sy = 985;
        for (const l of sLines) {
          ctx.fillText(l, W / 2, sy);
          sy += 38;
        }

        ctx.fillStyle = palette.accent;
        ctx.fillRect(padX, H - 150, maxTextW, 82);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(project.bible.ctaText.slice(0, 34), W / 2, H - 101);
        ctx.textAlign = 'left';
      }

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        try {
          osc1.stop();
          osc2.stop();
          ttsSource?.stop();
        } catch {
          // ignore already stopped
        }
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    };

    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    osc1.start();
    osc2.start();
    ttsSource?.start();
    recorder.start(200);
    rafId = requestAnimationFrame(drawFrame);
  });
}
