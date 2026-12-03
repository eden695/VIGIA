import React, { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import { EbookProject, PlatformAdaptation } from '../types';
import { apiPost } from '../services/starterProject';

interface MarketingPlatformsViewProps {
  project: EbookProject;
  onUpdateProject: (updater: (prev: EbookProject) => EbookProject) => void;
  onNotify: (msg: string) => void;
}

const PLATFORMS = [
  'Amazon KDP',
  'Gumroad',
  'Systeme.io',
  'Carrousel LinkedIn',
  'TikTok / Instagram Reels',
  'Script Vidéo YouTube',
  'Séquence 3 E-mails Lancement',
  'Page de vente HTML complète',
];

export const MarketingPlatformsView: React.FC<MarketingPlatformsViewProps> = ({
  project,
  onUpdateProject,
  onNotify,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState(PLATFORMS[0]);
  const [customFormatNote, setCustomFormatNote] = useState('');
  const [adapting, setAdapting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  const applyCommercialTitle = (title: string, subtitle: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      bible: {
        ...prev.bible,
        title,
        subtitle,
      },
      updatedAt: Date.now(),
    }));
    onNotify(`Titre commercial « ${title} » appliqué partout (couverture 3D, kits 16:9/9:16 et PDF).`);
  };

  const handleGenerateAdaptation = async () => {
    setAdapting(true);
    try {
      const res = await apiPost<Omit<PlatformAdaptation, 'id' | 'platform' | 'formatLabel' | 'createdAt'>>(
        '/api/ebook/adapt',
        {
          bible: project.bible,
          marketing: project.marketing,
          platform: selectedPlatform,
          formatGoal: customFormatNote || 'Publication prête à convertir',
          customInstruction: customFormatNote,
        }
      );

      const newAdapt: PlatformAdaptation = {
        id: `adapt-${Date.now()}`,
        platform: selectedPlatform,
        formatLabel: customFormatNote || 'Pack complet cohérent',
        headline: res.headline,
        subheadline: res.subheadline,
        bodyCopy: res.bodyCopy,
        bulletPoints: res.bulletPoints || [],
        hashtagsOrTags: res.hashtagsOrTags || [],
        videoOrSlideBeat: res.videoOrSlideBeat || [],
        cta: res.cta,
        createdAt: Date.now(),
      };

      onUpdateProject((prev) => ({
        ...prev,
        adaptations: [newAdapt, ...prev.adaptations],
        updatedAt: Date.now(),
      }));
      onNotify(`Déclinaison ${selectedPlatform} générée avec cohérence verrouillée.`);
    } catch (err: any) {
      onNotify(err?.message || 'Impossible de générer la déclinaison.');
    } finally {
      setAdapting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* 1. Propositions de titres commerciaux */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-5">
        <div>
          <span className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
            PROPOSITIONS DE TITRES COMMERCIAUX
          </span>
          <h2 className="text-2xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
            Choisissez ou testez votre positionnement vendeur
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {project.marketing.commercialTitles.map((opt, idx) => {
            const isCurrent = opt.title.trim().toLowerCase() === project.bible.title.trim().toLowerCase();
            return (
              <div
                key={idx}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                  isCurrent
                    ? 'border-[#C2410C] bg-[#FAF6EE] dark:bg-[#221A14]'
                    : 'border-stone-200 dark:border-stone-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="text-[11px] font-mono text-stone-500">{opt.angle}</div>
                  <h3 className="text-lg font-serif-display font-bold text-[#141414] dark:text-white">
                    {opt.title}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    {opt.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => applyCommercialTitle(opt.title, opt.subtitle)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    isCurrent
                      ? 'bg-[#C2410C] text-white'
                      : 'border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  {isCurrent && <Check className="w-3.5 h-3.5" />}
                  <span>{isCurrent ? 'Titre actif sur le livre' : 'Appliquer au livre'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Description de vente + Argumentaire marketing */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
                DESCRIPTION DE VENTE
              </span>
              <h3 className="text-xl font-serif-display font-bold text-[#141414] dark:text-white mt-0.5">
                Texte commercial prêt à publier
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                copyText(
                  'sales-desc',
                  `${project.marketing.hookHeadline}\n\n${project.marketing.salesDescription}`
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-300 dark:border-stone-700 cursor-pointer"
            >
              {copiedId === 'sales-desc' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'sales-desc' ? 'Copié' : 'Copier'}</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
              Accroche principale
            </label>
            <input
              type="text"
              value={project.marketing.hookHeadline}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  marketing: { ...prev.marketing, hookHeadline: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
              Description détaillée
            </label>
            <textarea
              rows={11}
              value={project.marketing.salesDescription}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  marketing: { ...prev.marketing, salesDescription: e.target.value },
                }))
              }
              className="w-full p-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm leading-relaxed"
            />
          </div>
        </div>

        {/* Argumentaire Marketing */}
        <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-5">
          <div>
            <span className="text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
              ARGUMENTAIRE DE CONVERSION
            </span>
            <h3 className="text-xl font-serif-display font-bold text-[#141414] dark:text-white mt-0.5">
              Structure PAS / AIDA & Objections
            </h3>
          </div>

          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-[#FAF9F6] dark:bg-[#0F1116] border border-stone-200 dark:border-stone-800">
              <div className="text-xs font-mono font-semibold text-stone-500">AVATAR ACHETEUR</div>
              <p className="mt-1 text-stone-800 dark:text-stone-200 leading-relaxed">
                {project.marketing.marketingPitch.avatarSummary}
              </p>
            </div>

            <div>
              <div className="text-xs font-mono font-semibold text-stone-500 mb-2">
                DOULEURS RÉSOLUES
              </div>
              <ul className="space-y-1.5 text-xs text-stone-700 dark:text-stone-300">
                {project.marketing.marketingPitch.painPoints.map((pt, i) => (
                  <li key={i}>• {pt}</li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-mono font-semibold text-stone-500 mb-2">
                BÉNÉFICES CLÉS
              </div>
              <ul className="space-y-1.5 text-xs text-stone-700 dark:text-stone-300">
                {project.marketing.marketingPitch.keyBenefits.map((b, i) => (
                  <li key={i}>• {b}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono font-semibold text-stone-500">
                RÉPONSES AUX OBJECTIONS
              </div>
              {project.marketing.marketingPitch.objections.map((obj, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl border border-stone-200 dark:border-stone-800 text-xs space-y-1"
                >
                  <div className="font-bold text-[#141414] dark:text-white">« {obj.objection} »</div>
                  <div className="text-stone-600 dark:text-stone-400">{obj.answer}</div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[#FAF4E8] dark:bg-[#1E1A14] border border-[#E6D5B8] dark:border-[#4A3B22] text-xs space-y-1.5">
              <div className="font-bold text-[#9A3412] dark:text-[#FDBA74]">Stack Bonus & Garantie</div>
              {project.marketing.marketingPitch.bonusStack.map((b, i) => (
                <div key={i}>+ {b}</div>
              ))}
              <div className="pt-1 font-semibold">{project.marketing.marketingPitch.guarantee}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Bible de Cohérence + Déclinaisons Multi-Plateformes */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <Lock className="w-3.5 h-3.5" />
              <span>BIBLE DE COHÉRENCE & MULTI-PLATEFORMES</span>
            </div>
            <h2 className="text-2xl font-serif-display font-bold text-[#141414] dark:text-white mt-1">
              Même promesse, même message — adapté à chaque format et plateforme
            </h2>
          </div>
        </div>

        {/* Édition directe de la Bible verrouillée */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-[#FAF9F6] dark:bg-[#0F1116] border border-stone-200 dark:border-stone-800">
          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">PROMESSE VERROUILLÉE</label>
            <input
              type="text"
              value={project.bible.corePromise}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  bible: { ...prev.bible, corePromise: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#14161B] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">PRIX OFFRE</label>
            <input
              type="text"
              value={project.bible.offerPrice}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  bible: { ...prev.bible, offerPrice: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#14161B] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">CTA UNIVERSEL</label>
            <input
              type="text"
              value={project.bible.ctaText}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  bible: { ...prev.bible, ctaText: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#14161B] text-xs"
            />
          </div>
        </div>

        {/* Générateur de déclinaison cohérente */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-4">
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              Plateforme ou format cible
            </label>
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm"
            >
              {PLATFORMS.map((pl) => (
                <option key={pl} value={pl}>
                  {pl}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              Précision de format (optionnel)
            </label>
            <input
              type="text"
              value={customFormatNote}
              onChange={(e) => setCustomFormatNote(e.target.value)}
              placeholder="Ex : Carrousel 7 slides, post court, ou script 30 secondes"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-sm"
            />
          </div>

          <div className="lg:col-span-3">
            <button
              type="button"
              disabled={adapting}
              onClick={handleGenerateAdaptation}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white cursor-pointer"
            >
              {adapting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Adaptation...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Adapter avec cohérence</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Liste des adaptations générées */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          {project.adaptations.map((ad) => (
            <div
              key={ad.id}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#0F1116] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#C2410C] dark:text-[#FB923C]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{ad.platform}</span>
                  <span>·</span>
                  <span className="text-stone-500 font-normal">{ad.formatLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(ad.id, `${ad.headline}\n${ad.subheadline}\n\n${ad.bodyCopy}\n\n${ad.cta}`)
                  }
                  className="text-xs text-stone-500 hover:text-stone-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === ad.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === ad.id ? 'Copié' : 'Copier'}</span>
                </button>
              </div>

              <h4 className="text-base font-serif-display font-bold text-[#141414] dark:text-white">
                {ad.headline}
              </h4>
              <p className="text-xs font-medium text-stone-600 dark:text-stone-400">{ad.subheadline}</p>
              <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed whitespace-pre-line max-h-40 overflow-y-auto">
                {ad.bodyCopy}
              </p>

              {ad.videoOrSlideBeat.length > 0 && (
                <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="text-[11px] font-mono text-stone-500">DÉCOUPAGE SCÈNES / SLIDES</div>
                  {ad.videoOrSlideBeat.slice(0, 4).map((beat, bi) => (
                    <div key={bi} className="text-[11px] text-stone-600 dark:text-stone-400">
                      <strong>{beat.step} :</strong> {beat.spokenOrText}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                CTA : {ad.cta}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
