import { jsPDF } from 'jspdf';
import type { CmsConfig } from '../types/lab';
import { BROCHURE_SECTIONS, DEVELOPER_CREDIT } from '../data/brochureFeatures';

function loadImageAsDataUrl(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 256;
        canvas.height = img.naturalHeight || 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 3;
  const g = parseInt(clean.slice(2, 4), 16) || 105;
  const b = parseInt(clean.slice(4, 6), 16) || 161;
  return [r, g, b];
}

export async function downloadFeaturesBrochurePdf(cms: CmsConfig, portalUrl: string): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const footerHeight = 23;
  const maxBodyY = pageHeight - footerHeight - 6;

  const logoDataUrl = cms.logoUrl ? await loadImageAsDataUrl(cms.logoUrl) : null;

  const drawTopHeader = (isFirstPage: boolean) => {
    if (isFirstPage) {
      // Deep Navy/Sky Header Banner
      doc.setFillColor(12, 74, 110);
      doc.rect(0, 0, pageWidth, 46, 'F');

      // Subtle Teal accent stripe below header
      doc.setFillColor(13, 148, 136);
      doc.rect(0, 46, pageWidth, 2, 'F');

      let textStartX = marginX;
      if (logoDataUrl) {
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(marginX, 7.5, 28, 28, 4, 4, 'F');
        doc.addImage(logoDataUrl, 'JPEG', marginX + 1.5, 9, 25, 25);
        textStartX = marginX + 33;
      }

      doc.setTextColor(253, 224, 71); // Amber gold
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('COMPLETE WEBSITE & PLATFORM FEATURE GUIDE', textStartX, 11);

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14.5);
      const labTitleLines = doc.splitTextToSize(cms.labName, pageWidth - textStartX - marginX);
      doc.text(labTitleLines, textStartX, 17.5);

      const afterTitleY = 17.5 + labTitleLines.length * 5.2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(224, 242, 254);

      const details = [
        `Owner: ${cms.contactPerson || 'Mohammad Golam Sabir'}   |   Address: ${cms.labAddress}`,
        `Mobile: ${cms.helplinePhone}   |   Mail: ${cms.supportEmail}`,
        `Website: ${portalUrl}`,
      ];
      details.forEach((line, idx) => {
        const wrapped = doc.splitTextToSize(line, pageWidth - textStartX - marginX);
        doc.text(wrapped[0] || line, textStartX, afterTitleY + idx * 4.4);
      });

      return 55;
    }

    // Compact continuation header on page 2+
    doc.setFillColor(12, 74, 110);
    doc.rect(0, 0, pageWidth, 14, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(cms.labName, marginX, 9);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(186, 230, 253);
    doc.text('Customer, Admin & Developer Panel Features', pageWidth - marginX, 9, { align: 'right' });
    return 22;
  };

  let y = drawTopHeader(true);

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > maxBodyY) {
      doc.addPage();
      y = drawTopHeader(false);
    }
  };

  // Document Intro Strip
  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(marginX, y, contentWidth, 13, 2, 2, 'FD');
  doc.setTextColor(12, 74, 110);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('All-in-One Diagnostic Portal Overview', marginX + 4, y + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    'Includes Customer Storefront & Portal, Lab Admin Operations & Finance, and Developer Super-Admin Controls.',
    marginX + 4,
    y + 10
  );
  y += 19;

  for (const section of BROCHURE_SECTIONS) {
    const [r, g, b] = hexToRgb(section.accentHex);

    // Ensure room for section header + first subsection title
    ensureSpace(26);

    // Section Banner
    doc.setFillColor(r, g, b);
    doc.roundedRect(marginX, y, contentWidth, 13.5, 2, 2, 'F');

    doc.setTextColor(253, 224, 71);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(section.badge, marginX + 4, y + 4.5);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(section.title, marginX + 4, y + 9.8);

    y += 16.5;

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    const subLines = doc.splitTextToSize(section.subtitle, contentWidth - 2);
    doc.text(subLines, marginX + 1, y);
    y += subLines.length * 4 + 3;

    for (const sub of section.subsections) {
      // Pre-calculate subsection height so we don't orphan headings
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const measuredItems = sub.items.map((item) => doc.splitTextToSize(item, contentWidth - 11));
      const estimatedHeight =
        9 + measuredItems.reduce((sum, lines) => sum + lines.length * 4.1 + 1.6, 0) + 3;

      if (estimatedHeight <= maxBodyY - 24) {
        ensureSpace(estimatedHeight);
      } else {
        ensureSpace(18);
      }

      // Subsection heading bar
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(marginX, y, contentWidth, 7, 1.5, 1.5, 'FD');
      doc.setFillColor(r, g, b);
      doc.rect(marginX, y, 2, 7, 'F');

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(sub.title, marginX + 4.5, y + 4.8);
      y += 10;

      // Bullet items
      for (let i = 0; i < sub.items.length; i++) {
        const lines = measuredItems[i];
        const itemHeight = lines.length * 4.1 + 1.5;
        ensureSpace(itemHeight);

        doc.setFillColor(r, g, b);
        doc.circle(marginX + 3.5, y - 1, 0.9, 'F');

        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.text(lines, marginX + 7, y);
        y += itemHeight;
      }

      y += 2.5;
    }

    y += 4;
  }

  // Stamp consistent Developer Footer on EVERY page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const footerTop = pageHeight - footerHeight;

    doc.setFillColor(15, 23, 42);
    doc.rect(0, footerTop, pageWidth, footerHeight, 'F');

    doc.setFillColor(13, 148, 136);
    doc.rect(0, footerTop, pageWidth, 0.8, 'F');

    // Left: Developer credit (exact stacked lines requested)
    doc.setTextColor(253, 224, 71);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('DEVELOPER', marginX, footerTop + 4.8);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(DEVELOPER_CREDIT.name, marginX, footerTop + 9.2);

    doc.setTextColor(94, 234, 212);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(DEVELOPER_CREDIT.website, marginX, footerTop + 13.6);

    doc.setTextColor(226, 232, 240);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(DEVELOPER_CREDIT.phone, marginX, footerTop + 18);

    // Right: Lab Info & Page count
    doc.setTextColor(226, 232, 240);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.text(cms.labName, pageWidth - marginX, footerTop + 9.2, { align: 'right' });

    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `Mobile: ${cms.helplinePhone}  |  Page ${p} of ${totalPages}`,
      pageWidth - marginX,
      footerTop + 14.2,
      { align: 'right' }
    );
  }

  const safeFileName = `${cms.labName.replace(/[^a-zA-Z0-9]+/g, '_')}_Features_Brochure.pdf`;
  doc.save(safeFileName);
}
