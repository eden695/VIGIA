import React, { useState } from 'react';
import {
  ArrowRight,
  BookCheck,
  BookOpen,
  CheckCircle2,
  FolderOpen,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { EbookProject, PaginationSummary, StudioTab } from '../types';
import { resolveMediaAsset } from '../services/mediaLibrary';

interface DashboardViewProps {
  projects: EbookProject[];
  activeProject: EbookProject;
  pagination: PaginationSummary;
  isGeneratingBlueprint: boolean;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onCreateFromAI: (form: {
    topic: string;
    audience: string;
    tone: string;
    primaryPlatform: string;
    authorName: string;
    promise: string;
  }) => Promise<void>;
  onNavigateTab: (tab: StudioTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  projects,
  activeProject,
  pagination,
  isGeneratingBlueprint,
  onSelectProject,
  onDeleteProject,
  onCreateFromAI,
  onNavigateTab,
}) => {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Entrepreneurs, indépendants et créateurs francophones');
  const [tone, setTone] = useState('Autoritaire, chaleureux, concret et orienté résultats');
  const [primaryPlatform, setPrimaryPlatform] = useState('Gumroad / Amazon KDP / Systeme.io');
  const [authorName, setAuthorName] = useState(activeProject.bible.authorName || 'Éditions VIGIA');
  const [promise, setPromise] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const coverAsset = resolveMediaAsset(activeProject.cover.coverImageId, activeProject.customImages);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setFormError('Indiquez le sujet principal de votre futur e-book.');
      return;
    }
    setFormError(null);
    await onCreateFromAI({
      topic: topic.trim(),
      audience: audience.trim(),
      tone: tone.trim(),
      primaryPlatform: primaryPlatform.trim(),
      authorName: authorName.trim(),
      promise: promise.trim(),
    });
    setTopic('');
    setPromise('');
  };

  const writtenCount = activeProject.chapters.filter((c) => c.status === 'written').length;
  const pagePercent = Math.min(100, Math.round((pagination.totalPages / 70) * 100));

  const checklist = [
    {
      label: `Volume minimum 70 pages (${pagination.totalPages} pages calculées)`,
      ok: pagination.meetsMinimum70,
      tab: 'editor' as StudioTab,
    },
    {
      label: 'Images de personnes réelles & bouton de sélection',
      ok: true,
      tab: 'editor' as StudioTab,
    },
    {
      label: 'Illustrations pédagogiques intégrées aux sections',
      ok: activeProject.chapters.some((c) => Boolean(c.diagram)),
      tab: 'editor' as StudioTab,
    },
    {
      label: 'Couverture 3D professionnelle & thème éditorial',
      ok: Boolean(activeProject.cover.coverImageId),
      tab: 'visuals' as StudioTab,
    },
    {
      label: 'Kit visuel promotionnel 16:9 et adaptation 9:16',
      ok: Boolean(activeProject.cover.promo16x9ImageId && activeProject.cover.promo9x16ImageId),
      tab: 'visuals' as StudioTab,
    },
    {
      label: 'Titres commerciaux, description, argumentaire & vidéos',
      ok: activeProject.marketing.commercialTitles.length >= 3 && activeProject.videos.length >= 1,
      tab: 'marketing' as StudioTab,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Bandeau supérieur du projet actif */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400">
              <span className="text-[#C2410C] dark:text-[#FB923C] font-semibold">PROJET ACTIF</span>
              <span>·</span>
              <span>{writtenCount}/{activeProject.chapters.length} chapitres rédigés</span>
              <span>·</span>
              <span className="tabular-nums">{pagination.totalWords.toLocaleString('fr-FR')} mots</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif-display font-bold text-[#141414] dark:text-white mt-3">
              {activeProject.bible.title}
            </h1>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 mt-2 max-w-2xl leading-relaxed">
              {activeProject.bible.subtitle}
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-stone-200 dark:border-stone-800 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-stone-700 dark:text-stone-300">
                Conformité pagination (objectif min. 70 pages)
              </span>
              <span className="font-mono font-bold tabular-nums text-[#C2410C] dark:text-[#FB923C]">
                {pagination.totalPages} / 70 pages min.
              </span>
            </div>
            <div className="h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-[#C2410C] transition-all duration-500"
                style={{ width: `${pagePercent}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab('editor')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                Ouvrir le manuscrit & Sommaire
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('visuals')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                Couverture 3D & Kits 16:9 / 9:16
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('export')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#C2410C] hover:bg-[#9A3412] text-white transition-colors cursor-pointer"
              >
                <span>Vidéos & Export PDF</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Aperçu portrait + Checklist exigences */}
        <div className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center gap-4">
            <img
              src={coverAsset.src}
              alt={coverAsset.title}
              className="w-16 h-20 object-cover rounded-lg border border-stone-200 dark:border-stone-700 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-mono text-stone-500 dark:text-stone-400">AUTEUR & OFFRE</div>
              <div className="text-sm font-bold text-[#141414] dark:text-white truncate mt-0.5">
                {activeProject.bible.authorName}
              </div>
              <div className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Tarif : <span className="font-mono font-semibold">{activeProject.bible.offerPrice}</span> · {activeProject.bible.primaryPlatform}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-stone-200 dark:border-stone-800">
            <div className="text-xs font-mono font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Contrôle qualité de l’édition
            </div>
            {checklist.map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onNavigateTab(item.tab)}
                className="w-full flex items-center gap-2.5 text-left text-xs py-1 text-stone-700 dark:text-stone-300 hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors cursor-pointer"
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    item.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-400'
                  }`}
                />
                <span className="leading-snug">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Créateur IA d'un nouvel E-book 70+ pages + Bibliothèque Projets */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <Sparkles className="w-4 h-4" />
                <span>NOUVEL E-BOOK COMPLET (MIN. 70 PAGES)</span>
              </div>
              <h2 className="text-xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
                Créer un nouvel e-book vendable par IA
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Génère automatiquement la Bible de Cohérence, 5 titres commerciaux, l’argumentaire complet et 11 chapitres structurés prêts à rédiger.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Sujet ou concept exact de l’e-book *
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex : Lancer une agence de contenu B2B rentable en 90 jours"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm text-[#141414] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Public cible
                </label>
                <input
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm text-[#141414] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Nom d’auteur / Maison
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm text-[#141414] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Ton éditorial
                </label>
                <input
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm text-[#141414] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Plateforme de vente principale
                </label>
                <input
                  type="text"
                  value={primaryPlatform}
                  onChange={(e) => setPrimaryPlatform(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm text-[#141414] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Promesse commerciale souhaitée (optionnel)
              </label>
              <input
                type="text"
                value={promise}
                onChange={(e) => setPromise(e.target.value)}
                placeholder="Ex : Passer de zéro à 5 000 €/mois récurrents sans prospection à froid"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm text-[#141414] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40"
              />
            </div>
          </div>

          {formError && (
            <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-lg">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={isGeneratingBlueprint}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white transition-colors cursor-pointer"
          >
            {isGeneratingBlueprint ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Conception du plan 70+ pages & Bible de Cohérence...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Générer l’E-book & lancer la rédaction</span>
              </>
            )}
          </button>
        </form>

        {/* Liste des projets enregistrés */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
              <h3 className="text-base font-serif-display font-bold text-[#141414] dark:text-white">
                Vos projets sauvegardés
              </h3>
            </div>
            <span className="text-xs font-mono text-stone-500">{projects.length} projet(s)</span>
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {projects.map((p) => {
              const isActive = p.id === activeProject.id;
              const written = p.chapters.filter((c) => c.status === 'written').length;
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    isActive
                      ? 'border-[#C2410C] bg-[#FAF6EE] dark:bg-[#1B1815]'
                      : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectProject(p.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <BookCheck className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C2410C]' : 'text-stone-400'}`} />
                        <span className="text-sm font-bold text-[#141414] dark:text-white truncate">
                          {p.bible.title}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 line-clamp-1">
                        {p.topic}
                      </p>
                      <div className="text-[11px] font-mono text-stone-500 mt-2">
                        {written}/{p.chapters.length} chapitres · {p.bible.offerPrice}
                      </div>
                    </button>

                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        title="Supprimer ce projet"
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
