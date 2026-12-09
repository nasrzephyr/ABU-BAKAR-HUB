import type { ThemePreset } from '../types.ts';

export interface ThemeTokens {
  pageBg: string;
  headerAccentBar: string;
  primaryBtn: string;
  activeTab: string;
  heroShell: string;
  heroKicker: string;
  cardTint1: string;
  cardTint2: string;
  cardTint3: string;
  cardTint4: string;
  labelEn: string;
  labelMs: string;
  swatchColors: [string, string, string];
}

export const THEME_PRESETS: Record<ThemePreset, ThemeTokens> = {
  rainbow: {
    pageBg: 'bg-sky-50/60',
    headerAccentBar: 'bg-[linear-gradient(90deg,#38BDF8_0%,#38BDF8_25%,#FBBF24_25%,#FBBF24_50%,#34D399_50%,#34D399_75%,#F472B6_75%,#F472B6_100%)]',
    primaryBtn: 'bg-blue-600 hover:bg-blue-500 text-white pixel-btn',
    activeTab: 'bg-blue-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#1E293B]',
    heroShell: 'bg-[#FFFDF5] pixel-box',
    heroKicker: 'text-blue-700',
    cardTint1: 'bg-[#E0F2FE] pixel-box',
    cardTint2: 'bg-[#FEF3C7] pixel-box',
    cardTint3: 'bg-[#DCFCE7] pixel-box',
    cardTint4: 'bg-[#FFE4E6] pixel-box',
    labelEn: 'Pixel Rainbow',
    labelMs: 'Pelangi Piksel',
    swatchColors: ['#38BDF8', '#FBBF24', '#34D399'],
  },
  sunny: {
    pageBg: 'bg-amber-50/50',
    headerAccentBar: 'bg-[linear-gradient(90deg,#2563EB_0%,#2563EB_33%,#38BDF8_33%,#38BDF8_66%,#FBBF24_66%,#FBBF24_100%)]',
    primaryBtn: 'bg-blue-600 hover:bg-blue-500 text-white pixel-btn',
    activeTab: 'bg-blue-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#1E293B]',
    heroShell: 'bg-[#EFF6FF] pixel-box',
    heroKicker: 'text-blue-700',
    cardTint1: 'bg-[#DBEAFE] pixel-box',
    cardTint2: 'bg-[#FEF08A] pixel-box',
    cardTint3: 'bg-[#E0E7FF] pixel-box',
    cardTint4: 'bg-[#FFEDD5] pixel-box',
    labelEn: 'Pixel Sky',
    labelMs: 'Langit Piksel',
    swatchColors: ['#2563EB', '#38BDF8', '#FBBF24'],
  },
  mint: {
    pageBg: 'bg-emerald-50/50',
    headerAccentBar: 'bg-[linear-gradient(90deg,#10B981_0%,#10B981_33%,#2DD4BF_33%,#2DD4BF_66%,#FBBF24_66%,#FBBF24_100%)]',
    primaryBtn: 'bg-emerald-600 hover:bg-emerald-500 text-white pixel-btn',
    activeTab: 'bg-emerald-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#1E293B]',
    heroShell: 'bg-[#ECFDF5] pixel-box',
    heroKicker: 'text-emerald-700',
    cardTint1: 'bg-[#D1FAE5] pixel-box',
    cardTint2: 'bg-[#FEF3C7] pixel-box',
    cardTint3: 'bg-[#CCFBF1] pixel-box',
    cardTint4: 'bg-[#E0F2FE] pixel-box',
    labelEn: 'Pixel Meadow',
    labelMs: 'Padang Piksel',
    swatchColors: ['#10B981', '#2DD4BF', '#FBBF24'],
  },
  berry: {
    pageBg: 'bg-violet-50/50',
    headerAccentBar: 'bg-[linear-gradient(90deg,#6366F1_0%,#6366F1_33%,#EC4899_33%,#EC4899_66%,#F59E0B_66%,#F59E0B_100%)]',
    primaryBtn: 'bg-indigo-600 hover:bg-indigo-500 text-white pixel-btn',
    activeTab: 'bg-indigo-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#1E293B]',
    heroShell: 'bg-[#F5F3FF] pixel-box',
    heroKicker: 'text-indigo-700',
    cardTint1: 'bg-[#E0E7FF] pixel-box',
    cardTint2: 'bg-[#FEF3C7] pixel-box',
    cardTint3: 'bg-[#FAE8FF] pixel-box',
    cardTint4: 'bg-[#FFE4E6] pixel-box',
    labelEn: 'Pixel Berry',
    labelMs: 'Berry Piksel',
    swatchColors: ['#6366F1', '#EC4899', '#F59E0B'],
  },
};

export function getThemeTokens(preset: ThemePreset): ThemeTokens {
  return THEME_PRESETS[preset] ?? THEME_PRESETS.rainbow;
}
