import 'dotenv/config';
import express from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';

const isProduction = process.env.NODE_ENV === 'production';
const PORT = parseInt(process.env.PORT || '3000', 10);

const TEXT_MODEL = 'gemini-4-hydrogen';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const PROJECTS_FILE = path.resolve('vigia_ebook_projects.json');

interface StoredProjectsMap {
  projects: any[];
  updatedAt: number;
}

function readProjectsStore(): StoredProjectsMap {
  try {
    if (fs.existsSync(PROJECTS_FILE)) {
      const raw = fs.readFileSync(PROJECTS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.projects)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[VIGIA Édition] Lecture sauvegarde projets échouée:', err);
  }
  return { projects: [], updatedAt: Date.now() };
}

function writeProjectsStore(data: StoredProjectsMap) {
  try {
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[VIGIA Édition] Écriture sauvegarde projets échouée:', err);
  }
}

function wrapPcmToWavBase64(pcmBase64: string, sampleRate = 24000, numChannels = 1, bitsPerSample = 16): string {
  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]).toString('base64');
}

function safeJsonParse(raw: string): any {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const cleaned = trimmed
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned);
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY);
    res.json({
      status: 'ok',
      service: 'VIGIA Édition Studio API',
      model: TEXT_MODEL,
      ttsModel: TTS_MODEL,
      geminiConfigured: hasKey,
      time: Date.now(),
    });
  });

  // Persistance des projets e-book côté serveur
  app.get('/api/projects', (_req, res) => {
    const store = readProjectsStore();
    res.json(store);
  });

  app.post('/api/projects', (req, res) => {
    const { projects } = req.body || {};
    if (!Array.isArray(projects)) {
      res.status(400).json({ error: 'Liste de projets invalide.' });
      return;
    }
    const store: StoredProjectsMap = { projects, updatedAt: Date.now() };
    writeProjectsStore(store);
    res.json({ success: true, count: projects.length, updatedAt: store.updatedAt });
  });

  // 1. Génération du Blueprint complet (Bible de Cohérence + Marketing + 11 chapitres x 3 sections pour 70+ pages)
  app.post('/api/ebook/blueprint', async (req, res) => {
    try {
      const { topic, audience, tone, primaryPlatform, authorName, promise } = req.body || {};
      if (!topic || typeof topic !== 'string') {
        res.status(400).json({ error: 'Le sujet de l’e-book est requis.' });
        return;
      }

      const systemPrompt = `Tu es un directeur éditorial et stratège copywriter francophone d'élite.
Ta mission : concevoir la structure complète d'un e-book professionnel ultra-vendable d'AU MINIMUM 70 PAGES (entre 72 et 85 pages réelles une fois rédigé), avec une Bible de Cohérence stricte, 5 propositions de titres commerciaux, une description de vente longue, un argumentaire marketing complet et un plan détaillé de 11 chapitres contenant chacun exactement 3 sections substantielles (soit 33 sections).
Tout doit être en français impeccable, orienté résultats, actionnable et digne d'une maison d'édition premium.`;

      const userPrompt = `Sujet principal : ${topic}
Audience cible : ${audience || 'Entrepreneurs, créateurs et professionnels ambitieux'}
Ton éditorial : ${tone || 'Autoritaire, clair, pragmatique et inspirant'}
Plateforme prioritaire de vente : ${primaryPlatform || 'Gumroad / Amazon KDP / Systeme.io'}
Auteur : ${authorName || 'Éditions VIGIA'}
Promesse ou angle souhaité : ${promise || 'Transformer le sujet en système concret et rentable dès les premières semaines'}

Pour chaque chapitre, précise aussi le type d'illustration pédagogique le plus utile (process, matrix, pyramid, timeline, comparison, metrics) et le profil visuel humain le plus cohérent (entrepreneur, team, wellness, finance, creator).`;

      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bible: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  corePromise: { type: Type.STRING },
                  targetAudience: { type: Type.STRING },
                  toneOfVoice: { type: Type.STRING },
                  uniqueMechanism: { type: Type.STRING },
                  keyFiguresAndStats: { type: Type.ARRAY, items: { type: Type.STRING } },
                  keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  offerPrice: { type: Type.STRING },
                  ctaText: { type: Type.STRING },
                },
                required: ['title', 'subtitle', 'corePromise', 'targetAudience', 'toneOfVoice', 'uniqueMechanism', 'keyFiguresAndStats', 'keywords', 'offerPrice', 'ctaText'],
              },
              marketing: {
                type: Type.OBJECT,
                properties: {
                  commercialTitles: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        subtitle: { type: Type.STRING },
                        angle: { type: Type.STRING },
                      },
                      required: ['title', 'subtitle', 'angle'],
                    },
                  },
                  salesDescription: { type: Type.STRING },
                  hookHeadline: { type: Type.STRING },
                  subHook: { type: Type.STRING },
                  marketingPitch: {
                    type: Type.OBJECT,
                    properties: {
                      avatarSummary: { type: Type.STRING },
                      painPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                      aidaPromise: { type: Type.STRING },
                      keyBenefits: { type: Type.ARRAY, items: { type: Type.STRING } },
                      objections: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            objection: { type: Type.STRING },
                            answer: { type: Type.STRING },
                          },
                          required: ['objection', 'answer'],
                        },
                      },
                      bonusStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                      guarantee: { type: Type.STRING },
                    },
                    required: ['avatarSummary', 'painPoints', 'aidaPromise', 'keyBenefits', 'objections', 'bonusStack', 'guarantee'],
                  },
                },
                required: ['commercialTitles', 'salesDescription', 'hookHeadline', 'subHook', 'marketingPitch'],
              },
              preface: { type: Type.STRING },
              chapters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    objective: { type: Type.STRING },
                    recommendedPhotoCategory: { type: Type.STRING },
                    diagramType: { type: Type.STRING },
                    diagramFocus: { type: Type.STRING },
                    sections: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          focus: { type: Type.STRING },
                        },
                        required: ['title', 'focus'],
                      },
                    },
                  },
                  required: ['number', 'title', 'objective', 'recommendedPhotoCategory', 'diagramType', 'diagramFocus', 'sections'],
                },
              },
            },
            required: ['bible', 'marketing', 'preface', 'chapters'],
          },
        },
      });

      const parsed = safeJsonParse(response.text || '{}');
      res.json(parsed);
    } catch (error: any) {
      console.error('[API /ebook/blueprint] Erreur:', error);
      res.status(500).json({ error: error?.message || 'Erreur lors de la génération du plan éditorial.' });
    }
  });

  // 2. Rédaction complète d'un chapitre (dense pour garantir 70+ pages sur 11 chapitres + illustration pédagogique)
  app.post('/api/ebook/chapter', async (req, res) => {
    try {
      const { bible, chapterOutline, allChapterTitles } = req.body || {};
      if (!bible || !chapterOutline) {
        res.status(400).json({ error: 'Paramètres chapitre manquants.' });
        return;
      }

      const systemPrompt = `Tu es l'auteur principal d'un ouvrage de référence premium de plus de 70 pages en français.
Tu DOIS respecter scrupuleusement la Bible de Cohérence du livre pour que le vocabulaire, la promesse, le mécanisme unique et le ton soient parfaitement alignés avec tous les autres chapitres.
IMPORTANT LONGUEUR : Pour que l'e-book atteigne facilement 70 à 85 pages imprimées, chaque chapitre doit être riche, approfondi, concret et pédagogique :
- Introduction du chapitre : 180 à 240 mots.
- Chacune des sections du chapitre : 520 à 680 mots rédigés en paragraphes fluides, exemples concrets, mini-études de cas, listes structurées et conseils applicables (sans remplissage creux).
- Un encadré "À retenir" synthétique et un "Exercice pratique" concret.
- Une spécification complète d'illustration pédagogique (diagramme) pertinente pour ce chapitre exact, avec 4 à 6 éléments/étapes chiffrés ou structurés.`;

      const userPrompt = `Bible de Cohérence :
- Titre : ${bible.title}
- Sous-titre : ${bible.subtitle}
- Promesse centrale : ${bible.corePromise}
- Audience cible : ${bible.targetAudience}
- Ton : ${bible.toneOfVoice}
- Mécanisme unique : ${bible.uniqueMechanism}
- Repères/chiffres clés : ${(bible.keyFiguresAndStats || []).join(' | ')}

Plan global du livre : ${(allChapterTitles || []).join(' ; ')}

Rédige maintenant intégralement le Chapitre ${chapterOutline.number} : "${chapterOutline.title}"
Objectif du chapitre : ${chapterOutline.objective}
Type d'illustration pédagogique attendu : ${chapterOutline.diagramType || 'process'} (sujet : ${chapterOutline.diagramFocus || chapterOutline.title})
Sections à rédiger :
${(chapterOutline.sections || []).map((s: any, idx: number) => `${idx + 1}. ${s.title} — Angle : ${s.focus}`).join('\n')}`;

      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intro: { type: Type.STRING },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    content: { type: Type.STRING },
                    callout: { type: Type.STRING },
                  },
                  required: ['title', 'content', 'callout'],
                },
              },
              keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
              practicalExercise: { type: Type.STRING },
              diagram: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  title: { type: Type.STRING },
                  caption: { type: Type.STRING },
                  sectionIndex: { type: Type.INTEGER },
                  items: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING },
                        detail: { type: Type.STRING },
                        metric: { type: Type.STRING },
                      },
                      required: ['label', 'detail', 'metric'],
                    },
                  },
                },
                required: ['type', 'title', 'caption', 'sectionIndex', 'items'],
              },
            },
            required: ['intro', 'sections', 'keyTakeaways', 'practicalExercise', 'diagram'],
          },
        },
      });

      const parsed = safeJsonParse(response.text || '{}');
      res.json(parsed);
    } catch (error: any) {
      console.error('[API /ebook/chapter] Erreur:', error);
      res.status(500).json({ error: error?.message || 'Erreur lors de la rédaction du chapitre.' });
    }
  });

  // 3. Expansion / approfondissement pour garantir ou dépasser les 70 pages
  app.post('/api/ebook/expand', async (req, res) => {
    try {
      const { bible, chapterTitle, sectionTitle, currentContent, instruction } = req.body || {};
      if (!bible || !sectionTitle) {
        res.status(400).json({ error: 'Données de section manquantes.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Bible de Cohérence : ${bible.title} — ${bible.corePromise} (Ton : ${bible.toneOfVoice}).
Chapitre : ${chapterTitle}
Section : ${sectionTitle}
Instruction spécifique : ${instruction || 'Approfondis avec une étude de cas chiffrée, des étapes actionnables et des erreurs à éviter (+450 mots utiles).'}

Contenu actuel :
${currentContent || ''}`,
        config: {
          systemInstruction: `Tu es un éditeur expert. Réécris et enrichis la section demandée en français, en conservant strictement la cohérence du livre, et retourne uniquement le nouveau texte complet de la section (800 à 1000 mots structurés, sans balises Markdown # inutiles).`,
        },
      });

      res.json({ expandedContent: (response.text || '').trim() });
    } catch (error: any) {
      console.error('[API /ebook/expand] Erreur:', error);
      res.status(500).json({ error: error?.message || 'Erreur lors de l’enrichissement de la section.' });
    }
  });

  // 4. Adaptation Multi-Format & Multi-Plateformes avec Cohérence Totale
  app.post('/api/ebook/adapt', async (req, res) => {
    try {
      const { bible, marketing, platform, formatGoal, customInstruction } = req.body || {};
      if (!bible || !platform) {
        res.status(400).json({ error: 'Bible de cohérence et plateforme cibles requises.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Bible de Cohérence VERROUILLÉE (à respecter au mot et à l'idée près) :
- Titre : ${bible.title}
- Sous-titre : ${bible.subtitle}
- Promesse : ${bible.corePromise}
- Audience : ${bible.targetAudience}
- Ton : ${bible.toneOfVoice}
- Mécanisme unique : ${bible.uniqueMechanism}
- Offre / Prix : ${bible.offerPrice}
- CTA principal : ${bible.ctaText}
- Chiffres / Preuves : ${(bible.keyFiguresAndStats || []).join(' | ')}
- Accroche actuelle : ${marketing?.hookHeadline || ''}

Plateforme cible : ${platform}
Format demandé : ${formatGoal || 'Pack complet prêt à publier'}
Précision utilisateur : ${customInstruction || 'Optimise pour la conversion maximale tout en gardant 100% de fidélité à la promesse du livre.'}`,
        config: {
          systemInstruction: `Tu es un directeur marketing multi-canal francophone. Tu adaptes le même produit éditorial vers une plateforme ou un format différent SANS JAMAIS changer la promesse centrale, les bénéfices, le positionnement ou le mécanisme unique définis dans la Bible de Cohérence.
Retourne un JSON propre prêt pour publication immédiate.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              subheadline: { type: Type.STRING },
              bodyCopy: { type: Type.STRING },
              bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              hashtagsOrTags: { type: Type.ARRAY, items: { type: Type.STRING } },
              videoOrSlideBeat: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    step: { type: Type.STRING },
                    visual: { type: Type.STRING },
                    spokenOrText: { type: Type.STRING },
                  },
                  required: ['step', 'visual', 'spokenOrText'],
                },
              },
              cta: { type: Type.STRING },
            },
            required: ['headline', 'subheadline', 'bodyCopy', 'bulletPoints', 'hashtagsOrTags', 'videoOrSlideBeat', 'cta'],
          },
        },
      });

      const parsed = safeJsonParse(response.text || '{}');
      res.json(parsed);
    } catch (error: any) {
      console.error('[API /ebook/adapt] Erreur:', error);
      res.status(500).json({ error: error?.message || 'Erreur lors de l’adaptation multi-plateforme.' });
    }
  });

  // 5. Assistant Universel Studio (comprend tout, répond ou exécute des modifications cohérentes en direct)
  app.post('/api/ebook/assistant', async (req, res) => {
    try {
      const { message, projectSummary, history } = req.body || {};
      if (!message) {
        res.status(400).json({ error: 'Message requis.' });
        return;
      }

      const systemPrompt = `Tu es le Copilote Universel de VIGIA Édition. L'utilisateur peut te demander ABSOLUMENT N'IMPORTE QUOI concernant son e-book, sa cohérence, ses titres commerciaux, ses descriptions, ses pages, ses visuels, un script vidéo, une réécriture dans un autre format ou pour une autre plateforme, ou l'ajout d'un chapitre.
Tu dois TOUJOURS garantir la cohérence absolue avec la Bible de Cohérence du projet en cours.

Si la demande nécessite d'appliquer directement un changement dans le projet, remplis "actionType" et "actionPayloadJson" (en JSON stringifié valide). Sinon mets actionType = "reply_only" et actionPayloadJson = "".
Valeurs autorisées pour actionType :
- "reply_only" : réponse experte, stratégie, ou texte livré directement dans la conversation.
- "update_bible" : mettre à jour title, subtitle, corePromise, targetAudience, toneOfVoice, offerPrice, ctaText.
- "update_marketing" : mettre à jour hookHeadline, subHook, salesDescription.
- "create_video_script" : créer/mettre à jour un script vidéo prêt à rendre ({ format: "16:9" | "9:16", title, voiceoverScript, scenes: [{ title, subtitle, badge }] }).
- "add_chapter" : ajouter un nouveau chapitre complet ({ title, objective, intro, sections: [{ title, content, callout }], keyTakeaways: string[], practicalExercise }).
- "add_adaptation" : créer une nouvelle adaptation plateforme ({ platform, formatLabel, headline, subheadline, bodyCopy, bulletPoints, cta }).`;

      const conversationHistory = Array.isArray(history)
        ? history.slice(-6).map((h: any) => `${h.role === 'user' ? 'Utilisateur' : 'Assistant'} : ${h.content}`).join('\n')
        : '';

      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `État actuel du projet :
${JSON.stringify(projectSummary || {}, null, 2)}

Historique récent :
${conversationHistory}

Nouvelle demande de l'utilisateur :
${message}`,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              actionType: { type: Type.STRING },
              actionPayloadJson: { type: Type.STRING },
            },
            required: ['reply', 'actionType', 'actionPayloadJson'],
          },
        },
      });

      const parsed = safeJsonParse(response.text || '{}');
      let parsedPayload: any = null;
      if (parsed.actionPayloadJson && typeof parsed.actionPayloadJson === 'string' && parsed.actionPayloadJson.trim().startsWith('{')) {
        try {
          parsedPayload = JSON.parse(parsed.actionPayloadJson);
        } catch {
          parsedPayload = null;
        }
      }

      res.json({
        reply: parsed.reply || 'Modification traitée.',
        actionType: parsed.actionType || 'reply_only',
        actionPayload: parsedPayload,
      });
    } catch (error: any) {
      console.error('[API /ebook/assistant] Erreur:', error);
      res.status(500).json({ error: error?.message || 'Erreur de l’assistant studio.' });
    }
  });

  // 6. Synthèse vocale Gemini TTS (gemini-3.8-flash-lite-tts) pour voix-off vidéo promotionnelle
  app.post('/api/ebook/tts', async (req, res) => {
    try {
      const { text, voiceName } = req.body || {};
      if (!text || typeof text !== 'string') {
        res.status(400).json({ error: 'Texte requis pour la voix-off.' });
        return;
      }

      const trimmedText = text.slice(0, 1800);
      const response = await ttsAi.models.generateContent({
        model: TTS_MODEL,
        contents: [{ parts: [{ text: trimmedText }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceName || 'Aoede',
              },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p: any) => p.inlineData?.data);
      if (!audioPart?.inlineData?.data) {
        res.status(500).json({ error: 'Aucune donnée audio retournée par Gemini TTS.' });
        return;
      }

      const rawMime = audioPart.inlineData.mimeType || 'audio/pcm';
      const wavBase64 = rawMime.includes('wav')
        ? audioPart.inlineData.data
        : wrapPcmToWavBase64(audioPart.inlineData.data, 24000, 1, 16);

      res.json({
        audioBase64: wavBase64,
        mimeType: 'audio/wav',
      });
    } catch (error: any) {
      console.error('[API /ebook/tts] Erreur:', error);
      res.status(500).json({ error: error?.message || 'Erreur lors de la génération de la voix-off.' });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`VIGIA Édition Studio démarré sur http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Erreur démarrage serveur VIGIA Édition:', err);
  process.exit(1);
});
