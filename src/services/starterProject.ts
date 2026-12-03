import {
  BookChapter,
  CoherenceBible,
  EbookProject,
  MarketingKit,
  PlatformAdaptation,
  PromoVideoAsset,
} from '../types';
import { pickDefaultImageForCategory } from './mediaLibrary';

export function createStarterProject(): EbookProject {
  const chaptersBlueprint: Array<{
    title: string;
    objective: string;
    photoCat: string;
    diagramType: 'process' | 'matrix' | 'pyramid' | 'timeline' | 'comparison' | 'metrics';
    diagramTitle: string;
    sections: Array<{ title: string; focus: string }>;
  }> = [
    {
      title: 'Poser les fondations d’une offre irrésistible',
      objective: 'Identifier la promesse centrale qui déclenche l’achat immédiat sans brader son expertise.',
      photoCat: 'entrepreneur',
      diagramType: 'pyramid',
      diagramTitle: 'Pyramide de Valeur d’un E-book Bestseller',
      sections: [
        { title: 'Diagnostiquer le véritable problème rentable', focus: 'Passer d’un thème vague à une douleur urgente et mesurable.' },
        { title: 'Formuler un mécanisme unique mémorable', focus: 'Différencier votre méthode des conseils génériques gratuits.' },
        { title: 'Aligner promesse, public et niveau de prix', focus: 'Fixer la cohérence entre perception de valeur et tarif.' },
      ],
    },
    {
      title: 'Architecturer un manuscrit de 70+ pages sans remplissage',
      objective: 'Structurer 11 chapitres progressifs qui guident le lecteur de l’état A vers la transformation B.',
      photoCat: 'team',
      diagramType: 'process',
      diagramTitle: 'Chaîne de Progression Pédagogique en 4 Paliers',
      sections: [
        { title: 'La règle des 3 actes appliquée au guide pratique', focus: 'Rythmer prise de conscience, système d’exécution et passage à l’échelle.' },
        { title: 'Calibrer la densité de chaque section', focus: 'Alterner théorie courte, exemple chiffré et exercice concret.' },
        { title: 'Garantir une pagination et un sommaire irréprochables', focus: 'Éviter les ruptures de logique et les répétitions.' },
      ],
    },
    {
      title: 'Rédiger avec une autorité magnétique et humaine',
      objective: 'Adopter un style clair, incarné et orienté résultats qui fidélise le lecteur.',
      photoCat: 'wellness',
      diagramType: 'comparison',
      diagramTitle: 'Écriture Générique vs Écriture Éditoriale Premium',
      sections: [
        { title: 'Ouvrir chaque chapitre par un déclic immédiat', focus: 'Capter l’attention dès les 100 premiers mots.' },
        { title: 'Transformer les concepts abstraits en preuves vécues', focus: 'Utiliser études de cas et micro-récits crédibles.' },
        { title: 'Écrire des encadrés synthétiques mémorables', focus: 'Faciliter la lecture rapide et le passage à l’action.' },
      ],
    },
    {
      title: 'Intégrer des schémas pédagogiques qui font comprendre en 5 secondes',
      objective: 'Placer le bon diagramme visuel dans la bonne section pour démultiplier la valeur perçue.',
      photoCat: 'finance',
      diagramType: 'matrix',
      diagramTitle: 'Matrice de Choix du Schéma selon l’Objectif',
      sections: [
        { title: 'Quand utiliser un processus, une matrice ou une pyramide', focus: 'Associer chaque modèle visuel au bon concept.' },
        { title: 'Rédiger des légendes orientées bénéfice', focus: 'Relier chaque illustration au fil narratif du chapitre.' },
        { title: 'Standardiser le style visuel sur l’ensemble de l’ouvrage', focus: 'Maintenir une identité éditoriale homogène.' },
      ],
    },
    {
      title: 'Humaniser le livre grâce aux portraits de personnes réelles',
      objective: 'Sélectionner des visuels humains cohérents qui renforcent l’identification du lecteur.',
      photoCat: 'creator',
      diagramType: 'metrics',
      diagramTitle: 'Impact des Visuels Humains sur l’Engagement Lecteur',
      sections: [
        { title: 'Choisir des scènes authentiques selon l’audience', focus: 'Aligner décor, posture et message de chaque section.' },
        { title: 'Placer les visuels aux moments de bascule narrative', focus: 'Créer des respirations visuelles stratégiques.' },
        { title: 'Écrire des légendes photographiques qui renforcent le propos', focus: 'Relier l’image au résultat promis.' },
      ],
    },
    {
      title: 'Concevoir une couverture 3D qui vend avant même le premier mot',
      objective: 'Créer un écrin visuel professionnel crédible sur Amazon KDP, Gumroad et les réseaux.',
      photoCat: 'entrepreneur',
      diagramType: 'process',
      diagramTitle: 'Anatomie d’une Couverture 3D à Fort Taux de Clic',
      sections: [
        { title: 'Hiérarchie typographique : titre, sous-titre et promesse', focus: 'Rester lisible même en vignette mobile.' },
        { title: 'Choisir une palette éditoriale mémorable', focus: 'Marier contraste, luxe éditorial et lisibilité.' },
        { title: 'Exploiter le rendu 3D tranche + relief papier', focus: 'Matérialiser l’épaisseur des 70+ pages.' },
      ],
    },
    {
      title: 'Construire un titre commercial, un résumé et un argumentaire imparables',
      objective: 'Transformer un bon manuscrit en produit digital hautement désirable.',
      photoCat: 'finance',
      diagramType: 'timeline',
      diagramTitle: 'Parcours Psychologique du Prospect avant l’Achat',
      sections: [
        { title: 'Les 5 formules de titres commerciaux à fort conversion', focus: 'Combiner résultat mesurable, délai et levier.' },
        { title: 'Rédiger une description de vente structurée en PAS / AIDA', focus: 'Transformer les doutes en évidence d’achat.' },
        { title: 'Désamorcer les 5 principales objections avant le paiement', focus: 'Intégrer garanties, bonus et clarté immédiate.' },
      ],
    },
    {
      title: 'Déployer le kit visuel 16:9 et son adaptation verticale 9:16',
      objective: 'Unifier bannières desktop/YouTube et formats Stories/Reels/TikTok avec le même message.',
      photoCat: 'creator',
      diagramType: 'comparison',
      diagramTitle: 'Règles de Composition 16:9 Paysage vs 9:16 Vertical',
      sections: [
        { title: 'Composer la bannière 16:9 pour pages de vente et miniatures', focus: 'Équilibrer maquette 3D, portrait réel et bouton d’action.' },
        { title: 'Adapter sans couper le message en 9:16 mobile', focus: 'Réorganiser la lecture verticale pour capter en 2 secondes.' },
        { title: 'Préserver une cohérence chromatique et verbale absolue', focus: 'Éviter tout décalage entre publicité et page de vente.' },
      ],
    },
    {
      title: 'Produire des vidéos promotionnelles courtes et percutantes',
      objective: 'Passer du script à de vraies vidéos prêtes à publier avec voix-off claire et rythme visuel.',
      photoCat: 'creator',
      diagramType: 'timeline',
      diagramTitle: 'Structure d’une Vidéo Promo de 20 Secondes qui Convertit',
      sections: [
        { title: 'Les 3 premières secondes : l’accroche visuelle et verbale', focus: 'Stopper le défilement dès la première image.' },
        { title: 'Mettre en scène le livre 3D et la preuve humaine', focus: 'Montrer l’objet et l’humain en mouvement.' },
        { title: 'Conclure avec un appel à l’action sans friction', focus: 'Diriger vers l’offre unique.' },
      ],
    },
    {
      title: 'Adapter le même produit sur toutes les plateformes sans jamais dévier',
      objective: 'Décliner le livre sur KDP, Gumroad, Systeme.io, LinkedIn et TikTok grâce à la Bible de Cohérence.',
      photoCat: 'team',
      diagramType: 'matrix',
      diagramTitle: 'Matrice de Déploiement Multi-Plateformes Cohérent',
      sections: [
        { title: 'Verrouiller la Bible de Cohérence avant toute déclinaison', focus: 'Maintenir prix, promesse et chiffres identiques partout.' },
        { title: 'Adapter les codes natifs : carrousel LinkedIn vs fiche KDP', focus: 'Respecter chaque algorithme sans diluer la marque.' },
        { title: 'Orchestrez une séquence e-mail de lancement en 5 messages', focus: 'Accompagner le prospect jusqu’à la décision.' },
      ],
    },
    {
      title: 'Plan d’action 30 jours et checklist de publication professionnelle',
      objective: 'Publier sereinement la version finale PDF, EPUB et kit marketing complet dès cette semaine.',
      photoCat: 'wellness',
      diagramType: 'metrics',
      diagramTitle: 'Indicateurs Clés de Lancement des 30 Premiers Jours',
      sections: [
        { title: 'Contrôle qualité final : sommaire, pagination et visuels', focus: 'Valider l’intégralité des 70+ pages avant mise en ligne.' },
        { title: 'Calendrier de diffusion des visuels 16:9, 9:16 et vidéos', focus: 'Planifier chaque prise de parole sur 4 semaines.' },
        { title: 'Optimiser les conversions grâce aux retours des premiers lecteurs', focus: 'Améliorer accroches et bonus en continu.' },
      ],
    },
  ];

  const makeParagraph = (chapterTitle: string, secTitle: string, focus: string): string => {
    return `${focus} Dans un marché saturé d’informations superficielles, les lecteurs qui investissent dans un guide numérique attendent bien davantage qu’une compilation de généralités. Dans le cadre du chapitre « ${chapterTitle} », la section consacrée à « ${secTitle} » établit un protocole concret, reproductible et immédiatement applicable.\n\nPremièrement, prenons le temps d’observer pourquoi la majorité des auteurs indépendants plafonnent après quelques ventes seulement : ils rédigent dans l’urgence sans cadre directeur. Lorsqu’un lecteur parcourt vos premières pages, il évalue instinctivement trois signaux de crédibilité : la clarté de votre structure, la précision de vos exemples réels et la cohérence parfaite entre ce que vous avez promis sur votre couverture et ce qu’il découvre dans le corps du texte.\n\nDeuxièmement, l’approche méthodique repose sur une séquence d’exécution en trois temps : clarifier l’objectif mesurable de la séquence, illustrer par une situation vécue par un professionnel de terrain, puis fournir un outil de passage à l’action immédiat. Ce triptyque transforme une lecture passive en expérience d’accompagnement premium.\n\nTroisièmement, gardez toujours en tête la règle d’or de l’édition rentable : chaque paragraphe doit soit lever un blocage précis, soit apporter une preuve tangible, soit guider vers l’étape suivante. En appliquant cette discipline sur chaque bloc de votre manuscrit, vous obtenez naturellement un ouvrage dense de plus de soixante-dix pages dont chaque page mérite son prix et nourrit le bouche-à-oreille positif.`;
  };

  const chapters: BookChapter[] = chaptersBlueprint.map((ch, idx) => {
    const chNum = idx + 1;
    const chId = `ch-${chNum}`;
    return {
      id: chId,
      number: chNum,
      title: ch.title,
      objective: ch.objective,
      recommendedPhotoCategory: ch.photoCat,
      imageId: pickDefaultImageForCategory(ch.photoCat),
      intro: `Ce chapitre ${chNum} pose une brique essentielle de votre système éditorial et commercial. Vous allez y découvrir comment articuler « ${ch.title} » avec une précision professionnelle afin d’offrir à vos lecteurs une expérience de lecture fluide, crédible et profondément transformatrice dès la première mise en pratique.`,
      diagram: {
        id: `diag-${chId}`,
        type: ch.diagramType,
        title: ch.diagramTitle,
        caption: `Figure ${chNum}.1 — Synthèse visuelle intégrée au chapitre ${chNum} pour ancrer la méthode.`,
        sectionIndex: 1,
        items: [
          { label: 'Diagnostic clair', detail: 'Identifier le point de blocage prioritaire de l’audience', metric: 'Étape 01' },
          { label: 'Structure éprouvée', detail: 'Déployer le cadre méthodique étape par étape', metric: 'Étape 02' },
          { label: 'Preuve concrète', detail: 'Illustrer par un cas chiffré et un visuel réel', metric: 'Étape 03' },
          { label: 'Conversion naturelle', detail: 'Relier le contenu à la promesse globale du livre', metric: '+38% valeur' },
        ],
      },
      sections: ch.sections.map((s, sIdx) => ({
        id: `${chId}-sec-${sIdx + 1}`,
        title: s.title,
        focus: s.focus,
        content: makeParagraph(ch.title, s.title, s.focus),
        callout: `Point clé ${chNum}.${sIdx + 1} — ${s.focus}`,
        imageId: sIdx === 0 ? pickDefaultImageForCategory(ch.photoCat) : undefined,
        imageCaption: sIdx === 0 ? `Illustration réelle — Mise en situation pratique du chapitre ${chNum}.` : undefined,
      })),
      keyTakeaways: [
        `Maîtriser le principe fondamental : ${ch.objective}`,
        `Maintenir une cohérence absolue entre le texte, les visuels humains et la promesse de couverture.`,
        `Transformer chaque lecteur satisfait en ambassadeur naturel de votre ouvrage.`,
      ],
      practicalExercise: `Exercice du Chapitre ${chNum} : Prenez 15 minutes pour appliquer « ${ch.title} » à votre propre projet. Rédigez 3 décisions concrètes et vérifiez leur alignement avec votre Bible de Cohérence.`,
      status: 'written',
    };
  });

  const bible: CoherenceBible = {
    title: 'Système Édition Pro',
    subtitle: 'La méthode complète en 70+ pages pour concevoir, illustrer et vendre un e-book d’autorité',
    authorName: 'Alexandre Morel',
    corePromise: 'Créer en quelques heures un e-book complet de plus de 70 pages, visuellement irrésistible et prêt à vendre sur toutes les plateformes avec une cohérence parfaite.',
    targetAudience: 'Entrepreneurs, consultants, formateurs et créateurs francophones qui veulent monétiser leur savoir.',
    toneOfVoice: 'Expert, chaleureux, direct, orienté résultats concrets sans jargon inutile.',
    uniqueMechanism: 'L’Architecture Éditoriale Unifiée à 3 Piliers (Contenu 70p+ + Preuve Humaine & Pédagogique + Kit Multi-Formats Verrouillé).',
    keyFiguresAndStats: [
      '70+ pages structurées sans remplissage',
      '11 chapitres et 33 sections actionnables',
      'Kit complet 16:9, 9:16 et couverture 3D prêts à publier',
    ],
    keywords: ['E-book professionnel', 'Édition numérique', 'Revenus digitaux', 'Marketing éditorial', 'Vente en ligne'],
    offerPrice: '37 €',
    ctaText: 'Télécharger l’édition complète maintenant',
    primaryPlatform: 'Gumroad / Amazon KDP / Systeme.io',
  };

  const marketing: MarketingKit = {
    commercialTitles: [
      {
        title: 'Système Édition Pro',
        subtitle: 'La méthode complète en 70+ pages pour concevoir, illustrer et vendre un e-book d’autorité',
        angle: 'Autorité & Résultat global (Recommandé)',
      },
      {
        title: '70 Pages pour Convaincre',
        subtitle: 'De l’idée brute au best-seller numérique avec couverture 3D et kit de lancement multi-plateformes',
        angle: 'Preuve de densité & Vitesse d’exécution',
      },
      {
        title: 'L’Atelier de l’Auteur Rentable',
        subtitle: 'Écrire, illustrer avec de vraies images humaines et lancer un produit digital qui se vend chaque jour',
        angle: 'Business & Revenus récurrents',
      },
      {
        title: 'Code Édition 360°',
        subtitle: 'Le guide terrain pour transformer votre expertise en actif numérique haut de gamme',
        angle: 'Positionnement premium & Système',
      },
      {
        title: 'Zéro Brouillon, 100% Conversion',
        subtitle: 'Structure, pagination, visuels 16:9/9:16 et argumentaire de vente prêts à déployer',
        angle: 'Action directe & Efficacité marketing',
      },
    ],
    hookHeadline: 'Arrêtez de publier des PDF de 12 pages que personne ne respecte.',
    subHook: 'Découvrez comment bâtir un véritable livre numérique de 70+ pages avec couverture 3D, schémas pédagogiques, portraits humains authentiques et kit promotionnel complet.',
    salesDescription: `Vous avez une expertise réelle, mais vos anciens guides gratuits ou petits PDF peinent à justifier un tarif sérieux ?\n\n« ${bible.title} » vous livre l’architecture exacte utilisée par les éditeurs indépendants les plus rentables pour produire des ouvrages numériques de plus de 70 pages qui inspirent confiance dès la première seconde.\n\nÀ l’intérieur, vous ne trouverez aucune théorie abstraite : chaque chapitre combine explications approfondies, études de cas réelles, schémas pédagogiques clairs et exercices pratiques pour passer immédiatement de l’idée au produit fini prêt pour Amazon KDP, Gumroad ou votre propre tunnel de vente.`,
    marketingPitch: {
      avatarSummary: 'Indépendant, consultant ou créateur possédant un vrai savoir-faire mais bloqué par la page blanche, la mise en page amateur et l’absence de visuels vendeurs.',
      painPoints: [
        'Passer des semaines sur un manuscrit sans jamais atteindre une longueur crédible.',
        'Obtenir des visuels incohérents d’une plateforme à l’autre (Instagram vs page de vente).',
        'Ne pas savoir comment rédiger un argumentaire qui transforme les visiteurs en acheteurs.',
      ],
      aidaPromise: 'En suivant notre Architecture Éditoriale Unifiée, vous obtenez un livre structuré de 70+ pages, sa maquette 3D et ses visuels 16:9 et 9:16 parfaitement alignés.',
      keyBenefits: [
        'Un sommaire millimétré et une pagination exacte page par page sur plus de 70 pages.',
        'Des illustrations pédagogiques intégrées au cœur des chapitres stratégiques.',
        'Un kit marketing clé en main : titre commercial, argumentaire, bannières et vidéos.',
      ],
      objections: [
        {
          objection: 'Je ne suis pas designer ni rédacteur professionnel.',
          answer: 'Chaque structure de chapitre, légende d’image et gabarit visuel est guidé étape par étape sans compétence technique.',
        },
        {
          objection: '70 pages, n’est-ce pas trop long à rédiger ?',
          answer: 'Grâce au découpage en 11 chapitres × 3 sections ciblées, chaque bloc prend quelques minutes tout en restant dense et utile.',
        },
      ],
      bonusStack: [
        'Bonus 1 : Modèle de couverture 3D haute définition prêt à exporter',
        'Bonus 2 : Déclinaisons prêtes à poster pour Amazon KDP, LinkedIn et TikTok',
        'Bonus 3 : Checklist qualité avant lancement en 12 points',
      ],
      guarantee: 'Garantie Satisfait ou Remboursé intégrale pendant 30 jours sans justification.',
    },
  };

  const defaultVideo: PromoVideoAsset = {
    id: 'video-starter-9x16',
    title: 'Teaser Lancement Vertical (Reels / TikTok)',
    format: '9:16',
    voiceoverScript: `Vous voulez transformer votre expertise en un véritable e-book professionnel de plus de 70 pages ? Découvrez ${bible.title}. Couverture 3D, schémas pédagogiques intégrés, portraits humains authentiques et kit marketing complet prêt à vendre. ${bible.ctaText} dès aujourd’hui.`,
    scenes: [
      {
        badge: 'ÉDITION PRO 70+ PAGES',
        title: 'Arrêtez les petits PDF amateurs',
        subtitle: 'Passez au format livre d’autorité complet',
      },
      {
        badge: 'COUVERTURE 3D & VISUELS RÉELS',
        title: bible.title,
        subtitle: bible.subtitle,
      },
      {
        badge: 'OFFRE DE LANCEMENT',
        title: bible.ctaText,
        subtitle: `Disponible immédiatement · ${bible.offerPrice}`,
      },
    ],
    createdAt: Date.now(),
  };

  const starterAdaptation: PlatformAdaptation = {
    id: 'adapt-gumroad-starter',
    platform: 'Gumroad',
    formatLabel: 'Fiche Produit Haute Conversion',
    headline: `${bible.title} — Édition Complète 70+ Pages`,
    subheadline: bible.corePromise,
    bodyCopy: marketing.salesDescription,
    bulletPoints: marketing.marketingPitch.keyBenefits,
    hashtagsOrTags: ['ebook', 'formation', 'marketing', 'entrepreneuriat', 'guide-pratique'],
    videoOrSlideBeat: [
      { step: 'Slide 1', visual: 'Couverture 3D sur fond éditorial chaud', spokenOrText: bible.title },
      { step: 'Slide 2', visual: 'Extrait Sommaire 70+ pages', spokenOrText: '11 chapitres structurés étape par étape' },
      { step: 'Slide 3', visual: 'Appel à l’action direct', spokenOrText: `${bible.ctaText} (${bible.offerPrice})` },
    ],
    cta: `${bible.ctaText} — ${bible.offerPrice}`,
    createdAt: Date.now(),
  };

  return {
    id: 'proj-vigia-starter',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    topic: 'Créer et vendre un e-book professionnel de plus de 70 pages',
    bible,
    preface: `Bienvenue dans cette édition complète de « ${bible.title} ».\n\nCet ouvrage a été conçu comme un véritable compagnon de mise en œuvre, et non comme un recueil théorique de plus. Que vous partiez d’une simple intuition ou que vous souhaitiez professionnaliser votre catalogue existant, chaque chapitre qui suit a été calibré pour vous mener d’une page blanche à un produit fini d’au moins soixante-dix pages, doté d’une couverture tridimensionnelle crédible, d’illustrations pédagogiques ciblées et d’un arsenal complet de lancement multi-plateformes.\n\nPrenez un carnet, gardez votre Bible de Cohérence sous les yeux et avancez chapitre après chapitre.`,
    conclusion: `Vous disposez désormais de l’intégralité de la méthode « ${bible.title} ».\n\nLa différence entre un manuscrit qui dort sur un disque dur et un actif numérique qui génère des ventes chaque semaine tient en trois décisions : verrouiller votre promesse dans une Bible de Cohérence claire, assumer un format généreux de plus de 70 pages véritablement utile, et décliner vos visuels 16:9, 9:16 et vidéos sans jamais diluer votre message central.\n\nPassez dès aujourd’hui à l’exportation finale de votre édition et lancez votre première vague de diffusion.`,
    chapters,
    marketing,
    cover: {
      theme: 'ivory-terracotta',
      coverImageId: 'img-entrepreneur-portrait',
      badgeText: 'ÉDITION COMPLÈTE · 70+ PAGES',
      editionLabel: 'COLLECTION STRATÉGIE & IMPACT',
      promo16x9ImageId: 'img-team-workshop',
      promo9x16ImageId: 'img-creator-studio',
      promoHook: 'L’ouvrage complet pour transformer votre expertise en best-seller numérique.',
      promoCta: 'Télécharger maintenant · 37 €',
      promoBenefits: [
        'Plus de 70 pages pratiques & structurées',
        'Schémas pédagogiques & portraits réels inclus',
        'Plan d’action 30 jours prêt à appliquer',
      ],
    },
    customImages: [],
    adaptations: [starterAdaptation],
    videos: [defaultVideo],
    assistantHistory: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        content: `Bonjour ! Votre studio **VIGIA Édition** est prêt. J’ai préparé un ouvrage modèle de démonstration dépassant déjà les 70 pages pour que vous puissiez tester immédiatement la couverture 3D, les bannières 16:9 / 9:16, la sélection d’images réelles, le rendu vidéo et l’export PDF. Vous pouvez créer votre propre e-book sur n’importe quel sujet ou me demander n’importe quelle modification ici !`,
        timestamp: Date.now(),
      },
    ],
  };
}

export async function apiPost<T>(url: string, body: any): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Erreur serveur (${res.status})`);
  }
  return data as T;
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Erreur serveur (${res.status})`);
  }
  return data as T;
}
