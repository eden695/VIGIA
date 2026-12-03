import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Edit3,
  Eye,
  Image as ImageIcon,
  Loader2,
  PlusCircle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { BookChapter, EbookProject, MediaAsset, PaginationSummary } from '../types';
import { resolveMediaAsset } from '../services/mediaLibrary';
import { ImagePickerModal } from './ImagePickerModal';
import { PedagogicalDiagramView } from './PedagogicalDiagramView';

interface BookEditorReaderProps {
  project: EbookProject;
  pagination: PaginationSummary;
  batchGeneratingStatus: string | null;
  onUpdateProject: (updater: (prev: EbookProject) => EbookProject) => void;
  onGenerateChapter: (chapterId: string) => Promise<void>;
  onGenerateAllMissingChapters: () => Promise<void>;
  onExpandSection: (chapterId: string, sectionId: string) => Promise<void>;
  expandingSectionId: string | null;
}

type PickerTarget =
  | { kind: 'chapter'; chapterId: string; label: string; currentId?: string }
  | { kind: 'section'; chapterId: string; sectionId: string; label: string; currentId?: string };

export const BookEditorReader: React.FC<BookEditorReaderProps> = ({
  project,
  pagination,
  batchGeneratingStatus,
  onUpdateProject,
  onGenerateChapter,
  onGenerateAllMissingChapters,
  onExpandSection,
  expandingSectionId,
}) => {
  const [selectedView, setSelectedView] = useState<'preface' | 'toc' | 'conclusion' | string>(
    project.chapters[0]?.id || 'toc'
  );
  const [mode, setMode] = useState<'reader' | 'edit'>('reader');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);

  const selectedChapter: BookChapter | undefined = project.chapters.find((c) => c.id === selectedView);
  const missingCount = project.chapters.filter((c) => c.status !== 'written').length;

  const handleImagePicked = (imageId: string | undefined, newCustomAsset?: MediaAsset) => {
    if (!pickerTarget) return;
    onUpdateProject((prev) => {
      const nextCustom = newCustomAsset ? [newCustomAsset, ...prev.customImages] : prev.customImages;
      const nextChapters = prev.chapters.map((ch) => {
        if (ch.id !== pickerTarget.chapterId) return ch;
        if (pickerTarget.kind === 'chapter') {
          return { ...ch, imageId };
        }
        return {
          ...ch,
          sections: ch.sections.map((s) =>
            s.id === pickerTarget.sectionId ? { ...s, imageId } : s
          ),
        };
      });
      return {
        ...prev,
        customImages: nextCustom,
        chapters: nextChapters,
        updatedAt: Date.now(),
      };
    });
  };

  const handleAddExtraChapter = () => {
    const nextNum = project.chapters.length + 1;
    const newId = `ch-${Date.now()}`;
    const newChapter: BookChapter = {
      id: newId,
      number: nextNum,
      title: `Module complémentaire ${nextNum} : Mise en œuvre avancée`,
      objective: 'Approfondir la maîtrise terrain et augmenter le volume éditorial.',
      recommendedPhotoCategory: 'team',
      imageId: 'img-team-workshop',
      intro: `Ce chapitre additionnel vient enrichir « ${project.bible.title} » avec des cas pratiques concrets adaptés à votre audience.`,
      diagram: {
        id: `diag-${newId}`,
        type: 'process',
        title: 'Boucle d’optimisation continue',
        caption: `Figure ${nextNum}.1 — Méthode d’itération rapide.`,
        sectionIndex: 0,
        items: [
          { label: 'Audit initial', detail: 'Mesurer la situation de départ', metric: 'J+1' },
          { label: 'Exécution ciblée', detail: 'Appliquer le protocole prioritaire', metric: 'J+7' },
          { label: 'Ajustement', detail: 'Corriger selon les premiers retours', metric: 'J+14' },
          { label: 'Passage à l’échelle', detail: 'Standardiser les résultats acquis', metric: 'J+30' },
        ],
      },
      sections: [
        {
          id: `${newId}-sec-1`,
          title: 'Planification et priorités immédiates',
          focus: 'Concentrer vos efforts sur les 20% d’actions qui produisent 80% des résultats.',
          content:
            'Dans cette section approfondie, nous posons les repères opérationnels indispensables pour transformer la théorie en résultats concrets. Chaque étape doit être documentée, mesurée et alignée avec la promesse centrale de votre ouvrage.\n\nEn pratique, commencez par lister vos trois leviers prioritaires puis bloquez un créneau quotidien dédié à leur déploiement sans distraction.',
          callout: 'La régularité d’exécution surclasse toujours la perfection théorique.',
          imageId: 'img-entrepreneur-portrait',
          imageCaption: 'Passage à l’action structuré au quotidien.',
        },
        {
          id: `${newId}-sec-2`,
          title: 'Étude de cas commentée et erreurs à éviter',
          focus: 'Identifier les pièges classiques avant qu’ils ne freinent votre progression.',
          content:
            'L’analyse des lancements réussis montre un point commun frappant : la cohérence totale entre le contenu du guide et les attentes réelles du lecteur. Évitez de disperser votre propos et restez focalisé sur l’objectif mesurable annoncé dès la couverture.',
          callout: 'Restez fidèle à votre Bible de Cohérence sur chaque page.',
        },
      ],
      keyTakeaways: [
        'Définir un indicateur hebdomadaire simple et suivre la progression.',
        'Capitaliser sur chaque retour lecteur pour renforcer l’ouvrage.',
      ],
      practicalExercise: 'Listez vos 3 actions prioritaires pour les 7 prochains jours.',
      status: 'written',
    };

    onUpdateProject((prev) => ({
      ...prev,
      chapters: [...prev.chapters, newChapter],
      updatedAt: Date.now(),
    }));
    setSelectedView(newId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Colonne Sommaire & Pagination 70+ pages */}
      <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-4 lg:sticky lg:top-20 space-y-4">
        <div className="space-y-2 pb-3 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-stone-500">PAGINATION LIVE</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                pagination.meetsMinimum70
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[#C2410C] dark:text-[#FB923C]'
              }`}
            >
              {pagination.totalPages} pages
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                pagination.meetsMinimum70 ? 'bg-emerald-600' : 'bg-[#C2410C]'
              }`}
              style={{ width: `${Math.min(100, Math.round((pagination.totalPages / 70) * 100))}%` }}
            />
          </div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            {pagination.meetsMinimum70
              ? 'Seuil minimum de 70 pages atteint.'
              : `Encore ${pagination.pagesRemainingTo70} pages pour atteindre le seuil de 70 pages.`}
          </p>
        </div>

        {/* Actions génération batch */}
        <div className="space-y-2">
          {missingCount > 0 && (
            <button
              type="button"
              disabled={Boolean(batchGeneratingStatus)}
              onClick={onGenerateAllMissingChapters}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white cursor-pointer"
            >
              {batchGeneratingStatus ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="truncate">{batchGeneratingStatus}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Rédiger les {missingCount} chapitres restants</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleAddExtraChapter}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Ajouter un chapitre (+6 pages)</span>
          </button>
        </div>

        {/* Arborescence Sommaire avec pages exactes */}
        <div className="space-y-1 max-h-[56vh] overflow-y-auto pr-1">
          <div className="text-[11px] font-mono font-semibold text-stone-400 px-2 pt-1">
            SOMMAIRE
          </div>

          <button
            type="button"
            onClick={() => setSelectedView('toc')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-left cursor-pointer ${
              selectedView === 'toc'
                ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] font-semibold'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <span className="truncate">Sommaire complet</span>
            <span className="font-mono text-[11px] opacity-70">p. 3</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedView('preface')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-left cursor-pointer ${
              selectedView === 'preface'
                ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] font-semibold'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <span className="truncate">Avant-propos</span>
            <span className="font-mono text-[11px] opacity-70">
              p. {pagination.entries.find((e) => e.id === 'page-preface')?.startPage || 5}
            </span>
          </button>

          {project.chapters.map((ch) => {
            const active = selectedView === ch.id;
            const startP = pagination.chapterStartPages[ch.id] || '-';
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedView(ch.id)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left cursor-pointer ${
                  active
                    ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] font-semibold'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {ch.status === 'written' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                  ) : ch.status === 'generating' ? (
                    <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin text-[#C2410C]" />
                  ) : (
                    <span className="w-3.5 h-3.5 shrink-0 rounded-full border border-stone-400" />
                  )}
                  <span className="truncate">
                    Ch.{ch.number} · {ch.title}
                  </span>
                </div>
                <span className="font-mono text-[11px] opacity-70 shrink-0 tabular-nums">
                  p. {startP}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedView('conclusion')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-left cursor-pointer ${
              selectedView === 'conclusion'
                ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] font-semibold'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <span className="truncate">Conclusion & Plan d’action</span>
            <span className="font-mono text-[11px] opacity-70">
              p. {pagination.entries.find((e) => e.id === 'page-conclusion')?.startPage || '-'}
            </span>
          </button>
        </div>
      </aside>

      {/* Zone Principale : Lecteur paginé ou Éditeur + Sélection d'images */}
      <main className="lg:col-span-8 xl:col-span-9 space-y-4">
        {/* Barre d'outils vue */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('reader')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'reader'
                  ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414]'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Aperçu Livre & Illustrations</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'edit'
                  ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414]'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Éditer le texte & médias</span>
            </button>
          </div>

          {selectedChapter && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({
                    kind: 'chapter',
                    chapterId: selectedChapter.id,
                    label: `Chapitre ${selectedChapter.number} : ${selectedChapter.title}`,
                    currentId: selectedChapter.imageId,
                  })
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#C2410C]/40 text-[#C2410C] dark:text-[#FB923C] hover:bg-[#C2410C]/10 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Sélectionner l’image du chapitre</span>
              </button>

              <button
                type="button"
                disabled={selectedChapter.status === 'generating'}
                onClick={() => onGenerateChapter(selectedChapter.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white cursor-pointer"
              >
                {selectedChapter.status === 'generating' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {selectedChapter.status === 'written' ? 'Régénérer par IA' : 'Rédiger ce chapitre'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Contenu : Sommaire complet */}
        {selectedView === 'toc' && (
          <article className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-8 sm:p-12 shadow-sm space-y-6">
            <div className="border-b border-stone-200 dark:border-stone-800 pb-5">
              <div className="text-xs font-mono text-[#C2410C] dark:text-[#FB923C]">
                PAGES 3 – {2 + pagination.tocPages} · TOTAL {pagination.totalPages} PAGES
              </div>
              <h2 className="text-3xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
                Sommaire de l’ouvrage
              </h2>
            </div>

            <div className="space-y-3">
              {pagination.entries
                .filter((e) => e.kind !== 'cover' && e.kind !== 'copyright' && e.kind !== 'toc')
                .map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      if (entry.kind === 'preface') setSelectedView('preface');
                      else if (entry.kind === 'conclusion') setSelectedView('conclusion');
                      else if (entry.chapterId) setSelectedView(entry.chapterId);
                    }}
                    className={`w-full flex items-baseline justify-between gap-4 text-left py-1.5 border-b border-dotted border-stone-200 dark:border-stone-800 hover:text-[#C2410C] dark:hover:text-[#FB923C] cursor-pointer ${
                      entry.kind === 'section'
                        ? 'pl-6 text-xs text-stone-600 dark:text-stone-400'
                        : 'text-sm font-semibold text-[#141414] dark:text-stone-100 pt-2'
                    }`}
                  >
                    <span>{entry.label}</span>
                    <span className="font-mono text-xs tabular-nums shrink-0">
                      Page {entry.startPage}
                    </span>
                  </button>
                ))}
            </div>
          </article>
        )}

        {/* Avant-propos ou Conclusion */}
        {(selectedView === 'preface' || selectedView === 'conclusion') && (
          <article className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-8 sm:p-12 shadow-sm space-y-6">
            <div className="border-b border-stone-200 dark:border-stone-800 pb-4 flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-serif-display font-bold text-[#141414] dark:text-white">
                {selectedView === 'preface' ? 'Avant-propos' : 'Conclusion & Feuille de route'}
              </h2>
              <span className="text-xs font-mono text-stone-500">
                Page{' '}
                {pagination.entries.find((e) => e.id === `page-${selectedView}`)?.startPage || '-'} /{' '}
                {pagination.totalPages}
              </span>
            </div>

            {mode === 'edit' ? (
              <textarea
                rows={14}
                value={selectedView === 'preface' ? project.preface : project.conclusion}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateProject((prev) => ({
                    ...prev,
                    [selectedView === 'preface' ? 'preface' : 'conclusion']: val,
                    updatedAt: Date.now(),
                  }));
                }}
                className="w-full p-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm leading-relaxed text-[#141414] dark:text-stone-100"
              />
            ) : (
              <div className="space-y-4 text-base leading-relaxed text-stone-800 dark:text-stone-200 max-w-[68ch]">
                {(selectedView === 'preface' ? project.preface : project.conclusion)
                  .split(/\n\n+/)
                  .map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
              </div>
            )}
          </article>
        )}

        {/* Chapitre sélectionné */}
        {selectedChapter && (
          <article className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-12 shadow-sm space-y-8">
            {/* En-tête Chapitre */}
            <header className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#C2410C] dark:text-[#FB923C]">
                <span>CHAPITRE {selectedChapter.number}</span>
                <span className="text-stone-500 dark:text-stone-400">
                  Début page {pagination.chapterStartPages[selectedChapter.id]} sur {pagination.totalPages}
                </span>
              </div>

              {mode === 'edit' ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={selectedChapter.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateProject((prev) => ({
                        ...prev,
                        chapters: prev.chapters.map((c) =>
                          c.id === selectedChapter.id ? { ...c, title: val } : c
                        ),
                      }));
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-xl font-serif-display font-bold"
                  />
                  <input
                    type="text"
                    value={selectedChapter.objective}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateProject((prev) => ({
                        ...prev,
                        chapters: prev.chapters.map((c) =>
                          c.id === selectedChapter.id ? { ...c, objective: val } : c
                        ),
                      }));
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm"
                  />
                </div>
              ) : (
                <>
                  <h2 className="text-2xl sm:text-4xl font-serif-display font-bold text-[#141414] dark:text-white leading-tight">
                    {selectedChapter.title}
                  </h2>
                  <p className="text-base italic text-stone-600 dark:text-stone-400">
                    {selectedChapter.objective}
                  </p>
                </>
              )}
            </header>

            {/* Photo réelle d'ouverture du chapitre + bouton Sélectionner une image */}
            <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#0F1116]">
              {selectedChapter.imageId ? (
                <div className="relative">
                  <img
                    src={resolveMediaAsset(selectedChapter.imageId, project.customImages).src}
                    alt={resolveMediaAsset(selectedChapter.imageId, project.customImages).title}
                    className="w-full max-h-[340px] object-cover"
                  />
                  <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 dark:border-stone-800">
                    <span className="text-xs text-stone-600 dark:text-stone-400">
                      Illustration humaine :{' '}
                      <strong className="text-stone-900 dark:text-stone-100">
                        {resolveMediaAsset(selectedChapter.imageId, project.customImages).title}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPickerTarget({
                          kind: 'chapter',
                          chapterId: selectedChapter.id,
                          label: `Chapitre ${selectedChapter.number}`,
                          currentId: selectedChapter.imageId,
                        })
                      }
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Sélectionner une image</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-5 flex items-center justify-between gap-4">
                  <span className="text-xs text-stone-500">Aucune photo assignée en tête de chapitre.</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPickerTarget({
                        kind: 'chapter',
                        chapterId: selectedChapter.id,
                        label: `Chapitre ${selectedChapter.number}`,
                      })
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#C2410C] text-white cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Sélectionner une image</span>
                  </button>
                </div>
              )}
            </div>

            {/* Introduction */}
            {mode === 'edit' ? (
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1.5">
                  Introduction du chapitre
                </label>
                <textarea
                  rows={5}
                  value={selectedChapter.intro}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateProject((prev) => ({
                      ...prev,
                      chapters: prev.chapters.map((c) =>
                        c.id === selectedChapter.id ? { ...c, intro: val } : c
                      ),
                    }));
                  }}
                  className="w-full p-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm leading-relaxed"
                />
              </div>
            ) : (
              <div className="text-base leading-relaxed text-stone-800 dark:text-stone-200 max-w-[68ch]">
                {selectedChapter.intro}
              </div>
            )}

            {/* Sections du chapitre */}
            <div className="space-y-10 pt-2">
              {selectedChapter.sections.map((sec, sIdx) => {
                const secStart = pagination.sectionStartPages[sec.id];
                const secMedia = sec.imageId
                  ? resolveMediaAsset(sec.imageId, project.customImages)
                  : null;
                const isExpanding = expandingSectionId === sec.id;

                return (
                  <section
                    key={sec.id}
                    className="pt-8 border-t border-stone-200 dark:border-stone-800 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-mono text-stone-400">
                          Section {selectedChapter.number}.{sIdx + 1} · Page {secStart || '-'}
                        </span>
                        {mode === 'edit' ? (
                          <input
                            type="text"
                            value={sec.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdateProject((prev) => ({
                                ...prev,
                                chapters: prev.chapters.map((c) =>
                                  c.id === selectedChapter.id
                                    ? {
                                        ...c,
                                        sections: c.sections.map((s) =>
                                          s.id === sec.id ? { ...s, title: val } : s
                                        ),
                                      }
                                    : c
                                ),
                              }));
                            }}
                            className="mt-1 w-full sm:w-[460px] px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-base font-bold"
                          />
                        ) : (
                          <h3 className="text-xl font-serif-display font-bold text-[#141414] dark:text-white mt-0.5">
                            {selectedChapter.number}.{sIdx + 1} {sec.title}
                          </h3>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPickerTarget({
                              kind: 'section',
                              chapterId: selectedChapter.id,
                              sectionId: sec.id,
                              label: `${selectedChapter.number}.${sIdx + 1} ${sec.title}`,
                              currentId: sec.imageId,
                            })
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-[#C2410C]" />
                          <span>{secMedia ? 'Changer l’image' : 'Sélectionner une image'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isExpanding}
                          onClick={() => onExpandSection(selectedChapter.id, sec.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                        >
                          {isExpanding ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="w-3.5 h-3.5 text-[#C2410C]" />
                          )}
                          <span>Approfondir (+pages)</span>
                        </button>
                      </div>
                    </div>

                    {/* Image insérée dans cette section */}
                    {secMedia && (
                      <figure className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#0F1116]">
                        <img
                          src={secMedia.src}
                          alt={secMedia.title}
                          className="w-full max-h-[300px] object-cover"
                        />
                        <figcaption className="px-4 py-2.5 text-xs text-stone-600 dark:text-stone-400 border-t border-stone-200 dark:border-stone-800">
                          {sec.imageCaption || secMedia.title}
                        </figcaption>
                      </figure>
                    )}

                    {/* Texte de la section */}
                    {mode === 'edit' ? (
                      <div className="space-y-3">
                        <textarea
                          rows={10}
                          value={sec.content}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateProject((prev) => ({
                              ...prev,
                              chapters: prev.chapters.map((c) =>
                                c.id === selectedChapter.id
                                  ? {
                                      ...c,
                                      sections: c.sections.map((s) =>
                                        s.id === sec.id ? { ...s, content: val } : s
                                      ),
                                    }
                                  : c
                              ),
                            }));
                          }}
                          className="w-full p-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm leading-relaxed"
                        />
                        <input
                          type="text"
                          value={sec.callout}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateProject((prev) => ({
                              ...prev,
                              chapters: prev.chapters.map((c) =>
                                c.id === selectedChapter.id
                                  ? {
                                      ...c,
                                      sections: c.sections.map((s) =>
                                        s.id === sec.id ? { ...s, callout: val } : s
                                      ),
                                    }
                                  : c
                              ),
                            }));
                          }}
                          placeholder="Point clé à retenir..."
                          className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-xs font-medium"
                        />
                      </div>
                    ) : (
                      <div className="space-y-4 text-base leading-relaxed text-stone-800 dark:text-stone-200 max-w-[68ch]">
                        {sec.content.split(/\n\n+/).map((p, idx) => (
                          <p key={idx}>{p}</p>
                        ))}
                        {sec.callout && (
                          <div className="rounded-xl bg-[#FAF4E8] dark:bg-[#1E1A14] border border-[#E6D5B8] dark:border-[#4A3B22] p-4 text-sm font-medium text-[#7C2D12] dark:text-[#FDBA74]">
                            {sec.callout}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Illustration pédagogique intégrée dans la bonne section */}
                    {selectedChapter.diagram && selectedChapter.diagram.sectionIndex === sIdx && (
                      <PedagogicalDiagramView diagram={selectedChapter.diagram} />
                    )}
                  </section>
                );
              })}
            </div>

            {/* Points clés & Exercice pratique du chapitre */}
            <footer className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#0F1116] p-6 space-y-4">
              <div className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
                SYNTHÈSE & MISE EN PRATIQUE · CHAPITRE {selectedChapter.number}
              </div>
              <ul className="space-y-2 text-sm text-stone-700 dark:text-stone-300">
                {selectedChapter.keyTakeaways.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 text-sm text-stone-800 dark:text-stone-200">
                <strong>Exercice : </strong>
                {selectedChapter.practicalExercise}
              </div>
            </footer>
          </article>
        )}
      </main>

      <ImagePickerModal
        isOpen={Boolean(pickerTarget)}
        targetLabel={pickerTarget?.label || ''}
        currentImageId={pickerTarget?.currentId}
        customImages={project.customImages}
        onSelect={handleImagePicked}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
};
