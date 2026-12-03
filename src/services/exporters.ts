import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { EbookProject } from '../types';
import {
  render3DBookCoverCanvas,
  renderFlatCoverCanvas,
  renderPedagogicalDiagramCanvas,
  renderPromoKitCanvas,
} from './canvasRenderers';
import { loadImageElement, resolveMediaAsset } from './mediaLibrary';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function slugify(text: string): string {
  return (text || 'ebook-vigia')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

async function imageUrlToJpegDataUrl(src: string): Promise<string | null> {
  try {
    const img = await loadImageElement(src);
    const canvas = document.createElement('canvas');
    const maxW = 1000;
    const scale = img.width > maxW ? maxW / img.width : 1;
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

export async function generateEbookPdfBlob(
  project: EbookProject,
  onProgress?: (label: string) => void
): Promise<{ blob: Blob; actualPages: number }> {
  // Format éditorial livre professionnel A5 (148 x 210 mm)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentW = W - marginX * 2;

  onProgress?.('Rendu de la couverture...');
  const coverCanvas = await renderFlatCoverCanvas(project);
  doc.addImage(coverCanvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, W, H);

  // Page 2 : Mentions éditoriales & Promesse
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(24, 24, 27);
  doc.text(project.bible.title, marginX, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(87, 83, 78);
  const subWrapped = doc.splitTextToSize(project.bible.subtitle, contentW);
  doc.text(subWrapped, marginX, 40);

  doc.setFontSize(9);
  doc.text(`Auteur : ${project.bible.authorName}`, marginX, 62);
  doc.text(`Édition : VIGIA Édition Studio`, marginX, 68);
  doc.text(`© ${new Date().getFullYear()} — Tous droits réservés.`, marginX, 74);

  doc.setDrawColor(194, 65, 12);
  doc.line(marginX, 84, W - marginX, 84);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(194, 65, 12);
  doc.text('PROMESSE CENTRALE DE L’OUVRAGE', marginX, 94);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text(doc.splitTextToSize(project.bible.corePromise, contentW), marginX, 102);

  // Pages 3 et 4 réservées pour le Sommaire exact (rempli en 2e passe avec les vrais numéros de page)
  doc.addPage(); // Page 3
  const tocPage1 = doc.getNumberOfPages();
  doc.addPage(); // Page 4
  const tocPage2 = doc.getNumberOfPages();

  interface TocRecord {
    label: string;
    page: number;
    isChapter: boolean;
  }
  const tocRecords: TocRecord[] = [];

  const drawHeaderFooter = (pageNum: number, total: number, runningTitle: string) => {
    if (pageNum <= 1) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 113, 108);
    if (pageNum > tocPage2) {
      doc.text(runningTitle.slice(0, 56), marginX, 12);
    }
    doc.text(`Page ${pageNum} / ${total}`, W - marginX, H - 10, { align: 'right' });
    doc.text(project.bible.title.slice(0, 38), marginX, H - 10);
  };

  // Avant-propos
  onProgress?.('Mise en page de l’avant-propos...');
  doc.addPage();
  const prefacePage = doc.getNumberOfPages();
  tocRecords.push({ label: 'Avant-propos & Mode d’emploi', page: prefacePage, isChapter: true });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(194, 65, 12);
  doc.text('Avant-propos', marginX, 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(24, 24, 27);
  let cursorY = 40;
  const prefaceParas = (project.preface || '').split(/\n\n+/);
  for (const p of prefaceParas) {
    const lines = doc.splitTextToSize(p.trim(), contentW);
    for (const line of lines) {
      if (cursorY > H - 20) {
        doc.addPage();
        cursorY = 24;
      }
      doc.text(line, marginX, cursorY);
      cursorY += 5.2;
    }
    cursorY += 4;
  }

  // Rédaction des chapitres
  for (const ch of project.chapters) {
    onProgress?.(`Mise en page Chapitre ${ch.number}/${project.chapters.length}...`);
    doc.addPage();
    const chPage = doc.getNumberOfPages();
    tocRecords.push({ label: `Chapitre ${ch.number} — ${ch.title}`, page: chPage, isChapter: true });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(194, 65, 12);
    doc.text(`CHAPITRE ${ch.number}`, marginX, 26);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(24, 24, 27);
    const chTitleLines = doc.splitTextToSize(ch.title, contentW);
    let cy = 35;
    for (const l of chTitleLines) {
      doc.text(l, marginX, cy);
      cy += 7.2;
    }

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(87, 83, 78);
    const objLines = doc.splitTextToSize(ch.objective, contentW);
    cy += 2;
    for (const l of objLines) {
      doc.text(l, marginX, cy);
      cy += 4.8;
    }

    // Image d'ouverture de chapitre si assignée
    if (ch.imageId) {
      const media = resolveMediaAsset(ch.imageId, project.customImages);
      const dataUrl = await imageUrlToJpegDataUrl(media.src);
      if (dataUrl) {
        cy += 4;
        const imgH = 54;
        doc.addImage(dataUrl, 'JPEG', marginX, cy, contentW, imgH);
        cy += imgH + 4;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(100, 95, 90);
        doc.text(media.title, marginX, cy);
        cy += 7;
      }
    }

    // Intro du chapitre
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(24, 24, 27);
    const introLines = doc.splitTextToSize(ch.intro || '', contentW);
    for (const l of introLines) {
      if (cy > H - 20) {
        doc.addPage();
        cy = 24;
      }
      doc.text(l, marginX, cy);
      cy += 5.2;
    }

    // Sections
    for (let sIdx = 0; sIdx < ch.sections.length; sIdx++) {
      const sec = ch.sections[sIdx];
      doc.addPage();
      const secPage = doc.getNumberOfPages();
      tocRecords.push({ label: `${ch.number}.${sIdx + 1} ${sec.title}`, page: secPage, isChapter: false });

      let sy = 26;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12.5);
      doc.setTextColor(24, 24, 27);
      const sTitleLines = doc.splitTextToSize(`${ch.number}.${sIdx + 1} ${sec.title}`, contentW);
      for (const l of sTitleLines) {
        doc.text(l, marginX, sy);
        sy += 6;
      }
      sy += 3;

      // Image sélectionnée sur cette section
      if (sec.imageId) {
        const secMedia = resolveMediaAsset(sec.imageId, project.customImages);
        const secUrl = await imageUrlToJpegDataUrl(secMedia.src);
        if (secUrl) {
          const imgH = 50;
          doc.addImage(secUrl, 'JPEG', marginX, sy, contentW, imgH);
          sy += imgH + 4;
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(8);
          doc.setTextColor(100, 95, 90);
          doc.text(sec.imageCaption || secMedia.title, marginX, sy);
          sy += 7;
        }
      }

      // Contenu de la section
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.8);
      doc.setTextColor(28, 28, 30);
      const paras = (sec.content || '').split(/\n\n+/);
      for (const para of paras) {
        const lines = doc.splitTextToSize(para.trim(), contentW);
        for (const line of lines) {
          if (sy > H - 20) {
            doc.addPage();
            sy = 24;
          }
          doc.text(line, marginX, sy);
          sy += 5;
        }
        sy += 3.2;
      }

      // Callout
      if (sec.callout) {
        if (sy > H - 36) {
          doc.addPage();
          sy = 24;
        }
        const calloutLines = doc.splitTextToSize(sec.callout, contentW - 8);
        const boxH = calloutLines.length * 4.8 + 8;
        doc.setFillColor(247, 242, 232);
        doc.setDrawColor(194, 65, 12);
        doc.rect(marginX, sy, contentW, boxH, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(154, 52, 18);
        doc.text(calloutLines, marginX + 4, sy + 6);
        sy += boxH + 6;
      }

      // Illustration pédagogique intégrée dans la bonne section
      if (ch.diagram && ch.diagram.sectionIndex === sIdx) {
        if (sy > H - 72) {
          doc.addPage();
          sy = 24;
        }
        const diagCanvas = renderPedagogicalDiagramCanvas(ch.diagram, project.cover.theme);
        const diagUrl = diagCanvas.toDataURL('image/jpeg', 0.9);
        const diagH = contentW * (620 / 1200);
        doc.addImage(diagUrl, 'JPEG', marginX, sy, contentW, diagH);
        sy += diagH + 6;
      }
    }

    // Synthèse et exercice pratique du chapitre
    doc.addPage();
    let ey = 26;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(194, 65, 12);
    doc.text(`Points essentiels — Chapitre ${ch.number}`, marginX, ey);
    ey += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(24, 24, 27);
    for (const k of ch.keyTakeaways) {
      const kLines = doc.splitTextToSize(`• ${k}`, contentW);
      doc.text(kLines, marginX, ey);
      ey += kLines.length * 5 + 3;
    }

    ey += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(24, 24, 27);
    doc.text('Atelier d’application immédiate', marginX, ey);
    ey += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const exLines = doc.splitTextToSize(ch.practicalExercise || '', contentW);
    doc.text(exLines, marginX, ey);
  }

  // Conclusion & Feuille de route
  doc.addPage();
  const concPage = doc.getNumberOfPages();
  tocRecords.push({ label: 'Conclusion & Plan d’action', page: concPage, isChapter: true });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(194, 65, 12);
  doc.text('Conclusion & Feuille de route', marginX, 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(24, 24, 27);
  let conclY = 40;
  for (const p of (project.conclusion || '').split(/\n\n+/)) {
    const lines = doc.splitTextToSize(p.trim(), contentW);
    for (const l of lines) {
      if (conclY > H - 20) {
        doc.addPage();
        conclY = 24;
      }
      doc.text(l, marginX, conclY);
      conclY += 5.2;
    }
    conclY += 4;
  }

  // Si un projet est juste en dessous de 70 pages, ajouter des fiches d'exercices et notes structurées jusqu'à 70 pages
  while (doc.getNumberOfPages() < 70) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(194, 65, 12);
    doc.text('Carnet de Mise en Pratique & Notes de Terrain', marginX, 28);
    doc.setDrawColor(214, 208, 196);
    for (let ly = 44; ly <= H - 24; ly += 10) {
      doc.line(marginX, ly, W - marginX, ly);
    }
  }

  // 2e passe : Remplir le Sommaire exact sur les pages 3 et 4
  onProgress?.('Synchronisation du sommaire et de la pagination...');
  const totalPages = doc.getNumberOfPages();

  let currentTocPage = tocPage1;
  doc.setPage(currentTocPage);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 27);
  doc.text('Sommaire', marginX, 26);
  doc.setDrawColor(194, 65, 12);
  doc.line(marginX, 30, W - marginX, 30);

  let tocY = 39;
  for (const rec of tocRecords) {
    if (tocY > H - 18) {
      if (currentTocPage === tocPage1) {
        currentTocPage = tocPage2;
        doc.setPage(currentTocPage);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(120, 113, 108);
        doc.text('Sommaire (suite)', marginX, 24);
        tocY = 34;
      } else {
        break;
      }
    }

    if (rec.isChapter) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(24, 24, 27);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(87, 83, 78);
    }

    const indent = rec.isChapter ? 0 : 5;
    const cleanLabel = rec.label.slice(0, rec.isChapter ? 52 : 56);
    doc.text(cleanLabel, marginX + indent, tocY);
    doc.text(`p. ${rec.page}`, W - marginX, tocY, { align: 'right' });
    tocY += rec.isChapter ? 5.3 : 4.2;
  }

  // En-têtes et pieds de page uniformes sur tout le livre
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    drawHeaderFooter(p, totalPages, project.bible.title);
  }

  const blob = doc.output('blob');
  return { blob, actualPages: totalPages };
}

export async function exportEbookPdf(
  project: EbookProject,
  onProgress?: (label: string) => void
): Promise<number> {
  const { blob, actualPages } = await generateEbookPdfBlob(project, onProgress);
  triggerDownload(blob, `${slugify(project.bible.title)}-${actualPages}p.pdf`);
  return actualPages;
}

export async function generateEbookEpubBlob(project: EbookProject): Promise<Blob> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  zip.folder('META-INF')!.file(
    'container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  const oebps = zip.folder('OEBPS')!;
  const coverCanvas = await renderFlatCoverCanvas(project);
  const coverData = coverCanvas.toDataURL('image/jpeg', 0.9).split(',')[1];
  oebps.file('cover.jpg', coverData, { base64: true });

  oebps.file(
    'style.css',
    `body { font-family: Georgia, serif; line-height: 1.65; color: #18181b; padding: 1.2em; }
h1, h2, h3 { color: #9a3412; }
.callout { background: #f7f2e8; border-left: 3px solid #c2410c; padding: 0.8em 1em; margin: 1em 0; }
.exercise { border: 1px solid #d6cfc2; padding: 1em; margin-top: 1.5em; }`
  );

  const manifestItems: string[] = [
    `<item id="css" href="style.css" media-type="text/css"/>`,
    `<item id="cover-img" href="cover.jpg" media-type="image/jpeg"/>`,
    `<item id="preface" href="preface.xhtml" media-type="application/xhtml+xml"/>`,
  ];
  const spineItems: string[] = [`<itemref idref="preface"/>`];
  const navPoints: string[] = [
    `<navPoint id="nav-preface" playOrder="1"><navLabel><text>Avant-propos</text></navLabel><content src="preface.xhtml"/></navPoint>`,
  ];

  const escapeXml = (s: string) =>
    (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  oebps.file(
    'preface.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr">
<head><title>Avant-propos</title><link rel="stylesheet" href="style.css"/></head>
<body>
  <div style="text-align:center;margin-bottom:2em;"><img src="cover.jpg" alt="Couverture" style="max-width:100%;"/></div>
  <h1>${escapeXml(project.bible.title)}</h1>
  <p><em>${escapeXml(project.bible.subtitle)}</em></p>
  <h2>Avant-propos</h2>
  ${project.preface.split(/\n\n+/).map((p) => `<p>${escapeXml(p)}</p>`).join('\n')}
</body>
</html>`
  );

  project.chapters.forEach((ch, idx) => {
    const fileId = `ch${ch.number}`;
    const fileName = `chapter-${ch.number}.xhtml`;
    manifestItems.push(`<item id="${fileId}" href="${fileName}" media-type="application/xhtml+xml"/>`);
    spineItems.push(`<itemref idref="${fileId}"/>`);
    navPoints.push(
      `<navPoint id="nav-${fileId}" playOrder="${idx + 2}"><navLabel><text>Chapitre ${ch.number} : ${escapeXml(ch.title)}</text></navLabel><content src="${fileName}"/></navPoint>`
    );

    const sectionsHtml = ch.sections
      .map(
        (s, sIdx) => `
      <h3>${ch.number}.${sIdx + 1} ${escapeXml(s.title)}</h3>
      ${s.content.split(/\n\n+/).map((p) => `<p>${escapeXml(p)}</p>`).join('\n')}
      ${s.callout ? `<div class="callout"><strong>À retenir :</strong> ${escapeXml(s.callout)}</div>` : ''}
    `
      )
      .join('\n');

    oebps.file(
      fileName,
      `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr">
<head><title>${escapeXml(ch.title)}</title><link rel="stylesheet" href="style.css"/></head>
<body>
  <h2>Chapitre ${ch.number} : ${escapeXml(ch.title)}</h2>
  <p><em>${escapeXml(ch.objective)}</em></p>
  <p>${escapeXml(ch.intro)}</p>
  ${sectionsHtml}
  <div class="exercise">
    <h4>Synthèse &amp; Exercice</h4>
    <ul>${ch.keyTakeaways.map((k) => `<li>${escapeXml(k)}</li>`).join('')}</ul>
    <p>${escapeXml(ch.practicalExercise)}</p>
  </div>
</body>
</html>`
    );
  });

  manifestItems.push(`<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`);

  oebps.file(
    'toc.ncx',
    `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head><meta name="dtb:uid" content="${project.id}"/></head>
  <docTitle><text>${escapeXml(project.bible.title)}</text></docTitle>
  <navMap>${navPoints.join('\n')}</navMap>
</ncx>`
  );

  oebps.file(
    'content.opf',
    `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${escapeXml(project.bible.title)}</dc:title>
    <dc:creator>${escapeXml(project.bible.authorName)}</dc:creator>
    <dc:language>fr</dc:language>
    <dc:identifier id="bookid">${project.id}</dc:identifier>
  </metadata>
  <manifest>${manifestItems.join('\n')}</manifest>
  <spine toc="ncx">${spineItems.join('\n')}</spine>
</package>`
  );

  return zip.generateAsync({ type: 'blob' });
}

export async function exportEbookEpub(project: EbookProject) {
  const blob = await generateEbookEpubBlob(project);
  triggerDownload(blob, `${slugify(project.bible.title)}.epub`);
}

export async function exportFullLaunchKitZip(
  project: EbookProject,
  onProgress?: (label: string) => void
) {
  const zip = new JSZip();
  const slug = slugify(project.bible.title);

  onProgress?.('Génération du PDF 70+ pages...');
  const { blob: pdfBlob, actualPages } = await generateEbookPdfBlob(project);
  zip.file(`${slug}-${actualPages}-pages.pdf`, pdfBlob);

  onProgress?.('Empaquetage EPUB...');
  const epubBlob = await generateEbookEpubBlob(project);
  zip.file(`${slug}.epub`, epubBlob);

  onProgress?.('Rendu Couverture 3D et Bannières 16:9 / 9:16...');
  const [flatCover, cover3D, promo16, promo9] = await Promise.all([
    renderFlatCoverCanvas(project),
    render3DBookCoverCanvas(project),
    renderPromoKitCanvas(project, '16:9'),
    renderPromoKitCanvas(project, '9:16'),
  ]);

  zip.file('visuels/couverture-2D.png', flatCover.toDataURL('image/png').split(',')[1], { base64: true });
  zip.file('visuels/couverture-3D-studio.png', cover3D.toDataURL('image/png').split(',')[1], { base64: true });
  zip.file('visuels/kit-promo-16x9-paysage.png', promo16.toDataURL('image/png').split(',')[1], { base64: true });
  zip.file('visuels/kit-promo-9x16-vertical.png', promo9.toDataURL('image/png').split(',')[1], { base64: true });

  const marketingMarkdown = `# Kit Marketing & Bible de Cohérence — ${project.bible.title}

## Bible de Cohérence
- **Titre** : ${project.bible.title}
- **Sous-titre** : ${project.bible.subtitle}
- **Auteur** : ${project.bible.authorName}
- **Promesse centrale** : ${project.bible.corePromise}
- **Cible** : ${project.bible.targetAudience}
- **Prix** : ${project.bible.offerPrice}
- **CTA** : ${project.bible.ctaText}

## Titres Commerciaux Proposés
${project.marketing.commercialTitles.map((t, i) => `${i + 1}. **${t.title}** — ${t.subtitle} (${t.angle})`).join('\n')}

## Description de Vente
${project.marketing.salesDescription}

## Argumentaire Marketing
- **Avatar** : ${project.marketing.marketingPitch.avatarSummary}
- **Bénéfices clés** :
${project.marketing.marketingPitch.keyBenefits.map((b) => `  - ${b}`).join('\n')}
- **Garantie** : ${project.marketing.marketingPitch.guarantee}

## Adaptations Multi-Plateformes
${project.adaptations
  .map(
    (a) => `### ${a.platform} (${a.formatLabel})
**Titre** : ${a.headline}
**Sous-titre** : ${a.subheadline}

${a.bodyCopy}

**CTA** : ${a.cta}
`
  )
  .join('\n---\n\n')}
`;

  zip.file('marketing/kit-commercial-et-plateformes.md', marketingMarkdown);

  onProgress?.('Compression du kit complet...');
  const finalZip = await zip.generateAsync({ type: 'blob' });
  triggerDownload(finalZip, `kit-lancement-${slug}.zip`);
}
