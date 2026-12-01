import React from 'react';
import { Link2 } from 'lucide-react';
import {
  BASE_VIDEO_STYLE_SHORT_LABELS,
  INDUSTRY_OPTIONS,
  LINKED_VIDEO_STYLE_PAIRS,
  VIDEO_STYLE_OPTIONS,
} from '../constants/defaults';
import type {
  BaseVideoStyleKey,
  IndustryScaleKey,
  LinkedVideoStyleKey,
  VideoStyleKey,
} from '../types';
import { isLinkedVideoStyle } from '../utils/pricing';

interface DiscoverySectionProps {
  clientName: string;
  nameError?: string | null;
  onClientNameChange: (name: string) => void;
  industryScale: IndustryScaleKey;
  onIndustryScaleChange: (industry: IndustryScaleKey) => void;
  videoStyle: VideoStyleKey;
  onVideoStyleChange: (style: VideoStyleKey) => void;
}

const SCALE_LABELS: Record<IndustryScaleKey, { title: string; sub: string }> = {
  small: { title: 'Startup', sub: 'Indie & Creator' },
  medium: { title: 'Established', sub: 'Hospitality & NGO' },
  corporate: { title: 'Corporate', sub: 'Finance & Real Estate' },
  enterprise: { title: 'Enterprise', sub: 'Multinational & FMCG' },
};

const STYLE_LABELS: Record<BaseVideoStyleKey, { title: string; sub: string }> = {
  talkingHead: { title: BASE_VIDEO_STYLE_SHORT_LABELS.talkingHead, sub: 'Single-cam & studio audio' },
  lifestyle: { title: BASE_VIDEO_STYLE_SHORT_LABELS.lifestyle, sub: 'Location & gimbal motion' },
  commercial: { title: BASE_VIDEO_STYLE_SHORT_LABELS.commercial, sub: 'Full crew & cinema grade' },
};

const LINK_BETWEEN_CARDS: Partial<Record<BaseVideoStyleKey, LinkedVideoStyleKey>> = {
  talkingHead: 'talkingHead_lifestyle',
  lifestyle: 'lifestyle_commercial',
};

function isStyleCardActive(cardKey: BaseVideoStyleKey, selected: VideoStyleKey): boolean {
  if (selected === cardKey) return true;
  if (!isLinkedVideoStyle(selected)) return false;
  const pair = LINKED_VIDEO_STYLE_PAIRS[selected];
  return pair.primaryKey === cardKey || pair.secondaryKey === cardKey;
}

export const DiscoverySection: React.FC<DiscoverySectionProps> = ({
  clientName,
  nameError,
  onClientNameChange,
  industryScale,
  onIndustryScaleChange,
  videoStyle,
  onVideoStyleChange,
}) => {
  return (
    <section className="pt-8 pb-10 space-y-8">
      <div className="flex items-baseline justify-between">
        <h2 className="font-sans text-lg font-medium tracking-tight text-white uppercase sm:text-xl">
          <span className="mr-2.5 font-mono text-xs text-[#F9A136]">01</span>
          Brand Profile
        </h2>
        <span className="font-mono text-[10px] tracking-[0.16em] text-[#8c8c8c] uppercase">
          Client &amp; Production Tier
        </span>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <label htmlFor="client-name-input" className="font-sans text-base font-medium text-white sm:text-lg">
            Client or brand name
          </label>
          <span className="font-mono text-[10px] tracking-[0.16em] text-[#F9A136] uppercase">Required</span>
        </div>
        <div className="relative">
          <input
            id="client-name-input"
            type="text"
            value={clientName}
            onChange={(e) => onClientNameChange(e.target.value)}
            placeholder="Enter your brand name"
            required
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'client-name-help client-name-error' : 'client-name-help'}
            className="peer w-full rounded-sm border-0 bg-gradient-to-r from-[#F9A136]/20 via-white/[0.06] to-white/[0.02] px-4 py-4 font-sans text-base text-white placeholder:text-transparent transition-colors hover:from-[#F9A136]/25 focus:from-[#F9A136]/25"
          />
          {!clientName && (
            <span aria-hidden="true" className="brand-invite-text pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 select-none font-sans text-base peer-focus:opacity-0">
              Enter your brand name
            </span>
          )}
        </div>
        <p id="client-name-help" className="mt-2.5 text-sm text-neutral-400">This name appears on your estimate and PDF.</p>
        {nameError && <p id="client-name-error" role="alert" className="mt-2 text-sm text-red-300">{nameError}</p>}
      </div>

      {/* 2. Organization Scale */}
      <fieldset className="space-y-2.5">
        <legend className="font-mono text-[10px] tracking-[0.18em] text-[#8c8c8c] uppercase">
          Organization Scale
        </legend>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {INDUSTRY_OPTIONS.map((item) => {
            const isSelected = industryScale === item.key;
            const label = SCALE_LABELS[item.key];
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onIndustryScaleChange(item.key)}
                className={`group flex flex-col rounded-sm px-4 py-3.5 text-left transition-colors duration-300 cursor-pointer ${
                  isSelected ? 'bg-[#E2912B]' : 'bg-transparent'
                }`}
              >
                <span className={`font-mono text-[11px] tracking-[0.16em] uppercase transition-colors duration-300 sm:text-[12px] ${
                  isSelected ? 'font-medium text-[#080808]' : 'text-neutral-200 group-hover:text-[#F9A136]'
                }`}>
                  {label.title}
                </span>
                <span className={`mt-1.5 font-sans text-[11px] font-light leading-snug transition-colors duration-300 ${
                  isSelected ? 'text-[#080808]/70' : 'text-neutral-500 group-hover:text-neutral-400'
                }`}>
                  {label.sub}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 3. Video Direction */}
      <fieldset className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <legend className="font-mono text-[10px] tracking-[0.18em] text-[#8c8c8c] uppercase">
            Video Production Style
          </legend>
          <span className="font-mono text-[9px] tracking-[0.16em] text-[#737373] uppercase">
            Link adjacent styles to split &amp; average
          </span>
        </div>

        <div className="flex flex-col gap-1.5 sm:grid sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-stretch sm:gap-2">
          {VIDEO_STYLE_OPTIONS.map((style) => {
            const isSelected = isStyleCardActive(style.key, videoStyle);
            const label = STYLE_LABELS[style.key];
            const linkKey = LINK_BETWEEN_CARDS[style.key];
            const isLinkActive = linkKey ? videoStyle === linkKey : false;
            const pair = linkKey ? LINKED_VIDEO_STYLE_PAIRS[linkKey] : null;

            return (
              <React.Fragment key={style.key}>
                <button
                  type="button"
                  id={`video-style-${style.key}`}
                  aria-pressed={isSelected}
                  onClick={() => onVideoStyleChange(style.key)}
                  className={`group flex flex-col rounded-sm px-4 py-3.5 text-left transition-colors duration-300 cursor-pointer ${
                    isSelected ? 'bg-[#E2912B]' : 'bg-transparent'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tracking-[0.16em] uppercase transition-colors duration-300 sm:text-[12px] ${
                      isSelected
                        ? 'font-medium text-[#080808]'
                        : 'text-neutral-200 group-hover:text-[#F9A136]'
                    }`}
                  >
                    {label.title}
                  </span>
                  <span
                    className={`mt-1.5 font-sans text-[11px] font-light leading-snug transition-colors duration-300 ${
                      isSelected
                        ? 'text-[#080808]/70'
                        : 'text-neutral-500 group-hover:text-neutral-400'
                    }`}
                  >
                    {label.sub}
                  </span>
                </button>

                {linkKey && pair && (
                  <div className="flex items-center justify-center gap-2 sm:gap-0">
                    <span
                      aria-hidden="true"
                      className={`h-px flex-1 sm:hidden transition-colors duration-300 ${
                        isLinkActive ? 'bg-[#E2912B]/60' : 'bg-white/10'
                      }`}
                    />
                    <button
                      type="button"
                      id={`video-style-link-${linkKey}`}
                      aria-pressed={isLinkActive}
                      aria-label={`Link ${pair.title}`}
                      title={
                        isLinkActive
                          ? `Unlink ${pair.title}`
                          : `Link ${pair.title} (split videos & average rate)`
                      }
                      onClick={() => onVideoStyleChange(isLinkActive ? pair.primaryKey : linkKey)}
                      className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 cursor-pointer ${
                        isLinkActive
                          ? 'border-[#E2912B] bg-[#E2912B] text-[#080808] shadow-[0_0_18px_rgba(226,145,43,0.35)]'
                          : 'border-white/15 bg-white/[0.02] text-[#8c8c8c] hover:border-[#F9A136] hover:text-[#F9A136]'
                      }`}
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span
                      aria-hidden="true"
                      className={`h-px flex-1 sm:hidden transition-colors duration-300 ${
                        isLinkActive ? 'bg-[#E2912B]/60' : 'bg-white/10'
                      }`}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {isLinkedVideoStyle(videoStyle) && (
          <div className="flex items-center gap-2 pt-1 font-mono text-[10px] tracking-[0.14em] text-[#F9A136] uppercase">
            <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              {LINKED_VIDEO_STYLE_PAIRS[videoStyle].title} — Reels split evenly at averaged style rate
            </span>
          </div>
        )}
      </fieldset>
    </section>
  );
};
