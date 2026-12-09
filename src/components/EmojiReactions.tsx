import React, { useState } from 'react';
import { motion } from 'motion/react';
import { REACTION_EMOJIS } from '../types.ts';
import type { Language } from '../types.ts';
import { getTranslations } from '../i18n.ts';
import { playSound } from '../utils/sound.ts';

const REACTION_STORAGE_KEY = 'abubakar_hub_reactions_v1';

function loadReactedMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(REACTION_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    // ignore
  }
  return {};
}

interface EmojiReactionsProps {
  targetType: 'post' | 'notice';
  targetId: string;
  reactions: Record<string, number>;
  lang: Language;
  soundEnabled?: boolean;
  onReact: (
    targetType: 'post' | 'notice',
    targetId: string,
    emoji: string,
    delta: 1 | -1
  ) => Promise<void>;
  compact?: boolean;
}

export const EmojiReactions: React.FC<EmojiReactionsProps> = ({
  targetType,
  targetId,
  reactions,
  lang,
  soundEnabled = true,
  onReact,
  compact = false,
}) => {
  const t = getTranslations(lang);
  const [reactedMap, setReactedMap] = useState<Record<string, boolean>>(loadReactedMap);
  const [busyEmoji, setBusyEmoji] = useState<string | null>(null);

  const handleClick = async (emoji: string) => {
    if (busyEmoji) return;
    const storeKey = `${targetType}:${targetId}:${emoji}`;
    const already = Boolean(reactedMap[storeKey]);
    const delta: 1 | -1 = already ? -1 : 1;

    setBusyEmoji(emoji);
    playSound(
      delta === 1 ? (emoji === '😢' ? 'deduct' : 'positive') : 'tap',
      soundEnabled
    );
    try {
      await onReact(targetType, targetId, emoji, delta);
      const next = { ...reactedMap, [storeKey]: !already };
      setReactedMap(next);
      try {
        localStorage.setItem(REACTION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    } finally {
      setBusyEmoji(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {!compact && (
        <span className="text-[11px] font-semibold text-slate-500 mr-0.5">{t.reactHint}</span>
      )}
      {REACTION_EMOJIS.map((emoji) => {
        const count = reactions[emoji] ?? 0;
        const storeKey = `${targetType}:${targetId}:${emoji}`;
        const active = Boolean(reactedMap[storeKey]);
        return (
          <motion.button
            key={emoji}
            type="button"
            whileTap={{ scale: 0.88 }}
            disabled={busyEmoji === emoji}
            onClick={() => handleClick(emoji)}
            className={`min-h-[32px] inline-flex items-center gap-1 px-2 py-1 rounded-[4px] border-2 text-xs font-bold transition-colors ${
              active
                ? 'border-slate-900 bg-amber-200 text-slate-950 shadow-[2px_2px_0px_0px_#1E293B]'
                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900 hover:bg-amber-50'
            }`}
            aria-label={`React ${emoji}`}
            aria-pressed={active}
          >
            <span className="text-sm leading-none">{emoji}</span>
            {count > 0 && (
              <span className="font-mono text-[11px] tabular-nums">{count}</span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
};
