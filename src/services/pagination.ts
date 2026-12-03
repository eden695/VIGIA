import { EbookProject, PageMapEntry, PaginationSummary } from '../types';

// Calibrage éditorial réaliste format A5 / KDP 6x9" : ~250 mots/page + espace visuel pour photos et schémas
const WORDS_PER_PAGE = 245;

export function countWords(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function computePagination(project: EbookProject): PaginationSummary {
  const entries: PageMapEntry[] = [];
  const chapterStartPages: Record<string, number> = {};
  const sectionStartPages: Record<string, number> = {};

  // Page 1 : Couverture
  entries.push({
    id: 'page-cover',
    kind: 'cover',
    label: `Couverture — ${project.bible.title}`,
    startPage: 1,
    endPage: 1,
    pageCount: 1,
    wordCount: 0,
  });

  // Page 2 : Mentions éditoriales & Bible de promesse
  entries.push({
    id: 'page-copyright',
    kind: 'copyright',
    label: 'Page de garde & Droits d’auteur',
    startPage: 2,
    endPage: 2,
    pageCount: 1,
    wordCount: 80,
  });

  // Pages 3-4 : Sommaire dynamique (2 pages pour 11+ chapitres & 33+ sections)
  const tocItemCount = project.chapters.length + project.chapters.reduce((acc, c) => acc + c.sections.length, 0) + 2;
  const tocPages = tocItemCount > 24 ? 2 : 1;
  entries.push({
    id: 'page-toc',
    kind: 'toc',
    label: 'Sommaire détaillé',
    startPage: 3,
    endPage: 2 + tocPages,
    pageCount: tocPages,
    wordCount: tocItemCount * 6,
  });

  let cursor = 3 + tocPages;
  let totalWords = 0;

  // Avant-propos (minimum 2 pages éditoriales)
  const prefaceWords = countWords(project.preface);
  totalWords += prefaceWords;
  const prefacePages = Math.max(2, Math.ceil((prefaceWords + 120) / WORDS_PER_PAGE));
  entries.push({
    id: 'page-preface',
    kind: 'preface',
    label: 'Avant-propos & Mode d’emploi',
    startPage: cursor,
    endPage: cursor + prefacePages - 1,
    pageCount: prefacePages,
    wordCount: prefaceWords,
  });
  cursor += prefacePages;

  // Chapitres
  for (const chapter of project.chapters) {
    const chStart = cursor;
    chapterStartPages[chapter.id] = chStart;

    const introWords = countWords(chapter.intro);
    const takeawayWords = countWords(chapter.keyTakeaways.join(' '));
    const exerciseWords = countWords(chapter.practicalExercise);
    // Page d'ouverture du chapitre (titre + objectif + intro + visuel personne réelle)
    const chOpenPages = Math.max(1, Math.ceil((introWords + (chapter.imageId ? 150 : 60)) / WORDS_PER_PAGE));

    entries.push({
      id: `entry-ch-${chapter.id}`,
      kind: 'chapter',
      label: `Chapitre ${chapter.number} : ${chapter.title}`,
      chapterNumber: chapter.number,
      chapterId: chapter.id,
      startPage: chStart,
      endPage: chStart + chOpenPages - 1,
      pageCount: chOpenPages,
      wordCount: introWords,
    });

    totalWords += introWords + takeawayWords + exerciseWords;
    cursor += chOpenPages;

    chapter.sections.forEach((sec, idx) => {
      const secWords = countWords(sec.content) + countWords(sec.callout);
      totalWords += secWords;

      // Chaque section rédigée occupe au minimum 2 pages (ou ~1.7-2 pages selon densité + photo/schéma pédagogique)
      const hasSectionPhoto = Boolean(sec.imageId);
      const hasDiagramHere = Boolean(chapter.diagram && chapter.diagram.sectionIndex === idx);
      const visualWeight = (hasSectionPhoto ? 140 : 0) + (hasDiagramHere ? 190 : 0);
      const rawPages = Math.ceil((Math.max(secWords, 420) + visualWeight) / WORDS_PER_PAGE);
      const secPages = Math.max(2, rawPages);

      sectionStartPages[sec.id] = cursor;
      entries.push({
        id: `entry-sec-${sec.id}`,
        kind: 'section',
        label: `${chapter.number}.${idx + 1} ${sec.title}`,
        chapterNumber: chapter.number,
        chapterId: chapter.id,
        sectionId: sec.id,
        startPage: cursor,
        endPage: cursor + secPages - 1,
        pageCount: secPages,
        wordCount: secWords,
      });
      cursor += secPages;
    });

    // Synthèse + Exercice pratique en fin de chapitre (1 page)
    cursor += 1;
  }

  // Conclusion & Plan d'action 30 jours (2 pages minimum)
  const conclusionWords = countWords(project.conclusion);
  totalWords += conclusionWords;
  const conclusionPages = Math.max(2, Math.ceil((conclusionWords + 180) / WORDS_PER_PAGE));
  entries.push({
    id: 'page-conclusion',
    kind: 'conclusion',
    label: 'Conclusion & Feuille de route finale',
    startPage: cursor,
    endPage: cursor + conclusionPages - 1,
    pageCount: conclusionPages,
    wordCount: conclusionWords,
  });
  cursor += conclusionPages;

  const totalPages = cursor - 1;
  return {
    totalPages,
    totalWords,
    tocPages,
    meetsMinimum70: totalPages >= 70,
    pagesRemainingTo70: Math.max(0, 70 - totalPages),
    entries,
    chapterStartPages,
    sectionStartPages,
  };
}
