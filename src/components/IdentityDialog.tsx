import React, { useState } from 'react';
import {
  Sparkles,
  HeartHandshake,
  ShieldCheck,
  LayoutGrid,
  EyeOff,
  User,
  Globe,
  X,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AppMode, Language, UserRoleLabel, VisitorIdentity } from '../types.ts';
import { getTranslations } from '../i18n.ts';
import { playSound } from '../utils/sound.ts';

interface IdentityDialogProps {
  open: boolean;
  isInitialGate: boolean;
  lang: Language;
  soundEnabled?: boolean;
  identity: VisitorIdentity;
  currentMode: AppMode;
  onChangeLang: (lang: Language) => void;
  onConfirm: (nextIdentity: VisitorIdentity, nextMode: AppMode) => void;
  onClose: () => void;
}

export const IdentityDialog: React.FC<IdentityDialogProps> = ({
  open,
  isInitialGate,
  lang,
  soundEnabled = true,
  identity,
  currentMode,
  onChangeLang,
  onConfirm,
  onClose,
}) => {
  const t = getTranslations(lang);
  const [nameInput, setNameInput] = useState(identity.isAnonymous ? '' : identity.name);
  const [isAnon, setIsAnon] = useState(identity.isAnonymous);

  if (!open) return null;

  const chooseRole = (role: UserRoleLabel, targetMode: AppMode) => {
    playSound('positive', soundEnabled);
    const cleaned = nameInput.trim();
    const useAnon = isAnon || !cleaned;
    onConfirm(
      {
        name: useAnon ? 'Anonymous' : cleaned,
        isAnonymous: useAnon,
        role,
      },
      targetMode
    );
  };

  const roleCards: {
    role: UserRoleLabel;
    mode: AppMode;
    title: string;
    desc: string;
    icon: typeof Sparkles;
    accent: string;
    cardBg: string;
  }[] = [
    {
      role: 'Pupil',
      mode: 'pupil',
      title: t.rolePupilTitle,
      desc: t.rolePupilDesc,
      icon: Sparkles,
      accent: 'bg-sky-200 text-slate-950 border-slate-900',
      cardBg: 'bg-sky-50/70 hover:bg-sky-100/80',
    },
    {
      role: 'Parent',
      mode: 'parent',
      title: t.roleParentTitle,
      desc: t.roleParentDesc,
      icon: HeartHandshake,
      accent: 'bg-emerald-200 text-slate-950 border-slate-900',
      cardBg: 'bg-emerald-50/70 hover:bg-emerald-100/80',
    },
    {
      role: 'Teacher',
      mode: 'teacher',
      title: t.roleTeacherTitle,
      desc: t.roleTeacherDesc,
      icon: ShieldCheck,
      accent: 'bg-amber-200 text-slate-950 border-slate-900',
      cardBg: 'bg-amber-50/70 hover:bg-amber-100/80',
    },
    {
      role: 'Visitor',
      mode: 'dashboard',
      title: t.roleDashboardTitle,
      desc: t.roleDashboardDesc,
      icon: LayoutGrid,
      accent: 'bg-violet-200 text-slate-950 border-slate-900',
      cardBg: 'bg-violet-50/70 hover:bg-violet-100/80',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="identity-dialog-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-2xl bg-[#FFFDF5] pixel-box p-6 sm:p-8 my-auto"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-slate-200">
          <p className="text-xs font-mono font-bold tracking-wide text-blue-700">
            {t.classIdentityLine}
          </p>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-white rounded-[4px] border-2 border-slate-900">
              <button
                type="button"
                onClick={() => {
                  playSound('tap', soundEnabled);
                  onChangeLang('en');
                }}
                className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs font-bold transition-colors ${
                  lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>English</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('tap', soundEnabled);
                  onChangeLang('ms');
                }}
                className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs font-bold transition-colors ${
                  lang === 'ms' ? 'bg-blue-600 text-white' : 'text-slate-700'
                }`}
              >
                <span>Bahasa Melayu</span>
              </button>
            </div>

            {!isInitialGate && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-[4px] border-2 border-slate-300 text-slate-700 hover:border-slate-900 hover:bg-slate-100"
                aria-label={t.close}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-5">
          <h2 id="identity-dialog-title" className="text-xl sm:text-2xl font-bold text-slate-900">
            {t.whoVisitingTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
            {t.whoVisitingSubtitle}
          </p>
        </div>

        <div className="mt-5 space-y-2">
          <label htmlFor="entry-name-input" className="block text-xs font-bold text-slate-800">
            {t.nameOptionalLabel}
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            {!isAnon && (
              <div className="relative flex-1">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="entry-name-input"
                  type="text"
                  maxLength={60}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder={t.namePlaceholder}
                  className="w-full min-h-[44px] pixel-input bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                playSound('tap', soundEnabled);
                setIsAnon(!isAnon);
              }}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[4px] border-2 px-4 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                isAnon
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-800 border-slate-900 hover:bg-slate-100'
              }`}
            >
              <EyeOff className="w-4 h-4" />
              <span>{isAnon ? t.anonymousSelected : t.stayAnonymous}</span>
            </button>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-xs font-bold text-slate-800 mb-3">{t.chooseYourRole}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {roleCards.map((card) => {
              const Icon = card.icon;
              const isSelected = !isInitialGate && currentMode === card.mode;
              return (
                <motion.button
                  key={card.mode}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => chooseRole(card.role, card.mode)}
                  className={`group p-4 text-left flex items-start gap-3.5 pixel-btn ${
                    isSelected ? 'bg-blue-100' : card.cardBg
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-[4px] border-2 flex items-center justify-center shrink-0 ${card.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-700">
                        {card.title}
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-blue-600 shrink-0" />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-700 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
