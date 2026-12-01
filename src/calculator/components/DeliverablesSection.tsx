import React from 'react';
import type { VideoStyleSplit } from '../types';
import { DeliverableRow } from './DeliverableRow';
import { TogglePair } from './TogglePair';

interface DeliverablesSectionProps {
  videoCount: number;
  photoCount: number;
  graphicCount: number;
  storyCount: number;
  engagementReport: boolean;
  onUpdateDeliverable: (
    key: 'videoCount' | 'photoCount' | 'graphicCount' | 'storyCount' | 'engagementReport',
    value: number | boolean
  ) => void;
  videoStyleSplit: VideoStyleSplit;
  videoTierUnlocked: boolean;
  visualTierUnlocked: boolean;
  storyTierUnlocked: boolean;
  totalPosts: number;
  isEngagementWaived: boolean;
  engagementThreshold: number;
}

export const DeliverablesSection: React.FC<DeliverablesSectionProps> = ({
  videoCount,
  photoCount,
  graphicCount,
  storyCount,
  engagementReport,
  onUpdateDeliverable,
  videoStyleSplit,
  videoTierUnlocked,
  visualTierUnlocked,
  storyTierUnlocked,
  totalPosts,
  isEngagementWaived,
  engagementThreshold,
}) => {
  const videoSplitHint =
    videoStyleSplit.isLinked && videoCount > 0
      ? `Split: ${videoStyleSplit.primaryCount} ${videoStyleSplit.primaryLabel} + ${videoStyleSplit.secondaryCount} ${videoStyleSplit.secondaryLabel}`
      : null;
  return (
    <section className="pt-8 pb-8">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="font-sans text-lg font-medium tracking-tight text-white uppercase sm:text-xl">
          <span className="mr-2.5 font-mono text-xs text-[#F9A136]">03</span>
          Core Deliverables
        </h2>
        <div className="font-mono text-[11px] tracking-[0.16em] text-[#8c8c8c] uppercase">
          <span className="font-semibold text-white tabular-nums">{totalPosts}</span> Core Posts
        </div>
      </div>

      <div className="divide-y divide-white/[0.05]">
        <DeliverableRow
          id="video-posts"
          num="01"
          title="Short-Form Video & Reels"
          specs="9:16 vertical · 1080×1920 · Up to 60s"
          value={videoCount}
          max={30}
          onChange={(val) => onUpdateDeliverable('videoCount', val)}
          tierUnlocked={videoTierUnlocked}
          hint={videoSplitHint}
        />

        <DeliverableRow
          id="photo-posts"
          num="02"
          title="Photography"
          specs="4:5 social framing · High-res stills"
          value={photoCount}
          max={30}
          onChange={(val) => onUpdateDeliverable('photoCount', val)}
          tierUnlocked={visualTierUnlocked}
        />

        <DeliverableRow
          id="graphic-posts"
          num="03"
          title="Graphic Design"
          specs="4:5 posts & branded carousels"
          value={graphicCount}
          max={30}
          onChange={(val) => onUpdateDeliverable('graphicCount', val)}
          tierUnlocked={visualTierUnlocked}
        />

        <DeliverableRow
          id="story-posts"
          num="04"
          title="Social Stories"
          specs="9:16 daily story frames"
          value={storyCount}
          max={30}
          onChange={(val) => onUpdateDeliverable('storyCount', val)}
          tierUnlocked={storyTierUnlocked}
        />

        {/* 05. Monthly Analytics */}
        <div className="group py-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className={`pt-0.5 font-mono text-xs transition-colors ${
                engagementReport ? 'text-[#F9A136]' : 'text-[#8c8c8c]'
              }`}
            >
              05
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  id="engagement-report-label"
                  className="font-sans text-sm font-medium tracking-tight text-[#f2f2f2] sm:text-base"
                >
                  Monthly Analytics Report
                </span>
                {engagementReport && isEngagementWaived && (
                  <span className="font-mono text-[9px] tracking-[0.16em] text-[#F9A136] uppercase">
                    Free ({engagementThreshold}+ Posts)
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-sans text-xs text-[#808080]">
                Monthly performance &amp; KPI review
              </p>
            </div>
          </div>

          <TogglePair
            label="Monthly Analytics Report"
            checked={engagementReport}
            onToggle={() => onUpdateDeliverable('engagementReport', !engagementReport)}
          />
        </div>
      </div>
    </section>
  );
};
