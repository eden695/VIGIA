import React, { useState } from 'react';
import { Loader2, Send, Sparkles, X } from 'lucide-react';
import { EbookProject } from '../types';
import { apiPost } from '../services/starterProject';

interface UniversalAssistantDrawerProps {
  isOpen: boolean;
  project: EbookProject;
  onClose: () => void;
  onUpdateProject: (updater: (prev: EbookProject) => EbookProject) => void;
  onNotify: (msg: string) => void;
}

export const UniversalAssistantDrawer: React.FC<UniversalAssistantDrawerProps> = ({
  isOpen,
  project,
  onClose,
  onUpdateProject,
  onNotify,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const quickPrompts = [
    'Propose un meilleur angle pour la page de vente tout en gardant la même promesse',
    'Crée un script vidéo TikTok 9:16 de 15 secondes cohérent avec le livre',
    'Ajoute un nouveau chapitre sur l’automatisation des ventes après publication',
    'Adapte ce même e-book pour une offre LinkedIn B2B sans changer le prix',
  ];

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: Date.now(),
    };

    onUpdateProject((prev) => ({
      ...prev,
      assistantHistory: [...prev.assistantHistory, userMsg],
    }));
    if (!promptText) setInput('');
    setSending(true);

    try {
      const summary = {
        bible: project.bible,
        chaptersCount: project.chapters.length,
        chapterTitles: project.chapters.map((c) => `${c.number}. ${c.title}`),
        hookHeadline: project.marketing.hookHeadline,
      };

      const res = await apiPost<{
        reply: string;
        actionType: string;
        actionPayload: any;
      }>('/api/ebook/assistant', {
        message: text,
        projectSummary: summary,
        history: project.assistantHistory,
      });

      let actionAppliedLabel = '';

      if (res.actionType === 'update_bible' && res.actionPayload) {
        onUpdateProject((prev) => ({
          ...prev,
          bible: { ...prev.bible, ...res.actionPayload },
          updatedAt: Date.now(),
        }));
        actionAppliedLabel = 'Bible de Cohérence mise à jour';
      } else if (res.actionType === 'update_marketing' && res.actionPayload) {
        onUpdateProject((prev) => ({
          ...prev,
          marketing: { ...prev.marketing, ...res.actionPayload },
          updatedAt: Date.now(),
        }));
        actionAppliedLabel = 'Marketing & Argumentaire mis à jour';
      } else if (res.actionType === 'create_video_script' && res.actionPayload) {
        const p = res.actionPayload;
        onUpdateProject((prev) => ({
          ...prev,
          videos: [
            {
              id: `vid-${Date.now()}`,
              title: p.title || 'Nouvelle vidéo promotionnelle',
              format: p.format === '16:9' ? '16:9' : '9:16',
              voiceoverScript: p.voiceoverScript || '',
              scenes: Array.isArray(p.scenes) ? p.scenes : [],
              createdAt: Date.now(),
            },
            ...prev.videos,
          ],
          updatedAt: Date.now(),
        }));
        actionAppliedLabel = 'Script vidéo ajouté au Studio Vidéo';
      } else if (res.actionType === 'add_chapter' && res.actionPayload) {
        const p = res.actionPayload;
        onUpdateProject((prev) => {
          const nextNum = prev.chapters.length + 1;
          const newId = `ch-${Date.now()}`;
          return {
            ...prev,
            chapters: [
              ...prev.chapters,
              {
                id: newId,
                number: nextNum,
                title: p.title || `Chapitre ${nextNum}`,
                objective: p.objective || '',
                intro: p.intro || '',
                recommendedPhotoCategory: 'entrepreneur',
                imageId: 'img-entrepreneur-portrait',
                sections: (p.sections || []).map((s: any, idx: number) => ({
                  id: `${newId}-s-${idx}`,
                  title: s.title || `Section ${idx + 1}`,
                  focus: '',
                  content: s.content || '',
                  callout: s.callout || '',
                })),
                keyTakeaways: Array.isArray(p.keyTakeaways) ? p.keyTakeaways : [],
                practicalExercise: p.practicalExercise || '',
                status: 'written',
              },
            ],
            updatedAt: Date.now(),
          };
        });
        actionAppliedLabel = 'Nouveau chapitre ajouté au manuscrit';
      } else if (res.actionType === 'add_adaptation' && res.actionPayload) {
        const p = res.actionPayload;
        onUpdateProject((prev) => ({
          ...prev,
          adaptations: [
            {
              id: `adapt-${Date.now()}`,
              platform: p.platform || 'Multi-plateforme',
              formatLabel: p.formatLabel || 'Sur mesure',
              headline: p.headline || prev.bible.title,
              subheadline: p.subheadline || prev.bible.subtitle,
              bodyCopy: p.bodyCopy || '',
              bulletPoints: Array.isArray(p.bulletPoints) ? p.bulletPoints : [],
              hashtagsOrTags: [],
              videoOrSlideBeat: [],
              cta: p.cta || prev.bible.ctaText,
              createdAt: Date.now(),
            },
            ...prev.adaptations,
          ],
          updatedAt: Date.now(),
        }));
        actionAppliedLabel = 'Adaptation plateforme ajoutée';
      }

      if (actionAppliedLabel) {
        onNotify(actionAppliedLabel);
      }

      onUpdateProject((prev) => ({
        ...prev,
        assistantHistory: [
          ...prev.assistantHistory,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: res.reply,
            actionSummary: actionAppliedLabel || undefined,
            timestamp: Date.now(),
          },
        ],
      }));
    } catch (err: any) {
      onUpdateProject((prev) => ({
        ...prev,
        assistantHistory: [
          ...prev.assistantHistory,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: `Erreur lors du traitement : ${err?.message || 'Service indisponible'}`,
            timestamp: Date.now(),
          },
        ],
      }));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div className="w-full max-w-md h-full bg-[#FAF9F6] dark:bg-[#14161B] border-l border-stone-200 dark:border-stone-800 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C2410C]" />
            <div>
              <h3 className="text-sm font-serif-display font-bold text-[#141414] dark:text-white">
                Copilote Studio Universel
              </h3>
              <p className="text-[11px] text-stone-500">
                Cohérence verrouillée sur « {project.bible.title} »
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {project.assistantHistory.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl p-3.5 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'ml-8 bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414]'
                  : 'mr-4 bg-white dark:bg-[#1B1E26] border border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-200'
              }`}
            >
              <div className="whitespace-pre-line">{m.content}</div>
              {m.actionSummary && (
                <div className="mt-2 pt-2 border-t border-stone-200 dark:border-stone-700 text-[11px] font-mono text-[#C2410C] dark:text-[#FB923C]">
                  Action appliquée : {m.actionSummary}
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-stone-500 px-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Réflexion & vérification de cohérence...</span>
            </div>
          )}
        </div>

        {/* Suggestions rapides */}
        <div className="px-4 py-2 border-t border-stone-200 dark:border-stone-800 flex gap-1.5 overflow-x-auto">
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(qp)}
              className="shrink-0 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D24] text-[11px] text-stone-600 dark:text-stone-300 hover:border-[#C2410C] cursor-pointer"
            >
              {qp.slice(0, 38)}...
            </button>
          ))}
        </div>

        {/* Zone de saisie */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-stone-200 dark:border-stone-800 flex items-center gap-2 bg-white dark:bg-[#101216]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Demandez une réécriture, un format, une vidéo..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#0D0F12] text-xs"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="p-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-50 text-white cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
