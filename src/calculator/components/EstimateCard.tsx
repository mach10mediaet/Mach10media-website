import React, { useState } from 'react';
import type { CalculationBreakdown, VideoStyleKey } from '../types';
import { formatETB, formatTaxRate, isLinkedVideoStyle } from '../utils/pricing';
import { HOLIDAY_DEADLINE_LABEL, HOLIDAY_DISCOUNT } from '../utils/holidayCampaign';
import { Download, Check } from 'lucide-react';
import {
  INDUSTRY_OPTIONS,
  LINKED_VIDEO_STYLE_PAIRS,
  VIDEO_STYLE_OPTIONS,
} from '../constants/defaults';

function resolveStyleBadge(style: VideoStyleKey): string {
  if (isLinkedVideoStyle(style)) {
    return LINKED_VIDEO_STYLE_PAIRS[style].badge;
  }
  return VIDEO_STYLE_OPTIONS.find((v) => v.key === style)?.badge || 'Essential';
}

interface EstimateCardProps {
  breakdown: CalculationBreakdown;
  holidayOffer: boolean;
}

function summarizeX(x: CalculationBreakdown['channels']['x']): string {
  const parts: string[] = [];
  if (x.postCount > 0) parts.push(`${x.postCount} Post${x.postCount > 1 ? 's' : ''}`);
  if (x.threadCount > 0) parts.push(`${x.threadCount} Thread${x.threadCount > 1 ? 's' : ''}`);
  if (x.videoReposts > 0) parts.push(`${x.videoReposts} Clip${x.videoReposts > 1 ? 's' : ''}`);
  return parts.length > 0 ? parts.join(' · ') : 'Enabled';
}

function summarizeLinkedIn(li: CalculationBreakdown['channels']['linkedin']): string {
  const parts: string[] = [];
  if (li.postCount > 0) parts.push(`${li.postCount} Post${li.postCount > 1 ? 's' : ''}`);
  if (li.carouselCount > 0) {
    parts.push(`${li.carouselCount} Carousel${li.carouselCount > 1 ? 's' : ''}`);
  }
  if (li.videoReposts > 0) parts.push(`${li.videoReposts} Clip${li.videoReposts > 1 ? 's' : ''}`);
  return parts.length > 0 ? parts.join(' · ') : 'Enabled';
}

function summarizeYouTube(yt: CalculationBreakdown['channels']['youtube']): string {
  const parts: string[] = [];
  if (yt.shortsCount > 0) parts.push(`${yt.shortsCount} Short${yt.shortsCount > 1 ? 's' : ''}`);
  if (yt.landscapeCount > 0) {
    parts.push(`${yt.landscapeCount} 16:9 Video${yt.landscapeCount > 1 ? 's' : ''}`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'Enabled';
}

/* The estimate reveal — shown only after the client finishes the scope form and
   presses "Show My Estimate". Static, centered card on every breakpoint. */
export const EstimateCard: React.FC<EstimateCardProps> = ({ breakdown, holidayOffer }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleDownloadPDF = async () => {
    try {
      setIsExporting(true);
      // Lazy-loaded so the jsPDF bundle stays out of the calculator page chunk
      const { generateQuotePDF } = await import('../utils/pdfGenerator');
      await generateQuotePDF(breakdown, { holidayOffer });
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error('PDF Generation Error:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const industryLabel =
    INDUSTRY_OPTIONS.find((i) => i.key === breakdown.industryScale)?.badge || 'Standard';
  const styleLabel = resolveStyleBadge(breakdown.videoStyle);
  const { videoStyleSplit } = breakdown;
  const rateFactor = holidayOffer ? 1 - HOLIDAY_DISCOUNT : 1;

  const activeCoreItems: { label: string; subLabel?: string; qty: number; unit: string }[] = [
    {
      label: 'Video & Reels (9:16)',
      subLabel:
        videoStyleSplit.isLinked && breakdown.videoCount > 0
          ? `${videoStyleSplit.primaryCount} ${videoStyleSplit.primaryLabel} + ${videoStyleSplit.secondaryCount} ${videoStyleSplit.secondaryLabel}`
          : undefined,
      qty: breakdown.videoCount,
      unit: 'Videos',
    },
    { label: 'Photography', qty: breakdown.photoCount, unit: 'Photos' },
    { label: 'Graphic Design', qty: breakdown.graphicCount, unit: 'Posts' },
    { label: 'Social Stories', qty: breakdown.storyCount, unit: 'Frames' },
  ].filter((item) => item.qty > 0);

  const activeChannelRows: { label: string; summary: string }[] = [];
  if (breakdown.channels.x.enabled) {
    activeChannelRows.push({
      label: 'X (Twitter)',
      summary: summarizeX(breakdown.channels.x),
    });
  }
  if (breakdown.channels.linkedin.enabled) {
    activeChannelRows.push({
      label: 'LinkedIn',
      summary: summarizeLinkedIn(breakdown.channels.linkedin),
    });
  }
  if (breakdown.channels.youtube.enabled) {
    activeChannelRows.push({
      label: 'YouTube',
      summary: summarizeYouTube(breakdown.channels.youtube),
    });
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#0c0c0c]/50 p-4 sm:p-8">
      <header className="pb-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-xl font-medium tracking-tight text-white [overflow-wrap:anywhere]">
            {breakdown.clientName || 'Project estimate'}
          </h2>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-300">
            {breakdown.activePreset === 'custom' ? 'Custom scope' : `${breakdown.activePreset} suite`}
          </span>
        </div>
        <p className="mt-1 text-xs text-neutral-400">
          {industryLabel} · {styleLabel}
        </p>
      </header>

      <section aria-label="Retainer estimate" className="my-4 border-y border-white/10 py-6">
        <dl className="space-y-2.5 text-[13px] text-neutral-400 tabular-nums sm:text-sm">
          {holidayOffer && (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <dt>Monthly rate</dt>
                <dd className="shrink-0">{formatETB(breakdown.estimatedNetTotal)} ETB</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 text-[#e5c78e]">
                <dt>{HOLIDAY_DISCOUNT * 100}% off the first month</dt>
                <dd className="shrink-0">−{formatETB(breakdown.estimatedNetTotal * HOLIDAY_DISCOUNT)} ETB</dd>
              </div>
            </>
          )}
          <div className="flex items-baseline justify-between gap-3">
            <dt>{holidayOffer ? 'Subtotal' : 'Monthly rate'}</dt>
            <dd className="shrink-0">{formatETB(breakdown.estimatedNetTotal * rateFactor)} ETB</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt>VAT ({formatTaxRate(breakdown.taxRate)})</dt>
            <dd className="shrink-0">{formatETB(breakdown.taxAmount * rateFactor)} ETB</dd>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-3 border-t border-white/10 pt-4 text-white">
            <dt className="font-medium">{holidayOffer ? 'First month total' : 'Monthly total'}</dt>
            <dd className="shrink-0 text-xl tracking-tight min-[360px]:text-2xl sm:text-3xl">
              {formatETB(breakdown.grandTotal * rateFactor)} <span className="text-sm tracking-normal">ETB</span>
            </dd>
          </div>
          {holidayOffer && (
            <div className="flex items-baseline justify-between gap-3 text-neutral-300">
              <dt>From month 2 <span className="whitespace-nowrap">(incl. VAT)</span></dt>
              <dd className="shrink-0">{formatETB(breakdown.grandTotal)} ETB</dd>
            </div>
          )}
        </dl>
        {holidayOffer && (
          <p className="mt-5 text-xs leading-relaxed text-neutral-400">
            Sign your contract by <span className="inline-block">{HOLIDAY_DEADLINE_LABEL}.</span>
          </p>
        )}
      </section>

      {/* Active Scope Breakdown */}
      <div className="pt-2">
        <div className="mb-4 flex justify-between font-mono text-[11px] tracking-[0.12em] text-neutral-400 uppercase">
          <h3>Included scope</h3>
          <span>{breakdown.totalPosts} core posts</span>
        </div>

        <dl className="space-y-2">
          {activeCoreItems.map((item) => (
            <div key={item.label} className="flex items-start justify-between gap-3 text-xs">
              <div>
                <dt className="font-light text-[#e5e5e5]">{item.label}</dt>
                {item.subLabel && (
                  <p className="mt-0.5 font-mono text-[10px] tracking-[0.1em] text-[#F9A136]/85">
                    {item.subLabel}
                  </p>
                )}
              </div>
              <dd className="shrink-0 text-neutral-200 tabular-nums">
                {item.qty} {item.unit}
              </dd>
            </div>
          ))}

          {breakdown.engagementReportIncluded && (
            <div className="flex items-center justify-between text-xs">
              <dt className="font-light text-[#e5e5e5]">Monthly Analytics Report</dt>
              <dd className="text-neutral-200">
                {breakdown.isEngagementWaived ? 'Free' : 'Included'}
              </dd>
            </div>
          )}

          {activeCoreItems.length === 0 && !breakdown.engagementReportIncluded && (
            <p className="font-sans text-xs text-[#666666]">No core deliverables selected</p>
          )}
        </dl>

        {/* Channel Add-ons Group */}
        {activeChannelRows.length > 0 && (
          <div className="mt-3 pt-3">
            <div className="mb-4 flex justify-between font-mono text-[11px] tracking-[0.12em] text-neutral-400 uppercase">
              <h3>Extra channels</h3>
              <span>{breakdown.activeChannelsCount}</span>
            </div>
            <dl className="space-y-1.5">
              {activeChannelRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 text-xs">
                  <dt className="font-light text-[#e5e5e5]">{row.label}</dt>
                  <dd className="text-right text-neutral-200 tabular-nums">
                    {row.summary}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      <div className="mt-7">
        <button
          type="button"
          onClick={handleDownloadPDF}
          disabled={isExporting}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#f2f2f2] py-3 text-sm font-medium text-[#080808] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-60"
        >
          <span>
            {isExporting
              ? 'Preparing PDF...'
              : downloadSuccess
              ? 'Estimate downloaded'
              : 'Download estimate (PDF)'}
          </span>
          {downloadSuccess ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
};
