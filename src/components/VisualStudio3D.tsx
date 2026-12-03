import React, { useEffect, useState } from 'react';
import { Download, Image as ImageIcon, Loader2, Rotate3d } from 'lucide-react';
import { CoverStyleConfig, EbookProject, MediaAsset } from '../types';
import {
  COVER_THEMES,
  render3DBookCoverCanvas,
  renderFlatCoverCanvas,
  renderPromoKitCanvas,
} from '../services/canvasRenderers';
import { resolveMediaAsset } from '../services/mediaLibrary';
import { ImagePickerModal } from './ImagePickerModal';

interface VisualStudio3DProps {
  project: EbookProject;
  onUpdateProject: (updater: (prev: EbookProject) => EbookProject) => void;
}

const THEME_OPTIONS: Array<{ id: CoverStyleConfig['theme']; label: string }> = [
  { id: 'ivory-terracotta', label: 'Ivoire & Terracotta' },
  { id: 'obsidian-gold', label: 'Obsidienne & Or' },
  { id: 'cobalt-edition', label: 'Cobalt Édition' },
  { id: 'emerald-atelier', label: 'Émeraude Atelier' },
];

export const VisualStudio3D: React.FC<VisualStudio3DProps> = ({ project, onUpdateProject }) => {
  const [angleY, setAngleY] = useState(-24);
  const [cover3DUrl, setCover3DUrl] = useState<string>('');
  const [promo16Url, setPromo16Url] = useState<string>('');
  const [promo9Url, setPromo9Url] = useState<string>('');
  const [rendering, setRendering] = useState(false);
  const [pickerSlot, setPickerSlot] = useState<'cover' | '16:9' | '9:16' | null>(null);

  const palette = COVER_THEMES[project.cover.theme] || COVER_THEMES['ivory-terracotta'];
  const coverPhoto = resolveMediaAsset(project.cover.coverImageId, project.customImages);

  useEffect(() => {
    let cancelled = false;
    const renderAll = async () => {
      setRendering(true);
      try {
        const [c3d, p16, p9] = await Promise.all([
          render3DBookCoverCanvas(project),
          renderPromoKitCanvas(project, '16:9'),
          renderPromoKitCanvas(project, '9:16'),
        ]);
        if (!cancelled) {
          setCover3DUrl(c3d.toDataURL('image/png'));
          setPromo16Url(p16.toDataURL('image/png'));
          setPromo9Url(p9.toDataURL('image/png'));
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };
    renderAll();
    return () => {
      cancelled = true;
    };
  }, [
    project.bible.title,
    project.bible.subtitle,
    project.bible.authorName,
    project.bible.corePromise,
    project.bible.ctaText,
    project.cover,
    project.customImages,
  ]);

  const downloadCanvasPng = async (kind: '2d' | '3d' | '16:9' | '9:16') => {
    const canvas =
      kind === '2d'
        ? await renderFlatCoverCanvas(project)
        : kind === '3d'
          ? await render3DBookCoverCanvas(project)
          : await renderPromoKitCanvas(project, kind);
    const link = document.createElement('a');
    link.download = `vigia-${kind.replace(':', 'x')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleImageSelected = (imageId: string | undefined, newCustomAsset?: MediaAsset) => {
    if (!pickerSlot || !imageId) return;
    onUpdateProject((prev) => ({
      ...prev,
      customImages: newCustomAsset ? [newCustomAsset, ...prev.customImages] : prev.customImages,
      cover: {
        ...prev.cover,
        coverImageId: pickerSlot === 'cover' ? imageId : prev.cover.coverImageId,
        promo16x9ImageId: pickerSlot === '16:9' ? imageId : prev.cover.promo16x9ImageId,
        promo9x16ImageId: pickerSlot === '9:16' ? imageId : prev.cover.promo9x16ImageId,
      },
      updatedAt: Date.now(),
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Studio Couverture 3D */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Scène 3D interactive + rendu haute définition */}
        <div className="lg:col-span-6 space-y-4">
          <div className="book-3d-stage rounded-2xl bg-gradient-to-br from-[#F3EFE6] to-[#E2DDD0] dark:from-[#1B1E26] dark:to-[#111318] p-8 sm:p-10 flex items-center justify-center min-h-[430px] border border-stone-200 dark:border-stone-800 overflow-hidden">
            <div
              className="book-3d-object relative w-[250px] h-[356px] shadow-[20px_28px_45px_rgba(0,0,0,0.34)]"
              style={{ transform: `rotateY(${angleY}deg) rotateX(4deg)` }}
            >
              {/* Face Avant */}
              <div
                className="absolute inset-0 rounded-r-md overflow-hidden p-5 flex flex-col justify-between border border-black/10"
                style={{
                  backgroundColor: palette.bg,
                  color: palette.text,
                  transform: 'translateZ(22px)',
                }}
              >
                <div className="space-y-1.5">
                  <div className="text-[9px] font-mono font-bold tracking-widest" style={{ color: palette.accent }}>
                    {project.cover.badgeText}
                  </div>
                  <h3 className="text-xl font-serif-display font-bold leading-tight">
                    {project.bible.title}
                  </h3>
                  <p className="text-[10px] leading-snug line-clamp-3" style={{ color: palette.textMuted }}>
                    {project.bible.subtitle}
                  </p>
                </div>

                <div className="h-[145px] rounded-md overflow-hidden border" style={{ borderColor: palette.accent }}>
                  <img
                    src={coverPhoto.src}
                    alt={coverPhoto.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="text-[10px] font-semibold">
                  {project.bible.authorName}
                </div>
              </div>

              {/* Tranche Gauche */}
              <div
                className="absolute top-0 bottom-0 left-0 w-[44px] flex items-center justify-center"
                style={{
                  backgroundColor: palette.spineBg,
                  transform: 'rotateY(-90deg) translateZ(22px)',
                }}
              >
                <span className="-rotate-90 whitespace-nowrap text-[11px] font-serif-display font-bold text-white tracking-wide">
                  {project.bible.title.slice(0, 26)}
                </span>
              </div>

              {/* Épaisseur papier à droite (70+ pages) */}
              <div
                className="absolute top-1.5 bottom-1.5 right-0 w-[40px]"
                style={{
                  background: 'repeating-linear-gradient(90deg, #faf8f3 0px, #e5dfd2 2px, #faf8f3 4px)',
                  transform: 'rotateY(90deg) translateZ(230px)',
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 px-2">
            <Rotate3d className="w-4 h-4 text-stone-500 shrink-0" />
            <input
              type="range"
              min={-48}
              max={20}
              value={angleY}
              onChange={(e) => setAngleY(Number(e.target.value))}
              className="w-full accent-[#C2410C]"
            />
            <span className="text-xs font-mono text-stone-500 w-12 text-right">{angleY}°</span>
          </div>
        </div>

        {/* Contrôles Couverture 3D */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <span className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
              COUVERTURE 3D PROFESSIONNELLE
            </span>
            <h2 className="text-2xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
              Maquette reliée haute définition
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Tranche verticale titrée, épaisseur papier calibrée 70+ pages et portrait réel intégré.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-2">
              Thème éditorial de la couverture
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {THEME_OPTIONS.map((t) => {
                const active = project.cover.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        cover: { ...prev.cover, theme: t.id },
                        updatedAt: Date.now(),
                      }))
                    }
                    className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-left cursor-pointer ${
                      active
                        ? 'border-[#C2410C] bg-[#FAF6EE] dark:bg-[#231B15] text-[#C2410C] dark:text-[#FB923C]'
                        : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Badge couverture
              </label>
              <input
                type="text"
                value={project.cover.badgeText}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    cover: { ...prev.cover, badgeText: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Collection
              </label>
              <input
                type="text"
                value={project.cover.editionLabel}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    cover: { ...prev.cover, editionLabel: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => setPickerSlot('cover')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-[#C2410C]" />
              <span>Sélectionner l’image de couverture</span>
            </button>

            <button
              type="button"
              onClick={() => downloadCanvasPng('3d')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] text-white cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger Mockup 3D (PNG)</span>
            </button>

            <button
              type="button"
              onClick={() => downloadCanvasPng('2d')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Couverture 2D KDP (PNG)</span>
            </button>
          </div>
        </div>
      </section>

      {/* Studio Kit Promotionnel 16:9 & Adaptation 9:16 */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
          <div>
            <span className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
              KIT PROMOTIONNEL COHÉRENT 16:9 & 9:16
            </span>
            <h2 className="text-2xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
              Bannière paysage 16:9 & adaptation verticale 9:16
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Chaque modification se répercute simultanément sur les deux formats pour garantir une cohérence visuelle parfaite.
            </p>
          </div>
          {rendering && (
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Rendu HD en cours...</span>
            </div>
          )}
        </div>

        {/* Champs d'édition synchronisés 16:9 + 9:16 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Accroche promotionnelle commune
            </label>
            <input
              type="text"
              value={project.cover.promoHook}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  cover: { ...prev.cover, promoHook: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Texte du bouton CTA commun
            </label>
            <input
              type="text"
              value={project.cover.promoCta}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  cover: { ...prev.cover, promoCta: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Format 16:9 */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-stone-700 dark:text-stone-300">
                FORMAT 16:9 PAYSAGE (1920 × 1080) · Web, YouTube, Bannière
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerSlot('16:9')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-300 dark:border-stone-700 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#C2410C]" />
                  <span>Sélectionner image 16:9</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadCanvasPng('16:9')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG 16:9</span>
                </button>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-900 aspect-video">
              {promo16Url ? (
                <img src={promo16Url} alt="Kit Promotionnel 16:9" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-stone-400">
                  Préparation du rendu 16:9...
                </div>
              )}
            </div>
            {cover3DUrl && (
              <p className="text-[11px] text-stone-500">
                Intègre automatiquement la couverture 3D haute définition et le titre commercial verrouillé.
              </p>
            )}
          </div>

          {/* Adaptation 9:16 */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-stone-700 dark:text-stone-300">
                ADAPTATION 9:16 (1080 × 1920)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerSlot('9:16')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-stone-300 dark:border-stone-700 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#C2410C]" />
                  <span>Image 9:16</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadCanvasPng('9:16')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#C2410C] text-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG 9:16</span>
                </button>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-900 aspect-[9/16] max-h-[540px] mx-auto">
              {promo9Url ? (
                <img src={promo9Url} alt="Adaptation 9:16" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-stone-400">
                  Préparation 9:16...
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <ImagePickerModal
        isOpen={Boolean(pickerSlot)}
        targetLabel={
          pickerSlot === 'cover'
            ? 'Couverture 3D du livre'
            : pickerSlot === '16:9'
              ? 'Kit promotionnel 16:9'
              : 'Adaptation verticale 9:16'
        }
        currentImageId={
          pickerSlot === 'cover'
            ? project.cover.coverImageId
            : pickerSlot === '16:9'
              ? project.cover.promo16x9ImageId
              : project.cover.promo9x16ImageId
        }
        customImages={project.customImages}
        onSelect={handleImageSelected}
        onClose={() => setPickerSlot(null)}
      />
    </div>
  );
};
