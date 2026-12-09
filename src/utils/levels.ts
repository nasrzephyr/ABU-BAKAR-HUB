import type { Language } from '../types.ts';

export interface StarLevelTier {
  level: number;
  minStars: number;
  titleEn: string;
  titleMs: string;
  badgeColorClass: string;
}

export const STAR_LEVEL_TIERS: StarLevelTier[] = [
  {
    level: 1,
    minStars: 0,
    titleEn: 'SPARK',
    titleMs: 'TUNAS',
    badgeColorClass: 'bg-sky-200 text-slate-950',
  },
  {
    level: 2,
    minStars: 25,
    titleEn: 'EXPLORER',
    titleMs: 'PENEROKA',
    badgeColorClass: 'bg-emerald-200 text-slate-950',
  },
  {
    level: 3,
    minStars: 50,
    titleEn: 'WARRIOR',
    titleMs: 'WIRA',
    badgeColorClass: 'bg-amber-300 text-slate-950',
  },
  {
    level: 4,
    minStars: 100,
    titleEn: 'MASTER',
    titleMs: 'MASTER',
    badgeColorClass: 'bg-violet-300 text-slate-950',
  },
  {
    level: 5,
    minStars: 150,
    titleEn: 'LEGEND',
    titleMs: 'LEGENDA',
    badgeColorClass: 'bg-rose-300 text-slate-950',
  },
];

export interface PupilLevelProgress {
  level: number;
  title: string;
  badgeColorClass: string;
  currentMin: number;
  nextMin: number | null;
  nextTitle: string | null;
  starsToNext: number;
  progressPercent: number;
}

export function getPupilLevel(points: number, lang: Language): PupilLevelProgress {
  const safePoints = Math.max(0, points);
  let currentIdx = 0;
  for (let i = 0; i < STAR_LEVEL_TIERS.length; i++) {
    if (safePoints >= STAR_LEVEL_TIERS[i].minStars) {
      currentIdx = i;
    }
  }

  const current = STAR_LEVEL_TIERS[currentIdx];
  const next = STAR_LEVEL_TIERS[currentIdx + 1] ?? null;

  if (!next) {
    return {
      level: current.level,
      title: lang === 'ms' ? current.titleMs : current.titleEn,
      badgeColorClass: current.badgeColorClass,
      currentMin: current.minStars,
      nextMin: null,
      nextTitle: null,
      starsToNext: 0,
      progressPercent: 100,
    };
  }

  const span = Math.max(1, next.minStars - current.minStars);
  const earnedInTier = safePoints - current.minStars;
  const pct = Math.min(100, Math.max(0, Math.round((earnedInTier / span) * 100)));

  return {
    level: current.level,
    title: lang === 'ms' ? current.titleMs : current.titleEn,
    badgeColorClass: current.badgeColorClass,
    currentMin: current.minStars,
    nextMin: next.minStars,
    nextTitle: lang === 'ms' ? next.titleMs : next.titleEn,
    starsToNext: Math.max(0, next.minStars - safePoints),
    progressPercent: pct,
  };
}
