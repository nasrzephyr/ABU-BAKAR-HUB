import React, { useState } from 'react';
import {
  Star,
  CheckCircle2,
  Circle,
  ExternalLink,
  Award,
  BookOpen,
  Megaphone,
  ArrowLeft,
  FileDown,
  Camera,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  Language,
  PublicHubState,
  TaskSubject,
  UserRoleLabel,
  VisitorIdentity,
} from '../types.ts';
import { AVATAR_OPTIONS, PupilAvatar } from './PupilAvatar.tsx';
import { BadgeShowcase } from './BadgeShowcase.tsx';
import { ClassFeed } from './ClassFeed.tsx';
import { EmojiReactions } from './EmojiReactions.tsx';
import { formatDateShort, formatRelativeTime } from '../utils/media.ts';
import { formatT, getTranslations } from '../i18n.ts';
import { getThemeTokens } from '../utils/theme.ts';
import { playSound } from '../utils/sound.ts';
import { getPupilLevel } from '../utils/levels.ts';

interface PupilModeProps {
  hub: PublicHubState;
  lang: Language;
  soundEnabled: boolean;
  selectedPupilId: string | null;
  identity: VisitorIdentity;
  canModerate?: boolean;
  onSelectPupil: (pupilId: string | null) => void;
  onSubmitTask: (payload: {
    taskId: string;
    pupilId: string;
    note?: string;
    link?: string;
    marks?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    remove?: boolean;
  }) => Promise<void>;
  onUploadTaskFile: (file: File) => Promise<{ url: string; filename: string }>;
  onUploadPupilPhoto: (pupilId: string, file?: File, remove?: boolean) => Promise<void>;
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
}

export const PupilMode: React.FC<PupilModeProps> = ({
  hub,
  lang,
  soundEnabled,
  selectedPupilId,
  identity,
  canModerate = false,
  onSelectPupil,
  onSubmitTask,
  onUploadTaskFile,
  onUploadPupilPhoto,
  onAddComment,
  onDeleteComment,
  onReact,
}) => {
  const t = getTranslations(lang);
  const theme = getThemeTokens(hub.layoutConfig.themePreset);

  const [activeTab, setActiveTab] = useState<'tasks' | 'feed'>('tasks');
  const [subjectFilter, setSubjectFilter] = useState<'All' | TaskSubject>('All');
  const [taskNotes, setTaskNotes] = useState<Record<string, string>>({});
  const [taskLinks, setTaskLinks] = useState<Record<string, string>>({});
  const [taskMarks, setTaskMarks] = useState<Record<string, string>>({});
  const [taskAttachments, setTaskAttachments] = useState<
    Record<string, { name: string; url: string } | null>
  >({});
  const [uploadingTaskFileId, setUploadingTaskFileId] = useState<string | null>(null);
  const [taskUploadError, setTaskUploadError] = useState<string | null>(null);

  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const selectedPupil = hub.pupils.find((p) => p.id === selectedPupilId) ?? null;
  const gridColsClass =
    hub.layoutConfig.pupilGridCols === 2
      ? 'grid-cols-2 sm:grid-cols-3'
      : hub.layoutConfig.pupilGridCols === 3
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-5';

  const handlePhotoFileChange = async (pupilId: string, file?: File) => {
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoError(null);
    try {
      await onUploadPupilPhoto(pupilId, file, false);
      playSound('celebrate', soundEnabled);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async (pupilId: string) => {
    setUploadingPhoto(true);
    setPhotoError(null);
    try {
      await onUploadPupilPhoto(pupilId, undefined, true);
      playSound('tap', soundEnabled);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not remove photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (!selectedPupil) {
    return (
      <div className="space-y-5">
        <div
          className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${theme.heroShell}`}
        >
          <div className="flex-1">
            <p className={`text-xs font-mono font-bold ${theme.heroKicker}`}>
              {hub.classInfo.className} · {t.pupilModeBadge}
            </p>
            <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
              {hub.layoutConfig.heroTitleOverride || t.heroTitle}
            </h1>
            <p className="mt-1 text-sm font-bold text-slate-800">{t.pupilPickerTitle}</p>
            <p className="text-xs sm:text-sm text-slate-600">{t.pupilPickerSubtitle}</p>
          </div>
          <img
            src="/src/assets/images/pixel_star_mascot_1796808009363.jpg"
            alt="Pixel star mascot"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-[4px] object-cover border-2 border-slate-900 shadow-[3px_3px_0px_0px_#1E293B] shrink-0"
          />
        </div>

        <div className={`grid gap-3 ${gridColsClass}`}>
          {hub.pupils.map((pupil) => {
            const avatarMeta = AVATAR_OPTIONS.find((a) => a.key === pupil.avatarKey);
            const lvl = getPupilLevel(pupil.points, lang);
            return (
              <motion.button
                key={pupil.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  playSound('positive', soundEnabled);
                  onSelectPupil(pupil.id);
                }}
                className="group bg-white pixel-box p-3.5 sm:p-4 flex flex-col items-center text-center hover:bg-amber-50/40 transition-colors"
                style={{
                  backgroundImage: avatarMeta
                    ? `linear-gradient(180deg, ${avatarMeta.bg}88 0%, #FFFFFF 55%)`
                    : undefined,
                }}
              >
                <PupilAvatar avatarKey={pupil.avatarKey} photoUrl={pupil.photoUrl} size="lg" />
                <h2 className="mt-2.5 text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-700">
                  {pupil.nickname}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{pupil.name}</p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-800 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                    <span>{pupil.points}</span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[4px] border border-slate-900 text-[10px] font-extrabold ${lvl.badgeColorClass}`}
                  >
                    {t.levelShort} {lvl.level} · {lvl.title}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="pt-1 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{t.classPhotosVideos}</h2>
          <ClassFeed
            posts={hub.feedPosts}
            lang={lang}
            soundEnabled={soundEnabled}
            identity={identity}
            defaultRole="Pupil"
            canModerate={canModerate}
            onAddComment={onAddComment}
            onDeleteComment={onDeleteComment}
            onReact={onReact}
          />
        </div>
      </div>
    );
  }

  const pupilNotes = hub.behaviourLogs
    .filter((b) => b.pupilId === selectedPupil.id && b.type === 'positive')
    .slice(0, 3);

  const pupilSubmissions = hub.submissions.filter(
    (s) => s.pupilId === selectedPupil.id
  );
  const doneCount = hub.tasks.filter((tItem) =>
    pupilSubmissions.some((s) => s.taskId === tItem.id)
  ).length;

  const subjects: ('All' | TaskSubject)[] = [
    'All',
    ...Array.from(new Set(hub.tasks.map((tItem) => tItem.subject))),
  ];
  const visibleTasks =
    subjectFilter === 'All'
      ? hub.tasks
      : hub.tasks.filter((tItem) => tItem.subject === subjectFilter);

  const handleToggleDone = async (taskId: string, alreadyDone: boolean) => {
    setBusyTaskId(taskId);
    try {
      const existingSub = pupilSubmissions.find((s) => s.taskId === taskId);
      const pendingAttachment =
        taskAttachments[taskId] !== undefined
          ? taskAttachments[taskId]
          : existingSub?.attachmentUrl
          ? { name: existingSub.attachmentName || 'file', url: existingSub.attachmentUrl }
          : null;

      await onSubmitTask({
        taskId,
        pupilId: selectedPupil.id,
        note: taskNotes[taskId] ?? existingSub?.note,
        link: taskLinks[taskId] ?? existingSub?.link,
        marks: taskMarks[taskId] ?? existingSub?.marks,
        attachmentName: pendingAttachment?.name,
        attachmentUrl: pendingAttachment?.url,
        remove: alreadyDone,
      });
      playSound(alreadyDone ? 'tap' : 'celebrate', soundEnabled);
      setExpandedTaskId(null);
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleSaveNote = async (e: React.FormEvent, taskId: string) => {
    e.preventDefault();
    setBusyTaskId(taskId);
    try {
      const existingSub = pupilSubmissions.find((s) => s.taskId === taskId);
      const pendingAttachment =
        taskAttachments[taskId] !== undefined
          ? taskAttachments[taskId]
          : existingSub?.attachmentUrl
          ? { name: existingSub.attachmentName || 'file', url: existingSub.attachmentUrl }
          : null;

      await onSubmitTask({
        taskId,
        pupilId: selectedPupil.id,
        note: taskNotes[taskId],
        link: taskLinks[taskId],
        marks: taskMarks[taskId],
        attachmentName: pendingAttachment?.name ?? '',
        attachmentUrl: pendingAttachment?.url ?? '',
        remove: false,
      });
      playSound('celebrate', soundEnabled);
      setExpandedTaskId(null);
    } finally {
      setBusyTaskId(null);
    }
  };

  const handlePupilTaskFileChange = async (taskId: string, file?: File) => {
    if (!file) return;
    setUploadingTaskFileId(taskId);
    setTaskUploadError(null);
    try {
      const uploaded = await onUploadTaskFile(file);
      setTaskAttachments((prev) => ({
        ...prev,
        [taskId]: { name: uploaded.filename, url: uploaded.url },
      }));
      playSound('save', soundEnabled);
    } catch (err) {
      setTaskUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingTaskFileId(null);
    }
  };

  return (
    <div className="space-y-4">
      <section className={`p-4 sm:p-5 ${theme.heroShell}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <PupilAvatar
                avatarKey={selectedPupil.avatarKey}
                photoUrl={selectedPupil.photoUrl}
                size="lg"
              />
              <div className="flex items-center gap-1">
                <label className="min-h-[26px] inline-flex items-center gap-1 rounded-[4px] border-2 border-slate-900 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-900 hover:bg-sky-50 cursor-pointer whitespace-nowrap">
                  <Camera className="w-3 h-3 text-blue-700" />
                  <span>
                    {uploadingPhoto
                      ? t.uploadingPhoto
                      : selectedPupil.photoUrl
                      ? t.changePhotoBtn
                      : t.addPhotoBtn}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto}
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      handlePhotoFileChange(selectedPupil.id, file);
                    }}
                  />
                </label>
                {selectedPupil.photoUrl && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => handleRemovePhoto(selectedPupil.id)}
                    className="min-h-[26px] px-1.5 rounded-[4px] border-2 border-slate-900 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    title={t.removePhotoBtn}
                    aria-label={t.removePhotoBtn}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              {photoError && (
                <p className="text-[11px] font-semibold text-rose-700 max-w-[140px] text-center">
                  {photoError}
                </p>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => {
                  playSound('tap', soundEnabled);
                  onSelectPupil(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline mb-0.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.switchPupil}</span>
              </button>
              <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900">
                {formatT(t.hiPupil, { name: selectedPupil.nickname })}
              </h1>
              <p className="text-xs text-slate-600">{selectedPupil.name}</p>
              {(() => {
                const lvl = getPupilLevel(selectedPupil.points, lang);
                return (
                  <div className="mt-2 space-y-1 max-w-xs">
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
                    <div className="h-2.5 w-full rounded-[3px] border-2 border-slate-900 bg-white overflow-hidden">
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

          <div className="grid grid-cols-2 gap-3">
            <motion.div
              key={selectedPupil.points}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              className="bg-amber-200 pixel-box-sm px-4 py-2.5 text-center"
            >
              <div className="flex items-center justify-center gap-1.5 text-amber-900">
                <Star className="w-4 h-4 fill-amber-500 text-slate-900" />
                <span className="text-xl font-extrabold text-slate-950 tabular-nums">
                  {selectedPupil.points}
                </span>
              </div>
              <p className="text-[11px] font-bold text-slate-900 mt-0.5">{t.totalStars}</p>
            </motion.div>

            <div className="bg-emerald-200 pixel-box-sm px-4 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-slate-900" />
                <span className="text-xl font-extrabold text-slate-950 tabular-nums">
                  {doneCount}/{hub.tasks.length}
                </span>
              </div>
              <p className="text-[11px] font-bold text-slate-900 mt-0.5">{t.tasksDone}</p>
            </div>
          </div>
        </div>

        {/* My Badges Visual Showcase + Recent Positive Notes */}
        <div className="mt-4 pt-4 border-t-2 border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                <Award className="w-4 h-4 text-amber-600" />
                <span>{t.myEarnedBadges}</span>
              </div>
              <span className="text-[11px] text-slate-500">{t.hoverBadgeHint}</span>
            </div>
            <BadgeShowcase
              earnedBadges={selectedPupil.badges}
              badgeDefinitions={hub.badgeDefinitions}
              lang={lang}
              soundEnabled={soundEnabled}
            />
          </div>

          <div className="lg:col-span-5">
            <p className="text-xs font-bold text-slate-700 mb-1.5">{t.recentTeacherPraise}</p>
            {pupilNotes.length === 0 ? (
              <p className="text-xs text-slate-500">{t.keepShiningPraise}</p>
            ) : (
              <ul className="space-y-1.5">
                {pupilNotes.slice(0, 2).map((note) => (
                  <li key={note.id} className="text-xs sm:text-sm text-slate-800 flex items-start gap-2">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 mt-0.5 shrink-0" />
                    <span>
                      <strong className="font-bold text-slate-900">{note.category}:</strong>{' '}
                      {note.note}{' '}
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        ({formatRelativeTime(note.createdAt, lang)})
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between flex-wrap gap-2.5">
        <div className="inline-flex items-center gap-1 p-1 bg-white pixel-box-sm">
          <button
            type="button"
            onClick={() => {
              playSound('tap', soundEnabled);
              setActiveTab('tasks');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              activeTab === 'tasks' ? theme.activeTab : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{t.myHomeworkTasks}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('tap', soundEnabled);
              setActiveTab('feed');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              activeTab === 'feed' ? theme.activeTab : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>{t.classPhotosVideos}</span>
          </button>
        </div>

        {activeTab === 'tasks' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  playSound('tap', soundEnabled);
                  setSubjectFilter(subj);
                }}
                className={`min-h-[34px] px-2.5 py-1 rounded-[4px] border-2 text-xs font-bold transition-colors whitespace-nowrap ${
                  subjectFilter === subj
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white border-slate-400 text-slate-700 hover:border-slate-900'
                }`}
              >
                {subj === 'All' ? t.allSubjects : t.subjects[subj] ?? subj}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === 'tasks' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleTasks.map((task) => {
            const sub = pupilSubmissions.find((s) => s.taskId === task.id);
            const isDone = Boolean(sub);
            const isExpanded = expandedTaskId === task.id;
            const currentAttachment =
              taskAttachments[task.id] !== undefined
                ? taskAttachments[task.id]
                : sub?.attachmentUrl
                ? { name: sub.attachmentName || t.downloadWorksheet, url: sub.attachmentUrl }
                : null;

            return (
              <motion.div
                key={task.id}
                layout
                className={`pixel-box p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors ${
                  isDone ? 'bg-emerald-50' : 'bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="font-bold text-blue-700">
                      {t.subjects[task.subject] ?? task.subject} ·{' '}
                      {t.taskKinds[task.type] ?? task.type}
                    </span>
                    <span className="font-mono tabular-nums">
                      {t.dueLabel} {formatDateShort(task.dueDate, lang)}
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-base font-bold text-slate-900 leading-snug">
                    {task.title}
                  </h3>

                  <p className="mt-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {task.instructions}
                  </p>

                  {(task.resourceUrl || task.attachmentUrl) && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {task.resourceUrl && (
                        <a
                          href={task.resourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] inline-flex items-center gap-1.5 bg-sky-100 px-3 py-1 text-xs font-bold text-slate-900 pixel-btn"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{task.resourceLabel || t.openLearningLink}</span>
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
                          <span>{task.attachmentName || t.downloadWorksheet}</span>
                        </a>
                      )}
                    </div>
                  )}

                  {sub && (sub.note || sub.link || sub.marks || sub.attachmentUrl) && (
                    <div className="mt-2.5 rounded-[4px] border-2 border-emerald-700 bg-white px-3 py-2 text-xs text-emerald-900 space-y-1">
                      {sub.marks && (
                        <p className="font-extrabold text-blue-800">
                          {t.marksLabel} {sub.marks}
                        </p>
                      )}
                      {sub.note && (
                        <p>
                          <strong className="font-bold">{t.yourNote}</strong> {sub.note}
                        </p>
                      )}
                      {sub.link && (
                        <a
                          href={sub.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-blue-700 underline break-all"
                        >
                          {sub.link}
                        </a>
                      )}
                      {sub.attachmentUrl && (
                        <a
                          href={sub.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={sub.attachmentName || true}
                          className="inline-flex items-center gap-1 font-bold text-emerald-800 underline"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>{sub.attachmentName || t.downloadWorksheet}</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t-2 border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      disabled={busyTaskId === task.id}
                      onClick={() => handleToggleDone(task.id, isDone)}
                      className={`min-h-[40px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-bold whitespace-nowrap ${
                        isDone
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500 pixel-btn'
                          : theme.primaryBtn
                      }`}
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t.completed}</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4" />
                          <span>{t.markDone}</span>
                        </>
                      )}
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => {
                        playSound('tap', soundEnabled);
                        setTaskNotes((prev) => ({
                          ...prev,
                          [task.id]: prev[task.id] ?? sub?.note ?? '',
                        }));
                        setTaskLinks((prev) => ({
                          ...prev,
                          [task.id]: prev[task.id] ?? sub?.link ?? '',
                        }));
                        setTaskMarks((prev) => ({
                          ...prev,
                          [task.id]: prev[task.id] ?? sub?.marks ?? '',
                        }));
                        setTaskAttachments((prev) => ({
                          ...prev,
                          [task.id]:
                            prev[task.id] !== undefined
                              ? prev[task.id]
                              : sub?.attachmentUrl
                              ? { name: sub.attachmentName || 'file', url: sub.attachmentUrl }
                              : null,
                        }));
                        setTaskUploadError(null);
                        setExpandedTaskId(isExpanded ? null : task.id);
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 bg-white text-xs font-bold text-slate-800 pixel-btn whitespace-nowrap"
                    >
                      {isExpanded ? t.closeNote : t.addNoteLink}
                    </button>
                  </div>

                  {isExpanded && (
                    <form
                      onSubmit={(e) => handleSaveNote(e, task.id)}
                      className="space-y-2 pt-1"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          maxLength={250}
                          value={taskNotes[task.id] ?? ''}
                          onChange={(e) =>
                            setTaskNotes((prev) => ({ ...prev, [task.id]: e.target.value }))
                          }
                          placeholder={t.shortNotePlaceholder}
                          className="sm:col-span-2 min-h-[38px] pixel-input bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <input
                          type="text"
                          maxLength={35}
                          value={taskMarks[task.id] ?? ''}
                          onChange={(e) =>
                            setTaskMarks((prev) => ({ ...prev, [task.id]: e.target.value }))
                          }
                          placeholder={t.marksOptionalPlaceholder}
                          className="min-h-[38px] pixel-input bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <input
                        type="url"
                        maxLength={400}
                        value={taskLinks[task.id] ?? ''}
                        onChange={(e) =>
                          setTaskLinks((prev) => ({ ...prev, [task.id]: e.target.value }))
                        }
                        placeholder={t.optionalLinkPlaceholder}
                        className="w-full min-h-[38px] pixel-input bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="min-h-[36px] pixel-btn inline-flex items-center gap-1.5 bg-sky-50 px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-sky-100 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-blue-700" />
                          <span>
                            {uploadingTaskFileId === task.id
                              ? t.uploadingPhoto
                              : t.pupilUploadFileBtn}
                          </span>
                          <input
                            type="file"
                            accept="*/*"
                            disabled={uploadingTaskFileId === task.id}
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              handlePupilTaskFileChange(task.id, file);
                            }}
                          />
                        </label>

                        {currentAttachment && (
                          <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-emerald-700 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900 max-w-[220px]">
                            <span className="truncate">
                              {t.pupilAttachedFile} {currentAttachment.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setTaskAttachments((prev) => ({ ...prev, [task.id]: null }))
                              }
                              className="text-slate-500 hover:text-rose-700 shrink-0"
                              aria-label="Remove attached file"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {taskUploadError && (
                        <p className="text-xs font-semibold text-rose-700">{taskUploadError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={busyTaskId === task.id || uploadingTaskFileId === task.id}
                        className="min-h-[38px] w-full bg-slate-900 px-4 py-1.5 text-xs font-bold text-white pixel-btn"
                      >
                        {t.saveMarkDone}
                      </button>
                    </form>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {hub.announcements.length > 0 && (
            <section className="bg-white pixel-box p-4 sm:p-5">
              <div className="flex items-center gap-2 pb-2.5 border-b-2 border-slate-200">
                <Megaphone className="w-4 h-4 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">{t.classAnnouncements}</h2>
              </div>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                {hub.announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-[4px] border-2 border-slate-300 bg-amber-50/60 p-3.5 space-y-2"
                  >
                    <p className="text-[11px] font-mono font-bold text-sky-800">{ann.dateLabel}</p>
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
            defaultRole="Pupil"
            canModerate={canModerate}
            onAddComment={onAddComment}
            onDeleteComment={onDeleteComment}
            onReact={onReact}
          />
        </div>
      )}
    </div>
  );
};
