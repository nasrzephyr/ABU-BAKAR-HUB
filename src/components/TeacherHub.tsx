import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Unlock,
  Users,
  BookOpen,
  Camera,
  Inbox,
  Settings,
  Plus,
  Star,
  Trash2,
  Upload,
  Check,
  Edit3,
  RotateCcw,
  Megaphone,
  Award,
  Database,
  Download,
  Sparkles,
  AlertTriangle,
  X,
  Volume2,
  VolumeX,
  Palette,
  ArrowUp,
  ArrowDown,
  Sliders,
  ShieldCheck,
  Youtube,
  FileUp,
  Copy,
  KeyRound,
  RefreshCw,
  FileDown,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DEFAULT_MATERIAL_TYPES,
  DEFAULT_YEAR1_SUBJECTS,
  type Announcement,
  type AvatarKey,
  type BadgeDefinition,
  type BadgeIconType,
  type FeedPost,
  type HomeworkTask,
  type Language,
  type LayoutConfig,
  type PublicHubState,
  type Pupil,
  type RewardSkill,
  type TaskKind,
  type TaskSubject,
  type ThemePreset,
  type UserRoleLabel,
  type VisitorIdentity,
} from '../types.ts';
import { AVATAR_OPTIONS, PupilAvatar } from './PupilAvatar.tsx';
import {
  BADGE_COLOR_PRESETS,
  BADGE_ICON_OPTIONS,
  PixelBadgeSvg,
} from './BadgeShowcase.tsx';
import { ClassFeed } from './ClassFeed.tsx';
import { EmojiReactions } from './EmojiReactions.tsx';
import { formatDateShort, formatRelativeTime, readFileAsDataUrl } from '../utils/media.ts';
import { formatT, getTranslations } from '../i18n.ts';
import { playSound } from '../utils/sound.ts';
import { THEME_PRESETS, getThemeTokens } from '../utils/theme.ts';
import { getPupilLevel } from '../utils/levels.ts';

interface TeacherHubProps {
  hub: PublicHubState;
  lang: Language;
  soundEnabled: boolean;
  identity: VisitorIdentity;
  verifiedPin: string | null;
  onUnlock: (pin: string) => Promise<boolean>;
  onLock: () => void;
  onRefresh: (next: PublicHubState) => void;
  onAddComment: (
    postId: string,
    payload: { authorName: string; isAnonymous: boolean; authorRole: UserRoleLabel; text: string }
  ) => Promise<void>;
  onReact: (
    targetType: 'post' | 'notice',
    targetId: string,
    emoji: string,
    delta: 1 | -1
  ) => Promise<void>;
}

type TeacherSection = 'pupils' | 'tasks' | 'feed' | 'inbox' | 'settings';

const THEME_KEYS: ThemePreset[] = ['rainbow', 'sunny', 'mint', 'berry'];

const PUPIL_CARD_TINTS = [
  'bg-[#E0F2FE]',
  'bg-[#FEF3C7]',
  'bg-[#DCFCE7]',
  'bg-[#FFE4E6]',
  'bg-[#EDE9FE]',
];

function detectFileMediaType(url: string): 'image' | 'video' | 'file' {
  const clean = url.split('?')[0].toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i.test(clean)) return 'image';
  if (/\.(mp4|webm|ogg|mov)$/i.test(clean)) return 'video';
  return 'file';
}

export const TeacherHub: React.FC<TeacherHubProps> = ({
  hub,
  lang,
  soundEnabled,
  identity,
  verifiedPin,
  onUnlock,
  onLock,
  onRefresh,
  onAddComment,
  onReact,
}) => {
  const t = getTranslations(lang);
  const theme = getThemeTokens(hub.layoutConfig.themePreset);

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [section, setSection] = useState<TeacherSection>('pupils');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Floating animated point delta indicator per pupil card
  const [pointBurst, setPointBurst] = useState<{
    pupilId: string;
    delta: number;
    key: number;
  } | null>(null);

  // Reward Chart Modal state
  const [rewardPupil, setRewardPupil] = useState<Pupil | null>(null);
  const [rewardTab, setRewardTab] = useState<'positive' | 'needs_work'>('positive');
  const [selectedSkill, setSelectedSkill] = useState<RewardSkill | null>(null);
  const [rewardNote, setRewardNote] = useState('');
  const [rewardBadge, setRewardBadge] = useState('');
  const [rewardBusy, setRewardBusy] = useState(false);

  // Skill Manager Panel state
  const [skillsManagerOpen, setSkillsManagerOpen] = useState(false);
  const [skillType, setSkillType] = useState<'positive' | 'needs_work'>('positive');
  const [skillDelta, setSkillDelta] = useState<number>(2);
  const [skillLabelEn, setSkillLabelEn] = useState('');
  const [skillLabelMs, setSkillLabelMs] = useState('');
  const [skillBadge, setSkillBadge] = useState('');

  // Badge Manager Panel state
  const [badgesManagerOpen, setBadgesManagerOpen] = useState(false);
  const [editingBadgeId, setEditingBadgeId] = useState<string | null>(null);
  const [badgeNameEn, setBadgeNameEn] = useState('');
  const [badgeNameMs, setBadgeNameMs] = useState('');
  const [badgeHowToEn, setBadgeHowToEn] = useState('');
  const [badgeHowToMs, setBadgeHowToMs] = useState('');
  const [badgeIconType, setBadgeIconType] = useState<BadgeIconType>('star');
  const [badgeColorId, setBadgeColorId] = useState<string>('amber');

  // Add/Edit Pupil state
  const [newPupilName, setNewPupilName] = useState('');
  const [newPupilNick, setNewPupilNick] = useState('');
  const [newPupilAvatar, setNewPupilAvatar] = useState<AvatarKey>('owl');
  const [newPupilPhotoUrl, setNewPupilPhotoUrl] = useState('');
  const [uploadingPupilPhoto, setUploadingPupilPhoto] = useState(false);
  const [editingPupil, setEditingPupil] = useState<Pupil | null>(null);
  const [copiedSecretPupilId, setCopiedSecretPupilId] = useState<string | null>(null);

  // Materials / Task state + custom Subject / Type creators
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState<TaskSubject>(DEFAULT_YEAR1_SUBJECTS[1]);
  const [taskKind, setTaskKind] = useState<TaskKind>(DEFAULT_MATERIAL_TYPES[0]);
  const [taskDue, setTaskDue] = useState('2027-02-28');
  const [taskInstructions, setTaskInstructions] = useState('');
  const [taskResourceUrl, setTaskResourceUrl] = useState('');
  const [taskResourceLabel, setTaskResourceLabel] = useState('');
  const [taskAttachmentName, setTaskAttachmentName] = useState('');
  const [taskAttachmentUrl, setTaskAttachmentUrl] = useState('');
  const [uploadingTaskFile, setUploadingTaskFile] = useState(false);

  const [addingSubjectOpen, setAddingSubjectOpen] = useState(false);
  const [newSubjectInput, setNewSubjectInput] = useState('');
  const [addingTypeOpen, setAddingTypeOpen] = useState(false);
  const [newTypeInput, setNewTypeInput] = useState('');

  // Announcement & Notices state (strictly Upload File or YouTube media options)
  const feedFormRef = useRef<HTMLElement | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [postSourceTab, setPostSourceTab] = useState<'file' | 'youtube'>('file');
  const [postMediaUrl, setPostMediaUrl] = useState('');
  const [postMediaName, setPostMediaName] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [uploadingFeedMedia, setUploadingFeedMedia] = useState(false);

  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annDateLabel, setAnnDateLabel] = useState('');

  // Parent feedback replies
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Layout & Class Settings state
  const [classNameInput, setClassNameInput] = useState(hub.classInfo.className);
  const [schoolNameInput, setSchoolNameInput] = useState(hub.classInfo.schoolName);
  const [yearInput, setYearInput] = useState(hub.classInfo.year);
  const [teacherNameInput, setTeacherNameInput] = useState(hub.classInfo.teacherName);
  const [layoutDraft, setLayoutDraft] = useState<LayoutConfig>(hub.layoutConfig);
  const [newPinInput, setNewPinInput] = useState('');

  useEffect(() => {
    setClassNameInput(hub.classInfo.className);
    setSchoolNameInput(hub.classInfo.schoolName);
    setYearInput(hub.classInfo.year);
    setTeacherNameInput(hub.classInfo.teacherName);
    setLayoutDraft(hub.layoutConfig);
  }, [hub.classInfo, hub.layoutConfig]);

  // Combined Year 1 subjects + teacher custom subjects
  const allSubjects: string[] = Array.from(
    new Set([
      ...DEFAULT_YEAR1_SUBJECTS,
      ...(hub.layoutConfig.customSubjects ?? []),
      ...hub.tasks.map((tk) => tk.subject),
    ])
  );

  // Combined material types + teacher custom types
  const allMaterialTypes: string[] = Array.from(
    new Set([
      ...DEFAULT_MATERIAL_TYPES,
      ...(hub.layoutConfig.customMaterialTypes ?? []),
      ...hub.tasks.map((tk) => tk.type),
    ])
  );

  const positiveSkills = hub.rewardSkills.filter((s) => s.type === 'positive');
  const needsWorkSkills = hub.rewardSkills.filter((s) => s.type === 'needs_work');

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    setErrorBanner(null);
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-teacher-pin': verifiedPin ?? '',
        ...(options.headers ?? {}),
      },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Request failed.');
    }
    return data;
  };

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const triggerBurst = (pupilId: string, delta: number) => {
    setPointBurst({ pupilId, delta, key: Date.now() });
    setTimeout(() => {
      setPointBurst((prev) => (prev && prev.pupilId === pupilId ? null : prev));
    }, 1150);
  };

  // Locked Screen
  if (!verifiedPin) {
    const handlePinSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (pinInput.length !== 4) {
        setPinError(t.pinErrorLength);
        return;
      }
      setUnlocking(true);
      setPinError(null);
      try {
        const ok = await onUnlock(pinInput);
        if (ok) {
          playSound('celebrate', soundEnabled);
        } else {
          playSound('deduct', soundEnabled);
          setPinError(t.pinErrorWrong);
        }
      } catch {
        setPinError(t.pinErrorWrong);
      } finally {
        setUnlocking(false);
      }
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto py-8"
      >
        <div className="pixel-box bg-white p-6 sm:p-8 text-center">
          <div className="w-14 h-14 pixel-box-sm bg-sky-100 text-blue-700 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="mt-4 font-pixel text-xl text-slate-900">
            {t.teacherHubTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {t.teacherPinPrompt}
          </p>

          <div className="mt-4 pixel-box-sm bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
            {hub.isDefaultPin ? t.defaultPinNotice : t.customPinNotice}
          </div>

          {pinError && (
            <div className="mt-4 pixel-box-sm bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {pinError}
            </div>
          )}

          <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              aria-label="4-digit Teacher PIN"
              className="w-full min-h-[52px] text-center font-mono text-2xl tracking-[0.5em] pixel-input bg-slate-50 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={unlocking}
              className={`w-full min-h-[46px] px-5 py-2.5 font-pixel text-xs disabled:opacity-50 ${theme.primaryBtn}`}
            >
              {unlocking ? t.checkingPin : t.unlockTeacherHub}
            </button>
          </form>
        </div>
      </motion.div>
    );
  }

  const openRewardModal = (pupil: Pupil) => {
    playSound('tap', soundEnabled);
    setRewardPupil(pupil);
    setRewardTab('positive');
    setSelectedSkill(positiveSkills[0] ?? hub.rewardSkills[0] ?? null);
    setRewardNote('');
    setRewardBadge('');
  };

  const handleApplyReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardPupil || !selectedSkill) return;
    setRewardBusy(true);
    try {
      const catLabel = lang === 'ms' ? selectedSkill.labelMs : selectedSkill.labelEn;
      const entryType =
        selectedSkill.delta > 0
          ? 'positive'
          : selectedSkill.delta < 0
          ? 'needs_work'
          : 'reminder';

      const next = await adminFetch('/api/admin/behaviour', {
        method: 'POST',
        body: JSON.stringify({
          pupilId: rewardPupil.id,
          type: entryType,
          category: catLabel,
          pointsDelta: selectedSkill.delta,
          note:
            rewardNote.trim() ||
            `${catLabel} (${selectedSkill.delta >= 0 ? `+${selectedSkill.delta}` : selectedSkill.delta})`,
          awardBadge: rewardBadge.trim() || undefined,
          authorName: hub.classInfo.teacherName,
        }),
      });
      onRefresh(next);
      playSound(selectedSkill.delta >= 0 ? 'positive' : 'deduct', soundEnabled);
      triggerBurst(rewardPupil.id, selectedSkill.delta);
      setRewardPupil(null);
      notify(
        `${rewardPupil.nickname}: ${
          selectedSkill.delta >= 0 ? `+${selectedSkill.delta}` : selectedSkill.delta
        } ${t.ptsLabel} (${catLabel})`
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update points.');
    } finally {
      setRewardBusy(false);
    }
  };

  const handleWholeClassReward = async () => {
    try {
      const next = await adminFetch('/api/admin/behaviour/class-reward', {
        method: 'POST',
        body: JSON.stringify({
          pointsDelta: 1,
          category: lang === 'ms' ? 'Kerjasama Satu Kelas' : 'Whole Class Teamwork',
          note:
            lang === 'ms'
              ? 'Tahniah 1 Saidina Abu Bakar! Satu kelas bekerjasama dengan baik.'
              : 'Great teamwork from 1 Saidina Abu Bakar!',
        }),
      });
      onRefresh(next);
      playSound('celebrate', soundEnabled);
      notify(lang === 'ms' ? '+1 bintang untuk semua murid!' : '+1 star awarded to all pupils!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to award class stars.');
    }
  };

  const handleQuickPoints = async (pupil: Pupil, delta: number) => {
    try {
      const next = await adminFetch('/api/admin/behaviour', {
        method: 'POST',
        body: JSON.stringify({
          pupilId: pupil.id,
          type: delta >= 0 ? 'positive' : 'needs_work',
          category:
            delta >= 0
              ? lang === 'ms'
                ? 'Usaha Bintang'
                : 'Star Effort'
              : lang === 'ms'
              ? 'Perlu Fokus'
              : 'Needs Focus',
          pointsDelta: delta,
          note:
            delta >= 0
              ? lang === 'ms'
                ? `Penambahan pantas (+${delta} mata)`
                : `Quick star award (+${delta} pts)`
              : lang === 'ms'
              ? `Tolakan tingkah laku (${delta} mata)`
              : `Quick behaviour deduction (${delta} pts)`,
          authorName: hub.classInfo.teacherName,
        }),
      });
      onRefresh(next);
      playSound(delta >= 0 ? 'positive' : 'deduct', soundEnabled);
      triggerBurst(pupil.id, delta);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update points.');
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillLabelEn.trim()) return;
    try {
      const normalizedDelta =
        skillType === 'positive'
          ? Math.max(1, Math.abs(skillDelta || 1))
          : -Math.abs(skillDelta || 1);
      const next = await adminFetch('/api/admin/skills', {
        method: 'POST',
        body: JSON.stringify({
          type: skillType,
          delta: normalizedDelta,
          labelEn: skillLabelEn.trim(),
          labelMs: skillLabelMs.trim() || skillLabelEn.trim(),
          badge: skillBadge.trim(),
        }),
      });
      onRefresh(next);
      playSound('save', soundEnabled);
      setSkillLabelEn('');
      setSkillLabelMs('');
      setSkillBadge('');
      notify(lang === 'ms' ? 'Kemahiran baharu disimpan!' : 'Custom skill added!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to add skill.');
    }
  };

  const handleDeleteSkill = async (skillId: string) => {
    try {
      const next = await adminFetch(`/api/admin/skills/${skillId}`, {
        method: 'DELETE',
      });
      onRefresh(next);
      playSound('tap', soundEnabled);
      notify(lang === 'ms' ? 'Kemahiran dipadam.' : 'Skill removed.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to remove skill.');
    }
  };

  const resetBadgeForm = () => {
    setEditingBadgeId(null);
    setBadgeNameEn('');
    setBadgeNameMs('');
    setBadgeHowToEn('');
    setBadgeHowToMs('');
    setBadgeIconType('star');
    setBadgeColorId('amber');
  };

  const startEditBadge = (badge: BadgeDefinition) => {
    playSound('tap', soundEnabled);
    setEditingBadgeId(badge.id);
    setBadgeNameEn(badge.nameEn);
    setBadgeNameMs(badge.nameMs);
    setBadgeHowToEn(badge.howToEarnEn);
    setBadgeHowToMs(badge.howToEarnMs);
    setBadgeIconType(badge.iconType);
    const matchedColor =
      BADGE_COLOR_PRESETS.find((c) => c.bgClass === badge.bgClass)?.id ?? 'amber';
    setBadgeColorId(matchedColor);
  };

  const handleSaveBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!badgeNameEn.trim()) return;
    const colorPreset =
      BADGE_COLOR_PRESETS.find((c) => c.id === badgeColorId) ?? BADGE_COLOR_PRESETS[0];
    try {
      const payload = {
        nameEn: badgeNameEn.trim(),
        nameMs: badgeNameMs.trim() || badgeNameEn.trim(),
        howToEarnEn:
          badgeHowToEn.trim() || 'Show great effort and positive behaviour in class.',
        howToEarnMs:
          badgeHowToMs.trim() ||
          badgeHowToEn.trim() ||
          'Tunjukkan usaha terbaik dan tingkah laku terpuji di dalam kelas.',
        earnedDescEn:
          badgeHowToEn.trim() || 'Awarded by your class teacher!',
        earnedDescMs:
          badgeHowToMs.trim() ||
          badgeHowToEn.trim() ||
          'Dianugerahkan oleh guru kelas kamu!',
        bgClass: colorPreset.bgClass,
        accentHex: colorPreset.accentHex,
        iconType: badgeIconType,
      };
      const next = editingBadgeId
        ? await adminFetch(`/api/admin/badges/${encodeURIComponent(editingBadgeId)}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await adminFetch('/api/admin/badges', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onRefresh(next);
      playSound('save', soundEnabled);
      resetBadgeForm();
      notify(editingBadgeId ? 'Badge updated!' : 'New badge added!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save badge.');
    }
  };

  const handleDeleteBadge = async (badgeId: string) => {
    try {
      const next = await adminFetch(`/api/admin/badges/${encodeURIComponent(badgeId)}`, {
        method: 'DELETE',
      });
      onRefresh(next);
      playSound('tap', soundEnabled);
      if (editingBadgeId === badgeId) resetBadgeForm();
      notify(lang === 'ms' ? 'Lencana dipadam.' : 'Badge removed.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete badge.');
    }
  };

  const handleAddPupil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPupilName.trim()) return;
    try {
      const next = await adminFetch('/api/admin/pupils', {
        method: 'POST',
        body: JSON.stringify({
          name: newPupilName.trim(),
          nickname: newPupilNick.trim() || newPupilName.trim().split(' ')[0],
          avatarKey: newPupilAvatar,
          photoUrl: newPupilPhotoUrl.trim() || undefined,
          points: 0,
        }),
      });
      onRefresh(next);
      playSound('save', soundEnabled);
      setNewPupilName('');
      setNewPupilNick('');
      setNewPupilPhotoUrl('');
      notify('Pupil added to database!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to add pupil.');
    }
  };

  const handleSavePupilEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPupil) return;
    try {
      const next = await adminFetch(`/api/admin/pupils/${editingPupil.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingPupil.name,
          nickname: editingPupil.nickname,
          avatarKey: editingPupil.avatarKey,
          photoUrl: editingPupil.photoUrl ?? '',
          points: Number(editingPupil.points) || 0,
          badges: editingPupil.badges,
        }),
      });
      onRefresh(next);
      playSound('save', soundEnabled);
      setEditingPupil(null);
      notify('Pupil updated.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update pupil.');
    }
  };

  const handleDeletePupil = async (pupilId: string) => {
    try {
      const next = await adminFetch(`/api/admin/pupils/${pupilId}`, {
        method: 'DELETE',
      });
      onRefresh(next);
      playSound('tap', soundEnabled);
      notify('Pupil removed.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete pupil.');
    }
  };

  const handleCopyPupilSecret = async (pupil: Pupil) => {
    if (!pupil.secretCode) return;
    try {
      await navigator.clipboard.writeText(pupil.secretCode);
      setCopiedSecretPupilId(pupil.id);
      playSound('tap', soundEnabled);
      setTimeout(() => {
        setCopiedSecretPupilId((prev) => (prev === pupil.id ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRegeneratePupilSecret = async (pupil: Pupil) => {
    try {
      const next = await adminFetch(`/api/admin/pupils/${pupil.id}/regenerate-code`, {
        method: 'POST',
      });
      onRefresh(next);
      playSound('save', soundEnabled);
      notify(`${pupil.nickname}: ${t.secretCodeLabel} updated`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to regenerate code.');
    }
  };

  const handleUploadFile = async (
    file: File,
    onDone: (url: string, filename: string) => void,
    setBusy: (b: boolean) => void
  ) => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const dataBase64 = await readFileAsDataUrl(file);
      const result = await adminFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataBase64 }),
      });
      onDone(result.url, result.filename);
      playSound('save', soundEnabled);
      notify(`Uploaded ${file.name}`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCustomOption = async (kind: 'subject' | 'materialType') => {
    const raw = kind === 'subject' ? newSubjectInput.trim() : newTypeInput.trim();
    if (!raw) return;
    try {
      const next = await adminFetch('/api/admin/options', {
        method: 'POST',
        body: JSON.stringify({ kind, value: raw }),
      });
      onRefresh(next);
      playSound('save', soundEnabled);
      if (kind === 'subject') {
        setTaskSubject(raw);
        setNewSubjectInput('');
        setAddingSubjectOpen(false);
        notify(lang === 'ms' ? `Subjek "${raw}" ditambah!` : `Subject "${raw}" added!`);
      } else {
        setTaskKind(raw);
        setNewTypeInput('');
        setAddingTypeOpen(false);
        notify(lang === 'ms' ? `Jenis bahan "${raw}" ditambah!` : `Material type "${raw}" added!`);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to add option.');
    }
  };

  const resetTaskForm = () => {
    setEditingTaskId(null);
    setTaskTitle('');
    setTaskSubject(DEFAULT_YEAR1_SUBJECTS[1]);
    setTaskKind(DEFAULT_MATERIAL_TYPES[0]);
    setTaskDue('2027-02-28');
    setTaskInstructions('');
    setTaskResourceUrl('');
    setTaskResourceLabel('');
    setTaskAttachmentName('');
    setTaskAttachmentUrl('');
  };

  const startEditTask = (taskItem: HomeworkTask) => {
    playSound('tap', soundEnabled);
    setEditingTaskId(taskItem.id);
    setTaskTitle(taskItem.title);
    setTaskSubject(taskItem.subject);
    setTaskKind(taskItem.type);
    setTaskDue(taskItem.dueDate);
    setTaskInstructions(taskItem.instructions);
    setTaskResourceUrl(taskItem.resourceUrl ?? '');
    setTaskResourceLabel(taskItem.resourceLabel ?? '');
    setTaskAttachmentName(taskItem.attachmentName ?? '');
    setTaskAttachmentUrl(taskItem.attachmentUrl ?? '');
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskInstructions.trim()) return;
    try {
      const payload = {
        title: taskTitle.trim(),
        subject: taskSubject,
        type: taskKind,
        dueDate: taskDue,
        instructions: taskInstructions.trim(),
        resourceUrl: taskResourceUrl.trim(),
        resourceLabel: taskResourceLabel.trim(),
        attachmentName: taskAttachmentName.trim(),
        attachmentUrl: taskAttachmentUrl.trim(),
      };
      const next = editingTaskId
        ? await adminFetch(`/api/admin/tasks/${editingTaskId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await adminFetch('/api/admin/tasks', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onRefresh(next);
      playSound('save', soundEnabled);
      resetTaskForm();
      notify(editingTaskId ? 'Material updated!' : 'New material saved!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save material.');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const next = await adminFetch(`/api/admin/tasks/${taskId}`, {
        method: 'DELETE',
      });
      onRefresh(next);
      playSound('tap', soundEnabled);
      if (editingTaskId === taskId) resetTaskForm();
      notify('Material removed.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete material.');
    }
  };

  const resetPostForm = () => {
    setEditingPostId(null);
    setPostTitle('');
    setPostCaption('');
    setPostSourceTab('file');
    setPostMediaUrl('');
    setPostMediaName('');
    setPostPinned(false);
  };

  const startEditPost = (post: FeedPost) => {
    setEditingPostId(post.id);
    setPostTitle(post.title);
    setPostCaption(post.caption);
    const url = post.mediaUrl ?? '';
    const isYoutubeLink =
      post.mediaType === 'video' &&
      (url.includes('youtube.com') || url.includes('youtu.be') || url.includes('drive.google.com'));
    setPostSourceTab(isYoutubeLink ? 'youtube' : 'file');
    setPostMediaUrl(url);
    setPostMediaName(post.mediaName ?? '');
    setPostPinned(Boolean(post.isPinned));
    feedFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePublishFeedPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postCaption.trim()) return;
    try {
      const cleanUrl = postMediaUrl.trim();
      let resolvedMediaType: 'image' | 'video' | 'file' | 'none' = 'none';
      if (cleanUrl) {
        resolvedMediaType =
          postSourceTab === 'youtube' ? 'video' : detectFileMediaType(cleanUrl);
      }

      const payload = {
        title: postTitle.trim(),
        caption: postCaption.trim(),
        mediaType: resolvedMediaType,
        mediaUrl: cleanUrl,
        mediaName: postSourceTab === 'file' ? postMediaName.trim() : '',
        authorName: hub.classInfo.teacherName,
        isPinned: postPinned,
      };
      const next = editingPostId
        ? await adminFetch(`/api/admin/feed/${editingPostId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await adminFetch('/api/admin/feed', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onRefresh(next);
      playSound('save', soundEnabled);
      resetPostForm();
      notify(editingPostId ? 'Announcement updated!' : 'Announcement published!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save announcement.');
    }
  };

  const handleDeleteFeedPost = async (postId: string) => {
    const next = await adminFetch(`/api/admin/feed/${postId}`, { method: 'DELETE' });
    onRefresh(next);
    playSound('tap', soundEnabled);
    if (editingPostId === postId) resetPostForm();
    notify('Announcement deleted.');
  };

  const handleDeleteFeedComment = async (postId: string, commentId: string) => {
    const next = await adminFetch(`/api/admin/feed/${postId}/comments/${commentId}`, {
      method: 'DELETE',
    });
    onRefresh(next);
    playSound('tap', soundEnabled);
    notify('Comment removed.');
  };

  const resetAnnouncementForm = () => {
    setEditingAnnId(null);
    setAnnTitle('');
    setAnnMessage('');
    setAnnDateLabel('');
  };

  const startEditAnnouncement = (ann: Announcement) => {
    playSound('tap', soundEnabled);
    setEditingAnnId(ann.id);
    setAnnTitle(ann.title);
    setAnnMessage(ann.message);
    setAnnDateLabel(ann.dateLabel);
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    try {
      const payload = {
        title: annTitle.trim(),
        message: annMessage.trim(),
        dateLabel: annDateLabel.trim(),
      };
      const next = editingAnnId
        ? await adminFetch(`/api/admin/announcements/${editingAnnId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await adminFetch('/api/admin/announcements', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onRefresh(next);
      playSound('save', soundEnabled);
      resetAnnouncementForm();
      notify(editingAnnId ? 'Notice updated!' : 'Notice published!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to publish notice.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const next = await adminFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      onRefresh(next);
      playSound('tap', soundEnabled);
      if (editingAnnId === id) resetAnnouncementForm();
      notify('Notice removed.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to remove notice.');
    }
  };

  const handleUpdateFeedback = async (
    id: string,
    status: 'Reviewed' | 'Replied',
    teacherReply?: string
  ) => {
    try {
      const next = await adminFetch(`/api/admin/feedback/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, teacherReply }),
      });
      onRefresh(next);
      playSound('save', soundEnabled);
      notify(status === 'Replied' ? 'Private reply saved!' : 'Marked as reviewed.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update feedback.');
    }
  };

  const handleSaveLayoutAndInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const next = await adminFetch('/api/admin/class-info', {
        method: 'PATCH',
        body: JSON.stringify({
          className: classNameInput.trim(),
          schoolName: schoolNameInput.trim(),
          year: yearInput.trim(),
          teacherName: teacherNameInput.trim(),
          layoutConfig: layoutDraft,
        }),
      });
      onRefresh(next);
      playSound('celebrate', soundEnabled);
      notify(
        lang === 'ms'
          ? 'Susun atur & maklumat kelas disimpan!'
          : 'Layout & classroom details saved!'
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save layout.');
    }
  };

  const moveDashboardOrder = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= layoutDraft.dashboardOrder.length) return;
    playSound('tap', soundEnabled);
    const nextOrder = [...layoutDraft.dashboardOrder];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(target, 0, moved);
    setLayoutDraft({ ...layoutDraft, dashboardOrder: nextOrder });
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPinInput)) {
      setErrorBanner('New PIN must be exactly 4 digits.');
      return;
    }
    try {
      const next = await adminFetch('/api/admin/change-pin', {
        method: 'POST',
        body: JSON.stringify({ newPin: newPinInput }),
      });
      onRefresh(next);
      playSound('save', soundEnabled);
      setNewPinInput('');
      onLock();
      notify('PIN updated. Unlock with your new PIN.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update PIN.');
    }
  };

  const handleResetDemo = async () => {
    try {
      const next = await adminFetch('/api/admin/reset-demo', { method: 'POST' });
      onRefresh(next);
      playSound('celebrate', soundEnabled);
      notify('Official 14-pupil Year 1 classroom data restored.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to reset sample data.');
    }
  };

  const handleExportDatabase = async () => {
    try {
      const res = await fetch('/api/admin/export-db', {
        headers: { 'x-teacher-pin': verifiedPin },
      });
      if (!res.ok) throw new Error('Could not export database.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'abu-bakar-hub-database-backup.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      playSound('save', soundEnabled);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const newFeedbackCount = hub.parentFeedback.filter((f) => f.status === 'New').length;

  return (
    <div className="space-y-4">
      {/* Teacher Hub Header */}
      <div className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${theme.heroShell}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 pixel-box-sm bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Unlock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-800">
              {t.unlockedPrefix} · {hub.classInfo.className} · {hub.dbStats.engine}
            </p>
            <h1 className="font-pixel text-lg sm:text-xl text-slate-900">
              {t.teacherHubTitle}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {[
              { id: 'pupils' as const, label: t.tabDojoPupils, icon: Users },
              { id: 'tasks' as const, label: t.tabTasksDb, icon: BookOpen },
              { id: 'feed' as const, label: t.tabFeedNotices, icon: Camera },
              {
                id: 'inbox' as const,
                label:
                  newFeedbackCount > 0 ? `${t.tabParentInbox} (${newFeedbackCount})` : t.tabParentInbox,
                icon: Inbox,
              },
              { id: 'settings' as const, label: t.tabSettingsDb, icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setSection(tab.id);
                  }}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    section === tab.id
                      ? theme.activeTab
                      : 'pixel-box-sm bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              playSound('tap', soundEnabled);
              onLock();
            }}
            className="min-h-[38px] pixel-btn inline-flex items-center gap-1.5 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{t.lockBtn}</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="pixel-box-sm bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-950 flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{statusBanner}</span>
        </motion.div>
      )}
      {errorBanner && (
        <div className="pixel-box-sm bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">
          {errorBanner}
        </div>
      )}

      {/* SECTION 1: REWARD CHART! & PUPILS */}
      {section === 'pupils' && (
        <div className="space-y-6">
          <section className="pixel-box bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-slate-200">
              <div>
                <h2 className="font-pixel text-base sm:text-lg text-slate-900">
                  {t.dojoTrackerTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  {t.dojoTrackerSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setBadgesManagerOpen((v) => !v);
                  }}
                  className="min-h-[42px] pixel-btn inline-flex items-center gap-1.5 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap"
                >
                  <Award className="w-4 h-4 text-emerald-700" />
                  <span>{t.manageBadgesBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setSkillsManagerOpen((v) => !v);
                  }}
                  className="min-h-[42px] pixel-btn inline-flex items-center gap-1.5 bg-indigo-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-indigo-900 hover:bg-indigo-100 whitespace-nowrap"
                >
                  <Sliders className="w-4 h-4" />
                  <span>{t.manageSkillsBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleWholeClassReward}
                  className="min-h-[42px] pixel-btn inline-flex items-center gap-2 bg-amber-300 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-200 whitespace-nowrap"
                >
                  <Star className="w-4 h-4 fill-slate-950" />
                  <span>{t.wholeClassRewardBtn}</span>
                </button>
              </div>
            </div>

            {/* Collapsible Custom Skills Manager */}
            <AnimatePresence>
              {skillsManagerOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-5 pixel-box-sm bg-indigo-50 p-5 space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-pixel text-sm text-slate-900">
                        {t.addSkillTitle}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSkillsManagerOpen(false)}
                        className="text-xs font-bold text-slate-600 hover:text-slate-950"
                      >
                        {t.close}
                      </button>
                    </div>

                    <form onSubmit={handleAddSkill} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <select
                        value={skillType}
                        onChange={(e) => {
                          const nextType = e.target.value as 'positive' | 'needs_work';
                          setSkillType(nextType);
                          setSkillDelta(nextType === 'positive' ? 2 : -1);
                        }}
                        className="sm:col-span-3 min-h-[40px] pixel-input bg-white px-3 text-xs font-bold"
                      >
                        <option value="positive">{t.positiveTab}</option>
                        <option value="needs_work">{t.needsWorkTab}</option>
                      </select>

                      <input
                        type="text"
                        required
                        maxLength={45}
                        value={skillLabelEn}
                        onChange={(e) => setSkillLabelEn(e.target.value)}
                        placeholder={t.skillLabelEnPlaceholder}
                        className="sm:col-span-4 min-h-[40px] pixel-input bg-white px-3 text-xs"
                      />

                      <input
                        type="text"
                        maxLength={45}
                        value={skillLabelMs}
                        onChange={(e) => setSkillLabelMs(e.target.value)}
                        placeholder={t.skillLabelMsPlaceholder}
                        className="sm:col-span-3 min-h-[40px] pixel-input bg-white px-3 text-xs"
                      />

                      <input
                        type="number"
                        min={-20}
                        max={20}
                        value={skillDelta}
                        onChange={(e) => setSkillDelta(Number(e.target.value))}
                        aria-label={t.skillDeltaLabel}
                        className="sm:col-span-2 min-h-[40px] pixel-input bg-white px-3 text-xs font-mono text-center"
                      />

                      <input
                        type="text"
                        maxLength={35}
                        value={skillBadge}
                        onChange={(e) => setSkillBadge(e.target.value)}
                        placeholder={t.skillBadgePlaceholder}
                        className="sm:col-span-9 min-h-[40px] pixel-input bg-white px-3 text-xs"
                      />

                      <button
                        type="submit"
                        className="sm:col-span-3 min-h-[40px] pixel-btn inline-flex items-center justify-center gap-1.5 bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-500"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.addSkillBtn}</span>
                      </button>
                    </form>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-bold text-emerald-800 mb-2">
                          {t.positiveTab} ({positiveSkills.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {positiveSkills.map((sk) => (
                            <div
                              key={sk.id}
                              className="pixel-box-sm bg-white inline-flex items-center gap-2 px-3 py-1.5 text-xs"
                            >
                              <span className="font-bold text-emerald-700 tabular-nums">
                                +{sk.delta}
                              </span>
                              <span className="font-semibold text-slate-800">
                                {lang === 'ms' ? sk.labelMs : sk.labelEn}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteSkill(sk.id)}
                                className="text-slate-500 hover:text-rose-600"
                                aria-label={`Remove ${sk.labelEn}`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-rose-800 mb-2">
                          {t.needsWorkTab} ({needsWorkSkills.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {needsWorkSkills.map((sk) => (
                            <div
                              key={sk.id}
                              className="pixel-box-sm bg-white inline-flex items-center gap-2 px-3 py-1.5 text-xs"
                            >
                              <span className="font-bold text-rose-700 tabular-nums">
                                {sk.delta}
                              </span>
                              <span className="font-semibold text-slate-800">
                                {lang === 'ms' ? sk.labelMs : sk.labelEn}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteSkill(sk.id)}
                                className="text-slate-500 hover:text-rose-600"
                                aria-label={`Remove ${sk.labelEn}`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Collapsible Custom Badges Manager */}
            <AnimatePresence>
              {badgesManagerOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-5 pixel-box-sm bg-emerald-50 p-5 space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-pixel text-sm text-slate-900">
                        {t.badgeManagerTitle} ({hub.badgeDefinitions.length})
                      </h3>
                      <div className="flex items-center gap-3">
                        {editingBadgeId && (
                          <button
                            type="button"
                            onClick={resetBadgeForm}
                            className="text-xs font-bold text-blue-700 hover:underline"
                          >
                            {t.cancelBtn}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setBadgesManagerOpen(false)}
                          className="text-xs font-bold text-slate-600 hover:text-slate-950"
                        >
                          {t.close}
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleSaveBadge} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          maxLength={45}
                          value={badgeNameEn}
                          onChange={(e) => setBadgeNameEn(e.target.value)}
                          placeholder={t.badgeNameEnPlaceholder}
                          className="min-h-[40px] pixel-input bg-white px-3 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          maxLength={45}
                          value={badgeNameMs}
                          onChange={(e) => setBadgeNameMs(e.target.value)}
                          placeholder={t.badgeNameMsPlaceholder}
                          className="min-h-[40px] pixel-input bg-white px-3 text-xs font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          maxLength={180}
                          value={badgeHowToEn}
                          onChange={(e) => setBadgeHowToEn(e.target.value)}
                          placeholder={t.badgeHowToEnPlaceholder}
                          className="min-h-[40px] pixel-input bg-white px-3 text-xs"
                        />
                        <input
                          type="text"
                          maxLength={180}
                          value={badgeHowToMs}
                          onChange={(e) => setBadgeHowToMs(e.target.value)}
                          placeholder={t.badgeHowToMsPlaceholder}
                          className="min-h-[40px] pixel-input bg-white px-3 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                        <div className="lg:col-span-6">
                          <span className="block text-[11px] font-bold text-slate-700 mb-1.5">
                            {t.badgeIconLabel}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {BADGE_ICON_OPTIONS.map((iconKey) => {
                              const activeColor =
                                BADGE_COLOR_PRESETS.find((c) => c.id === badgeColorId) ??
                                BADGE_COLOR_PRESETS[0];
                              return (
                                <button
                                  key={iconKey}
                                  type="button"
                                  onClick={() => {
                                    playSound('tap', soundEnabled);
                                    setBadgeIconType(iconKey);
                                  }}
                                  className={`w-9 h-9 rounded-[4px] border-2 flex items-center justify-center ${
                                    badgeIconType === iconKey
                                      ? `${activeColor.bgClass} border-slate-900 shadow-[2px_2px_0px_0px_#1E293B]`
                                      : 'bg-white border-slate-300'
                                  }`}
                                  title={iconKey}
                                  aria-label={iconKey}
                                >
                                  <PixelBadgeSvg
                                    type={iconKey}
                                    accent={activeColor.accentHex}
                                    className="w-5 h-5"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="lg:col-span-3">
                          <span className="block text-[11px] font-bold text-slate-700 mb-1.5">
                            {t.badgeColorLabel}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {BADGE_COLOR_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => {
                                  playSound('tap', soundEnabled);
                                  setBadgeColorId(preset.id);
                                }}
                                className={`w-7 h-7 rounded-[4px] border-2 ${preset.bgClass} ${
                                  badgeColorId === preset.id
                                    ? 'border-slate-900 ring-2 ring-blue-600'
                                    : 'border-slate-400'
                                }`}
                                title={preset.label}
                                aria-label={preset.label}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="lg:col-span-3">
                          <button
                            type="submit"
                            className="w-full min-h-[40px] pixel-btn inline-flex items-center justify-center gap-1.5 bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-500"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{editingBadgeId ? t.updateBadgeBtn : t.saveBadgeBtn}</span>
                          </button>
                        </div>
                      </div>
                    </form>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-emerald-200">
                      {hub.badgeDefinitions.map((badge) => (
                        <div
                          key={badge.id}
                          className="pixel-box-sm bg-white p-2.5 flex items-start justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-[4px] border-2 border-slate-900 ${badge.bgClass} flex items-center justify-center shrink-0`}
                            >
                              <PixelBadgeSvg
                                type={badge.iconType}
                                accent={badge.accentHex}
                                className="w-6 h-6"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 truncate">
                                {lang === 'ms' ? badge.nameMs : badge.nameEn}
                              </p>
                              <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug mt-0.5">
                                {lang === 'ms' ? badge.howToEarnMs : badge.howToEarnEn}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditBadge(badge)}
                              className="p-1 text-slate-600 hover:text-blue-700"
                              aria-label={`Edit ${badge.nameEn}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBadge(badge.id)}
                              className="p-1 text-slate-500 hover:text-rose-700"
                              aria-label={`Delete ${badge.nameEn}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
              {hub.pupils.map((pupil, idx) => {
                const tint = PUPIL_CARD_TINTS[idx % PUPIL_CARD_TINTS.length];
                const isBursting = pointBurst?.pupilId === pupil.id;
                const lvl = getPupilLevel(pupil.points, lang);
                return (
                  <motion.div
                    key={pupil.id}
                    whileHover={{ y: -2 }}
                    className={`relative pixel-box-sm p-3.5 flex flex-col items-center text-center ${tint}`}
                  >
                    <AnimatePresence>
                      {isBursting && pointBurst && (
                        <motion.div
                          key={pointBurst.key}
                          initial={{ opacity: 0, y: 8, scale: 0.7 }}
                          animate={{ opacity: 1, y: -16, scale: 1.15 }}
                          exit={{ opacity: 0, y: -28, scale: 0.9 }}
                          transition={{ duration: 0.45 }}
                          className={`pointer-events-none absolute top-2 right-2 z-10 pixel-box-sm px-2 py-0.5 text-xs font-extrabold ${
                            pointBurst.delta >= 0
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600 text-white'
                          }`}
                        >
                          {pointBurst.delta >= 0
                            ? `+${pointBurst.delta} ⭐`
                            : `${pointBurst.delta}`}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      onClick={() => openRewardModal(pupil)}
                      className="w-full flex flex-col items-center text-center group"
                    >
                      <div className="relative">
                        <PupilAvatar avatarKey={pupil.avatarKey} photoUrl={pupil.photoUrl} size="lg" />
                        <motion.span
                          key={pupil.points}
                          initial={{ scale: 1.2 }}
                          animate={{ scale: 1 }}
                          className="absolute -top-1.5 -right-2 min-w-[28px] h-7 px-1.5 pixel-box-sm bg-amber-300 text-slate-950 font-pixel text-[11px] flex items-center justify-center tabular-nums"
                        >
                          {pupil.points}
                        </motion.span>
                      </div>
                      <p className="mt-2.5 text-sm font-bold text-slate-900 group-hover:text-blue-700 truncate w-full">
                        {pupil.nickname}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate w-full">{pupil.name}</p>
                      <span
                        className={`mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border border-slate-900 text-[10px] font-extrabold ${lvl.badgeColorClass}`}
                      >
                        {t.levelShort} {lvl.level} · {lvl.title}
                      </span>
                    </button>

                    <div className="mt-3 w-full grid grid-cols-3 gap-1.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleQuickPoints(pupil, 1)}
                        className="min-h-[34px] border-2 border-slate-900 rounded bg-emerald-200 text-emerald-950 text-xs font-extrabold hover:bg-emerald-300 tabular-nums"
                        title="Quick +1"
                      >
                        +1
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => openRewardModal(pupil)}
                        className="min-h-[34px] border-2 border-slate-900 rounded bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-500"
                      >
                        {t.pointsBtnLabel}
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleQuickPoints(pupil, -1)}
                        className="min-h-[34px] border-2 border-slate-900 rounded bg-rose-200 text-rose-950 text-xs font-extrabold hover:bg-rose-300 tabular-nums"
                        title="Quick -1"
                      >
                        -1
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Manage Roster + Add New Pupil */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <section className="lg:col-span-7 pixel-box bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-pixel text-base text-slate-900">{t.manageRosterTitle}</h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900">
                  <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span>{t.parentSecretCodeHint}</span>
                </span>
              </div>
              <div className="mt-3 divide-y-2 divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
                {hub.pupils.map((pupil) => (
                  <div
                    key={pupil.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <PupilAvatar avatarKey={pupil.avatarKey} photoUrl={pupil.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {pupil.nickname}
                        </p>
                        <p className="text-xs text-slate-600 truncate">{pupil.name}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {pupil.secretCode && (
                        <div className="inline-flex items-center gap-1 border border-amber-700 bg-amber-50 rounded-[4px] px-2 py-1">
                          <KeyRound className="w-3 h-3 text-amber-800 shrink-0" />
                          <span className="font-mono text-xs font-extrabold text-slate-950 tracking-wider">
                            {pupil.secretCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyPupilSecret(pupil)}
                            title={t.copySecretCode}
                            aria-label={`${t.copySecretCode} ${pupil.nickname}`}
                            className="text-[11px] font-bold text-blue-700 hover:text-blue-900 inline-flex items-center gap-0.5 pl-1"
                          >
                            {copiedSecretPupilId === pupil.id ? (
                              <Check className="w-3 h-3 text-emerald-700" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRegeneratePupilSecret(pupil)}
                            title="Regenerate Secret Code"
                            aria-label={`Regenerate code for ${pupil.nickname}`}
                            className="text-slate-500 hover:text-slate-900 pl-0.5"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      <span className="text-xs font-bold text-amber-800 tabular-nums mx-1">
                        {pupil.points} {t.ptsLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setEditingPupil({ ...pupil });
                        }}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center border-2 border-slate-800 rounded bg-white text-slate-700 hover:bg-slate-50"
                        aria-label={`Edit ${pupil.nickname}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePupil(pupil.id)}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center border-2 border-slate-800 rounded bg-white text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                        aria-label={`Delete ${pupil.nickname}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {editingPupil && (
                <form
                  onSubmit={handleSavePupilEdit}
                  className="mt-5 pt-5 border-t-2 border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      {editingPupil.nickname}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingPupil(null)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={editingPupil.name}
                      onChange={(e) =>
                        setEditingPupil({ ...editingPupil, name: e.target.value })
                      }
                      className="min-h-[40px] pixel-input bg-white px-3 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={editingPupil.nickname}
                      onChange={(e) =>
                        setEditingPupil({ ...editingPupil, nickname: e.target.value })
                      }
                      className="min-h-[40px] pixel-input bg-white px-3 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={editingPupil.points}
                      onChange={(e) =>
                        setEditingPupil({
                          ...editingPupil,
                          points: Number(e.target.value) || 0,
                        })
                      }
                      className="min-h-[40px] pixel-input bg-white px-3 text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_OPTIONS.map((av) => (
                      <button
                        key={av.key}
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setEditingPupil({ ...editingPupil, avatarKey: av.key });
                        }}
                        className={`p-1 rounded border-2 ${
                          editingPupil.avatarKey === av.key
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        <PupilAvatar avatarKey={av.key} size="sm" />
                      </button>
                    ))}
                  </div>

                  {/* Edit Pupil Profile Photo */}
                  <div className="pixel-box-sm bg-slate-50 p-3 space-y-2">
                    <span className="block text-xs font-bold text-slate-700">
                      {t.optionalPhotoLabel}
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <PupilAvatar
                        avatarKey={editingPupil.avatarKey}
                        photoUrl={editingPupil.photoUrl}
                        size="sm"
                      />
                      <label className="min-h-[36px] pixel-btn inline-flex items-center gap-1.5 bg-sky-100 px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-sky-200 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingPupilPhoto
                            ? t.uploadingPhoto
                            : editingPupil.photoUrl
                            ? t.changePhotoBtn
                            : t.addPhotoBtn}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            handleUploadFile(
                              file,
                              (url) =>
                                setEditingPupil((prev) =>
                                  prev ? { ...prev, photoUrl: url } : prev
                                ),
                              setUploadingPupilPhoto
                            );
                          }}
                        />
                      </label>
                      {editingPupil.photoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('tap', soundEnabled);
                            setEditingPupil({ ...editingPupil, photoUrl: undefined });
                          }}
                          className="min-h-[36px] pixel-btn inline-flex items-center gap-1 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.removePhotoBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Edit Pupil Badges */}
                  <div className="pixel-box-sm bg-slate-50 p-3 space-y-2">
                    <span className="block text-xs font-bold text-slate-700">
                      {t.pupilBadgesEditLabel}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {hub.badgeDefinitions.map((badge) => {
                        const hasBadge = editingPupil.badges.some(
                          (b) =>
                            b.toLowerCase() === badge.id.toLowerCase() ||
                            b.toLowerCase() === badge.nameEn.toLowerCase()
                        );
                        return (
                          <button
                            key={badge.id}
                            type="button"
                            onClick={() => {
                              playSound('tap', soundEnabled);
                              const nextBadges = hasBadge
                                ? editingPupil.badges.filter(
                                    (b) =>
                                      b.toLowerCase() !== badge.id.toLowerCase() &&
                                      b.toLowerCase() !== badge.nameEn.toLowerCase()
                                  )
                                : [...editingPupil.badges, badge.id];
                              setEditingPupil({ ...editingPupil, badges: nextBadges });
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border-2 text-xs font-bold transition-colors ${
                              hasBadge
                                ? `${badge.bgClass} border-slate-900 text-slate-950`
                                : 'bg-white border-slate-300 text-slate-600 hover:border-slate-700'
                            }`}
                          >
                            <PixelBadgeSvg
                              type={badge.iconType}
                              accent={badge.accentHex}
                              className="w-4 h-4"
                            />
                            <span>{lang === 'ms' ? badge.nameMs : badge.nameEn}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className={`min-h-[40px] px-4 text-xs font-bold ${theme.primaryBtn}`}
                  >
                    {t.saveChangesBtn}
                  </button>
                </form>
              )}
            </section>

            <section className={`lg:col-span-5 p-6 ${theme.cardTint1}`}>
              <h2 className="font-pixel text-base text-slate-900">{t.addNewPupilTitle}</h2>
              <form onSubmit={handleAddPupil} className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={newPupilName}
                  onChange={(e) => setNewPupilName(e.target.value)}
                  placeholder={t.fullNamePlaceholder}
                  className="w-full min-h-[42px] pixel-input bg-white px-3.5 text-sm"
                />
                <input
                  type="text"
                  maxLength={30}
                  value={newPupilNick}
                  onChange={(e) => setNewPupilNick(e.target.value)}
                  placeholder={t.nicknamePlaceholder}
                  className="w-full min-h-[42px] pixel-input bg-white px-3.5 text-sm"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-700 mb-2">
                    {t.pickAnimalAvatar}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_OPTIONS.map((av) => (
                      <button
                        key={av.key}
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setNewPupilAvatar(av.key);
                        }}
                        className={`p-1 rounded border-2 transition-colors ${
                          newPupilAvatar === av.key
                            ? 'border-blue-600 bg-white shadow-[2px_2px_0px_0px_#1E293B]'
                            : 'border-slate-300 bg-white/80'
                        }`}
                        title={av.label}
                      >
                        <PupilAvatar avatarKey={av.key} size="sm" />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-700 mb-2">
                    {t.optionalPhotoLabel}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <PupilAvatar
                      avatarKey={newPupilAvatar}
                      photoUrl={newPupilPhotoUrl || undefined}
                      size="sm"
                    />
                    <label className="min-h-[36px] pixel-btn inline-flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-slate-50 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingPupilPhoto
                          ? t.uploadingPhoto
                          : newPupilPhotoUrl
                          ? t.changePhotoBtn
                          : t.addPhotoBtn}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          handleUploadFile(
                            file,
                            (url) => setNewPupilPhotoUrl(url),
                            setUploadingPupilPhoto
                          );
                        }}
                      />
                    </label>
                    {newPupilPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setNewPupilPhotoUrl('');
                        }}
                        className="min-h-[36px] pixel-btn inline-flex items-center gap-1 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.removePhotoBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="submit"
                  className={`w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-bold ${theme.primaryBtn}`}
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.addPupilBtn}</span>
                </button>
              </form>
            </section>
          </div>
        </div>
      )}

      {/* SECTION 2: MATERIALS (1.1 - 1.5) */}
      {section === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className={`lg:col-span-5 p-6 ${theme.cardTint1}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-base text-slate-900">
                {editingTaskId ? (lang === 'ms' ? 'Sunting Bahan' : 'Edit Material') : t.tabTasksDb}
              </h2>
              {editingTaskId && (
                <button
                  type="button"
                  onClick={resetTaskForm}
                  className="text-xs font-bold text-slate-600 hover:text-slate-950"
                >
                  {t.cancelBtn}
                </button>
              )}
            </div>

            <form onSubmit={handleSaveTask} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                maxLength={120}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder={
                  lang === 'ms'
                    ? 'cth. Matematik: Tambah & Tolak (1–20)'
                    : 'e.g. Matematik: Addition & Subtraction (1–20)'
                }
                className="w-full min-h-[42px] pixel-input bg-white px-3.5 text-sm"
              />

              {/* Subject selector + Add custom subject */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <select
                    value={taskSubject}
                    onChange={(e) => setTaskSubject(e.target.value)}
                    aria-label="Subject"
                    className="flex-1 min-h-[40px] pixel-input bg-white px-2.5 text-xs sm:text-sm font-semibold"
                  >
                    {allSubjects.map((s) => (
                      <option key={s} value={s}>
                        {t.subjects[s] ?? s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap', soundEnabled);
                      setAddingSubjectOpen((v) => !v);
                    }}
                    className="min-h-[40px] pixel-box-sm bg-white px-2.5 text-xs font-bold text-blue-700 hover:bg-sky-50 whitespace-nowrap shrink-0"
                  >
                    {t.addSubjectBtn}
                  </button>
                </div>

                {addingSubjectOpen && (
                  <div className="flex items-center gap-2 pixel-box-sm bg-white p-2">
                    <input
                      type="text"
                      maxLength={70}
                      value={newSubjectInput}
                      onChange={(e) => setNewSubjectInput(e.target.value)}
                      placeholder={t.newSubjectPlaceholder}
                      className="flex-1 min-h-[36px] pixel-input bg-slate-50 px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleCreateCustomOption('subject')}
                      className="min-h-[36px] px-3 bg-blue-600 text-white border-2 border-slate-900 rounded text-xs font-bold hover:bg-blue-500 whitespace-nowrap"
                    >
                      {t.saveBtn}
                    </button>
                  </div>
                )}
              </div>

              {/* Material Type selector + Add custom type */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <select
                    value={taskKind}
                    onChange={(e) => setTaskKind(e.target.value)}
                    aria-label="Material Type"
                    className="flex-1 min-h-[40px] pixel-input bg-white px-2.5 text-xs sm:text-sm font-semibold"
                  >
                    {allMaterialTypes.map((k) => (
                      <option key={k} value={k}>
                        {t.taskKinds[k] ?? k}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap', soundEnabled);
                      setAddingTypeOpen((v) => !v);
                    }}
                    className="min-h-[40px] pixel-box-sm bg-white px-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50 whitespace-nowrap shrink-0"
                  >
                    {t.addTypeBtn}
                  </button>
                </div>

                {addingTypeOpen && (
                  <div className="flex items-center gap-2 pixel-box-sm bg-white p-2">
                    <input
                      type="text"
                      maxLength={40}
                      value={newTypeInput}
                      onChange={(e) => setNewTypeInput(e.target.value)}
                      placeholder={t.newTypePlaceholder}
                      className="flex-1 min-h-[36px] pixel-input bg-slate-50 px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleCreateCustomOption('materialType')}
                      className="min-h-[36px] px-3 bg-indigo-600 text-white border-2 border-slate-900 rounded text-xs font-bold hover:bg-indigo-500 whitespace-nowrap"
                    >
                      {t.saveBtn}
                    </button>
                  </div>
                )}
              </div>

              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="w-full min-h-[40px] pixel-input bg-white px-3 text-sm font-mono"
              />

              <textarea
                rows={3}
                required
                maxLength={1000}
                value={taskInstructions}
                onChange={(e) => setTaskInstructions(e.target.value)}
                placeholder={
                  lang === 'ms'
                    ? 'Arahan jelas untuk murid & ibu bapa...'
                    : 'Clear instructions for pupils & parents...'
                }
                className="w-full pixel-input bg-white p-3 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="url"
                  value={taskResourceUrl}
                  onChange={(e) => setTaskResourceUrl(e.target.value)}
                  placeholder={t.linkOptionalPlaceholder}
                  className="min-h-[40px] pixel-input bg-white px-3 text-xs"
                />
                <input
                  type="text"
                  value={taskResourceLabel}
                  onChange={(e) => setTaskResourceLabel(e.target.value)}
                  placeholder={t.linkLabelPlaceholder}
                  className="min-h-[40px] pixel-input bg-white px-3 text-xs"
                />
              </div>

              <div className="pixel-box-sm bg-white p-3.5 space-y-2">
                <label className="min-h-[38px] pixel-btn inline-flex items-center gap-2 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingTaskFile ? 'Uploading...' : t.uploadFileBtn}</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      handleUploadFile(
                        file,
                        (url, name) => {
                          setTaskAttachmentUrl(url);
                          setTaskAttachmentName(name);
                        },
                        setUploadingTaskFile
                      );
                    }}
                  />
                </label>
                {taskAttachmentName && (
                  <p className="text-xs text-emerald-700 font-semibold truncate">
                    Attached: {taskAttachmentName}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className={`w-full min-h-[44px] px-4 py-2 text-sm font-bold ${theme.primaryBtn}`}
              >
                {editingTaskId ? t.saveChangesBtn : t.saveBtn}
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 pixel-box bg-white p-4 sm:p-5">
            <h2 className="font-pixel text-base text-slate-900">{t.homeworkModulesMaterials}</h2>
            <div className="mt-3 divide-y-2 divide-slate-100">
              {hub.tasks.map((taskItem) => {
                const donePupils = hub.submissions.filter((s) => s.taskId === taskItem.id);
                const detailedSubs = donePupils.filter(
                  (s) => s.marks || s.note || s.attachmentUrl || s.link
                );
                return (
                  <div key={taskItem.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-600 font-semibold tabular-nums">
                          {t.subjects[taskItem.subject] ?? taskItem.subject} ·{' '}
                          {t.taskKinds[taskItem.type] ?? taskItem.type} · {t.dueLabel}{' '}
                          {formatDateShort(taskItem.dueDate, lang)} ·{' '}
                          <strong className="text-emerald-700">
                            {donePupils.length}/{hub.pupils.length}
                          </strong>
                        </p>
                        <h3 className="mt-1 text-sm sm:text-base font-bold text-slate-900">
                          {taskItem.title}
                        </h3>
                        <p className="mt-0.5 text-xs sm:text-sm text-slate-700 leading-snug">
                          {taskItem.instructions}
                        </p>

                        {detailedSubs.length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            {detailedSubs.map((sub) => {
                              const pName =
                                hub.pupils.find((p) => p.id === sub.pupilId)?.nickname ?? sub.pupilId;
                              return (
                                <div
                                  key={sub.id}
                                  className="rounded-[4px] border border-emerald-300 bg-emerald-50/70 px-2.5 py-1.5 text-xs flex flex-wrap items-center gap-x-3 gap-y-1"
                                >
                                  <span className="font-bold text-slate-900">{pName}</span>
                                  {sub.marks && (
                                    <span className="font-bold text-amber-900">
                                      {t.marksLabel} {sub.marks}
                                    </span>
                                  )}
                                  {sub.note && (
                                    <span className="text-emerald-900">“{sub.note}”</span>
                                  )}
                                  {sub.attachmentUrl && (
                                    <a
                                      href={sub.attachmentUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      download={sub.attachmentName || true}
                                      className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                                    >
                                      <FileDown className="w-3 h-3" />
                                      <span>{sub.attachmentName || t.downloadFile}</span>
                                    </a>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditTask(taskItem)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center border-2 border-slate-800 rounded bg-white text-slate-700 hover:bg-slate-50"
                          aria-label={`Edit ${taskItem.title}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(taskItem.id)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center border-2 border-slate-800 rounded bg-white text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                          aria-label={`Delete ${taskItem.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: ANNOUNCEMENT & NOTICES (ONLY Upload File or YouTube + Emoji Reactions) */}
      {section === 'feed' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section
              ref={feedFormRef}
              className={`lg:col-span-7 p-6 ${theme.cardTint1}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-base text-slate-900">
                  {editingPostId
                    ? lang === 'ms'
                      ? 'Sunting Pengumuman'
                      : 'Edit Announcement'
                    : t.classPhotosVideos}
                </h2>
                {editingPostId && (
                  <button
                    type="button"
                    onClick={resetPostForm}
                    className="text-xs font-bold text-slate-600 hover:text-slate-950"
                  >
                    {t.cancelBtn}
                  </button>
                )}
              </div>

              <form onSubmit={handlePublishFeedPost} className="mt-4 space-y-3.5">
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={lang === 'ms' ? 'Tajuk Pengumuman' : 'Announcement Title'}
                  className="w-full min-h-[42px] pixel-input bg-white px-3.5 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  maxLength={1000}
                  value={postCaption}
                  onChange={(e) => setPostCaption(e.target.value)}
                  placeholder={lang === 'ms' ? 'Butiran pengumuman...' : 'Announcement details...'}
                  className="w-full pixel-input bg-white p-3 text-sm"
                />

                {/* ONLY 2 options: Upload File and YouTube */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap', soundEnabled);
                      setPostSourceTab('file');
                    }}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-bold whitespace-nowrap ${
                      postSourceTab === 'file'
                        ? theme.activeTab
                        : 'pixel-box-sm bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <FileUp className="w-4 h-4" />
                    <span>{t.uploadFileTab}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap', soundEnabled);
                      setPostSourceTab('youtube');
                    }}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-bold whitespace-nowrap ${
                      postSourceTab === 'youtube'
                        ? theme.activeTab
                        : 'pixel-box-sm bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <Youtube className="w-4 h-4" />
                    <span>{t.youtubeTab}</span>
                  </button>
                </div>

                {postSourceTab === 'file' ? (
                  <div className="space-y-2.5 pixel-box-sm bg-white p-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="min-h-[38px] pixel-btn inline-flex items-center gap-2 bg-sky-50 px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-sky-100 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingFeedMedia ? 'Uploading...' : t.uploadFileBtn}</span>
                        <input
                          type="file"
                          accept="*/*"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            handleUploadFile(
                              file,
                              (url, filename) => {
                                setPostMediaUrl(url);
                                setPostMediaName(filename);
                              },
                              setUploadingFeedMedia
                            );
                          }}
                        />
                      </label>
                      {postMediaName && (
                        <span className="text-xs font-semibold text-emerald-700 truncate max-w-[220px]">
                          {postMediaName}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={postMediaUrl}
                      onChange={(e) => setPostMediaUrl(e.target.value)}
                      placeholder={
                        lang === 'ms'
                          ? 'Atau tampal pautan fail/gambar (pilihan)...'
                          : 'Or paste image/file URL (optional)...'
                      }
                      className="w-full min-h-[38px] pixel-input bg-slate-50 px-3 text-xs"
                    />
                  </div>
                ) : (
                  <div className="space-y-2 pixel-box-sm bg-white p-3.5">
                    <input
                      type="url"
                      value={postMediaUrl}
                      onChange={(e) => setPostMediaUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                      className="w-full min-h-[40px] pixel-input bg-slate-50 px-3 text-xs"
                    />
                  </div>
                )}

                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postPinned}
                    onChange={(e) => setPostPinned(e.target.checked)}
                    className="rounded border-slate-500"
                  />
                  <span>{t.pinned}</span>
                </label>

                <button
                  type="submit"
                  className={`w-full min-h-[44px] px-4 py-2 text-sm font-bold ${theme.primaryBtn}`}
                >
                  {editingPostId ? t.saveChangesBtn : t.postBtn}
                </button>
              </form>
            </section>

            <section className={`lg:col-span-5 p-6 ${theme.cardTint2}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-amber-800" />
                  <h2 className="font-pixel text-base text-slate-900">{t.classAnnouncements}</h2>
                </div>
                {editingAnnId && (
                  <button
                    type="button"
                    onClick={resetAnnouncementForm}
                    className="text-xs font-bold text-slate-600 hover:text-slate-950"
                  >
                    {t.cancelBtn}
                  </button>
                )}
              </div>

              <form onSubmit={handlePublishAnnouncement} className="mt-4 space-y-2.5">
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Title"
                  className="w-full min-h-[40px] pixel-input bg-white px-3 text-sm"
                />
                <input
                  type="text"
                  maxLength={40}
                  value={annDateLabel}
                  onChange={(e) => setAnnDateLabel(e.target.value)}
                  placeholder="Date Label (e.g. Fri, 21 Feb 2027)"
                  className="w-full min-h-[40px] pixel-input bg-white px-3 text-xs"
                />
                <textarea
                  rows={2}
                  required
                  maxLength={500}
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Notice details..."
                  className="w-full pixel-input bg-white p-3 text-sm"
                />
                <button
                  type="submit"
                  className="w-full min-h-[40px] pixel-btn bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
                >
                  {editingAnnId ? t.saveChangesBtn : t.postBtn}
                </button>
              </form>

              <ul className="mt-5 pt-4 border-t-2 border-slate-900/15 space-y-3.5">
                {hub.announcements.map((ann) => (
                  <li key={ann.id} className="pixel-box-sm bg-white p-3 space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 font-semibold">{ann.dateLabel}</p>
                        <p className="font-bold text-slate-900">{ann.title}</p>
                        <p className="text-xs text-slate-700 mt-0.5">{ann.message}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditAnnouncement(ann)}
                          className="p-1.5 text-slate-600 hover:text-blue-700"
                          aria-label={`Edit ${ann.title}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-700"
                          aria-label={`Delete ${ann.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <EmojiReactions
                      targetType="notice"
                      targetId={ann.id}
                      reactions={ann.reactions}
                      lang={lang}
                      soundEnabled={soundEnabled}
                      onReact={onReact}
                      compact
                    />
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <ClassFeed
            posts={hub.feedPosts}
            lang={lang}
            soundEnabled={soundEnabled}
            identity={identity}
            defaultRole="Teacher"
            canModerate
            onAddComment={onAddComment}
            onReact={onReact}
            onEditPost={startEditPost}
            onDeletePost={handleDeleteFeedPost}
            onDeleteComment={handleDeleteFeedComment}
          />
        </div>
      )}

      {/* SECTION 4: PRIVATE PARENT INBOX (Confidential + Secret Tracking Codes) */}
      {section === 'inbox' && (
        <section className="pixel-box bg-white p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 pixel-box-sm bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-pixel text-base text-slate-900">{t.tabParentInbox}</h2>
                <p className="text-xs text-slate-600">
                  {lang === 'ms'
                    ? 'Sulit: hanya guru dengan PIN boleh membaca mesej ini.'
                    : 'Confidential: only PIN-unlocked teachers can read these parent messages.'}
                </p>
              </div>
            </div>
          </div>

          {hub.parentFeedback.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No private messages yet.</p>
          ) : (
            <div className="space-y-5">
              {hub.parentFeedback.map((item) => (
                <div
                  key={item.id}
                  className={`pixel-box-sm p-4 space-y-3 ${
                    item.urgency === 'Urgent' ? 'bg-rose-50/70' : 'bg-slate-50/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-700" />
                      <strong className="text-slate-900">{item.category}</strong>
                      {item.urgency === 'Urgent' && (
                        <span className="font-bold text-rose-700">
                          · {t.urgencyUrgent}
                        </span>
                      )}
                      <span>
                        · {item.isAnonymous ? t.anonymousParent : item.senderName}
                      </span>
                      {item.pupilName && <span>· {item.pupilName}</span>}
                      {item.trackingCode && (
                        <span className="font-mono font-bold text-slate-800">
                          · #{item.trackingCode}
                        </span>
                      )}
                      <span className="tabular-nums">
                        · {formatRelativeTime(item.createdAt, lang)}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-extrabold ${
                        item.status === 'New'
                          ? 'text-rose-700'
                          : item.status === 'Replied'
                          ? 'text-emerald-700'
                          : 'text-blue-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <p className="text-sm text-slate-900 leading-relaxed">{item.message}</p>

                  {item.teacherReply && (
                    <div className="pixel-box-sm bg-sky-50 px-4 py-2.5 text-sm text-slate-900">
                      <span className="font-bold text-blue-800">{t.teacherReplyPrefix} </span>
                      {item.teacherReply}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={500}
                      value={replyDrafts[item.id] ?? item.teacherReply ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder={
                        lang === 'ms'
                          ? 'Tulis jawapan sulit kepada ibu bapa...'
                          : 'Write a private reply for the parent...'
                      }
                      className="flex-1 min-w-[220px] min-h-[40px] pixel-input bg-white px-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateFeedback(
                          item.id,
                          'Replied',
                          (replyDrafts[item.id] ?? '').trim()
                        )
                      }
                      className={`min-h-[40px] px-4 text-xs font-bold ${theme.primaryBtn}`}
                    >
                      {t.postBtn}
                    </button>
                    {item.status === 'New' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateFeedback(item.id, 'Reviewed')}
                        className="min-h-[40px] pixel-btn bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                      >
                        Reviewed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION 5: LAYOUT & SETTINGS */}
      {section === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Layout & Pixel Theme Editor */}
          <section className="lg:col-span-7 pixel-box bg-white p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 pixel-box-sm bg-indigo-100 text-indigo-800 flex items-center justify-center">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{t.layoutEditorTitle}</h2>
                  <p className="text-xs text-slate-600">{t.layoutEditorSubtitle}</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveLayoutAndInfo} className="space-y-6">
              {/* Theme Palette Swatches */}
              <div>
                <span className="block text-xs font-bold text-slate-800 mb-2">
                  {t.colorThemeLabel}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {THEME_KEYS.map((key) => {
                    const preset = THEME_PRESETS[key];
                    const active = layoutDraft.themePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setLayoutDraft({ ...layoutDraft, themePreset: key });
                        }}
                        className={`p-3 text-left transition-all ${
                          active
                            ? 'pixel-box-sm bg-sky-100 ring-2 ring-blue-600'
                            : 'pixel-box-sm bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-2">
                          {preset.swatchColors.map((hex) => (
                            <span
                              key={hex}
                              className="w-4 h-4 border-2 border-slate-900"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <p className="text-xs font-bold text-slate-900">
                          {lang === 'ms' ? preset.labelMs : preset.labelEn}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default Sound Toggle + Pupil Grid Density */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold text-slate-800 mb-2">
                    {t.soundEffectsLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSound = !layoutDraft.soundEnabled;
                      setLayoutDraft({ ...layoutDraft, soundEnabled: nextSound });
                      if (nextSound) playSound('positive', true);
                    }}
                    className={`w-full min-h-[42px] pixel-btn inline-flex items-center justify-center gap-2 px-3.5 text-xs font-bold ${
                      layoutDraft.soundEnabled
                        ? 'bg-emerald-100 text-emerald-950'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {layoutDraft.soundEnabled ? (
                      <>
                        <Volume2 className="w-4 h-4" />
                        <span>{t.soundOn}</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-4 h-4" />
                        <span>{t.soundOff}</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-800 mb-2">
                    {t.pupilGridDensityLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {([2, 3, 4] as const).map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setLayoutDraft({ ...layoutDraft, pupilGridCols: cols });
                        }}
                        className={`min-h-[42px] px-2 text-xs font-bold ${
                          layoutDraft.pupilGridCols === cols
                            ? 'pixel-box-sm bg-blue-100 text-blue-950'
                            : 'pixel-box-sm bg-white text-slate-700'
                        }`}
                      >
                        {cols} {t.columnsLayoutLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dashboard & Summary Column Counts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold text-slate-800 mb-2">
                    {t.columnsLayoutLabel} ({t.navDashboard})
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {([1, 2] as const).map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setLayoutDraft({ ...layoutDraft, dashboardColumns: cols });
                        }}
                        className={`min-h-[40px] px-2 text-xs font-bold ${
                          layoutDraft.dashboardColumns === cols
                            ? 'pixel-box-sm bg-blue-100 text-blue-950'
                            : 'pixel-box-sm bg-white text-slate-700'
                        }`}
                      >
                        {cols} {t.columnsLayoutLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-800 mb-2">
                    {t.summaryColsLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {([2, 3, 4] as const).map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setLayoutDraft({ ...layoutDraft, summaryGridCols: cols });
                        }}
                        className={`min-h-[40px] px-2 text-xs font-bold ${
                          layoutDraft.summaryGridCols === cols
                            ? 'pixel-box-sm bg-blue-100 text-blue-950'
                            : 'pixel-box-sm bg-white text-slate-700'
                        }`}
                      >
                        {cols}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Show / Hide Sections */}
              <div>
                <span className="block text-xs font-bold text-slate-800 mb-2">
                  {t.visibleSectionsLabel}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { key: 'showHeroBanner' as const, label: t.secHero },
                    { key: 'showSummaryCards' as const, label: t.secSummary },
                    { key: 'showSpotlight' as const, label: t.secSpotlight },
                    { key: 'showNotices' as const, label: t.secNotices },
                    { key: 'showAnnouncementFeed' as const, label: t.secAnnouncementFeed },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="pixel-box-sm flex items-center gap-2.5 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={layoutDraft[item.key]}
                        onChange={(e) => {
                          playSound('tap', soundEnabled);
                          setLayoutDraft({ ...layoutDraft, [item.key]: e.target.checked });
                        }}
                        className="rounded border-slate-500"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Dashboard Order */}
              <div>
                <span className="block text-xs font-bold text-slate-800 mb-2">
                  {t.dashboardOrderLabel}
                </span>
                <div className="space-y-2">
                  {layoutDraft.dashboardOrder.map((secKey, idx) => {
                    const label =
                      secKey === 'spotlight'
                        ? t.secSpotlight
                        : secKey === 'notices'
                        ? t.secNotices
                        : t.secAnnouncementFeed;
                    return (
                      <div
                        key={secKey}
                        className="pixel-box-sm flex items-center justify-between bg-slate-50 px-3.5 py-2"
                      >
                        <span className="text-xs font-bold text-slate-900">
                          {idx + 1}. {label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveDashboardOrder(idx, -1)}
                            className="p-1.5 border-2 border-slate-800 rounded bg-white text-slate-800 disabled:opacity-35 hover:bg-slate-100"
                            aria-label={`${t.moveUp} ${label}`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === layoutDraft.dashboardOrder.length - 1}
                            onClick={() => moveDashboardOrder(idx, 1)}
                            className="p-1.5 border-2 border-slate-800 rounded bg-white text-slate-800 disabled:opacity-35 hover:bg-slate-100"
                            aria-label={`${t.moveDown} ${label}`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Custom Welcome Headline & Class Identity */}
              <div className="pt-4 border-t-2 border-slate-100 space-y-3">
                <span className="block text-xs font-bold text-slate-800">
                  {t.classIdentityHeading}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={classNameInput}
                    onChange={(e) => setClassNameInput(e.target.value)}
                    placeholder="Class Name"
                    className="min-h-[40px] pixel-input bg-white px-3 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={schoolNameInput}
                    onChange={(e) => setSchoolNameInput(e.target.value)}
                    placeholder="School Name"
                    className="min-h-[40px] pixel-input bg-white px-3 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={yearInput}
                    onChange={(e) => setYearInput(e.target.value)}
                    placeholder="Year"
                    className="min-h-[40px] pixel-input bg-white px-3 text-xs font-mono"
                  />
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={teacherNameInput}
                    onChange={(e) => setTeacherNameInput(e.target.value)}
                    placeholder={t.teacherNameHeading}
                    className="min-h-[40px] pixel-input bg-white px-3 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {t.customHeroTitleLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={layoutDraft.heroTitleOverride ?? ''}
                    onChange={(e) =>
                      setLayoutDraft({
                        ...layoutDraft,
                        heroTitleOverride: e.target.value || undefined,
                      })
                    }
                    placeholder={t.heroTitle}
                    className="w-full min-h-[40px] pixel-input bg-white px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {t.customHeroSubtitleLabel}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={280}
                    value={layoutDraft.heroSubtitleOverride ?? ''}
                    onChange={(e) =>
                      setLayoutDraft({
                        ...layoutDraft,
                        heroSubtitleOverride: e.target.value || undefined,
                      })
                    }
                    placeholder={formatT(t.heroSubtitle, { teacher: teacherNameInput })}
                    className="w-full pixel-input bg-white p-3 text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className={`w-full min-h-[46px] px-5 py-2.5 text-sm font-bold ${theme.primaryBtn}`}
              >
                {t.saveLayoutBtn}
              </button>
            </form>
          </section>

          {/* Database Backup, PIN & Reset */}
          <div className="lg:col-span-5 space-y-6">
            <section className="pixel-box bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 pixel-box-sm bg-sky-100 text-blue-700 flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-pixel text-base text-slate-900">{t.dbStatusTitle}</h2>
                  <p className="text-xs text-slate-600">{hub.dbStats.engine}</p>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{t.dbStatusSubtitle}</p>

              <div className="grid grid-cols-3 gap-2.5 text-center pt-1">
                <div className="pixel-box-sm bg-sky-50 p-3">
                  <p className="font-pixel text-lg text-slate-900 tabular-nums">
                    {hub.dbStats.pupils}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-700">{t.totalPupils}</p>
                </div>
                <div className="pixel-box-sm bg-amber-50 p-3">
                  <p className="font-pixel text-lg text-slate-900 tabular-nums">
                    {hub.dbStats.behaviourLogs}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-700">
                    {lang === 'ms' ? 'Rekod Tingkah Laku' : 'Behaviour Logs'}
                  </p>
                </div>
                <div className="pixel-box-sm bg-emerald-50 p-3">
                  <p className="font-pixel text-lg text-slate-900 tabular-nums">
                    {hub.dbStats.tasks}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-700">{t.activeTasksModules}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportDatabase}
                className={`min-h-[42px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold ${theme.primaryBtn}`}
              >
                <Download className="w-4 h-4" />
                <span>{t.exportDatabaseBtn}</span>
              </button>
            </section>

            <section className="pixel-box bg-white p-6 space-y-5">
              <div>
                <h2 className="font-pixel text-base text-slate-900">{t.changePinHeading}</h2>
                <form onSubmit={handleChangePin} className="mt-3 flex gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4}"
                    maxLength={4}
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1234"
                    className="flex-1 min-h-[42px] pixel-input bg-white px-3.5 text-sm font-mono"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] pixel-btn bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    {t.updatePinBtn}
                  </button>
                </form>
              </div>

              <div className="pt-5 border-t-2 border-slate-100">
                <h2 className="font-pixel text-sm text-slate-900">{t.restoreSampleHeading}</h2>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="mt-3 min-h-[42px] pixel-btn inline-flex items-center gap-2 bg-slate-100 px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-200"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.restoreSampleBtn}</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* REWARD CHART! AWARD / DEDUCT MODAL */}
      <AnimatePresence>
        {rewardPupil && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-lg pixel-box bg-white p-6 my-auto"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <PupilAvatar avatarKey={rewardPupil.avatarKey} photoUrl={rewardPupil.photoUrl} size="lg" />
                  <div>
                    <h2 className="font-pixel text-base text-slate-900">
                      {formatT(t.giveDeductPointsFor, { name: rewardPupil.nickname })}
                    </h2>
                    <p className="text-xs text-slate-600">{rewardPupil.name}</p>
                    <p className="mt-1 text-xs font-bold text-amber-800 tabular-nums">
                      {t.currentPoints}: {rewardPupil.points} {t.ptsLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRewardPupil(null)}
                  className="min-h-[38px] min-w-[38px] pixel-box-sm bg-white flex items-center justify-center text-slate-600 hover:text-slate-950"
                  aria-label={t.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Positive vs Deduct Tabs */}
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setRewardTab('positive');
                    setSelectedSkill(positiveSkills[0] ?? null);
                  }}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 text-xs font-bold ${
                    rewardTab === 'positive'
                      ? 'pixel-box-sm bg-emerald-600 text-white'
                      : 'pixel-box-sm bg-white text-slate-800'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t.positiveTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setRewardTab('needs_work');
                    setSelectedSkill(needsWorkSkills[0] ?? null);
                  }}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 text-xs font-bold ${
                    rewardTab === 'needs_work'
                      ? 'pixel-box-sm bg-rose-600 text-white'
                      : 'pixel-box-sm bg-white text-slate-800'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>{t.needsWorkTab}</span>
                </button>
              </div>

              <form onSubmit={handleApplyReward} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(rewardTab === 'positive' ? positiveSkills : needsWorkSkills).map((skill) => {
                    const isSelected = selectedSkill?.id === skill.id;
                    const label = lang === 'ms' ? skill.labelMs : skill.labelEn;
                    return (
                      <motion.button
                        key={skill.id}
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setSelectedSkill(skill);
                          if (skill.badge) setRewardBadge(skill.badge);
                        }}
                        className={`p-3 text-center transition-all ${
                          isSelected
                            ? rewardTab === 'positive'
                              ? 'pixel-box-sm bg-emerald-100 ring-2 ring-emerald-600'
                              : 'pixel-box-sm bg-rose-100 ring-2 ring-rose-600'
                            : 'pixel-box-sm bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`block font-pixel text-base tabular-nums ${
                            skill.delta > 0
                              ? 'text-emerald-700'
                              : skill.delta < 0
                              ? 'text-rose-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {skill.delta > 0 ? `+${skill.delta}` : skill.delta}
                        </span>
                        <span className="mt-1 block text-xs font-bold text-slate-900 leading-tight">
                          {label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.customNoteLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={250}
                    value={rewardNote}
                    onChange={(e) => setRewardNote(e.target.value)}
                    placeholder={t.customNotePlaceholder}
                    className="w-full min-h-[42px] pixel-input bg-white px-3.5 text-sm"
                  />
                </div>

                {rewardTab === 'positive' && (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      {t.awardBadgeOptional}
                    </label>
                    <div className="relative">
                      <Award className="w-4 h-4 text-amber-600 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={35}
                        value={rewardBadge}
                        onChange={(e) => setRewardBadge(e.target.value)}
                        placeholder={t.awardBadgePlaceholder}
                        className="w-full min-h-[40px] pixel-input bg-white pl-9 pr-3 text-sm"
                      />
                    </div>
                    {hub.badgeDefinitions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {hub.badgeDefinitions.slice(0, 8).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              playSound('tap', soundEnabled);
                              setRewardBadge(b.id);
                            }}
                            className={`px-2 py-0.5 rounded-[4px] border text-[11px] font-bold transition-colors ${
                              rewardBadge.toLowerCase() === b.id.toLowerCase()
                                ? `${b.bgClass} border-slate-900 text-slate-950`
                                : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-slate-900'
                            }`}
                          >
                            {lang === 'ms' ? b.nameMs : b.nameEn}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={rewardBusy || !selectedSkill}
                  className={`w-full min-h-[46px] pixel-btn px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${
                    rewardTab === 'positive'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-rose-600 hover:bg-rose-500'
                  }`}
                >
                  {t.applyPointsBtn}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
