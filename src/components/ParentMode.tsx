import React, { useEffect, useState } from 'react';
import {
  Star,
  AlertCircle,
  BookOpen,
  ExternalLink,
  FileDown,
  CheckCircle2,
  Clock,
  MessageSquareHeart,
  EyeOff,
  User,
  Send,
  Megaphone,
  Check,
  TrendingDown,
  ShieldCheck,
  Lock,
  Copy,
  Search,
  KeyRound,
} from 'lucide-react';
import type {
  BehaviourEntry,
  FeedbackCategory,
  FeedbackLookupResult,
  Language,
  PublicHubState,
  UserRoleLabel,
  VisitorIdentity,
} from '../types.ts';
import { PupilAvatar } from './PupilAvatar.tsx';
import { BadgeShowcase } from './BadgeShowcase.tsx';
import { ClassFeed } from './ClassFeed.tsx';
import { EmojiReactions } from './EmojiReactions.tsx';
import { formatDateShort, formatRelativeTime } from '../utils/media.ts';
import { formatT, getTranslations } from '../i18n.ts';
import { getThemeTokens } from '../utils/theme.ts';
import { playSound } from '../utils/sound.ts';
import { getPupilLevel } from '../utils/levels.ts';

interface ParentModeProps {
  hub: PublicHubState;
  lang: Language;
  soundEnabled: boolean;
  selectedPupilId: string | null;
  identity: VisitorIdentity;
  canModerate?: boolean;
  onSelectPupil: (pupilId: string) => void;
  onAddComment: (
    postId: string,
    payload: { authorName: string; isAnonymous: boolean; authorRole: UserRoleLabel; text: string }
  ) => Promise<void>;
  onDeleteComment?: (postId: string, commentId: string) => Promise<void>;
  onReact: (
    targetType: 'post' | 'notice',
    targetId: string,
    emoji: string,
    delta: 1 | -1
  ) => Promise<void>;
  onSubmitFeedback: (payload: {
    senderName: string;
    isAnonymous: boolean;
    pupilName?: string;
    category: FeedbackCategory;
    urgency: 'Normal' | 'Urgent';
    message: string;
  }) => Promise<string>;
}

const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  'Feedback',
  'Question',
  'Concern',
  'Suggestion',
];

export const ParentMode: React.FC<ParentModeProps> = ({
  hub,
  lang,
  soundEnabled,
  selectedPupilId,
  identity,
  canModerate = false,
  onSelectPupil,
  onAddComment,
  onDeleteComment,
  onReact,
  onSubmitFeedback,
}) => {
  const t = getTranslations(lang);
  const theme = getThemeTokens(hub.layoutConfig.themePreset);

  const activePupil =
    hub.pupils.find((p) => p.id === selectedPupilId) ?? hub.pupils[0] ?? null;

  const [sectionTab, setSectionTab] = useState<'progress' | 'feed' | 'feedback'>('progress');
  const [behaviourFilter, setBehaviourFilter] = useState<'all' | 'positive' | 'deducted'>('all');

  // Per-pupil Parent Secret Code state for private "Needs Work" / negative behaviour notes
  const [unlockedNegLogsByPupil, setUnlockedNegLogsByPupil] = useState<
    Record<string, BehaviourEntry[]>
  >({});
  const [secretCodeInput, setSecretCodeInput] = useState('');
  const [secretCodeError, setSecretCodeError] = useState<string | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(false);

  useEffect(() => {
    setSecretCodeInput('');
    setSecretCodeError(null);
  }, [activePupil?.id]);

  const [fbName, setFbName] = useState(identity.isAnonymous ? '' : identity.name);
  const [fbAnon, setFbAnon] = useState(identity.isAnonymous);
  const [fbPupilName, setFbPupilName] = useState('');
  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('Question');
  const [fbUrgency, setFbUrgency] = useState<'Normal' | 'Urgent'>('Normal');
  const [fbMessage, setFbMessage] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);

  // Private lookup state
  const [lookupInput, setLookupInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<FeedbackLookupResult | null>(null);
  const [lookupNotFound, setLookupNotFound] = useState(false);

  const isNegUnlocked = activePupil
    ? unlockedNegLogsByPupil[activePupil.id] !== undefined
    : false;

  const positiveLogs = activePupil
    ? hub.behaviourLogs.filter((b) => b.pupilId === activePupil.id && b.type === 'positive')
    : [];

  const unlockedNegLogs = activePupil ? unlockedNegLogsByPupil[activePupil.id] ?? [] : [];

  const visibleLogs: BehaviourEntry[] = (() => {
    if (behaviourFilter === 'positive') return positiveLogs;
    if (behaviourFilter === 'deducted') return isNegUnlocked ? unlockedNegLogs : [];
    const combined = isNegUnlocked ? [...positiveLogs, ...unlockedNegLogs] : [...positiveLogs];
    const seen = new Set<string>();
    return combined
      .filter((entry) => {
        if (seen.has(entry.id)) return false;
        seen.add(entry.id);
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  })();

  const pupilSubmissions = activePupil
    ? hub.submissions.filter((s) => s.pupilId === activePupil.id)
    : [];

  const getCategoryLabel = (cat: FeedbackCategory) => {
    if (cat === 'Feedback') return t.catFeedback;
    if (cat === 'Question') return t.catQuestion;
    if (cat === 'Concern') return t.catConcern;
    return t.catSuggestion;
  };

  const handleUnlockNeedsWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePupil) return;
    const cleaned = secretCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    setVerifyingCode(true);
    setSecretCodeError(null);
    playSound('tap', soundEnabled);

    try {
      const res = await fetch('/api/parent/verify-pupil-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pupilId: activePupil.id, secretCode: cleaned }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        logs?: BehaviourEntry[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        playSound('deduct', soundEnabled);
        setSecretCodeError(t.wrongSecretCode);
        return;
      }
      playSound('save', soundEnabled);
      setUnlockedNegLogsByPupil((prev) => ({
        ...prev,
        [activePupil.id]: data.logs ?? [],
      }));
      setSecretCodeInput('');
    } catch {
      setSecretCodeError(t.wrongSecretCode);
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbMessage.trim()) return;
    setFbSubmitting(true);
    setFbError(null);
    setSavedCode(null);
    setCopiedCode(false);

    try {
      const code = await onSubmitFeedback({
        senderName: fbAnon ? 'Anonymous Parent' : fbName.trim() || 'Anonymous Parent',
        isAnonymous: fbAnon || !fbName.trim(),
        pupilName: fbAnon ? undefined : fbPupilName.trim() || activePupil?.nickname,
        category: fbCategory,
        urgency: fbUrgency,
        message: fbMessage.trim(),
      });
      playSound('save', soundEnabled);
      setFbMessage('');
      setSavedCode(code);
      setLookupInput(code);
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Failed to send feedback.');
    } finally {
      setFbSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!savedCode) return;
    try {
      await navigator.clipboard.writeText(savedCode);
      setCopiedCode(true);
      playSound('tap', soundEnabled);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleLookupReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) return;
    setLookupBusy(true);
    setLookupNotFound(false);
    setLookupResult(null);
    playSound('tap', soundEnabled);

    try {
      const res = await fetch('/api/feedback/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingCode: cleaned }),
      });
      if (!res.ok) {
        setLookupNotFound(true);
        return;
      }
      const data = (await res.json()) as FeedbackLookupResult;
      setLookupResult(data);
    } catch {
      setLookupNotFound(true);
    } finally {
      setLookupBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${theme.heroShell}`}>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-mono font-bold ${theme.heroKicker}`}>
            {hub.classInfo.className} · {t.parentModeBadge}
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
            {hub.layoutConfig.heroTitleOverride || t.heroTitle}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600">{t.parentSubtitle}</p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-white pixel-box-sm self-start lg:self-auto">
          <button
            type="button"
            onClick={() => {
              playSound('tap', soundEnabled);
              setSectionTab('progress');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              sectionTab === 'progress' ? theme.activeTab : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{t.tabChildProgress}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('tap', soundEnabled);
              setSectionTab('feed');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              sectionTab === 'feed' ? theme.activeTab : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>{t.tabClassFeed}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('tap', soundEnabled);
              setSectionTab('feedback');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              sectionTab === 'feedback' ? theme.activeTab : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MessageSquareHeart className="w-4 h-4" />
            <span>{t.tabFeedbackBox}</span>
          </button>
        </div>
      </div>

      {sectionTab === 'progress' && activePupil && (
        <div className="space-y-4">
          <div className="bg-white pixel-box p-4">
            <p className="text-xs font-bold text-slate-600 mb-2">
              {t.selectPupilProgress}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {hub.pupils.map((p) => {
                const selected = p.id === activePupil.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playSound('tap', soundEnabled);
                      onSelectPupil(p.id);
                    }}
                    className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-[4px] border-2 px-2.5 py-1 text-left transition-colors ${
                      selected
                        ? theme.activeTab
                        : 'bg-slate-50 text-slate-800 border-slate-300 hover:border-slate-900'
                    }`}
                  >
                    <PupilAvatar avatarKey={p.avatarKey} photoUrl={p.photoUrl} size="sm" />
                    <span className="text-xs font-bold whitespace-nowrap">
                      {p.nickname}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`p-4 sm:p-5 flex flex-col gap-4 ${theme.cardTint2}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <PupilAvatar avatarKey={activePupil.avatarKey} photoUrl={activePupil.photoUrl} size="lg" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">{activePupil.name}</h2>
                  {(() => {
                    const lvl = getPupilLevel(activePupil.points, lang);
                    return (
                      <div className="mt-1 space-y-1 max-w-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border-2 border-slate-900 text-[11px] font-extrabold ${lvl.badgeColorClass}`}
                          >
                            {t.levelShort} {lvl.level} · {lvl.title}
                          </span>
                          <span className="text-[11px] font-bold text-slate-700">
                            {lvl.nextTitle
                              ? formatT(t.starsToNextLevel, {
                                  stars: lvl.starsToNext,
                                  title: lvl.nextTitle,
                                })
                              : t.maxLevelReached}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-[3px] border border-slate-900 bg-white overflow-hidden">
                          <div
                            className="h-full bg-amber-400 transition-all duration-300"
                            style={{ width: `${lvl.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <div>
                  <p className="text-xs font-bold text-amber-900">{t.rewardScore}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-xl sm:text-2xl font-extrabold text-slate-950 tabular-nums">
                    <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                    <span>
                      {activePupil.points} {t.ptsLabel}
                    </span>
                  </p>
                </div>
                <div className="h-9 w-0.5 bg-slate-900/20 hidden sm:block" />
                <div>
                  <p className="text-xs font-bold text-emerald-900">{t.homeworkCompleted}</p>
                  <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-emerald-800 tabular-nums">
                    {pupilSubmissions.length}/{hub.tasks.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t-2 border-slate-900/15">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-slate-800">
                  {t.myEarnedBadges} ({activePupil.badges.length})
                </span>
                <span className="text-[11px] font-medium text-slate-600">{t.hoverBadgeHint}</span>
              </div>
              <BadgeShowcase
                earnedBadges={activePupil.badges}
                badgeDefinitions={hub.badgeDefinitions}
                lang={lang}
                soundEnabled={soundEnabled}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <section className="lg:col-span-5 bg-white pixel-box p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-slate-200">
                <h3 className="text-base font-bold text-slate-900">{t.behaviourReports}</h3>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-[4px] border border-slate-300">
                  {(['all', 'positive', 'deducted'] as const).map((filterKey) => (
                    <button
                      key={filterKey}
                      type="button"
                      onClick={() => {
                        playSound('tap', soundEnabled);
                        setBehaviourFilter(filterKey);
                      }}
                      className={`px-2.5 py-1 rounded-[4px] text-xs font-bold transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                        behaviourFilter === filterKey
                          ? 'bg-white text-slate-900 border border-slate-900'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {filterKey === 'deducted' && !isNegUnlocked && (
                        <Lock className="w-3 h-3 text-amber-700" />
                      )}
                      <span>
                        {filterKey === 'all'
                          ? t.filterAll
                          : filterKey === 'positive'
                          ? t.filterPositive
                          : t.filterDeducted}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Secret code unlock box for "Needs Work" / negative behaviour notes */}
              {(behaviourFilter === 'deducted' || behaviourFilter === 'all') && !isNegUnlocked && (
                <div className="mt-3 rounded-[4px] border-2 border-amber-700 bg-amber-50 p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <KeyRound className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{t.needsWorkLockedTitle}</p>
                      <p className="text-[11px] text-slate-700 mt-0.5 leading-snug">
                        {formatT(t.needsWorkLockedDesc, { name: activePupil.nickname })}
                      </p>
                    </div>
                  </div>
                  <form onSubmit={handleUnlockNeedsWork} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={14}
                      value={secretCodeInput}
                      onChange={(e) => {
                        setSecretCodeInput(e.target.value.toUpperCase());
                        setSecretCodeError(null);
                      }}
                      placeholder={t.enterSecretCodePlaceholder}
                      className="flex-1 min-h-[36px] pixel-input bg-white px-2.5 text-xs font-mono font-bold uppercase tracking-wider"
                    />
                    <button
                      type="submit"
                      disabled={verifyingCode || !secretCodeInput.trim()}
                      className="min-h-[36px] pixel-btn bg-slate-900 text-white px-3 text-xs font-bold disabled:opacity-50 whitespace-nowrap"
                    >
                      {t.unlockReportsBtn}
                    </button>
                  </form>
                  {secretCodeError && (
                    <p className="text-xs font-semibold text-rose-700">{secretCodeError}</p>
                  )}
                </div>
              )}

              {isNegUnlocked && (behaviourFilter === 'deducted' || behaviourFilter === 'all') && (
                <div className="mt-3 rounded-[4px] border border-emerald-700 bg-emerald-50 px-3 py-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{t.unlockedNeedsWork}</span>
                </div>
              )}

              {visibleLogs.length === 0 ? (
                <p className="mt-3 text-xs sm:text-sm text-slate-500">
                  {behaviourFilter === 'deducted' && !isNegUnlocked ? '' : t.noBehaviourCategory}
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {visibleLogs.map((entry) => {
                    const isPositive = entry.type === 'positive';
                    const isNeedsWork = entry.type === 'needs_work';
                    return (
                      <li
                        key={entry.id}
                        className="pb-3 last:pb-0 border-b-2 last:border-b-0 border-slate-100"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                              isPositive ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {isPositive ? (
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            ) : isNeedsWork ? (
                              <TrendingDown className="w-3.5 h-3.5" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isPositive
                                ? t.positiveStarLabel
                                : isNeedsWork
                                ? t.needsWorkLabel
                                : t.gentleReminderLabel}{' '}
                              · {entry.category}
                            </span>
                          </span>
                          <span
                            className={`text-xs font-mono font-bold tabular-nums ${
                              entry.pointsDelta > 0
                                ? 'text-emerald-700'
                                : entry.pointsDelta < 0
                                ? 'text-rose-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {entry.pointsDelta > 0
                              ? `+${entry.pointsDelta} ${t.ptsLabel}`
                              : entry.pointsDelta < 0
                              ? `${entry.pointsDelta} ${t.ptsLabel}`
                              : t.noteWord}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-800 leading-snug">
                          {entry.note}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 tabular-nums">
                          {entry.authorName} · {formatRelativeTime(entry.createdAt, lang)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="lg:col-span-7 bg-white pixel-box p-4 sm:p-5">
              <div className="pb-3 border-b-2 border-slate-200">
                <h3 className="text-base font-bold text-slate-900">
                  {t.homeworkModulesMaterials}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">{t.parentModulesSubtitle}</p>
              </div>

              <div className="mt-3 space-y-3">
                {hub.tasks.map((task) => {
                  const sub = pupilSubmissions.find((s) => s.taskId === task.id);
                  return (
                    <div
                      key={task.id}
                      className="pb-3 last:pb-0 border-b-2 last:border-b-0 border-slate-100"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600">
                          {t.subjects[task.subject] ?? task.subject} ·{' '}
                          {t.taskKinds[task.type] ?? task.type} · {t.dueLabel}{' '}
                          {formatDateShort(task.dueDate, lang)}
                        </span>
                        {sub ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t.markedDone}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{t.pending}</span>
                          </span>
                        )}
                      </div>

                      <h4 className="mt-1 text-sm sm:text-base font-bold text-slate-900">{task.title}</h4>
                      <p className="mt-0.5 text-xs sm:text-sm text-slate-700 leading-snug">
                        {task.instructions}
                      </p>

                      {sub && (sub.note || sub.marks || sub.attachmentUrl) && (
                        <div className="mt-2 rounded-[4px] border border-emerald-300 bg-emerald-50/70 px-3 py-2 space-y-1">
                          {sub.note && (
                            <p className="text-xs text-emerald-900 font-bold">
                              {t.submittedNote} “{sub.note}”
                            </p>
                          )}
                          {sub.marks && (
                            <p className="text-xs text-amber-900 font-bold">
                              {t.marksLabel} {sub.marks}
                            </p>
                          )}
                          {sub.attachmentUrl && (
                            <a
                              href={sub.attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={sub.attachmentName || true}
                              className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              <span>{sub.attachmentName || t.downloadFile}</span>
                            </a>
                          )}
                        </div>
                      )}

                      {(task.resourceUrl || task.attachmentUrl) && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {task.resourceUrl && (
                            <a
                              href={task.resourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[34px] inline-flex items-center gap-1.5 bg-sky-100 px-3 py-1 text-xs font-bold text-slate-900 pixel-btn"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>{task.resourceLabel || t.openMaterial}</span>
                            </a>
                          )}
                          {task.attachmentUrl && (
                            <a
                              href={task.attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={task.attachmentName || true}
                              className="min-h-[34px] inline-flex items-center gap-1.5 bg-amber-200 px-3 py-1 text-xs font-bold text-slate-950 pixel-btn"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              <span>{task.attachmentName || t.downloadFile}</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {sectionTab === 'feed' && (
        <div className="space-y-4">
          {hub.announcements.length > 0 && (
            <section className="bg-white pixel-box p-4 sm:p-5">
              <div className="flex items-center gap-2 pb-3 border-b-2 border-slate-200">
                <Megaphone className="w-5 h-5 text-blue-600" />
                <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.classAnnouncements}</h2>
              </div>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                {hub.announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-[4px] border-2 border-slate-300 bg-amber-50/70 p-3.5 space-y-2"
                  >
                    <p className="text-xs font-mono font-bold text-sky-800">{ann.dateLabel}</p>
                    <h3 className="text-sm font-bold text-slate-900">{ann.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-700">{ann.message}</p>
                    <EmojiReactions
                      targetType="notice"
                      targetId={ann.id}
                      reactions={ann.reactions ?? {}}
                      lang={lang}
                      soundEnabled={soundEnabled}
                      onReact={onReact}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          <ClassFeed
            posts={hub.feedPosts}
            lang={lang}
            soundEnabled={soundEnabled}
            identity={identity}
            defaultRole="Parent"
            canModerate={canModerate}
            onAddComment={onAddComment}
            onDeleteComment={onDeleteComment}
            onReact={onReact}
          />
        </div>
      )}

      {sectionTab === 'feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Confidential Send Form */}
          <section className="lg:col-span-7 bg-white pixel-box p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[4px] border-2 border-slate-900 bg-emerald-200 text-slate-950 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {t.feedbackBoxTitle}
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
                  {formatT(t.feedbackBoxSubtitle, { teacher: hub.classInfo.teacherName })}
                </p>
              </div>
            </div>

            {/* Trust & Privacy Assurance Box */}
            <div className="rounded-[4px] border-2 border-emerald-800 bg-emerald-50 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                <Lock className="w-4 h-4 text-emerald-800 shrink-0" />
                <span>{t.trustGuaranteeTitle}</span>
              </div>
              <ul className="space-y-1 text-xs text-emerald-900 list-disc pl-5">
                <li>{formatT(t.trustPoint1, { teacher: hub.classInfo.teacherName })}</li>
                <li>{t.trustPoint2}</li>
                <li>{t.trustPoint3}</li>
              </ul>
            </div>

            {savedCode && (
              <div className="rounded-[4px] border-2 border-slate-900 bg-amber-100 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2 text-xs sm:text-sm font-bold text-slate-950">
                  <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{formatT(t.feedbackSuccess, { teacher: hub.classInfo.teacherName })}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white border-2 border-slate-900 rounded-[4px] px-3.5 py-2">
                  <span className="font-mono text-lg sm:text-xl font-extrabold tracking-widest text-blue-700">
                    {savedCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[34px] inline-flex items-center gap-1.5 bg-slate-900 text-white px-3 py-1 text-xs font-bold rounded-[4px] hover:bg-slate-800"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedCode ? t.codeCopied : t.copyCodeBtn}</span>
                  </button>
                </div>
              </div>
            )}

            {fbError && (
              <div className="rounded-[4px] border-2 border-rose-700 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-900">
                {fbError}
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-3">
              <div>
                <span className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.topicCategory}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {FEEDBACK_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        playSound('tap', soundEnabled);
                        setFbCategory(cat);
                      }}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-[4px] border-2 text-xs font-bold transition-colors whitespace-nowrap ${
                        fbCategory === cat
                          ? theme.activeTab
                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:border-slate-900'
                      }`}
                    >
                      {getCategoryLabel(cat)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.urgencyLabel}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap', soundEnabled);
                      setFbUrgency('Normal');
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-[4px] border-2 text-xs font-bold transition-colors ${
                      fbUrgency === 'Normal'
                        ? 'border-slate-900 bg-sky-100 text-slate-950'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {t.urgencyNormal}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap', soundEnabled);
                      setFbUrgency('Urgent');
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-[4px] border-2 text-xs font-bold transition-colors ${
                      fbUrgency === 'Urgent'
                        ? 'border-slate-900 bg-rose-200 text-rose-950'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {t.urgencyUrgent}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!fbAnon && (
                  <div className="relative flex-1 min-w-[200px]">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={70}
                      value={fbName}
                      onChange={(e) => setFbName(e.target.value)}
                      placeholder={t.yourNamePlaceholderParent}
                      className="w-full min-h-[40px] pixel-input bg-white pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setFbAnon(!fbAnon);
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-2 rounded-[4px] border-2 px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    fbAnon
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-800 border-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <EyeOff className="w-4 h-4" />
                  <span>{fbAnon ? t.anonymousSelected : t.stayAnonymous}</span>
                </button>
              </div>

              {!fbAnon && (
                <div>
                  <label htmlFor="fb-pupil" className="block text-xs font-bold text-slate-700 mb-1">
                    {t.childNameOptional}
                  </label>
                  <input
                    id="fb-pupil"
                    type="text"
                    maxLength={70}
                    value={fbPupilName}
                    onChange={(e) => setFbPupilName(e.target.value)}
                    placeholder={t.childNamePlaceholder}
                    className="w-full min-h-[40px] pixel-input bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div>
                <label htmlFor="fb-message" className="block text-xs font-bold text-slate-700 mb-1">
                  {t.yourMessage}
                </label>
                <textarea
                  id="fb-message"
                  rows={3}
                  required
                  maxLength={950}
                  value={fbMessage}
                  onChange={(e) => setFbMessage(e.target.value)}
                  placeholder={t.messagePlaceholder}
                  className="w-full pixel-input bg-white p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={fbSubmitting || !fbMessage.trim()}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-bold disabled:opacity-50 ${theme.primaryBtn}`}
              >
                <Send className="w-4 h-4" />
                <span>{fbSubmitting ? t.sending : t.sendToTeacher}</span>
              </button>
            </form>
          </section>

          {/* Private Reply Lookup Box */}
          <section className="lg:col-span-5 bg-white pixel-box p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[4px] border-2 border-slate-900 bg-sky-200 text-slate-950 flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t.privateLookupTitle}
                </h3>
                <p className="text-xs text-slate-600">{t.privateLookupSubtitle}</p>
              </div>
            </div>

            <form onSubmit={handleLookupReply} className="flex gap-2">
              <input
                type="text"
                maxLength={16}
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value.toUpperCase())}
                placeholder={t.privateLookupPlaceholder}
                className="flex-1 min-h-[40px] pixel-input bg-white px-3 text-sm font-mono font-bold tracking-wider uppercase"
              />
              <button
                type="submit"
                disabled={lookupBusy || !lookupInput.trim()}
                className="min-h-[40px] bg-slate-900 text-white px-3.5 text-xs font-bold pixel-btn disabled:opacity-50 whitespace-nowrap"
              >
                {t.privateLookupBtn}
              </button>
            </form>

            {lookupNotFound && (
              <div className="rounded-[4px] border-2 border-rose-700 bg-rose-50 p-3 text-xs font-medium text-rose-900">
                {t.privateLookupNotFound}
              </div>
            )}

            {lookupResult && (
              <div className="rounded-[4px] border-2 border-slate-900 bg-sky-50 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="font-mono text-blue-800">{lookupResult.trackingCode}</span>
                  <span
                    className={
                      lookupResult.status === 'Replied'
                        ? 'text-emerald-800'
                        : 'text-amber-800'
                    }
                  >
                    {lookupResult.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {getCategoryLabel(lookupResult.category)} ·{' '}
                  {formatRelativeTime(lookupResult.createdAt, lang)}
                </p>
                <p className="text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-[4px] p-2.5">
                  {lookupResult.message}
                </p>
                {lookupResult.teacherReply ? (
                  <div className="rounded-[4px] border-2 border-emerald-700 bg-emerald-50 p-2.5 text-sm text-slate-900">
                    <span className="font-bold text-emerald-900">{t.teacherReplyPrefix} </span>
                    {lookupResult.teacherReply}
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-slate-600">{t.privateStatusWaiting}</p>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
