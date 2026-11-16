import { jsPDF } from 'jspdf';
import type { CalculationBreakdown, IndustryScaleKey, VideoStyleKey } from '../types';
import { formatETB } from './pricing';

const SCALE_LABELS: Record<IndustryScaleKey, string> = {
  small: 'Startup & Indie',
  medium: 'Established & NGO',
  corporate: 'Corporate',
  enterprise: 'Enterprise',
};

const STYLE_LABELS: Record<VideoStyleKey, string> = {
  talkingHead: 'Talking Head & Reels',
  lifestyle: 'Lifestyle & B-Roll',
  commercial: 'Commercial Set',
  talkingHead_lifestyle: 'Talking Head + Lifestyle',
  lifestyle_commercial: 'Lifestyle + Commercial',
};

// Palette (RGB) — mirrors the site: carbon page, white editorial type, amber accents.
const CARBON: [number, number, number] = [8, 8, 8];
const WHITE: [number, number, number] = [245, 245, 245];
const MUTED: [number, number, number] = [138, 138, 138];
const DIM: [number, number, number] = [78, 78, 78];
const HAIRLINE: [number, number, number] = [36, 36, 36];
const AMBER: [number, number, number] = [249, 161, 54];

// Page geometry (mm)
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 20;
const LEFT = MARGIN;
const RIGHT = PAGE_W - MARGIN;
const CONTENT_W = RIGHT - LEFT;
const FOOTER_TOP = 268;

async function loadLogoDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1344;
        canvas.height = img.naturalHeight || 705;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = '/mach10-logo.png';
  });
}

type Font = 'normal' | 'bold';

/** Sets font, size and color in one call. */
function style(
  doc: jsPDF,
  font: Font,
  size: number,
  color: [number, number, number]
) {
  doc.setFont('helvetica', font);
  doc.setFontSize(size);
  doc.setTextColor(color[0], color[1], color[2]);
}

/** Truncates text with an ellipsis so it never exceeds maxWidth (uses current font/size). */
function fit(doc: jsPDF, text: string, maxWidth: number): string {
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && doc.getTextWidth(out + '...') > maxWidth) {
    out = out.slice(0, -1);
  }
  return out.trimEnd() + '...';
}

/** Left-aligned label with letter spacing (only used for short caps labels). */
function label(doc: jsPDF, text: string, x: number, y: number, space = 0.25) {
  doc.setCharSpace(space);
  doc.text(text, x, y);
  doc.setCharSpace(0);
}

/** Right-aligned letterspaced label — width includes the manual char space. */
function labelRight(doc: jsPDF, text: string, rightEdge: number, y: number, space = 0.25) {
  const w = doc.getTextWidth(text) + space * Math.max(0, text.length - 1);
  doc.setCharSpace(space);
  doc.text(text, rightEdge - w, y);
  doc.setCharSpace(0);
}

function hairline(doc: jsPDF, y: number, color = HAIRLINE) {
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(0.2);
  doc.line(LEFT, y, RIGHT, y);
}

/** Editorial section header — amber index numeral + tracked caps title + right tally,
 *  matching the numbered sections on the Rates page (01 Brand Profile / 02 Baseline…). */
function sectionHeader(doc: jsPDF, num: string, title: string, tally: string | null, y: number) {
  style(doc, 'bold', 7.5, AMBER);
  doc.text(num, LEFT, y);

  style(doc, 'bold', 7.5, WHITE);
  label(doc, title, LEFT + 6.5, y, 0.3);

  if (tally) {
    style(doc, 'bold', 7, AMBER);
    doc.text(tally, RIGHT, y, { align: 'right' });
  }
}

/* Footer block — numbered 01 TERMS / 02 CONNECT columns and a coordinates baseline,
   mirroring the redesigned site footer (01 Site Map / 02 The Studio / 03 Connect). */
function drawFooter(doc: jsPDF) {
  hairline(doc, FOOTER_TOP);

  const year = new Date().getFullYear();
  const terms =
    'Valid for 30 days from issuance. Production begins upon agreement and mobilization retainer.';

  // 01 — Terms
  style(doc, 'bold', 7, AMBER);
  doc.text('01', LEFT, FOOTER_TOP + 7.6);
  style(doc, 'bold', 7, WHITE);
  label(doc, 'TERMS', LEFT + 5.8, FOOTER_TOP + 7.6, 0.3);

  style(doc, 'normal', 6.5, MUTED);
  doc.text(doc.splitTextToSize(terms, 92), LEFT, FOOTER_TOP + 13);

  // 02 — Connect
  const CX = 126;
  style(doc, 'bold', 7, AMBER);
  doc.text('02', CX, FOOTER_TOP + 7.6);
  style(doc, 'bold', 7, WHITE);
  label(doc, 'CONNECT', CX + 5.8, FOOTER_TOP + 7.6, 0.3);

  style(doc, 'normal', 6, DIM);
  label(doc, 'EMAIL', CX, FOOTER_TOP + 13.4, 0.22);
  style(doc, 'normal', 6.5, WHITE);
  doc.text('mach10media.et@gmail.com', CX + 14, FOOTER_TOP + 13.4);

  style(doc, 'normal', 6, DIM);
  label(doc, 'WHATSAPP', CX, FOOTER_TOP + 18, 0.22);
  style(doc, 'normal', 6.5, WHITE);
  doc.text('+251 920 523 976', CX + 14, FOOTER_TOP + 18);

  // Baseline — ownership + coordinates, exactly like the site footer.
  style(doc, 'normal', 6, MUTED);
  doc.setCharSpace(0.18);
  doc.text(`MACH10 MEDIA CO © ${year} — ALL RIGHTS RESERVED`, LEFT, FOOTER_TOP + 24.5);
  doc.text(`ADDIS ABABA · ETHIOPIA · 09°02'N 38°46'E`, RIGHT, FOOTER_TOP + 24.5, { align: 'right' });
  doc.setCharSpace(0);
}

function buildXSpecs(x: CalculationBreakdown['channels']['x']): string {
  const parts: string[] = [];
  if (x.postCount > 0) {
    parts.push(`${x.postCount} X post${x.postCount > 1 ? 's' : ''} (16:9 / 1:1)`);
  }
  if (x.threadCount > 0) {
    parts.push(`${x.threadCount} narrative thread${x.threadCount > 1 ? 's' : ''}`);
  }
  if (x.videoReposts > 0) {
    parts.push(`${x.videoReposts} adapted reel clip${x.videoReposts > 1 ? 's' : ''}`);
  }
  return parts.length > 0
    ? parts.join('  ·  ')
    : 'X posts (16:9 / 1:1)  ·  Narrative threads  ·  Reel cutdowns';
}

function buildLinkedInSpecs(li: CalculationBreakdown['channels']['linkedin']): string {
  const parts: string[] = [];
  if (li.postCount > 0) {
    parts.push(`${li.postCount} executive post${li.postCount > 1 ? 's' : ''}`);
  }
  if (li.carouselCount > 0) {
    parts.push(`${li.carouselCount} PDF carousel${li.carouselCount > 1 ? 's' : ''} (4:5)`);
  }
  if (li.videoReposts > 0) {
    parts.push(`${li.videoReposts} native video clip${li.videoReposts > 1 ? 's' : ''}`);
  }
  return parts.length > 0
    ? parts.join('  ·  ')
    : 'Executive copy  ·  PDF document carousels (4:5)  ·  Native video';
}

function buildYouTubeSpecs(yt: CalculationBreakdown['channels']['youtube']): string {
  const parts: string[] = [];
  if (yt.shortsCount > 0) {
    parts.push(
      `${yt.shortsCount} YouTube Short${yt.shortsCount > 1 ? 's' : ''} (9:16 reused reels)`
    );
  }
  if (yt.landscapeCount > 0) {
    parts.push(
      `${yt.landscapeCount} landscape 16:9 video${
        yt.landscapeCount > 1 ? 's' : ''
      } (1920x1080 + thumbnail)`
    );
  }
  return parts.length > 0
    ? parts.join('  ·  ')
    : 'YouTube Shorts (9:16)  ·  Dedicated 16:9 (1920x1080) + custom thumbnail';
}

export async function generateQuotePDF(
  breakdown: CalculationBreakdown,
  options: { logoDataUrl?: string | null; save?: boolean } = {}
): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const logo =
    options.logoDataUrl !== undefined ? options.logoDataUrl : await loadLogoDataUrl();

  // Background
  doc.setFillColor(CARBON[0], CARBON[1], CARBON[2]);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  const refNumber = `M10-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const dateStr = new Date()
    .toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    .toUpperCase();

  // =========================================================================
  // 1. MASTHEAD — wordmark treatment from the redesigned footer: micro studio
  //    line, giant lowercase 'mach10' with 'media' as an outlined stroke,
  //    positioning line. (y 16 - 44.5)
  // =========================================================================
  const MAST_LABEL_Y = 20.2;
  const WORD_BASE = 33.6;
  const WORD_SIZE = 24;

  if (logo) {
    doc.addImage(logo, 'PNG', LEFT, MAST_LABEL_Y - 2.4, 6.8, 3.6);
  }
  style(doc, 'normal', 6.5, MUTED);
  label(doc, 'MACH10 MEDIA — ADDIS ABABA', LEFT + (logo ? 9.5 : 0), MAST_LABEL_Y, 0.3);

  // wordmark: 'mach10' light fill + 'media' stroke outline (webkit-stroke echo)
  style(doc, 'normal', WORD_SIZE, WHITE);
  const w1 = doc.getTextWidth('mach10');
  doc.text('mach10', LEFT, WORD_BASE);
  style(doc, 'bold', WORD_SIZE, WHITE);
  doc.setDrawColor(WHITE[0], WHITE[1], WHITE[2]);
  doc.setLineWidth(0.35);
  doc.text('media', LEFT + w1 + 2.2, WORD_BASE, { renderingMode: 'stroke' });
  doc.setLineWidth(0.2);

  // right block — what this document is, aligned to the wordmark baseline
  style(doc, 'bold', 7.5, WHITE);
  doc.text('MONTHLY PRODUCTION ESTIMATE', RIGHT, WORD_BASE - 5.2, { align: 'right' });
  style(doc, 'normal', 7, MUTED);
  doc.text(`${refNumber}  ·  ${dateStr}`, RIGHT, WORD_BASE, { align: 'right' });

  style(doc, 'normal', 7, MUTED);
  const positioning =
    'High-contrast media, campaign thinking, and visual systems for brands that want culture-level presence.';
  doc.text(doc.splitTextToSize(positioning, 150), LEFT, WORD_BASE + 7.6);

  hairline(doc, 45.5);

  // =========================================================================
  // 2. META COLUMNS — the footer's numbered columns (amber numeral left,
  //    label right, hairline top rule): 01 CLIENT / 02 SUITE / 03 SCALE / 04 DIRECTION
  // =========================================================================
  const stripTop = 50.5;
  hairline(doc, stripTop);

  const colW = CONTENT_W / 4; // 42.5mm
  const colPad = 3; // keeps value text clear of the next column
  const baseSuite =
    breakdown.activePreset === 'custom'
      ? 'Custom Scope'
      : `${breakdown.activePreset.charAt(0).toUpperCase()}${breakdown.activePreset.slice(1)} Suite`;
  const suite =
    breakdown.activeChannelsCount > 0
      ? `${baseSuite} (+${breakdown.activeChannelsCount} Ch)`
      : baseSuite;

  const meta = [
    { num: '01', label: 'CLIENT', value: breakdown.clientName.trim() || 'Valued Partner', accent: false },
    { num: '02', label: 'SUITE', value: suite, accent: true },
    { num: '03', label: 'SCALE', value: SCALE_LABELS[breakdown.industryScale] ?? 'Standard', accent: false },
    { num: '04', label: 'DIRECTION', value: STYLE_LABELS[breakdown.videoStyle] ?? 'Essential', accent: false },
  ];

  meta.forEach((m, i) => {
    const x = LEFT + i * colW;
    const maxW = colW - colPad;

    style(doc, 'bold', 7, AMBER);
    doc.text(m.num, x, stripTop + 5.4);
    style(doc, 'normal', 6.5, MUTED);
    labelRight(doc, m.label, x + colW - colPad, stripTop + 5.4, 0.22);

    style(doc, 'bold', 8.8, m.accent ? AMBER : WHITE);
    doc.text(fit(doc, m.value, maxW), x, stripTop + 12.4);
  });

  // bottom rule for the strip
  hairline(doc, stripTop + 16.5);

  // =========================================================================
  // 3. SECTION 01 — CORE DELIVERABLES  (y ~76 - 150)
  // =========================================================================
  let y = 78;

  sectionHeader(doc, '01', 'CORE DELIVERABLES (IG / TIKTOK / FB)', `${breakdown.totalPosts} CORE POSTS`, y);

  y += 4;
  hairline(doc, y);

  const videoSpecs =
    breakdown.videoStyleSplit.isLinked && breakdown.videoCount > 0
      ? `${breakdown.videoStyleSplit.primaryCount} ${breakdown.videoStyleSplit.primaryLabel} + ${breakdown.videoStyleSplit.secondaryCount} ${breakdown.videoStyleSplit.secondaryLabel}  ·  9:16 vertical  ·  Averaged rate`
      : '9:16 vertical  ·  1080x1920  ·  Up to 60s  ·  Color grade & sound design';

  const rows = [
    {
      num: '01',
      title: 'SHORT-FORM VIDEO & REELS (9:16)',
      specs: videoSpecs,
      qty: breakdown.videoCount > 0 ? `${breakdown.videoCount} VIDEOS` : '-',
      note: breakdown.videoTierUnlocked ? 'VOLUME RATE' : (null as string | null),
      active: breakdown.videoCount > 0,
    },
    {
      num: '02',
      title: 'COMMERCIAL PHOTOGRAPHY',
      specs: '4:5 social framing  ·  High-res master stills included',
      qty: breakdown.photoCount > 0 ? `${breakdown.photoCount} STILLS` : '-',
      note: breakdown.visualTierUnlocked && breakdown.photoCount > 0 ? 'VOLUME RATE' : null,
      active: breakdown.photoCount > 0,
    },
    {
      num: '03',
      title: 'EDITORIAL GRAPHIC DESIGN',
      specs: '4:5 ratio  ·  Carousels & branded visual systems',
      qty: breakdown.graphicCount > 0 ? `${breakdown.graphicCount} POSTS` : '-',
      note: breakdown.visualTierUnlocked && breakdown.graphicCount > 0 ? 'VOLUME RATE' : null,
      active: breakdown.graphicCount > 0,
    },
    {
      num: '04',
      title: 'SOCIAL STORIES',
      specs: '9:16 full screen  ·  Daily engagement frames',
      qty: breakdown.storyCount > 0 ? `${breakdown.storyCount} FRAMES` : '-',
      note: breakdown.storyTierUnlocked ? 'VOLUME RATE' : null,
      active: breakdown.storyCount > 0,
    },
    {
      num: '05',
      title: 'ENGAGEMENT & MONTHLY ANALYTICS',
      specs: 'Monthly performance audit  ·  KPI review',
      qty: breakdown.engagementReportIncluded ? 'INCLUDED' : '-',
      note: breakdown.engagementReportIncluded && breakdown.isEngagementWaived ? 'FEE WAIVED' : null,
      active: breakdown.engagementReportIncluded,
    },
  ];

  const ROW_H = 14;
  const TEXT_X = LEFT + 10; // title/spec column start
  const QTY_COL_W = 34; // reserved on the right for quantity
  const TEXT_MAX_W = CONTENT_W - 10 - QTY_COL_W - 4; // never reaches quantity column

  rows.forEach((r) => {
    const titleY = y + 6.2;
    const specY = y + 10.8;

    style(doc, 'bold', 8, r.active ? AMBER : DIM);
    doc.text(r.num, LEFT, titleY);

    style(doc, 'bold', 8.8, r.active ? WHITE : DIM);
    doc.text(fit(doc, r.title, TEXT_MAX_W), TEXT_X, titleY);

    style(doc, 'normal', 6.8, r.active ? MUTED : DIM);
    doc.text(fit(doc, r.specs, TEXT_MAX_W), TEXT_X, specY);

    style(doc, 'bold', 8.8, r.active ? WHITE : DIM);
    doc.text(r.qty, RIGHT, titleY, { align: 'right' });

    if (r.note) {
      style(doc, 'bold', 6, AMBER);
      doc.text(r.note, RIGHT, specY, { align: 'right' });
    }

    y += ROW_H;
    hairline(doc, y);
  });

  // =========================================================================
  // 4. SECTION 02 — CHANNEL ADD-ONS  (conditional, only when >=1 channel enabled)
  // =========================================================================
  const channelRows: {
    code: string;
    title: string;
    specs: string;
    qty: string;
    note: string | null;
  }[] = [];

  if (breakdown.channels.x.enabled) {
    const x = breakdown.channels.x;
    const totalX = x.postCount + x.threadCount + x.videoReposts;
    channelRows.push({
      code: 'X',
      title: 'X (TWITTER) DISTRIBUTION',
      specs: buildXSpecs(x),
      qty: totalX > 0 ? `${totalX} ITEMS` : 'ACTIVE',
      note:
        breakdown.xRepostsCharged > 0
          ? 'ADAPTATION FEE'
          : x.videoReposts > 0
          ? 'REPOSTS INCLUDED'
          : null,
    });
  }

  if (breakdown.channels.linkedin.enabled) {
    const li = breakdown.channels.linkedin;
    const totalLI = li.postCount + li.carouselCount + li.videoReposts;
    channelRows.push({
      code: 'IN',
      title: 'LINKEDIN B2B DISTRIBUTION',
      specs: buildLinkedInSpecs(li),
      qty: totalLI > 0 ? `${totalLI} ITEMS` : 'ACTIVE',
      note:
        breakdown.linkedinRepostsCharged > 0
          ? 'ADAPTATION FEE'
          : li.videoReposts > 0
          ? 'REPOSTS INCLUDED'
          : null,
    });
  }

  if (breakdown.channels.youtube.enabled) {
    const yt = breakdown.channels.youtube;
    const totalYT = yt.shortsCount + yt.landscapeCount;
    let ytNote: string | null = null;
    if (breakdown.youtubeLandscapeTierUnlocked) {
      ytNote = 'VOLUME RATE';
    } else if (yt.landscapeCount > 0) {
      ytNote = '16:9 PRODUCTION';
    } else if (breakdown.youtubeShortsCharged > 0) {
      ytNote = 'ADAPTATION FEE';
    } else if (yt.shortsCount > 0) {
      ytNote = 'SHORTS INCLUDED';
    }
    channelRows.push({
      code: 'YT',
      title: 'YOUTUBE SHORTS & LONG-FORM (16:9)',
      specs: buildYouTubeSpecs(yt),
      qty: totalYT > 0 ? `${totalYT} VIDEOS` : 'ACTIVE',
      note: ytNote,
    });
  }

  if (channelRows.length > 0) {
    y += 9;

    sectionHeader(
      doc,
      '02',
      'DISTRIBUTION CHANNEL ADD-ONS',
      `${channelRows.length} ACTIVE CHANNEL${channelRows.length > 1 ? 'S' : ''}`,
      y
    );

    y += 4;
    hairline(doc, y);

    const CH_ROW_H = 12.5;
    channelRows.forEach((cr) => {
      const titleY = y + 5.6;
      const specY = y + 9.8;

      style(doc, 'bold', 7.5, AMBER);
      doc.text(cr.code, LEFT, titleY);

      style(doc, 'bold', 8.5, WHITE);
      doc.text(fit(doc, cr.title, TEXT_MAX_W), TEXT_X, titleY);

      style(doc, 'normal', 6.8, MUTED);
      doc.text(fit(doc, cr.specs, TEXT_MAX_W), TEXT_X, specY);

      style(doc, 'bold', 8.5, WHITE);
      doc.text(cr.qty, RIGHT, titleY, { align: 'right' });

      if (cr.note) {
        style(doc, 'bold', 5.8, AMBER);
        doc.text(cr.note, RIGHT, specY, { align: 'right' });
      }

      y += CH_ROW_H;
      hairline(doc, y);
    });
  }

  // =========================================================================
  // 5. SECTION 03 — INVESTMENT SUMMARY, closed by an amber total card that
  //    echoes the elevated Gold package card on the Rates page.
  // =========================================================================
  const SUMMARY_BLOCK_H = 46;
  if (y + SUMMARY_BLOCK_H > FOOTER_TOP - 6) {
    drawFooter(doc);
    doc.addPage('a4', 'portrait');
    doc.setFillColor(CARBON[0], CARBON[1], CARBON[2]);
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
    y = 24;
  } else {
    y += 10;
  }

  sectionHeader(doc, '03', 'MONTHLY INVESTMENT', null, y);

  const volumeNote =
    breakdown.videoTierUnlocked ||
    breakdown.visualTierUnlocked ||
    breakdown.storyTierUnlocked ||
    breakdown.youtubeLandscapeTierUnlocked;
  if (volumeNote) {
    style(doc, 'normal', 6.5, MUTED);
    doc.text('PROGRESSIVE VOLUME RATES APPLIED', RIGHT, y, { align: 'right' });
  }

  y += 4;
  hairline(doc, y);

  // Net
  y += 8;
  style(doc, 'normal', 8.8, MUTED);
  doc.text('Monthly net retainer', LEFT, y);
  style(doc, 'normal', 9.8, WHITE);
  doc.text(`${formatETB(breakdown.estimatedNetTotal)} ETB`, RIGHT, y, { align: 'right' });

  // VAT
  y += 7.5;
  style(doc, 'normal', 8.8, MUTED);
  doc.text('Value added tax (15%)', LEFT, y);
  style(doc, 'normal', 9.8, WHITE);
  doc.text(`${formatETB(breakdown.taxAmount)} ETB`, RIGHT, y, { align: 'right' });

  // Total card — amber block, black type (the Gold-card treatment)
  y += 5;
  const CARD_H = 13;
  doc.setFillColor(AMBER[0], AMBER[1], AMBER[2]);
  doc.roundedRect(LEFT, y, CONTENT_W, CARD_H, 1.6, 1.6, 'F');

  style(doc, 'bold', 8, CARBON);
  label(doc, 'TOTAL INC. VAT', LEFT + 4.5, y + 8.2, 0.5);
  style(doc, 'bold', 17, CARBON);
  doc.text(`${formatETB(breakdown.grandTotal)} ETB`, RIGHT - 4.5, y + 9.2, { align: 'right' });

  y += CARD_H;

  // =========================================================================
  // 6. FOOTER
  // =========================================================================
  drawFooter(doc);

  if (options.save !== false) {
    const cleanClientName = (breakdown.clientName || 'Client').replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`Mach10_Estimate_${cleanClientName}_${refNumber}.pdf`);
  }

  return doc;
}
