import React, { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import type { BadgeDefinition, BadgeIconType, Language } from '../types.ts';
import { playSound } from '../utils/sound.ts';

export const BADGE_COLOR_PRESETS: {
  id: string;
  label: string;
  bgClass: string;
  accentHex: string;
}[] = [
  { id: 'amber', label: 'Gold Amber', bgClass: 'bg-amber-200', accentHex: '#D97706' },
  { id: 'sky', label: 'Sky Blue', bgClass: 'bg-sky-200', accentHex: '#0284C7' },
  { id: 'emerald', label: 'Mint Emerald', bgClass: 'bg-emerald-200', accentHex: '#059669' },
  { id: 'rose', label: 'Berry Rose', bgClass: 'bg-rose-200', accentHex: '#E11D48' },
  { id: 'violet', label: 'Violet', bgClass: 'bg-violet-200', accentHex: '#7C3AED' },
  { id: 'orange', label: 'Warm Orange', bgClass: 'bg-orange-200', accentHex: '#EA580C' },
  { id: 'teal', label: 'Teal', bgClass: 'bg-teal-200', accentHex: '#0D9488' },
  { id: 'lime', label: 'Fresh Lime', bgClass: 'bg-lime-200', accentHex: '#65A30D' },
];

export const BADGE_ICON_OPTIONS: BadgeIconType[] = [
  'book',
  'math',
  'globe',
  'heart',
  'team',
  'mic',
  'ear',
  'tidy',
  'smile',
  'pencil',
  'art',
  'star',
  'phonics',
  'trophy',
];

export function PixelBadgeSvg({
  type,
  accent,
  className = 'w-7 h-7',
}: {
  type: BadgeIconType;
  accent: string;
  className?: string;
}) {
  switch (type) {
    case 'book':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="4" width="8" height="15" fill={accent} stroke="#1E293B" strokeWidth="1.5" />
          <rect x="13" y="4" width="8" height="15" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="15" y1="8" x2="19" y2="8" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="15" y1="12" x2="19" y2="12" stroke="#1E293B" strokeWidth="1.5" />
          <circle cx="7" cy="9" r="1.5" fill="#FDE047" />
        </svg>
      );
    case 'phonics':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
          <path d="M7 15L9.5 8L12 15M8 13H11" stroke={accent} strokeWidth="2" strokeLinecap="square" fill="none" />
          <path d="M14 9H17V15H14V12H17" stroke="#1E293B" strokeWidth="1.7" fill="none" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 20L4.5 12.5C2.5 10.5 2.5 7 5 5C7 3.5 10 4 12 6.5C14 4 17 3.5 19 5C21.5 7 21.5 10.5 19.5 12.5L12 20Z"
            fill={accent}
            stroke="#1E293B"
            strokeWidth="1.6"
          />
          <rect x="7" y="7" width="2.5" height="2.5" fill="#FFFFFF" />
        </svg>
      );
    case 'team':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="8" cy="8" r="3" fill="#FDE047" stroke="#1E293B" strokeWidth="1.5" />
          <circle cx="16" cy="8" r="3" fill={accent} stroke="#1E293B" strokeWidth="1.5" />
          <path d="M3 19C3 15.5 5.5 13.5 8 13.5C10.5 13.5 12 15 12 19" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
          <path d="M12 19C12 15.5 14 13.5 16.5 13.5C19 13.5 21 15.5 21 19" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.5" />
        </svg>
      );
    case 'mic':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="9" y="3" width="6" height="10" rx="3" fill={accent} stroke="#1E293B" strokeWidth="1.5" />
          <path d="M6 11C6 14.5 8.7 17 12 17C15.3 17 18 14.5 18 11" stroke="#1E293B" strokeWidth="1.6" fill="none" />
          <line x1="12" y1="17" x2="12" y2="21" stroke="#1E293B" strokeWidth="1.8" />
          <line x1="8" y1="21" x2="16" y2="21" stroke="#1E293B" strokeWidth="1.8" />
        </svg>
      );
    case 'math':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="3" width="16" height="18" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
          <rect x="6.5" y="5.5" width="11" height="4" fill={accent} stroke="#1E293B" strokeWidth="1.2" />
          <rect x="7" y="12" width="3" height="3" fill="#FDE047" stroke="#1E293B" strokeWidth="1" />
          <rect x="14" y="12" width="3" height="3" fill="#86EFAC" stroke="#1E293B" strokeWidth="1" />
          <rect x="7" y="16.5" width="3" height="2.5" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1" />
          <rect x="14" y="16.5" width="3" height="2.5" fill="#FDA4AF" stroke="#1E293B" strokeWidth="1" />
        </svg>
      );
    case 'ear':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M7 10C7 6.5 9.5 4 12.5 4C15.5 4 18 6.5 18 9.5C18 12.5 15 13.5 14 16C13.5 17.5 12.5 19.5 10.5 19.5C8.5 19.5 7.5 18 7.5 16.5"
            fill={accent}
            stroke="#1E293B"
            strokeWidth="1.6"
          />
          <path d="M10.5 9.5C10.5 8 11.5 7.2 12.6 7.2C13.7 7.2 14.5 8 14.5 9.2" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'tidy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="11" width="16" height="9" fill={accent} stroke="#1E293B" strokeWidth="1.5" />
          <path d="M12 3L13.5 7L17.5 8.5L13.5 10L12 14L10.5 10L6.5 8.5L10.5 7Z" fill="#FDE047" stroke="#1E293B" strokeWidth="1.2" />
        </svg>
      );
    case 'smile':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#FDE047" stroke="#1E293B" strokeWidth="1.6" />
          <rect x="8.5" y="9" width="2" height="2.5" fill="#1E293B" />
          <rect x="13.5" y="9" width="2" height="2.5" fill="#1E293B" />
          <path d="M8.5 14.5C9.5 16.5 14.5 16.5 15.5 14.5" stroke={accent} strokeWidth="2" fill="none" />
        </svg>
      );
    case 'pencil':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4 20L5.5 14.5L16.5 3.5L20.5 7.5L9.5 18.5L4 20Z" fill={accent} stroke="#1E293B" strokeWidth="1.5" />
          <line x1="14" y1="6" x2="18" y2="10" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      );
    case 'art':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.6" />
          <circle cx="9" cy="9" r="1.7" fill="#EF4444" />
          <circle cx="14.5" cy="8.5" r="1.7" fill="#3B82F6" />
          <circle cx="15.5" cy="13.5" r="1.7" fill="#10B981" />
          <circle cx="9.5" cy="14.5" r="1.8" fill={accent} />
        </svg>
      );
    case 'globe':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill={accent} stroke="#1E293B" strokeWidth="1.6" />
          <path d="M6 10H18M6 14H18M12 3.5V20.5" stroke="#FFFFFF" strokeWidth="1.4" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon
            points="12,3 14.8,9 21.2,9.8 16.5,14.2 17.8,20.5 12,17.3 6.2,20.5 7.5,14.2 2.8,9.8 9.2,9"
            fill="#FACC15"
            stroke="#1E293B"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'trophy':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M7 4H17V10C17 13 15 15 12 15C9 15 7 13 7 10V4Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="12" y1="15" x2="12" y2="19" stroke="#1E293B" strokeWidth="2" />
          <rect x="8" y="19" width="8" height="2" fill={accent} stroke="#1E293B" strokeWidth="1.2" />
        </svg>
      );
  }
}

interface BadgeShowcaseProps {
  earnedBadges: string[];
  badgeDefinitions?: BadgeDefinition[];
  lang: Language;
  soundEnabled?: boolean;
}

export const BadgeShowcase: React.FC<BadgeShowcaseProps> = ({
  earnedBadges,
  badgeDefinitions = [],
  lang,
  soundEnabled = true,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const normalizedEarned = new Set(earnedBadges.map((b) => b.trim().toLowerCase()));

  // Include any custom badges awarded directly to the pupil that aren't in badgeDefinitions
  const customEarned: BadgeDefinition[] = earnedBadges
    .filter(
      (b) =>
        b.trim() &&
        !badgeDefinitions.some(
          (item) =>
            item.id.toLowerCase() === b.trim().toLowerCase() ||
            item.nameEn.toLowerCase() === b.trim().toLowerCase() ||
            item.nameMs.toLowerCase() === b.trim().toLowerCase()
        )
    )
    .map((b) => ({
      id: b,
      nameEn: b,
      nameMs: b,
      earnedDescEn: 'Special award presented by your class teacher!',
      earnedDescMs: 'Anugerah khas yang diberikan oleh guru kelas kamu!',
      howToEarnEn: 'Awarded by your class teacher.',
      howToEarnMs: 'Diberikan oleh guru kelas.',
      bgClass: 'bg-amber-200',
      accentHex: '#D97706',
      iconType: 'trophy',
    }));

  const allBadges = [...badgeDefinitions, ...customEarned];

  return (
    <div className="flex flex-wrap gap-2">
      {allBadges.map((badge) => {
        const isEarned =
          normalizedEarned.has(badge.id.toLowerCase()) ||
          normalizedEarned.has(badge.nameEn.toLowerCase()) ||
          normalizedEarned.has(badge.nameMs.toLowerCase());
        const isOpen = activeId === badge.id;
        const badgeName = lang === 'ms' ? badge.nameMs : badge.nameEn;

        return (
          <div
            key={badge.id}
            className="relative"
            onMouseEnter={() => setActiveId(badge.id)}
            onMouseLeave={() => setActiveId((prev) => (prev === badge.id ? null : prev))}
          >
            <button
              type="button"
              onFocus={() => setActiveId(badge.id)}
              onBlur={() => setActiveId((prev) => (prev === badge.id ? null : prev))}
              onClick={() => {
                playSound('tap', soundEnabled);
                setActiveId((prev) => (prev === badge.id ? null : badge.id));
              }}
              aria-label={badgeName}
              className={`relative w-11 h-11 rounded-[4px] border-2 flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isEarned
                  ? `${badge.bgClass} border-slate-900 shadow-[2px_2px_0px_0px_#1E293B] hover:-translate-y-0.5`
                  : 'bg-slate-100 border-slate-400 grayscale opacity-40 hover:opacity-75'
              }`}
            >
              <PixelBadgeSvg type={badge.iconType} accent={badge.accentHex} />
              {isEarned ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-[3px] border border-slate-900 bg-emerald-400 text-slate-950 flex items-center justify-center"
                >
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-[3px] border border-slate-500 bg-white text-slate-600 flex items-center justify-center"
                >
                  <Lock className="w-2.5 h-2.5" />
                </span>
              )}
            </button>

            {isOpen && (
              <div
                role="tooltip"
                className="badge-tooltip absolute left-1/2 -translate-x-1/2 bottom-full mb-2.5 z-40 w-56 pixel-box-sm bg-slate-900 text-white p-3 text-left pointer-events-none"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-amber-300 leading-tight">
                    {badgeName}
                  </p>
                  <span
                    className={`text-[10px] font-bold shrink-0 ${
                      isEarned ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {isEarned
                      ? lang === 'ms'
                        ? 'Dimiliki'
                        : 'Earned'
                      : lang === 'ms'
                      ? 'Belum'
                      : 'Locked'}
                  </span>
                </div>

                {isEarned ? (
                  <p className="mt-1 text-[11px] text-slate-100 leading-snug">
                    {lang === 'ms' ? badge.earnedDescMs : badge.earnedDescEn}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-200 leading-snug">
                    <strong className="text-sky-300">
                      {lang === 'ms' ? 'Cara dapatkan: ' : 'How to earn: '}
                    </strong>
                    {lang === 'ms' ? badge.howToEarnMs : badge.howToEarnEn}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
