import { jsPDF } from 'jspdf';
import type { CalculationBreakdown, IndustryScaleKey, VideoStyleKey } from '../types';
import { formatETB, formatTaxRate } from './pricing';
import { HOLIDAY_DISCOUNT } from './holidayCampaign';
import ethiopicFontUrl from '../assets/AbyssinicaSIL-R.ttf?url';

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

type Color = [number, number, number];
const INK: Color = [24, 24, 24];
const GREY: Color = [100, 100, 100];
const FAINT: Color = [221, 219, 215];
const PAPER: Color = [248, 247, 244];
const ORANGE: Color = [249, 161, 54];
const WHITE: Color = [255, 255, 255];
const LEFT = 20;
const RIGHT = 190;
const WIDTH = RIGHT - LEFT;
const FOOTER_Y = 274;
const CONTENT_BOTTOM = FOOTER_Y - 8;

type Font = 'normal' | 'bold';
function style(doc: jsPDF, font: Font, size: number, color: Color) {
  doc.setFont('helvetica', font);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function fit(doc: jsPDF, text: string, width: number): string {
  if (doc.getTextWidth(text) <= width) return text;
  let result = text;
  while (result.length && doc.getTextWidth(`${result}...`) > width) result = result.slice(0, -1);
  return `${result.trimEnd()}...`;
}

function line(doc: jsPDF, y: number) {
  doc.setDrawColor(...FAINT);
  doc.setLineWidth(0.2);
  doc.line(LEFT, y, RIGHT, y);
}

function caps(doc: jsPDF, value: string, x: number, y: number) {
  doc.setCharSpace(0.25);
  doc.text(value, x, y);
  doc.setCharSpace(0);
}

async function addEthiopicFont(doc: jsPDF, suppliedFont?: Uint8Array) {
  const response = suppliedFont ? null : await fetch(ethiopicFontUrl);
  if (response && !response.ok) throw new Error('Could not load the PDF font.');
  const bytes = suppliedFont ?? new Uint8Array(await response!.arrayBuffer());
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  doc.addFileToVFS('AbyssinicaSIL-R.ttf', btoa(chunks.join('')));
  doc.addFont('AbyssinicaSIL-R.ttf', 'Abyssinica', 'normal');
}

function amount(doc: jsPDF, text: string, right: number, y: number, maxWidth: number, size: number, color: Color) {
  style(doc, 'bold', size, color);
  while (doc.getTextWidth(text) > maxWidth && size > 1) {
    size -= 0.5;
    doc.setFontSize(size);
  }
  doc.text(text, right, y, { align: 'right' });
}

interface ScopeRow {
  title: string;
  detail: string;
  quantity: string;
  note?: string;
}

function drawSection(doc: jsPDF, number: string, title: string, y: number): number {
  style(doc, 'bold', 8, INK);
  doc.setFillColor(...ORANGE);
  doc.roundedRect(LEFT, y - 4.2, 9, 6, 1, 1, 'F');
  doc.text(number, LEFT + 4.5, y, { align: 'center' });
  caps(doc, title, LEFT + 13, y);
  line(doc, y + 3);
  return y + 3;
}

function drawRows(doc: jsPDF, rows: ScopeRow[], y: number): number {
  for (const row of rows) {
    style(doc, 'bold', 8.5, INK);
    doc.text(fit(doc, row.title, 112), LEFT, y + 5.5);
    doc.text(row.quantity, RIGHT, y + 5.5, { align: 'right' });
    style(doc, 'normal', 7, GREY);
    doc.text(fit(doc, row.detail, 125), LEFT, y + 9.8);
    if (row.note) {
      style(doc, 'bold', 6.5, GREY);
      doc.text(row.note, RIGHT, y + 9.8, { align: 'right' });
    }
    y += 12;
    line(doc, y);
  }
  return y;
}

function drawFooter(doc: jsPDF, page: number, pageCount: number) {
  line(doc, FOOTER_Y);
  style(doc, 'bold', 7, INK);
  doc.text('MACH10 MEDIA', LEFT, FOOTER_Y + 6);
  style(doc, 'normal', 7, GREY);
  doc.text('mach10media.et@gmail.com  |  +251920969486', LEFT, FOOTER_Y + 11);
  doc.text(`ADDIS ABABA, ETHIOPIA  /  ${page} OF ${pageCount}`, RIGHT, FOOTER_Y + 6, { align: 'right' });
}

export async function generateQuotePDF(
  breakdown: CalculationBreakdown,
  options: { logoDataUrl?: string | null; save?: boolean; fontData?: Uint8Array; holidayOffer?: boolean } = {}
): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const now = new Date();
  const reference = `M10-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const date = now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).toUpperCase();
  const suite = breakdown.activePreset === 'custom'
    ? 'Custom Scope'
    : `${breakdown.activePreset.charAt(0).toUpperCase()}${breakdown.activePreset.slice(1)} Suite`;
  const client = breakdown.clientName.trim() || 'Valued Partner';
  const needsEthiopicFont = /[\u1200-\u139f\u2d80-\u2ddf\uab00-\uab2f]/.test(client);
  if (needsEthiopicFont) await addEthiopicFont(doc, options.fontData);

  const continuationPage = () => {
    doc.addPage();
    style(doc, 'bold', 9, INK);
    caps(doc, 'MACH10 MEDIA  /  MONTHLY ESTIMATE', LEFT, 23);
    style(doc, 'normal', 7, GREY);
    doc.text(reference, RIGHT, 23, { align: 'right' });
    line(doc, 28);
    return 36;
  };

  // A restrained, light masthead makes the estimate practical to print.
  doc.setFillColor(...ORANGE);
  doc.rect(LEFT, 18, 9, 2, 'F');
  style(doc, 'bold', 10, INK);
  caps(doc, 'MACH10 MEDIA', LEFT, 27);
  style(doc, 'normal', 7, GREY);
  doc.text('CREATIVE STUDIO  /  ADDIS ABABA', LEFT, 32);
  style(doc, 'bold', 7, GREY);
  doc.text('MONTHLY PRODUCTION', RIGHT, 23, { align: 'right' });
  doc.text('ESTIMATE', RIGHT, 27, { align: 'right' });
  style(doc, 'normal', 7, GREY);
  doc.text(`${reference}  /  ${date}`, RIGHT, 32, { align: 'right' });

  style(doc, 'bold', 25, INK);
  doc.text('Your monthly', LEFT, 45);
  doc.text('production scope.', LEFT, 55);
  style(doc, 'normal', 8, GREY);
  doc.text('A tailored estimate for your content and distribution.', LEFT, 62);

  const clientStyle = () => {
    style(doc, 'bold', 8, INK);
    if (needsEthiopicFont) doc.setFont('Abyssinica', 'normal');
  };
  clientStyle();
  const clientLines = doc.splitTextToSize(client, 53) as string[];
  // Leave space for the footer, and carry exceptionally long names onto continuation pages.
  const firstLines = clientLines.splice(0, 40);
  const metaHeight = Math.max(22, 14.5 + (firstLines.length - 1) * 3.7);
  doc.setFillColor(...PAPER);
  doc.roundedRect(LEFT, 68, WIDTH, metaHeight, 1.5, 1.5, 'F');
  const meta = [
    { label: 'PREPARED FOR', value: firstLines, x: LEFT + 4, client: true },
    { label: 'PACKAGE', value: [suite], x: LEFT + 61, width: 26 },
    { label: 'BRAND SCALE', value: [SCALE_LABELS[breakdown.industryScale]], x: LEFT + 91, width: 33 },
    { label: 'VIDEO DIRECTION', value: [STYLE_LABELS[breakdown.videoStyle]], x: LEFT + 128, width: 38 },
  ];
  meta.forEach(({ label, value, x, client: isClient, width }) => {
    style(doc, 'bold', 6.3, GREY);
    caps(doc, label, x, 75);
    if (isClient) clientStyle();
    else style(doc, 'bold', 8, INK);
    const lines = isClient ? value : doc.splitTextToSize(value[0], width!) as string[];
    lines.forEach((text, index) => doc.text(text, x, 81 + index * 3.7));
  });
  let scopeY = 68 + metaHeight + 10;
  while (clientLines.length) {
    const pageY = continuationPage();
    const continuedLines = clientLines.splice(0, 40);
    const height = Math.max(22, 14.5 + (continuedLines.length - 1) * 3.7);
    doc.setFillColor(...PAPER);
    doc.roundedRect(LEFT, pageY, WIDTH, height, 1.5, 1.5, 'F');
    style(doc, 'bold', 6.3, GREY);
    caps(doc, 'PREPARED FOR  /  CONTINUED', LEFT + 4, pageY + 7);
    clientStyle();
    continuedLines.forEach((text, index) => doc.text(text, LEFT + 4, pageY + 13 + index * 3.7));
    scopeY = pageY + height + 10;
  }

  const core: ScopeRow[] = [];
  if (breakdown.videoCount) {
    const split = breakdown.videoStyleSplit;
    core.push({
      title: 'Short-form video & reels',
      detail: split.isLinked
        ? `${split.primaryCount} ${split.primaryLabel} + ${split.secondaryCount} ${split.secondaryLabel}`
        : 'Vertical video, 9:16',
      quantity: `${breakdown.videoCount} VIDEOS`,
      note: breakdown.videoTierUnlocked ? 'VOLUME RATE' : undefined,
    });
  }
  if (breakdown.photoCount) core.push({ title: 'Photography', detail: 'Social framing and high-resolution stills', quantity: `${breakdown.photoCount} PHOTOS`, note: breakdown.visualTierUnlocked ? 'VOLUME RATE' : undefined });
  if (breakdown.graphicCount) core.push({ title: 'Graphic design', detail: 'Social posts and branded carousels', quantity: `${breakdown.graphicCount} POSTS`, note: breakdown.visualTierUnlocked ? 'VOLUME RATE' : undefined });
  if (breakdown.storyCount) core.push({ title: 'Social stories', detail: 'Vertical story frames', quantity: `${breakdown.storyCount} FRAMES`, note: breakdown.storyTierUnlocked ? 'VOLUME RATE' : undefined });
  if (breakdown.engagementReportIncluded) core.push({ title: 'Monthly analytics report', detail: 'Performance and KPI review', quantity: 'INCLUDED', note: breakdown.isEngagementWaived ? 'FEE WAIVED' : undefined });
  if (!core.length) core.push({ title: 'No core deliverables selected', detail: 'Adjust the scope in the rate estimator.', quantity: '-' });

  const channels: ScopeRow[] = [];
  const x = breakdown.channels.x;
  if (x.enabled) channels.push({ title: 'X (Twitter)', detail: `${x.postCount} posts  /  ${x.threadCount} threads  /  ${x.videoReposts} adapted clips`, quantity: 'ACTIVE', note: breakdown.xRepostsCharged ? 'ADAPTATION FEE' : undefined });
  const li = breakdown.channels.linkedin;
  if (li.enabled) channels.push({ title: 'LinkedIn', detail: `${li.postCount} posts  /  ${li.carouselCount} carousels  /  ${li.videoReposts} adapted clips`, quantity: 'ACTIVE', note: breakdown.linkedinRepostsCharged ? 'ADAPTATION FEE' : undefined });
  const yt = breakdown.channels.youtube;
  if (yt.enabled) channels.push({ title: 'YouTube', detail: `${yt.shortsCount} shorts  /  ${yt.landscapeCount} landscape videos`, quantity: 'ACTIVE', note: breakdown.youtubeLandscapeTierUnlocked ? 'VOLUME RATE' : breakdown.youtubeShortsCharged ? 'ADAPTATION FEE' : undefined });

  const drawFlowSection = (number: string, title: string, rows: ScopeRow[], start: number) => {
    if (start + 15 > CONTENT_BOTTOM) start = continuationPage();
    let cursor = drawSection(doc, number, title, start);
    for (const row of rows) {
      if (cursor + 12 > CONTENT_BOTTOM) {
        cursor = drawSection(doc, number, `${title} / CONTINUED`, continuationPage());
      }
      cursor = drawRows(doc, [row], cursor);
    }
    return cursor;
  };

  let y = drawFlowSection('01', 'CORE DELIVERABLES', core, scopeY);
  if (channels.length) {
    y = drawFlowSection('02', 'DISTRIBUTION CHANNELS', channels, y + 9);
  }

  // Keep the investment block together if a full scope needs a second page.
  if (y + (options.holidayOffer ? 82 : 55) > FOOTER_Y - 8) {
    y = continuationPage();
  } else {
    y += 10;
  }
  y = drawSection(doc, channels.length ? '03' : '02', 'MONTHLY INVESTMENT', y);
  const discountedNet = breakdown.estimatedNetTotal * (options.holidayOffer ? 1 - HOLIDAY_DISCOUNT : 1);
  const discountedTax = breakdown.taxAmount * (options.holidayOffer ? 1 - HOLIDAY_DISCOUNT : 1);
  const discountedTotal = breakdown.grandTotal * (options.holidayOffer ? 1 - HOLIDAY_DISCOUNT : 1);
  style(doc, 'normal', 8, GREY);
  if (options.holidayOffer) {
    doc.text('Regular monthly retainer, before VAT', LEFT, y + 7);
    amount(doc, `${formatETB(breakdown.estimatedNetTotal)} ETB`, RIGHT, y + 7, 95, 9, INK);
    style(doc, 'normal', 8, GREY);
    doc.text('First month saving (30%), before VAT', LEFT, y + 14);
    amount(doc, `-${formatETB(breakdown.estimatedNetTotal * HOLIDAY_DISCOUNT)} ETB`, RIGHT, y + 14, 95, 9, INK);
    y += 14;
  }
  style(doc, 'normal', 8, GREY);
  doc.text(options.holidayOffer ? 'First month retainer, before VAT' : 'Monthly retainer, before VAT', LEFT, y + 7);
  doc.text(`VAT (${formatTaxRate(breakdown.taxRate)})`, LEFT, y + 14);
  amount(doc, `${formatETB(discountedNet)} ETB`, RIGHT, y + 7, 95, 9, INK);
  amount(doc, `${formatETB(discountedTax)} ETB`, RIGHT, y + 14, 95, 9, INK);
  doc.setFillColor(...INK);
  doc.roundedRect(LEFT, y + 19, WIDTH, 17, 1.5, 1.5, 'F');
  doc.setFillColor(...ORANGE);
  doc.rect(LEFT, y + 19, 2, 17, 'F');
  style(doc, 'bold', 7.5, WHITE);
  caps(doc, options.holidayOffer ? 'FIRST MONTH INCLUDING VAT' : 'TOTAL INCLUDING VAT', LEFT + 6, y + 29);
  amount(doc, `${formatETB(discountedTotal)} ETB`, RIGHT - 5, y + 30, 90, 16, WHITE);
  style(doc, 'normal', 7, GREY);
  if (options.holidayOffer) {
    doc.text('Holiday discount requires a signed project contract by Jan 1, 2027, 11:59 p.m. Eastern.', LEFT, y + 42);
    doc.text(`After the first month: ${formatETB(breakdown.grandTotal)} ETB per month including VAT.`, LEFT, y + 46);
    doc.text('Final discount is applied in the quote and contract.', LEFT, y + 50);
  } else {
    doc.text('Valid for 30 days from issuance. Production begins upon agreement and mobilization retainer.', LEFT, y + 42);
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    drawFooter(doc, page, pages);
  }

  if (options.save !== false) {
    const cleanClientName = (breakdown.clientName || 'Client').replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`Mach10_Estimate_${cleanClientName}_${reference}.pdf`);
  }
  return doc;
}
