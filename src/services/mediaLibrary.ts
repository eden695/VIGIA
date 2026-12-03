import authorPortrait from '../assets/images/author_entrepreneur_portrait_1796300369973.jpg';
import teamWorkshop from '../assets/images/business_team_workshop_1796300370007.jpg';
import wellnessLifestyle from '../assets/images/wellness_coach_lifestyle_1796300370831.jpg';
import financeStrategist from '../assets/images/finance_strategist_focus_1796300371645.jpg';
import creatorStudio from '../assets/images/creator_studio_filming_1796300370817.jpg';
import { MediaAsset } from '../types';

export const BUILTIN_REAL_PEOPLE_MEDIA: MediaAsset[] = [
  {
    id: 'img-entrepreneur-portrait',
    title: 'Dirigeant & Auteur dans sa bibliothèque',
    category: 'entrepreneur',
    description: 'Portrait éditorial authentique d’un fondateur ou auteur expert dans son bureau en bois chaleureux.',
    src: authorPortrait,
    aspect: 'portrait',
  },
  {
    id: 'img-team-workshop',
    title: 'Atelier stratégique en équipe',
    category: 'team',
    description: 'Équipe d’entrepreneurs collaborant autour d’une table de travail lumineuse avec ordinateurs et carnets.',
    src: teamWorkshop,
    aspect: 'landscape',
  },
  {
    id: 'img-wellness-coach',
    title: 'Clarté mentale & Rituels quotidiens',
    category: 'wellness',
    description: 'Praticienne ou auteure rédigeant sa routine matinale dans un espace épuré baigné de lumière naturelle.',
    src: wellnessLifestyle,
    aspect: 'landscape',
  },
  {
    id: 'img-finance-strategist',
    title: 'Analyste & Stratège financier',
    category: 'finance',
    description: 'Spécialiste étudiant ses métriques de rentabilité et graphiques sur tablette dans un bureau moderne.',
    src: financeStrategist,
    aspect: 'landscape',
  },
  {
    id: 'img-creator-studio',
    title: 'Créateur & Formateur en studio vidéo',
    category: 'creator',
    description: 'Formateur numérique enregistrant un module de formation avec microphone professionnel et ouvrage imprimé.',
    src: creatorStudio,
    aspect: 'landscape',
  },
];

export function resolveMediaAsset(
  imageId: string | undefined,
  customImages: MediaAsset[] = []
): MediaAsset {
  const all = [...customImages, ...BUILTIN_REAL_PEOPLE_MEDIA];
  if (imageId) {
    const found = all.find((item) => item.id === imageId);
    if (found) return found;
  }
  return BUILTIN_REAL_PEOPLE_MEDIA[0];
}

export function pickDefaultImageForCategory(category?: string): string {
  const normalized = (category || '').toLowerCase();
  if (normalized.includes('team') || normalized.includes('equipe') || normalized.includes('atelier')) {
    return 'img-team-workshop';
  }
  if (normalized.includes('wellness') || normalized.includes('bien') || normalized.includes('habitude') || normalized.includes('mind')) {
    return 'img-wellness-coach';
  }
  if (normalized.includes('finance') || normalized.includes('argent') || normalized.includes('vente') || normalized.includes('roi')) {
    return 'img-finance-strategist';
  }
  if (normalized.includes('creator') || normalized.includes('video') || normalized.includes('contenu') || normalized.includes('marketing')) {
    return 'img-creator-studio';
  }
  return 'img-entrepreneur-portrait';
}

export function readFileAsCustomMedia(file: File): Promise<MediaAsset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const aspect: MediaAsset['aspect'] =
          img.width > img.height * 1.1
            ? 'landscape'
            : img.height > img.width * 1.1
              ? 'portrait'
              : 'square';
        resolve({
          id: `custom-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          category: 'custom',
          description: 'Image importée depuis votre appareil.',
          src: dataUrl,
          aspect,
          isCustom: true,
        });
      };
      img.onerror = () => {
        resolve({
          id: `custom-img-${Date.now()}`,
          title: file.name,
          category: 'custom',
          description: 'Image importée depuis votre appareil.',
          src: dataUrl,
          aspect: 'landscape',
          isCustom: true,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
