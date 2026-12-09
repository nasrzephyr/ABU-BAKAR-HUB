import React from 'react';
import {
  Star,
  BookOpen,
  Users,
  Megaphone,
  ArrowRight,
  Sparkles,
  Trophy,
  Camera,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AppMode, Language, PublicHubState } from '../types.ts';
import { PupilAvatar } from './PupilAvatar.tsx';
import { EmojiReactions } from './EmojiReactions.tsx';
import { formatRelativeTime } from '../utils/media.ts';
import { formatT, getTranslations } from '../i18n.ts';
import { getThemeTokens } from '../utils/theme.ts';
import { playSound } from '../utils/sound.ts';
import { getPupilLevel } from '../utils/levels.ts';

interface ClassDashboardProps {
  hub: PublicHubState;
  lang: Language;
  soundEnabled: boolean;
  onNavigate: (mode: AppMode) => void;
  onSelectPupil: (pupilId: string) => void;
  onReact: (
    targetType: 'post' | 'notice',
    targetId: string,
    emoji: string,
    delta: 1 | -1
  ) => Promise<void>;
}

export const ClassDashboard: React.FC<ClassDashboardProps> = ({
  hub,
  lang,
  soundEnabled,
  onNavigate,
  onSelectPupil,
  onReact,
}) => {
  const t = getTranslations(lang);
  const theme = getThemeTokens(hub.layoutConfig.themePreset);

  const totalPupils = hub.pupils.length;
  const totalStars = hub.pupils.reduce((sum, p) => sum + p.points, 0);
  const activeTasks = hub.tasks.length;
  const latestAnnouncement = hub.announcements[0];

  const sortedLeaderboard = [...hub.pupils].sort((a, b) => b.points - a.points);
  const latestPosts = [...hub.feedPosts].slice(0, 2);

  const heroTitle = hub.layoutConfig.heroTitleOverride || t.heroTitle;
  const heroSubtitle =
    hub.layoutConfig.heroSubtitleOverride ||
    formatT(t.heroSubtitle, { teacher: hub.classInfo.teacherName });

  const renderSection = (key: 'spotlight' | 'notices' | 'feed') => {
    if (key === 'spotlight' && hub.layoutConfig.showSpotlight) {
      return (
        <div key="spotlight" className="bg-white pixel-box p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[4px] border-2 border-slate-900 bg-amber-300 text-slate-950 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">{t.weeklyStarSpotlight}</h2>
                <p className="text-xs text-slate-500">{t.tapPupilHint}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('tap', soundEnabled);
                onNavigate('pupil');
              }}
              className="text-xs font-bold text-blue-700 hover:underline whitespace-nowrap"
            >
              {t.viewAllPupilMode}
            </button>
          </div>

          <div className="mt-3 divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1">
            {sortedLeaderboard.map((pupil, idx) => {
              const lvl = getPupilLevel(pupil.points, lang);
              return (
                <button
                  key={pupil.id}
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    onSelectPupil(pupil.id);
                    onNavigate('pupil');
                  }}
                  className="w-full py-2 px-2 rounded-[4px] flex items-center justify-between gap-3 text-left hover:bg-amber-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center font-mono text-xs font-bold text-amber-700 tabular-nums shrink-0">
                      #{idx + 1}
                    </span>
                    <PupilAvatar avatarKey={pupil.avatarKey} photoUrl={pupil.photoUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{pupil.nickname}</p>
                      <p className="text-[11px] text-slate-500 truncate">{pupil.name}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-[4px] border border-slate-900 text-[10px] font-extrabold ${lvl.badgeColorClass}`}
                    >
                      {t.levelShort} {lvl.level} · {lvl.title}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                      {pupil.points}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (key === 'notices' && hub.layoutConfig.showNotices) {
      return (
        <div key="notices" className="bg-white pixel-box p-4 sm:p-5">
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-200">
            <div className="w-8 h-8 rounded-[4px] border-2 border-slate-900 bg-sky-300 text-slate-950 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">{t.classAnnouncements}</h2>
          </div>

          {hub.announcements.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">{t.noAnnouncementsYet}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {hub.announcements.slice(0, 3).map((ann) => (
                <li
                  key={ann.id}
                  className="pb-3 last:pb-0 border-b last:border-b-0 border-slate-100 space-y-1.5"
                >
                  <p className="text-[11px] font-mono font-bold text-sky-800 tabular-nums">
                    {ann.dateLabel}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900">{ann.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-snug">{ann.message}</p>
                  <EmojiReactions
                    targetType="notice"
                    targetId={ann.id}
                    reactions={ann.reactions ?? {}}
                    lang={lang}
                    soundEnabled={soundEnabled}
                    onReact={onReact}
                    compact
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }

    if (key === 'feed' && hub.layoutConfig.showAnnouncementFeed) {
      return (
        <div key="feed" className="bg-white pixel-box p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[4px] border-2 border-slate-900 bg-emerald-300 text-slate-950 flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-slate-900">{t.latestClassMoments}</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('tap', soundEnabled);
                onNavigate('parent');
              }}
              className="text-xs font-bold text-blue-700 hover:underline whitespace-nowrap"
            >
              {t.openFeed}
            </button>
          </div>

          <div className="mt-3 space-y-3">
            {latestPosts.map((post) => (
              <div
                key={post.id}
                className="pb-3 last:pb-0 border-b last:border-b-0 border-slate-100 space-y-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    onNavigate('pupil');
                  }}
                  className="w-full flex items-center gap-3 text-left rounded-[4px] p-1 -mx-1 hover:bg-emerald-50 transition-colors"
                >
                  {post.mediaType === 'image' && post.mediaUrl ? (
                    <img
                      src={post.mediaUrl}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-14 h-11 rounded-[4px] border-2 border-slate-900 object-cover shrink-0 bg-slate-100"
                    />
                  ) : (
                    <div className="w-14 h-11 rounded-[4px] border-2 border-slate-900 bg-emerald-100 flex items-center justify-center text-emerald-800 shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{post.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {formatRelativeTime(post.createdAt, lang)} · {post.comments.length}{' '}
                      {post.comments.length === 1 ? t.commentsSingular : t.commentsPlural}
                    </p>
                  </div>
                </button>
                <EmojiReactions
                  targetType="post"
                  targetId={post.id}
                  reactions={post.reactions ?? {}}
                  lang={lang}
                  soundEnabled={soundEnabled}
                  onReact={onReact}
                  compact
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  const primaryBlock = hub.layoutConfig.dashboardOrder[0] ?? 'spotlight';
  const secondaryBlocks = hub.layoutConfig.dashboardOrder.slice(1);

  const summaryColsClass =
    hub.layoutConfig.summaryGridCols === 2
      ? 'grid-cols-2'
      : hub.layoutConfig.summaryGridCols === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-2 lg:grid-cols-4';

  return (
    <div className="space-y-4">
      {/* Compact Pixel Art Hero Banner */}
      {hub.layoutConfig.showHeroBanner && (
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className={`overflow-hidden ${theme.heroShell}`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <p className={`text-xs font-mono font-bold tracking-wide ${theme.heroKicker}`}>
                  {hub.classInfo.className} · {hub.classInfo.schoolName} ({hub.classInfo.year})
                </p>
                <h1 className="mt-1.5 text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 leading-[1.2] text-balance">
                  {heroTitle}
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed max-w-xl">
                  {heroSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    onNavigate('pupil');
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 ${theme.primaryBtn}`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t.openPupilMode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    onNavigate('parent');
                  }}
                  className="min-h-[40px] inline-flex items-center gap-2 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-900 pixel-btn whitespace-nowrap shrink-0"
                >
                  <span>{t.navParent}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-700" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap', soundEnabled);
                    onNavigate('teacher');
                  }}
                  className="min-h-[40px] inline-flex items-center gap-2 bg-amber-300 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-950 pixel-btn whitespace-nowrap shrink-0"
                >
                  <span>{t.navTeacher}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[160px] sm:min-h-[200px] lg:min-h-full bg-sky-100 border-t-2 lg:border-t-0 lg:border-l-2 border-slate-900">
              <img
                src="/src/assets/images/pixel_classroom_hero_1796808009060.jpg"
                alt="1 Saidina Abu Bakar pixel-art Year 1 classroom illustration"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:absolute lg:inset-0 object-cover"
              />
            </div>
          </div>
        </motion.section>
      )}

      {/* Compact 4 Colourful Pixel Summary KPI Cards */}
      {hub.layoutConfig.showSummaryCards && (
        <section aria-label="Classroom Summary" className={`grid ${summaryColsClass} gap-3`}>
          <div className={`p-4 flex items-start justify-between gap-2.5 ${theme.cardTint1}`}>
            <div>
              <p className="text-xs font-bold text-sky-900">{t.totalPupils}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                {totalPupils}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-700">{t.year1Enrolled}</p>
            </div>
            <div className="w-9 h-9 rounded-[4px] border-2 border-slate-900 bg-white text-sky-700 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className={`p-4 flex items-start justify-between gap-2.5 ${theme.cardTint2}`}>
            <div>
              <p className="text-xs font-bold text-amber-900">{t.totalClassStars}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                {totalStars}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-700">{t.pointsEarnedTogether}</p>
            </div>
            <div className="w-9 h-9 rounded-[4px] border-2 border-slate-900 bg-white text-amber-600 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
          </div>

          <div className={`p-4 flex items-start justify-between gap-2.5 ${theme.cardTint3}`}>
            <div>
              <p className="text-xs font-bold text-emerald-900">{t.activeTasksModules}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                {activeTasks}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-700">{t.englishDelimaHomework}</p>
            </div>
            <div className="w-9 h-9 rounded-[4px] border-2 border-slate-900 bg-white text-emerald-700 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>

          <div className={`p-4 flex items-start justify-between gap-2.5 ${theme.cardTint4}`}>
            <div className="min-w-0">
              <p className="text-xs font-bold text-rose-900">{t.latestAnnouncement}</p>
              <p className="mt-1 text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                {latestAnnouncement ? latestAnnouncement.title : t.allCaughtUp}
              </p>
              <p className="mt-0.5 text-[11px] font-mono text-slate-700 tabular-nums">
                {latestAnnouncement ? latestAnnouncement.dateLabel : t.noNoticesToday}
              </p>
            </div>
            <div className="w-9 h-9 rounded-[4px] border-2 border-slate-900 bg-white text-rose-600 flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
          </div>
        </section>
      )}

      {/* Main Content Columns */}
      {hub.layoutConfig.dashboardColumns === 1 ? (
        <section className="space-y-4">
          {hub.layoutConfig.dashboardOrder.map((block) => renderSection(block))}
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7">{renderSection(primaryBlock)}</div>
          <div className="lg:col-span-5 space-y-4">
            {secondaryBlocks.map((block) => renderSection(block))}
          </div>
        </section>
      )}
    </div>
  );
};
