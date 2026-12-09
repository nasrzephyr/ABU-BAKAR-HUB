import { useEffect, useState } from 'react';
import {
  Globe,
  UserCircle2,
  EyeOff,
  RefreshCw,
  Volume2,
  VolumeX,
  ArrowUp,
  Sun,
  Moon,
} from 'lucide-react';
import type {
  AppMode,
  ColorMode,
  FeedbackCategory,
  Language,
  PublicHubState,
  UserRoleLabel,
  VisitorIdentity,
} from './types.ts';
import { ClassDashboard } from './components/ClassDashboard.tsx';
import { PupilMode } from './components/PupilMode.tsx';
import { ParentMode } from './components/ParentMode.tsx';
import { TeacherHub } from './components/TeacherHub.tsx';
import { IdentityDialog } from './components/IdentityDialog.tsx';
import { getTranslations } from './i18n.ts';
import { getThemeTokens } from './utils/theme.ts';
import { playSound } from './utils/sound.ts';
import { readFileAsDataUrl } from './utils/media.ts';

const LANG_STORAGE_KEY = 'abubakar_hub_lang_v1';
const PUPIL_STORAGE_KEY = 'abubakar_hub_selected_pupil_v1';
const SOUND_STORAGE_KEY = 'abubakar_hub_user_sound_v1';
const COLOR_MODE_STORAGE_KEY = 'abubakar_hub_color_mode_v1';

function loadSavedLang(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ms' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

function loadSavedSoundPref(): boolean | null {
  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved === 'on') return true;
    if (saved === 'off') return false;
  } catch {
    // ignore
  }
  return null;
}

function loadSavedColorMode(): ColorMode {
  try {
    const saved = localStorage.getItem(COLOR_MODE_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export default function App() {
  const [lang, setLang] = useState<Language>(loadSavedLang);
  const t = getTranslations(lang);

  // Start with the "Who is visiting today?" popup immediately on open
  const [hasChosenRole, setHasChosenRole] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(true);
  const [mode, setMode] = useState<AppMode>('dashboard');
  const [identity, setIdentity] = useState<VisitorIdentity>({
    name: 'Anonymous',
    isAnonymous: true,
    role: 'Parent',
  });

  const [hub, setHub] = useState<PublicHubState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(PUPIL_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [userSoundPref, setUserSoundPref] = useState<boolean | null>(loadSavedSoundPref);
  const [colorMode, setColorMode] = useState<ColorMode>(loadSavedColorMode);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const theme = getThemeTokens(hub?.layoutConfig.themePreset ?? 'rainbow');
  const soundEnabled = userSoundPref ?? hub?.layoutConfig.soundEnabled ?? true;

  const pinHeaders = (pinOverride?: string | null): Record<string, string> => {
    const activePin = pinOverride !== undefined ? pinOverride : verifiedPin;
    return activePin ? { 'x-teacher-pin': activePin } : {};
  };

  const fetchHub = async (pinOverride?: string | null) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/hub', {
        headers: pinHeaders(pinOverride),
      });
      if (!res.ok) throw new Error('Could not load classroom data.');
      const data = (await res.json()) as PublicHubState;
      setHub(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to classroom hub.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHub();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 200);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleChangeLang = (next: Language) => {
    playSound('tap', soundEnabled);
    setLang(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleToggleUserSound = () => {
    const nextSound = !soundEnabled;
    setUserSoundPref(nextSound);
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, nextSound ? 'on' : 'off');
    } catch {
      // ignore
    }
    if (nextSound) {
      playSound('tap', true);
    }
  };

  const handleToggleColorMode = () => {
    playSound('tap', soundEnabled);
    const nextMode: ColorMode = colorMode === 'light' ? 'dark' : 'light';
    setColorMode(nextMode);
    try {
      localStorage.setItem(COLOR_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
  };

  const handleConfirmEntry = (nextIdentity: VisitorIdentity, nextMode: AppMode) => {
    setIdentity(nextIdentity);
    setMode(nextMode);
    setHasChosenRole(true);
    setRoleDialogOpen(false);
  };

  const handleSelectPupil = (pupilId: string | null) => {
    setSelectedPupilId(pupilId);
    try {
      if (pupilId) {
        localStorage.setItem(PUPIL_STORAGE_KEY, pupilId);
      } else {
        localStorage.removeItem(PUPIL_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  };

  const handleUploadTaskFile = async (
    file: File
  ): Promise<{ url: string; filename: string }> => {
    const dataBase64 = await readFileAsDataUrl(file);
    const res = await fetch('/api/pupil/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...pinHeaders(),
      },
      body: JSON.stringify({ filename: file.name, dataBase64 }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Could not upload file.');
    return { url: String(data.url), filename: String(data.filename || file.name) };
  };

  const handleSubmitTask = async (payload: {
    taskId: string;
    pupilId: string;
    note?: string;
    link?: string;
    marks?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    remove?: boolean;
  }) => {
    const res = await fetch('/api/pupil/submit-task', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...pinHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Could not update material.');
    setHub(data as PublicHubState);
  };

  const handleAddComment = async (
    postId: string,
    payload: { authorName: string; isAnonymous: boolean; authorRole: UserRoleLabel; text: string }
  ) => {
    const res = await fetch(`/api/feed/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...pinHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Could not post comment.');
    setHub(data as PublicHubState);
  };

  const handleDeleteFeedComment = async (postId: string, commentId: string) => {
    if (!verifiedPin) return;
    const res = await fetch(`/api/admin/feed/${postId}/comments/${commentId}`, {
      method: 'DELETE',
      headers: {
        ...pinHeaders(),
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Could not remove comment.');
    playSound('tap', soundEnabled);
    setHub(data as PublicHubState);
  };

  const handleReact = async (
    targetType: 'post' | 'notice',
    targetId: string,
    emoji: string,
    delta: 1 | -1
  ) => {
    const res = await fetch('/api/reactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...pinHeaders(),
      },
      body: JSON.stringify({ targetType, targetId, emoji, delta }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Could not save reaction.');
    setHub(data as PublicHubState);
  };

  const handleSubmitFeedback = async (payload: {
    senderName: string;
    isAnonymous: boolean;
    pupilName?: string;
    category: FeedbackCategory;
    urgency: 'Normal' | 'Urgent';
    message: string;
  }): Promise<string> => {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...pinHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Could not send feedback.');
    if (data.hub) {
      setHub(data.hub as PublicHubState);
    }
    return String(data.trackingCode || '');
  };

  const handleUnlockTeacher = async (pin: string): Promise<boolean> => {
    const res = await fetch('/api/admin/verify-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    if (res.ok) {
      const data = await res.json();
      setVerifiedPin(pin);
      if (data?.hub) {
        setHub(data.hub as PublicHubState);
      }
      return true;
    }
    return false;
  };

  const handleLockTeacher = () => {
    setVerifiedPin(null);
    setHub((prev) => (prev ? { ...prev, parentFeedback: [] } : prev));
  };

  const handleUploadPupilPhoto = async (
    pupilId: string,
    file?: File,
    remove?: boolean
  ) => {
    const payload = remove
      ? { remove: true }
      : file
      ? { filename: file.name, dataBase64: await readFileAsDataUrl(file) }
      : null;
    if (!payload) return;
    const res = await fetch(`/api/pupil/${pupilId}/photo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...pinHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Could not update pupil photo.');
    setHub(data as PublicHubState);
  };

  const activeModeLabel =
    mode === 'pupil'
      ? t.navPupil
      : mode === 'parent'
      ? t.navParent
      : mode === 'teacher'
      ? t.navTeacher
      : t.navDashboard;

  const classLine = hub
    ? `${hub.classInfo.className} · ${hub.classInfo.schoolName} (${hub.classInfo.year})`
    : t.classIdentityLine;

  return (
    <div
      className={`min-h-screen flex flex-col text-slate-900 ${theme.pageBg} ${
        colorMode === 'dark' ? 'theme-dark' : ''
      }`}
    >
      {/* Top Bar: Clean 3-Zone Pixel Header + Colourful Pixel Accent Strip */}
      <header className="bg-white/95 backdrop-blur-xs border-b-2 border-slate-900 sticky top-0 z-30">
        <div className={`h-2 w-full ${theme.headerAccentBar}`} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: School Logo + Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src="/assets/aistudio/LOGO_SK_MELA_b605be4e.png"
              alt="Logo SK Mela"
              referrerPolicy="no-referrer"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-[4px] border-2 border-slate-900 bg-white object-contain p-0.5 shrink-0"
            />
            <span className="font-pixel-brand text-sm sm:text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              {t.brand}
            </span>
          </div>

          {/* Zone 2: Locked Role View Indicator (Teachers with unlocked PIN can also preview/edit all pages) */}
          <nav aria-label="Active View" className="hidden md:flex items-center gap-5">
            {identity.role === 'Teacher' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setMode('teacher');
                  }}
                  className={`py-2 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'teacher'
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.navTeacher}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    setMode('dashboard');
                  }}
                  className={`py-2 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'dashboard'
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.navDashboard}
                </button>
                {verifiedPin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('tap', soundEnabled);
                        setMode('pupil');
                      }}
                      className={`py-2 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                        mode === 'pupil'
                          ? 'border-blue-600 text-blue-700'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.navPupil}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('tap', soundEnabled);
                        setMode('parent');
                      }}
                      className={`py-2 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                        mode === 'parent'
                          ? 'border-blue-600 text-blue-700'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.navParent}
                    </button>
                  </>
                )}
              </>
            ) : (
              <span className="py-2 text-sm font-bold border-b-2 border-blue-600 text-blue-700 whitespace-nowrap shrink-0">
                {activeModeLabel}
              </span>
            )}
          </nav>

          {/* Zone 3: Language Toggle + Light/Dark Toggle + Sound Toggle + Switch Role Action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleChangeLang(lang === 'en' ? 'ms' : 'en')}
              className="min-h-[38px] pixel-btn inline-flex items-center gap-1.5 bg-sky-100 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-sky-200 whitespace-nowrap shrink-0"
              title="Translate EN / Bahasa Melayu"
            >
              <Globe className="w-3.5 h-3.5 text-blue-700" />
              <span>{lang === 'en' ? 'BM' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleColorMode}
              aria-label={colorMode === 'light' ? t.darkModeLabel : t.lightModeLabel}
              aria-pressed={colorMode === 'dark'}
              title={colorMode === 'light' ? t.darkModeLabel : t.lightModeLabel}
              className={`min-h-[38px] min-w-[38px] pixel-btn inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                colorMode === 'dark'
                  ? 'bg-indigo-100 text-indigo-900 hover:bg-indigo-200'
                  : 'bg-amber-100 text-amber-950 hover:bg-amber-200'
              }`}
            >
              {colorMode === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-indigo-700" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-700" />
              )}
              <span className="sr-only sm:not-sr-only">
                {colorMode === 'dark' ? t.nightShort : t.dayShort}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleUserSound}
              aria-label={soundEnabled ? t.soundToggleOn : t.soundToggleOff}
              aria-pressed={soundEnabled}
              title={soundEnabled ? t.soundToggleOn : t.soundToggleOff}
              className={`min-h-[38px] min-w-[38px] pixel-btn inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                soundEnabled
                  ? 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span className="sr-only sm:not-sr-only">
                {soundEnabled ? (lang === 'ms' ? 'Bunyi' : 'SFX') : lang === 'ms' ? 'Senyap' : 'Mute'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('tap', soundEnabled);
                setRoleDialogOpen(true);
              }}
              className="min-h-[38px] pixel-btn inline-flex items-center gap-1.5 bg-amber-100 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-amber-200 whitespace-nowrap shrink-0"
            >
              {identity.isAnonymous ? (
                <EyeOff className="w-3.5 h-3.5 text-slate-700" />
              ) : (
                <UserCircle2 className="w-3.5 h-3.5 text-blue-700" />
              )}
              <span className="hidden sm:inline max-w-[110px] truncate">
                {identity.isAnonymous ? t.anonymous : identity.name}
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-500">
                ·
              </span>
              <RefreshCw className="w-3 h-3 text-slate-700 sm:hidden" />
              <span className="text-blue-800">{t.switchRole}</span>
            </button>
          </div>
        </div>

      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        {loading && (
          <div className="space-y-6">
            <div className="h-56 pixel-box bg-white animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 pixel-box-sm bg-white animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {!loading && loadError && (
          <div className="pixel-box bg-white p-8 text-center max-w-lg mx-auto">
            <p className="font-pixel text-lg text-slate-900">Connection Issue</p>
            <p className="mt-2 text-sm text-slate-600">{loadError}</p>
            <button
              type="button"
              onClick={() => fetchHub()}
              className={`mt-4 min-h-[42px] px-5 py-2 text-sm font-bold ${theme.primaryBtn}`}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && hub && hasChosenRole && (
          <>
            {mode === 'dashboard' && (
              <ClassDashboard
                hub={hub}
                lang={lang}
                soundEnabled={soundEnabled}
                onNavigate={(nextMode) => {
                  if (identity.role === 'Teacher' || nextMode === 'dashboard') {
                    setMode(nextMode);
                  } else {
                    setRoleDialogOpen(true);
                  }
                }}
                onSelectPupil={(id) => handleSelectPupil(id)}
                onReact={handleReact}
              />
            )}

            {mode === 'pupil' && (
              <PupilMode
                hub={hub}
                lang={lang}
                soundEnabled={soundEnabled}
                selectedPupilId={selectedPupilId}
                identity={identity}
                canModerate={Boolean(verifiedPin && identity.role === 'Teacher')}
                onSelectPupil={handleSelectPupil}
                onSubmitTask={handleSubmitTask}
                onUploadTaskFile={handleUploadTaskFile}
                onUploadPupilPhoto={handleUploadPupilPhoto}
                onAddComment={handleAddComment}
                onDeleteComment={verifiedPin ? handleDeleteFeedComment : undefined}
                onReact={handleReact}
              />
            )}

            {mode === 'parent' && (
              <ParentMode
                hub={hub}
                lang={lang}
                soundEnabled={soundEnabled}
                selectedPupilId={selectedPupilId}
                identity={identity}
                canModerate={Boolean(verifiedPin && identity.role === 'Teacher')}
                onSelectPupil={(id) => handleSelectPupil(id)}
                onAddComment={handleAddComment}
                onDeleteComment={verifiedPin ? handleDeleteFeedComment : undefined}
                onReact={handleReact}
                onSubmitFeedback={handleSubmitFeedback}
              />
            )}

            {mode === 'teacher' && (
              <TeacherHub
                hub={hub}
                lang={lang}
                soundEnabled={soundEnabled}
                identity={identity}
                verifiedPin={verifiedPin}
                onUnlock={handleUnlockTeacher}
                onLock={handleLockTeacher}
                onRefresh={(next) => setHub(next)}
                onAddComment={handleAddComment}
                onReact={handleReact}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t-2 border-slate-900 bg-white mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>{classLine}</span>
          <span className="font-pixel-brand text-xs text-slate-900">{t.brand}</span>
        </div>
      </footer>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => {
            playSound('tap', soundEnabled);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label={t.scrollToTopLabel}
          title={t.scrollToTopLabel}
          className="fixed bottom-5 right-5 z-40 min-h-[42px] min-w-[42px] pixel-btn bg-amber-300 text-slate-950 hover:bg-amber-200 flex items-center justify-center"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* Entry Role & Language Popup ("Who is visiting today?") */}
      <IdentityDialog
        open={roleDialogOpen}
        isInitialGate={!hasChosenRole}
        lang={lang}
        soundEnabled={soundEnabled}
        identity={identity}
        currentMode={mode}
        onChangeLang={handleChangeLang}
        onConfirm={handleConfirmEntry}
        onClose={() => {
          if (hasChosenRole) setRoleDialogOpen(false);
        }}
      />
    </div>
  );
}
