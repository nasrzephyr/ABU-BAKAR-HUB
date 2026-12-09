import React, { useEffect, useState } from 'react';
import type { AvatarKey } from '../types.ts';

export const AVATAR_OPTIONS: { key: AvatarKey; label: string; bg: string }[] = [
  { key: 'owl', label: 'Wise Owl', bg: '#BAE6FD' },
  { key: 'tiger', label: 'Happy Tiger', bg: '#FED7AA' },
  { key: 'rabbit', label: 'Sunny Rabbit', bg: '#FBCFE8' },
  { key: 'lion', label: 'Brave Lion', bg: '#FDE68A' },
  { key: 'panda', label: 'Gentle Panda', bg: '#BBF7D0' },
  { key: 'fox', label: 'Clever Fox', bg: '#FECDD3' },
  { key: 'koala', label: 'Calm Koala', bg: '#E2E8F0' },
  { key: 'bear', label: 'Warm Bear', bg: '#FEF08A' },
  { key: 'cat', label: 'Playful Cat', bg: '#FCE7F3' },
  { key: 'frog', label: 'Bouncy Frog', bg: '#D9F99D' },
  { key: 'penguin', label: 'Cool Penguin', bg: '#DBEAFE' },
  { key: 'dino', label: 'Friendly Dino', bg: '#A7F3D0' },
  { key: 'unicorn', label: 'Magic Unicorn', bg: '#F3E8FF' },
  { key: 'robot', label: 'Pixel Bot', bg: '#E0E7FF' },
  { key: 'duck', label: 'Sunny Duck', bg: '#FEF9C3' },
  { key: 'butterfly', label: 'Happy Butterfly', bg: '#FFE4E6' },
];

interface PupilAvatarProps {
  avatarKey: AvatarKey;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
};

const MINI_BADGE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'w-4 h-4 -bottom-1 -right-1',
  md: 'w-5 h-5 -bottom-1 -right-1',
  lg: 'w-7 h-7 -bottom-1.5 -right-1.5',
  xl: 'w-8 h-8 -bottom-1.5 -right-1.5',
};

const PixelAvatarSvg: React.FC<{ avatarKey: AvatarKey }> = ({ avatarKey }) => (
  <svg
    viewBox="0 0 16 16"
    className="w-[86%] h-[86%]"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {avatarKey === 'owl' && (
      <g>
        <rect x="2" y="2" width="2" height="2" fill="#1E293B" />
        <rect x="12" y="2" width="2" height="2" fill="#1E293B" />
        <rect x="4" y="3" width="8" height="1" fill="#1E293B" />
        <rect x="3" y="4" width="10" height="9" fill="#2563EB" />
        <rect x="2" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="13" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="4" y="5" width="3" height="3" fill="#FFFFFF" />
        <rect x="9" y="5" width="3" height="3" fill="#FFFFFF" />
        <rect x="5" y="6" width="1" height="1" fill="#0F172A" />
        <rect x="10" y="6" width="1" height="1" fill="#0F172A" />
        <rect x="7" y="8" width="2" height="2" fill="#F59E0B" />
        <rect x="5" y="10" width="6" height="3" fill="#93C5FD" />
        <rect x="6" y="11" width="1" height="1" fill="#2563EB" />
        <rect x="9" y="11" width="1" height="1" fill="#2563EB" />
      </g>
    )}

    {avatarKey === 'tiger' && (
      <g>
        <rect x="2" y="2" width="3" height="3" fill="#EA580C" />
        <rect x="11" y="2" width="3" height="3" fill="#EA580C" />
        <rect x="3" y="4" width="10" height="9" fill="#FB923C" />
        <rect x="2" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="13" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="7" y="4" width="2" height="2" fill="#1E293B" />
        <rect x="3" y="7" width="2" height="1" fill="#1E293B" />
        <rect x="11" y="7" width="2" height="1" fill="#1E293B" />
        <rect x="5" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="5" y="9" width="6" height="4" fill="#FFF7ED" />
        <rect x="7" y="9" width="2" height="1" fill="#1E293B" />
        <rect x="6" y="11" width="4" height="1" fill="#1E293B" />
      </g>
    )}

    {avatarKey === 'rabbit' && (
      <g>
        <rect x="4" y="1" width="2" height="5" fill="#FFFFFF" />
        <rect x="10" y="1" width="2" height="5" fill="#FFFFFF" />
        <rect x="5" y="2" width="1" height="3" fill="#F472B6" />
        <rect x="10" y="2" width="1" height="3" fill="#F472B6" />
        <rect x="3" y="6" width="10" height="7" fill="#FFFFFF" />
        <rect x="2" y="7" width="1" height="5" fill="#1E293B" />
        <rect x="13" y="7" width="1" height="5" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="3" y="6" width="10" height="1" fill="#1E293B" />
        <rect x="5" y="8" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="8" width="1" height="2" fill="#0F172A" />
        <rect x="4" y="10" width="2" height="1" fill="#F9A8D4" />
        <rect x="10" y="10" width="2" height="1" fill="#F9A8D4" />
        <rect x="7" y="10" width="2" height="1" fill="#EC4899" />
        <rect x="7" y="11" width="2" height="1" fill="#1E293B" />
      </g>
    )}

    {avatarKey === 'lion' && (
      <g>
        <rect x="3" y="2" width="10" height="12" fill="#B45309" />
        <rect x="2" y="4" width="12" height="8" fill="#B45309" />
        <rect x="4" y="4" width="8" height="8" fill="#FDE68A" />
        <rect x="5" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="7" y="8" width="2" height="1" fill="#78350F" />
        <rect x="6" y="10" width="4" height="1" fill="#78350F" />
      </g>
    )}

    {avatarKey === 'panda' && (
      <g>
        <rect x="2" y="2" width="3" height="3" fill="#1E293B" />
        <rect x="11" y="2" width="3" height="3" fill="#1E293B" />
        <rect x="3" y="4" width="10" height="9" fill="#FFFFFF" />
        <rect x="2" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="13" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="4" y="3" width="8" height="1" fill="#1E293B" />
        <rect x="4" y="6" width="3" height="3" fill="#1E293B" />
        <rect x="9" y="6" width="3" height="3" fill="#1E293B" />
        <rect x="5" y="7" width="1" height="1" fill="#FFFFFF" />
        <rect x="10" y="7" width="1" height="1" fill="#FFFFFF" />
        <rect x="7" y="10" width="2" height="1" fill="#1E293B" />
        <rect x="6" y="11" width="4" height="1" fill="#94A3B8" />
      </g>
    )}

    {avatarKey === 'fox' && (
      <g>
        <rect x="2" y="2" width="3" height="3" fill="#EA580C" />
        <rect x="11" y="2" width="3" height="3" fill="#EA580C" />
        <rect x="3" y="3" width="1" height="1" fill="#1E293B" />
        <rect x="12" y="3" width="1" height="1" fill="#1E293B" />
        <rect x="3" y="4" width="10" height="8" fill="#F97316" />
        <rect x="4" y="12" width="8" height="2" fill="#FFF7ED" />
        <rect x="3" y="9" width="3" height="3" fill="#FFF7ED" />
        <rect x="10" y="9" width="3" height="3" fill="#FFF7ED" />
        <rect x="5" y="7" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="7" width="1" height="2" fill="#0F172A" />
        <rect x="7" y="10" width="2" height="2" fill="#1E293B" />
      </g>
    )}

    {avatarKey === 'koala' && (
      <g>
        <rect x="1" y="4" width="3" height="5" fill="#94A3B8" />
        <rect x="12" y="4" width="3" height="5" fill="#94A3B8" />
        <rect x="2" y="5" width="1" height="3" fill="#F1F5F9" />
        <rect x="13" y="5" width="1" height="3" fill="#F1F5F9" />
        <rect x="4" y="4" width="8" height="9" fill="#CBD5E1" />
        <rect x="4" y="3" width="8" height="1" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="5" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="7" y="7" width="2" height="3" fill="#334155" />
        <rect x="6" y="11" width="4" height="1" fill="#475569" />
      </g>
    )}

    {avatarKey === 'bear' && (
      <g>
        <rect x="2" y="2" width="3" height="3" fill="#92400E" />
        <rect x="11" y="2" width="3" height="3" fill="#92400E" />
        <rect x="3" y="4" width="10" height="9" fill="#CA8A04" />
        <rect x="2" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="13" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="5" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="5" y="9" width="6" height="4" fill="#FEF3C7" />
        <rect x="7" y="9" width="2" height="1" fill="#1E293B" />
        <rect x="6" y="11" width="4" height="1" fill="#1E293B" />
      </g>
    )}

    {avatarKey === 'cat' && (
      <g>
        <rect x="2" y="2" width="2" height="3" fill="#EC4899" />
        <rect x="12" y="2" width="2" height="3" fill="#EC4899" />
        <rect x="4" y="4" width="8" height="1" fill="#1E293B" />
        <rect x="3" y="5" width="10" height="8" fill="#F9A8D4" />
        <rect x="2" y="6" width="1" height="5" fill="#1E293B" />
        <rect x="13" y="6" width="1" height="5" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="5" y="7" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="7" width="1" height="2" fill="#0F172A" />
        <rect x="7" y="9" width="2" height="1" fill="#DB2777" />
        <rect x="3" y="9" width="2" height="1" fill="#475569" />
        <rect x="11" y="9" width="2" height="1" fill="#475569" />
        <rect x="6" y="11" width="4" height="1" fill="#1E293B" />
      </g>
    )}

    {avatarKey === 'frog' && (
      <g>
        <rect x="3" y="3" width="3" height="3" fill="#FFFFFF" />
        <rect x="10" y="3" width="3" height="3" fill="#FFFFFF" />
        <rect x="4" y="4" width="1" height="1" fill="#0F172A" />
        <rect x="11" y="4" width="1" height="1" fill="#0F172A" />
        <rect x="3" y="6" width="10" height="7" fill="#22C55E" />
        <rect x="2" y="7" width="1" height="4" fill="#1E293B" />
        <rect x="13" y="7" width="1" height="4" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="4" y="9" width="2" height="1" fill="#F9A8D4" />
        <rect x="10" y="9" width="2" height="1" fill="#F9A8D4" />
        <rect x="5" y="11" width="6" height="1" fill="#14532D" />
      </g>
    )}

    {avatarKey === 'penguin' && (
      <g>
        <rect x="4" y="2" width="8" height="1" fill="#1E293B" />
        <rect x="3" y="3" width="10" height="10" fill="#1E293B" />
        <rect x="4" y="5" width="8" height="8" fill="#FFFFFF" />
        <rect x="5" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="7" y="8" width="2" height="2" fill="#F97316" />
        <rect x="4" y="13" width="2" height="1" fill="#F97316" />
        <rect x="10" y="13" width="2" height="1" fill="#F97316" />
      </g>
    )}

    {avatarKey === 'dino' && (
      <g>
        <rect x="6" y="1" width="2" height="2" fill="#F59E0B" />
        <rect x="9" y="2" width="2" height="2" fill="#F59E0B" />
        <rect x="4" y="3" width="9" height="10" fill="#10B981" />
        <rect x="3" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="13" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="5" y="6" width="2" height="2" fill="#FFFFFF" />
        <rect x="6" y="6" width="1" height="1" fill="#0F172A" />
        <rect x="10" y="6" width="2" height="2" fill="#FFFFFF" />
        <rect x="11" y="6" width="1" height="1" fill="#0F172A" />
        <rect x="6" y="10" width="5" height="2" fill="#A7F3D0" />
        <rect x="6" y="10" width="5" height="1" fill="#065F46" />
      </g>
    )}

    {avatarKey === 'unicorn' && (
      <g>
        <rect x="7" y="1" width="2" height="3" fill="#FACC15" />
        <rect x="4" y="4" width="2" height="2" fill="#EC4899" />
        <rect x="10" y="4" width="2" height="2" fill="#38BDF8" />
        <rect x="3" y="5" width="10" height="8" fill="#FFFFFF" />
        <rect x="2" y="6" width="1" height="5" fill="#1E293B" />
        <rect x="13" y="6" width="1" height="5" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="5" y="7" width="1" height="2" fill="#7C3AED" />
        <rect x="10" y="7" width="1" height="2" fill="#7C3AED" />
        <rect x="5" y="10" width="6" height="2" fill="#FBCFE8" />
        <rect x="7" y="11" width="2" height="1" fill="#EC4899" />
      </g>
    )}

    {avatarKey === 'robot' && (
      <g>
        <rect x="7" y="1" width="2" height="2" fill="#EF4444" />
        <rect x="7" y="3" width="2" height="1" fill="#1E293B" />
        <rect x="3" y="4" width="10" height="9" fill="#6366F1" />
        <rect x="2" y="6" width="1" height="4" fill="#1E293B" />
        <rect x="13" y="6" width="1" height="4" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="5" y="6" width="2" height="2" fill="#FDE047" />
        <rect x="9" y="6" width="2" height="2" fill="#FDE047" />
        <rect x="5" y="10" width="6" height="2" fill="#E0E7FF" />
        <rect x="6" y="10" width="1" height="2" fill="#1E293B" />
        <rect x="9" y="10" width="1" height="2" fill="#1E293B" />
      </g>
    )}

    {avatarKey === 'duck' && (
      <g>
        <rect x="4" y="3" width="8" height="10" fill="#FACC15" />
        <rect x="3" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="12" y="5" width="1" height="6" fill="#1E293B" />
        <rect x="5" y="2" width="6" height="1" fill="#1E293B" />
        <rect x="4" y="13" width="8" height="1" fill="#1E293B" />
        <rect x="5" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="10" y="6" width="1" height="2" fill="#0F172A" />
        <rect x="6" y="9" width="4" height="2" fill="#F97316" />
        <rect x="7" y="10" width="2" height="1" fill="#C2410C" />
      </g>
    )}

    {avatarKey === 'butterfly' && (
      <g>
        <rect x="2" y="3" width="4" height="5" fill="#F43F5E" />
        <rect x="10" y="3" width="4" height="5" fill="#F43F5E" />
        <rect x="3" y="8" width="3" height="4" fill="#FB923C" />
        <rect x="10" y="8" width="3" height="4" fill="#FB923C" />
        <rect x="7" y="3" width="2" height="10" fill="#1E293B" />
        <rect x="5" y="2" width="1" height="1" fill="#1E293B" />
        <rect x="10" y="2" width="1" height="1" fill="#1E293B" />
        <rect x="3" y="5" width="1" height="1" fill="#FDE047" />
        <rect x="12" y="5" width="1" height="1" fill="#FDE047" />
      </g>
    )}
  </svg>
);

export const PupilAvatar: React.FC<PupilAvatarProps> = ({
  avatarKey,
  photoUrl,
  size = 'md',
  className = '',
}) => {
  const meta = AVATAR_OPTIONS.find((a) => a.key === avatarKey) ?? AVATAR_OPTIONS[0];
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const showPhoto = Boolean(photoUrl && !imgFailed);

  if (showPhoto) {
    return (
      <div className={`relative inline-flex shrink-0 ${SIZE_CLASSES[size]} ${className}`}>
        <div className="w-full h-full rounded-[4px] border-2 border-slate-900 shadow-[2px_2px_0px_0px_#1E293B] overflow-hidden bg-white">
          <img
            src={photoUrl}
            alt={meta.label}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        </div>
        <div
          className={`absolute ${MINI_BADGE_CLASSES[size]} rounded-[3px] border border-slate-900 flex items-center justify-center shadow-[1px_1px_0px_0px_#1E293B] overflow-hidden`}
          style={{ backgroundColor: meta.bg }}
          title={meta.label}
        >
          <PixelAvatarSvg avatarKey={avatarKey} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-[4px] flex items-center justify-center shrink-0 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#1E293B] overflow-hidden ${className}`}
      style={{ backgroundColor: meta.bg }}
      aria-label={meta.label}
    >
      <PixelAvatarSvg avatarKey={avatarKey} />
    </div>
  );
};
