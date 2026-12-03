import React, { useState } from 'react';
import {
  Archive,
  BookDown,
  Download,
  FileText,
  Film,
  Loader2,
  Mic,
  Play,
  Plus,
} from 'lucide-react';
import { EbookProject, PaginationSummary, PromoVideoAsset } from '../types';
import { apiPost } from '../services/starterProject';
import { renderRealPromoVideo } from '../services/videoStudio';
import {
  exportEbookEpub,
  exportEbookPdf,
  exportFullLaunchKitZip,
} from '../services/exporters';

interface VideoExportViewProps {
  project: EbookProject;
  pagination: PaginationSummary;
  onUpdateProject: (updater: (prev: EbookProject) => EbookProject) => void;
  onNotify: (msg: string) => void;
}

export const VideoExportView: React.FC<VideoExportViewProps> = ({
  project,
  pagination,
  onUpdateProject,
  onNotify,
}) => {
  const [selectedVideoId, setSelectedVideoId] = useState<string>(project.videos[0]?.id || '');
  const [ttsLoading, setTtsLoading] = useState(false);
  const [renderingPct, setRenderingPct] = useState<number | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const activeVideo: PromoVideoAsset | undefined =
    project.videos.find((v) => v.id === selectedVideoId) || project.videos[0];

  const handleCreateVideoPreset = (format: '16:9' | '9:16') => {
    const newVid: PromoVideoAsset = {
      id: `vid-${Date.now()}`,
      title:
        format === '16:9'
          ? `Vidéo Présentation YouTube / Page de Vente (16:9)`
          : `Reel / TikTok / Short Lancement (9:16)`,
      format,
      voiceoverScript: `Découvrez ${project.bible.title} : ${project.bible.corePromise} Plus de ${pagination.totalPages} pages concrètes avec couverture 3D, schémas pédagogiques et exercices pratiques. ${project.bible.ctaText} pour seulement ${project.bible.offerPrice}.`,
      scenes: [
        {
          badge: `${pagination.totalPages}+ PAGES · ÉDITION PRO`,
          title: project.marketing.hookHeadline,
          subtitle: project.bible.subtitle,
        },
        {
          badge: 'MÉTHODE COMPLÈTE',
          title: project.bible.title,
          subtitle: project.bible.corePromise,
        },
        {
          badge: `OFFRE · ${project.bible.offerPrice}`,
          title: project.bible.ctaText,
          subtitle: `${project.bible.authorName} · Disponible maintenant`,
        },
      ],
      createdAt: Date.now(),
    };

    onUpdateProject((prev) => ({
      ...prev,
      videos: [newVid, ...prev.videos],
      updatedAt: Date.now(),
    }));
    setSelectedVideoId(newVid.id);
    onNotify(`Nouveau projet vidéo ${format} prêt à générer.`);
  };

  const handleGenerateVoiceover = async () => {
    if (!activeVideo) return;
    setTtsLoading(true);
    try {
      const res = await apiPost<{ audioBase64: string; mimeType: string }>('/api/ebook/tts', {
        text: activeVideo.voiceoverScript,
        voiceName: 'Aoede',
      });
      onUpdateProject((prev) => ({
        ...prev,
        videos: prev.videos.map((v) =>
          v.id === activeVideo.id ? { ...v, audioBase64: res.audioBase64 } : v
        ),
      }));
      onNotify('Voix-off IA française générée et attachée à cette vidéo.');
    } catch (err: any) {
      onNotify(err?.message || 'Erreur génération voix-off.');
    } finally {
      setTtsLoading(false);
    }
  };

  const handleRenderRealVideo = async () => {
    if (!activeVideo) return;
    setRenderingPct(1);
    try {
      const result = await renderRealPromoVideo(project, activeVideo, (pct) => {
        setRenderingPct(pct);
      });
      onUpdateProject((prev) => ({
        ...prev,
        videos: prev.videos.map((v) =>
          v.id === activeVideo.id
            ? {
                ...v,
                videoUrl: result.url,
                mimeType: result.mimeType,
                durationSec: result.durationSec,
              }
            : v
        ),
      }));
      onNotify(`Vidéo ${activeVideo.format} (${result.durationSec}s) générée et prête à lire / télécharger !`);
    } catch (err: any) {
      onNotify(err?.message || 'Erreur lors du rendu vidéo.');
    } finally {
      setRenderingPct(null);
    }
  };

  const downloadVideoFile = (video: PromoVideoAsset) => {
    if (!video.videoUrl) return;
    const ext = (video.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
    const a = document.createElement('a');
    a.href = video.videoUrl;
    a.download = `vigia-promo-${video.format.replace(':', 'x')}.${ext}`;
    a.click();
  };

  const runExport = async (kind: 'pdf' | 'epub' | 'zip') => {
    try {
      if (kind === 'pdf') {
        setExportStatus('Préparation du PDF 70+ pages...');
        const pages = await exportEbookPdf(project, (lbl) => setExportStatus(lbl));
        onNotify(`PDF exporté avec succès (${pages} pages avec sommaire exact).`);
      } else if (kind === 'epub') {
        setExportStatus('Empaquetage EPUB...');
        await exportEbookEpub(project);
        onNotify('Fichier EPUB généré et téléchargé.');
      } else {
        setExportStatus('Création du Kit Lancement ZIP...');
        await exportFullLaunchKitZip(project, (lbl) => setExportStatus(lbl));
        onNotify('Kit de lancement complet ZIP téléchargé.');
      }
    } catch (err: any) {
      onNotify(err?.message || 'Erreur pendant l’exportation.');
    } finally {
      setExportStatus(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Studio Vidéo Réelle */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
          <div>
            <span className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
              STUDIO VIDÉO PROMOTIONNELLE RÉELLE
            </span>
            <h2 className="text-2xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
              Générez de vraies vidéos prêtes à diffuser (16:9 & 9:16)
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Combine votre couverture 3D animée, les portraits humains réels, les titres commerciaux et une voix-off française IA.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCreateVideoPreset('16:9')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-stone-300 dark:border-stone-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nouvelle vidéo 16:9</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateVideoPreset('9:16')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nouvelle vidéo 9:16</span>
            </button>
          </div>
        </div>

        {/* Sélecteur des vidéos du projet */}
        <div className="flex flex-wrap gap-2">
          {project.videos.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVideoId(v.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                activeVideo?.id === v.id
                  ? 'border-[#C2410C] bg-[#FAF6EE] dark:bg-[#231B15] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                  : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400'
              }`}
            >
              {v.format} · {v.title}
            </button>
          ))}
        </div>

        {activeVideo && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Configuration script & scènes */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Script de voix-off française
                </label>
                <textarea
                  rows={4}
                  value={activeVideo.voiceoverScript}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateProject((prev) => ({
                      ...prev,
                      videos: prev.videos.map((v) =>
                        v.id === activeVideo.id ? { ...v, voiceoverScript: val } : v
                      ),
                    }));
                  }}
                  className="w-full p-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-xs leading-relaxed"
                />
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Séquences animées ({activeVideo.scenes.length} scènes)
                </div>
                {activeVideo.scenes.map((sc, sIdx) => (
                  <div
                    key={sIdx}
                    className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#0F1116] grid grid-cols-1 sm:grid-cols-2 gap-2"
                  >
                    <input
                      type="text"
                      value={sc.badge}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateProject((prev) => ({
                          ...prev,
                          videos: prev.videos.map((v) =>
                            v.id === activeVideo.id
                              ? {
                                  ...v,
                                  scenes: v.scenes.map((item, idx) =>
                                    idx === sIdx ? { ...item, badge: val } : item
                                  ),
                                }
                              : v
                          ),
                        }));
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#14161B] text-[11px] font-mono"
                    />
                    <input
                      type="text"
                      value={sc.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateProject((prev) => ({
                          ...prev,
                          videos: prev.videos.map((v) =>
                            v.id === activeVideo.id
                              ? {
                                  ...v,
                                  scenes: v.scenes.map((item, idx) =>
                                    idx === sIdx ? { ...item, title: val } : item
                                  ),
                                }
                              : v
                          ),
                        }));
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#14161B] text-xs font-semibold"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={ttsLoading}
                  onClick={handleGenerateVoiceover}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  {ttsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4 text-[#C2410C]" />}
                  <span>{activeVideo.audioBase64 ? 'Régénérer voix-off IA' : '1. Ajouter voix-off IA'}</span>
                </button>

                <button
                  type="button"
                  disabled={renderingPct !== null}
                  onClick={handleRenderRealVideo}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white cursor-pointer"
                >
                  {renderingPct !== null ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Rendu vidéo ({renderingPct}%)...</span>
                    </>
                  ) : (
                    <>
                      <Film className="w-4 h-4" />
                      <span>2. Générer la vraie vidéo ({activeVideo.format})</span>
                    </>
                  )}
                </button>
              </div>

              {activeVideo.audioBase64 && (
                <div className="pt-2">
                  <div className="text-[11px] font-mono text-stone-500 mb-1">Aperçu Voix-off IA :</div>
                  <audio
                    controls
                    src={`data:audio/wav;base64,${activeVideo.audioBase64}`}
                    className="w-full h-9"
                  />
                </div>
              )}
            </div>

            {/* Lecteur Vidéo réel + Téléchargement */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-stone-600 dark:text-stone-400">
                  APERÇU & FICHIER VIDÉO GÉNÉRÉ ({activeVideo.format})
                </span>
                {activeVideo.videoUrl && (
                  <button
                    type="button"
                    onClick={() => downloadVideoFile(activeVideo)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger la vidéo</span>
                  </button>
                )}
              </div>

              <div
                className={`rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-[#0D0F12] flex items-center justify-center ${
                  activeVideo.format === '16:9' ? 'aspect-video' : 'aspect-[9/16] max-h-[500px] mx-auto'
                }`}
              >
                {activeVideo.videoUrl ? (
                  <video
                    key={activeVideo.videoUrl}
                    src={activeVideo.videoUrl}
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="p-8 text-center space-y-3 text-stone-400 max-w-xs">
                    <Play className="w-9 h-9 mx-auto text-[#C2410C]" />
                    <p className="text-xs leading-relaxed">
                      Cliquez sur <strong>« 2. Générer la vraie vidéo »</strong> pour compiler votre vidéo {activeVideo.format} animée et téléchargeable.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Centre Export PDF 70+ pages, EPUB & Kit ZIP */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
              EXPORTS ÉDITION & LANCEMENT
            </span>
            <h2 className="text-2xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
              Télécharger votre livre ({pagination.totalPages} pages) et son kit complet
            </h2>
          </div>

          {exportStatus && (
            <div className="flex items-center gap-2 text-xs font-medium text-[#C2410C]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{exportStatus}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-6 flex flex-col justify-between gap-5">
            <div>
              <FileText className="w-6 h-6 text-[#C2410C] mb-3" />
              <h3 className="text-base font-serif-display font-bold text-[#141414] dark:text-white">
                PDF Édition 70+ pages
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1.5 leading-relaxed">
                Couverture HD, Sommaire synchronisé avec les numéros de pages réels, photos humaines et illustrations pédagogiques intégrées.
              </p>
            </div>
            <button
              type="button"
              disabled={Boolean(exportStatus)}
              onClick={() => runExport('pdf')}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white cursor-pointer"
            >
              Télécharger le PDF ({Math.max(70, pagination.totalPages)}p)
            </button>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-6 flex flex-col justify-between gap-5">
            <div>
              <BookDown className="w-6 h-6 text-[#141414] dark:text-stone-200 mb-3" />
              <h3 className="text-base font-serif-display font-bold text-[#141414] dark:text-white">
                Format EPUB Liseuse
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1.5 leading-relaxed">
                Archive EPUB standard prête pour Amazon KDP, Apple Books, Kobo et liseuses mobiles avec table des matières interactive.
              </p>
            </div>
            <button
              type="button"
              disabled={Boolean(exportStatus)}
              onClick={() => runExport('epub')}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Télécharger l’EPUB
            </button>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-6 flex flex-col justify-between gap-5">
            <div>
              <Archive className="w-6 h-6 text-[#141414] dark:text-stone-200 mb-3" />
              <h3 className="text-base font-serif-display font-bold text-[#141414] dark:text-white">
                Kit Complet Lancement (ZIP)
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1.5 leading-relaxed">
                Réunit PDF 70+p, EPUB, Couverture 2D & 3D PNG, Bannières 16:9 & 9:16 PNG et tout l’argumentaire marketing Markdown.
              </p>
            </div>
            <button
              type="button"
              disabled={Boolean(exportStatus)}
              onClick={() => runExport('zip')}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] hover:opacity-90 cursor-pointer"
            >
              Télécharger le Kit ZIP complet
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
