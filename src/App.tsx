import React, { useEffect, useMemo, useState } from 'react';
import { BookChapter, EbookProject, StudioTab } from './types';
import { computePagination } from './services/pagination';
import { pickDefaultImageForCategory } from './services/mediaLibrary';
import { apiGet, apiPost, createStarterProject } from './services/starterProject';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { BookEditorReader } from './components/BookEditorReader';
import { VisualStudio3D } from './components/VisualStudio3D';
import { MarketingPlatformsView } from './components/MarketingPlatformsView';
import { VideoExportView } from './components/VideoExportView';
import { UniversalAssistantDrawer } from './components/UniversalAssistantDrawer';

const STORAGE_KEY = 'vigia_edition_projects_v1';
const THEME_KEY = 'vigia_edition_theme_v1';

export function App() {
  const [projects, setProjects] = useState<EbookProject[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback to starter
    }
    return [createStarterProject()];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => projects[0]?.id || 'proj-vigia-starter');
  const [activeTab, setActiveTab] = useState<StudioTab>('dashboard');
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem(THEME_KEY) === 'dark');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isGeneratingBlueprint, setIsGeneratingBlueprint] = useState(false);
  const [batchGeneratingStatus, setBatchGeneratingStatus] = useState<string | null>(null);
  const [expandingSectionId, setExpandingSectionId] = useState<string | null>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const pagination = useMemo(() => computePagination(activeProject), [activeProject]);

  useEffect(() => {
    const html = document.documentElement;
    if (isDark) {
      html.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      html.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [isDark]);

  // Chargement initial depuis la persistance serveur si disponible
  useEffect(() => {
    apiGet<{ projects: EbookProject[] }>('/api/projects')
      .then((res) => {
        if (Array.isArray(res.projects) && res.projects.length > 0) {
          setProjects(res.projects);
          setActiveProjectId(res.projects[0].id);
        }
      })
      .catch(() => {});
  }, []);

  // Persistance automatique locale + serveur (debounced)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore quota
    }
    const timer = setTimeout(() => {
      apiPost('/api/projects', { projects }).catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [projects]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  const updateActiveProject = (updater: (prev: EbookProject) => EbookProject) => {
    setProjects((prevList) =>
      prevList.map((p) => (p.id === activeProject.id ? updater(p) : p))
    );
  };

  const writeSingleChapter = async (projectSnapshot: EbookProject, chapter: BookChapter) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectSnapshot.id
          ? {
              ...p,
              chapters: p.chapters.map((c) =>
                c.id === chapter.id ? { ...c, status: 'generating' } : c
              ),
            }
          : p
      )
    );

    const res = await apiPost<{
      intro: string;
      sections: Array<{ title: string; content: string; callout: string }>;
      keyTakeaways: string[];
      practicalExercise: string;
      diagram: {
        type: any;
        title: string;
        caption: string;
        sectionIndex: number;
        items: Array<{ label: string; detail: string; metric: string }>;
      };
    }>('/api/ebook/chapter', {
      bible: projectSnapshot.bible,
      chapterOutline: {
        number: chapter.number,
        title: chapter.title,
        objective: chapter.objective,
        diagramType: chapter.diagram?.type || 'process',
        diagramFocus: chapter.diagram?.title || chapter.title,
        sections: chapter.sections.map((s) => ({ title: s.title, focus: s.focus })),
      },
      allChapterTitles: projectSnapshot.chapters.map((c) => `${c.number}. ${c.title}`),
    });

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectSnapshot.id) return p;
        return {
          ...p,
          updatedAt: Date.now(),
          chapters: p.chapters.map((c) => {
            if (c.id !== chapter.id) return c;
            return {
              ...c,
              intro: res.intro || c.intro,
              sections: (res.sections || []).map((sec, idx) => ({
                id: c.sections[idx]?.id || `${c.id}-sec-${idx + 1}`,
                title: sec.title || c.sections[idx]?.title || `Section ${idx + 1}`,
                focus: c.sections[idx]?.focus || '',
                content: sec.content || '',
                callout: sec.callout || '',
                imageId:
                  c.sections[idx]?.imageId ??
                  (idx === 0 ? pickDefaultImageForCategory(c.recommendedPhotoCategory) : undefined),
                imageCaption: c.sections[idx]?.imageCaption,
              })),
              keyTakeaways: res.keyTakeaways || [],
              practicalExercise: res.practicalExercise || '',
              diagram: res.diagram
                ? {
                    id: `diag-${c.id}`,
                    type: res.diagram.type || 'process',
                    title: res.diagram.title || c.title,
                    caption: res.diagram.caption || `Illustration — Chapitre ${c.number}`,
                    sectionIndex: Math.min(
                      Math.max(0, res.diagram.sectionIndex ?? 1),
                      Math.max(0, (res.sections?.length || 1) - 1)
                    ),
                    items: res.diagram.items || [],
                  }
                : c.diagram,
              status: 'written',
            };
          }),
        };
      })
    );
  };

  const handleGenerateChapter = async (chapterId: string) => {
    const ch = activeProject.chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    try {
      await writeSingleChapter(activeProject, ch);
      notify(`Chapitre ${ch.number} rédigé avec illustration pédagogique.`);
    } catch (err: any) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProject.id
            ? {
                ...p,
                chapters: p.chapters.map((c) =>
                  c.id === chapterId ? { ...c, status: 'outline' } : c
                ),
              }
            : p
        )
      );
      notify(err?.message || 'Erreur lors de la rédaction du chapitre.');
    }
  };

  const handleGenerateAllMissingChapters = async (targetProject?: EbookProject) => {
    const proj = targetProject || activeProject;
    const pending = proj.chapters.filter((c) => c.status !== 'written');
    if (pending.length === 0) return;

    for (let i = 0; i < pending.length; i++) {
      const ch = pending[i];
      setBatchGeneratingStatus(`Chapitre ${ch.number}/${proj.chapters.length}...`);
      try {
        await writeSingleChapter(proj, ch);
      } catch (err: any) {
        notify(`Chapitre ${ch.number} interrompu : ${err?.message || 'Erreur API'}`);
        break;
      }
    }
    setBatchGeneratingStatus(null);
    notify('Rédaction complète du manuscrit 70+ pages terminée.');
  };

  const handleExpandSection = async (chapterId: string, sectionId: string) => {
    const ch = activeProject.chapters.find((c) => c.id === chapterId);
    const sec = ch?.sections.find((s) => s.id === sectionId);
    if (!ch || !sec) return;
    setExpandingSectionId(sectionId);
    try {
      const res = await apiPost<{ expandedContent: string }>('/api/ebook/expand', {
        bible: activeProject.bible,
        chapterTitle: ch.title,
        sectionTitle: sec.title,
        currentContent: sec.content,
      });
      if (res.expandedContent) {
        updateActiveProject((prev) => ({
          ...prev,
          chapters: prev.chapters.map((c) =>
            c.id === chapterId
              ? {
                  ...c,
                  sections: c.sections.map((s) =>
                    s.id === sectionId ? { ...s, content: res.expandedContent } : s
                  ),
                }
              : c
          ),
          updatedAt: Date.now(),
        }));
        notify(`Section « ${sec.title} » approfondie.`);
      }
    } catch (err: any) {
      notify(err?.message || 'Impossible d’enrichir cette section.');
    } finally {
      setExpandingSectionId(null);
    }
  };

  const handleCreateFromAI = async (form: {
    topic: string;
    audience: string;
    tone: string;
    primaryPlatform: string;
    authorName: string;
    promise: string;
  }) => {
    setIsGeneratingBlueprint(true);
    try {
      const blueprint = await apiPost<any>('/api/ebook/blueprint', form);
      const newId = `proj-${Date.now()}`;
      const newChapters: BookChapter[] = (blueprint.chapters || []).map((ch: any, idx: number) => ({
        id: `${newId}-ch-${idx + 1}`,
        number: ch.number || idx + 1,
        title: ch.title || `Chapitre ${idx + 1}`,
        objective: ch.objective || '',
        intro: '',
        recommendedPhotoCategory: ch.recommendedPhotoCategory || 'entrepreneur',
        imageId: pickDefaultImageForCategory(ch.recommendedPhotoCategory),
        diagram: {
          id: `diag-${newId}-${idx + 1}`,
          type: ch.diagramType || 'process',
          title: ch.diagramFocus || ch.title,
          caption: `Illustration pédagogique — Chapitre ${idx + 1}`,
          sectionIndex: 1,
          items: [
            { label: 'Fondation', detail: ch.objective || 'Cadre clé', metric: 'Étape 1' },
            { label: 'Déploiement', detail: 'Mise en pratique terrain', metric: 'Étape 2' },
            { label: 'Validation', detail: 'Mesure des résultats', metric: 'Étape 3' },
          ],
        },
        sections: (ch.sections || []).map((s: any, sIdx: number) => ({
          id: `${newId}-ch-${idx + 1}-s-${sIdx + 1}`,
          title: s.title,
          focus: s.focus || '',
          content: `${s.focus || ''}\n\n(Cliquez sur « Rédiger les chapitres restants » ou laissez la rédaction automatique se terminer pour remplir intégralement cette section de 600+ mots.)`,
          callout: s.focus || '',
          imageId: sIdx === 0 ? pickDefaultImageForCategory(ch.recommendedPhotoCategory) : undefined,
        })),
        keyTakeaways: [],
        practicalExercise: '',
        status: 'outline',
      }));

      const newProject: EbookProject = {
        id: newId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        topic: form.topic,
        bible: {
          ...blueprint.bible,
          authorName: form.authorName || 'Éditions VIGIA',
          primaryPlatform: form.primaryPlatform,
        },
        preface: blueprint.preface || '',
        conclusion: `Vous arrivez au terme de « ${blueprint.bible?.title || form.topic} ». Mettez dès aujourd’hui en application les exercices de chaque chapitre en restant fidèle à votre plan d’action.`,
        chapters: newChapters,
        marketing: blueprint.marketing,
        cover: {
          theme: 'ivory-terracotta',
          coverImageId: pickDefaultImageForCategory(newChapters[0]?.recommendedPhotoCategory),
          badgeText: 'ÉDITION COMPLÈTE · 70+ PAGES',
          editionLabel: 'COLLECTION RÉFÉRENCE',
          promo16x9ImageId: 'img-team-workshop',
          promo9x16ImageId: 'img-creator-studio',
          promoHook: blueprint.marketing?.hookHeadline || blueprint.bible?.corePromise,
          promoCta: `${blueprint.bible?.ctaText || 'Télécharger maintenant'} · ${blueprint.bible?.offerPrice || '37 €'}`,
          promoBenefits: (blueprint.marketing?.marketingPitch?.keyBenefits || []).slice(0, 3),
        },
        customImages: [],
        adaptations: [],
        videos: [
          {
            id: `vid-${Date.now()}`,
            title: 'Teaser Lancement Vertical (9:16)',
            format: '9:16',
            voiceoverScript: `${blueprint.marketing?.hookHeadline || ''} Découvrez ${blueprint.bible?.title}. ${blueprint.bible?.corePromise} ${blueprint.bible?.ctaText}.`,
            scenes: [
              {
                badge: 'NOUVELLE ÉDITION 70+ PAGES',
                title: blueprint.marketing?.hookHeadline || blueprint.bible?.title,
                subtitle: blueprint.bible?.subtitle || '',
              },
              {
                badge: 'MÉTHODE STRUCTURÉE',
                title: blueprint.bible?.title || form.topic,
                subtitle: blueprint.bible?.corePromise || '',
              },
              {
                badge: blueprint.bible?.offerPrice || '37 €',
                title: blueprint.bible?.ctaText || 'Télécharger maintenant',
                subtitle: form.authorName,
              },
            ],
            createdAt: Date.now(),
          },
        ],
        assistantHistory: [
          {
            id: `msg-init-${Date.now()}`,
            role: 'assistant',
            content: `Plan de « ${blueprint.bible?.title} » créé avec ${newChapters.length} chapitres calibrés pour 70+ pages. La rédaction automatique des chapitres démarre maintenant.`,
            timestamp: Date.now(),
          },
        ],
      };

      setProjects((prev) => [newProject, ...prev]);
      setActiveProjectId(newId);
      setActiveTab('editor');
      notify('Plan éditorial & Bible de Cohérence créés. Rédaction des chapitres lancée !');

      // Lancer la rédaction complète des chapitres automatiquement
      void handleGenerateAllMissingChapters(newProject);
    } catch (err: any) {
      notify(err?.message || 'Erreur lors de la création du plan IA.');
    } finally {
      setIsGeneratingBlueprint(false);
    }
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (id === activeProjectId && next[0]) {
        setActiveProjectId(next[0].id);
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#0D0F12] text-[#141414] dark:text-[#F4F3EE]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        totalPages={pagination.totalPages}
        projectTitle={activeProject.bible.title}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-[#141414] dark:bg-[#F4F3EE] text-white dark:text-[#141414] px-4 py-3 text-xs font-medium shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex-1">
        {activeTab === 'dashboard' && (
          <DashboardView
            projects={projects}
            activeProject={activeProject}
            pagination={pagination}
            isGeneratingBlueprint={isGeneratingBlueprint}
            onSelectProject={(id) => {
              setActiveProjectId(id);
              notify('Projet chargé dans le studio.');
            }}
            onDeleteProject={handleDeleteProject}
            onCreateFromAI={handleCreateFromAI}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'editor' && (
          <BookEditorReader
            project={activeProject}
            pagination={pagination}
            batchGeneratingStatus={batchGeneratingStatus}
            onUpdateProject={updateActiveProject}
            onGenerateChapter={handleGenerateChapter}
            onGenerateAllMissingChapters={() => handleGenerateAllMissingChapters()}
            onExpandSection={handleExpandSection}
            expandingSectionId={expandingSectionId}
          />
        )}

        {activeTab === 'visuals' && (
          <VisualStudio3D
            project={activeProject}
            onUpdateProject={updateActiveProject}
          />
        )}

        {activeTab === 'marketing' && (
          <MarketingPlatformsView
            project={activeProject}
            onUpdateProject={updateActiveProject}
            onNotify={notify}
          />
        )}

        {activeTab === 'export' && (
          <VideoExportView
            project={activeProject}
            pagination={pagination}
            onUpdateProject={updateActiveProject}
            onNotify={notify}
          />
        )}
      </div>

      <UniversalAssistantDrawer
        isOpen={assistantOpen}
        project={activeProject}
        onClose={() => setAssistantOpen(false)}
        onUpdateProject={updateActiveProject}
        onNotify={notify}
      />
    </div>
  );
}

export default App;
