import React, { useState } from 'react';
import {
  MessageCircle,
  Pin,
  Send,
  EyeOff,
  User,
  ExternalLink,
  ImageOff,
  Trash2,
  Edit3,
  FileDown,
} from 'lucide-react';
import type { FeedPost, Language, UserRoleLabel, VisitorIdentity } from '../types.ts';
import { formatRelativeTime, getEmbedVideoUrl } from '../utils/media.ts';
import { getTranslations } from '../i18n.ts';
import { playSound } from '../utils/sound.ts';
import { EmojiReactions } from './EmojiReactions.tsx';

interface ClassFeedProps {
  posts: FeedPost[];
  lang: Language;
  soundEnabled?: boolean;
  identity: VisitorIdentity;
  defaultRole?: UserRoleLabel;
  canModerate?: boolean;
  onAddComment: (
    postId: string,
    payload: { authorName: string; isAnonymous: boolean; authorRole: UserRoleLabel; text: string }
  ) => Promise<void>;
  onReact?: (
    targetType: 'post' | 'notice',
    targetId: string,
    emoji: string,
    delta: 1 | -1
  ) => Promise<void>;
  onEditPost?: (post: FeedPost) => void;
  onDeletePost?: (postId: string) => Promise<void>;
  onDeleteComment?: (postId: string, commentId: string) => Promise<void>;
}

export const ClassFeed: React.FC<ClassFeedProps> = ({
  posts,
  lang,
  soundEnabled = true,
  identity,
  defaultRole = 'Parent',
  canModerate = false,
  onAddComment,
  onReact,
  onEditPost,
  onDeletePost,
  onDeleteComment,
}) => {
  const t = getTranslations(lang);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [customNames, setCustomNames] = useState<Record<string, string>>({});
  const [anonFlags, setAnonFlags] = useState<Record<string, boolean>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sortedPosts = [...posts].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleSubmit = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const text = (drafts[postId] ?? '').trim();
    if (!text) return;

    const isAnon = anonFlags[postId] ?? identity.isAnonymous;
    const chosenName = (
      customNames[postId] ?? (identity.isAnonymous ? '' : identity.name)
    ).trim();

    setSubmittingId(postId);
    setErrorMsg(null);
    try {
      await onAddComment(postId, {
        authorName: isAnon ? 'Anonymous' : chosenName || 'Anonymous',
        isAnonymous: isAnon || !chosenName,
        authorRole: identity.role || defaultRole,
        text,
      });
      playSound('save', soundEnabled);
      setDrafts((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setSubmittingId(null);
    }
  };

  if (sortedPosts.length === 0) {
    return (
      <div className="bg-white pixel-box p-8 text-center">
        <p className="text-base font-bold text-slate-800">{t.noFeedPosts}</p>
        <p className="mt-1 text-sm text-slate-500">{t.noFeedPostsDesc}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="border-2 border-rose-700 bg-rose-50 px-4 py-3 text-sm text-rose-900 rounded-[4px]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {sortedPosts.map((post) => {
          const videoInfo = post.mediaType === 'video' ? getEmbedVideoUrl(post.mediaUrl) : null;
          const isAnon = anonFlags[post.id] ?? identity.isAnonymous;
          const draftName =
            customNames[post.id] ?? (identity.isAnonymous ? '' : identity.name);

          return (
            <article
              key={post.id}
              className="bg-white pixel-box overflow-hidden flex flex-col"
            >
              {post.mediaType === 'image' && post.mediaUrl && (
                <div className="relative aspect-[4/3] w-full bg-slate-100 border-b-2 border-slate-900 overflow-hidden">
                  {!failedImages[post.id] ? (
                    <img
                      src={post.mediaUrl}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-sky-50 text-slate-600 p-6 text-center">
                      <ImageOff className="w-8 h-8 text-slate-400" />
                      <p className="text-sm font-medium text-slate-700">{post.title}</p>
                    </div>
                  )}
                </div>
              )}

              {post.mediaType === 'video' && videoInfo && (
                <div className="w-full bg-slate-900 border-b-2 border-slate-900">
                  {videoInfo.kind === 'iframe' && (
                    <div className="aspect-video w-full">
                      <iframe
                        src={videoInfo.src}
                        title={post.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}
                  {videoInfo.kind === 'video' && (
                    <video
                      src={videoInfo.src}
                      controls
                      preload="metadata"
                      className="w-full aspect-video bg-black"
                    />
                  )}
                  {videoInfo.kind === 'link' && (
                    <div className="p-5 bg-sky-100 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{t.watchVideo}</p>
                        <p className="text-xs text-slate-600 mt-0.5 truncate max-w-xs">
                          {videoInfo.src}
                        </p>
                      </div>
                      <a
                        href={videoInfo.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] inline-flex items-center gap-1.5 bg-blue-600 px-3.5 py-2 text-xs font-bold text-white pixel-btn whitespace-nowrap shrink-0"
                      >
                        <span>{t.watchVideo}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {post.mediaType === 'file' && post.mediaUrl && (
                <div className="p-4 bg-amber-100 border-b-2 border-slate-900 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-amber-900">{t.uploadFileTab}</p>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {post.mediaName || t.downloadFile}
                    </p>
                  </div>
                  <a
                    href={post.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={post.mediaName || true}
                    className="min-h-[38px] inline-flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 pixel-btn shrink-0"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>{t.downloadFile}</span>
                  </a>
                </div>
              )}

              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {post.isPinned && (
                        <>
                          <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                            <Pin className="w-3.5 h-3.5" />
                            {t.pinned}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{post.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatRelativeTime(post.createdAt, lang)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-lg font-bold text-slate-900 leading-snug">
                      {post.title}
                    </h3>
                  </div>

                  {canModerate && (
                    <div className="flex items-center gap-1 shrink-0">
                      {onEditPost && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('tap', soundEnabled);
                            onEditPost(post);
                          }}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-[4px] border-2 border-slate-300 text-slate-600 hover:border-slate-900 hover:bg-sky-50 transition-colors"
                          aria-label={`Edit ${post.title}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {onDeletePost && (
                        <button
                          type="button"
                          onClick={() => onDeletePost(post.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-[4px] border-2 border-slate-300 text-slate-400 hover:border-rose-700 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          aria-label={`Delete ${post.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-700">
                  {post.caption}
                </p>

                {/* Emoji Reactions (Instant one-tap reaction option instead of commenting) */}
                {onReact && (
                  <div className="mt-4 pt-3 border-t-2 border-slate-200/80">
                    <EmojiReactions
                      targetType="post"
                      targetId={post.id}
                      reactions={post.reactions ?? {}}
                      lang={lang}
                      soundEnabled={soundEnabled}
                      onReact={onReact}
                    />
                  </div>
                )}

                <div className="mt-4 pt-4 border-t-2 border-slate-200/80 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <MessageCircle className="w-4 h-4 text-blue-600" />
                    <span className="tabular-nums">
                      {post.comments.length}{' '}
                      {post.comments.length === 1 ? t.commentSingularUpper : t.commentPluralUpper}
                    </span>
                  </div>

                  {post.comments.length > 0 && (
                    <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {post.comments.map((comment) => (
                        <li
                          key={comment.id}
                          className="rounded-[4px] border border-slate-300 bg-sky-50/70 px-3.5 py-2.5 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
                              <span className="font-bold text-slate-900 truncate">
                                {comment.isAnonymous ? t.anonymous : comment.authorName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{t.roles[comment.authorRole] ?? comment.authorRole}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {formatRelativeTime(comment.createdAt, lang)}
                              </span>
                            </div>

                            {canModerate && onDeleteComment && (
                              <button
                                type="button"
                                onClick={() => onDeleteComment(post.id, comment.id)}
                                className="inline-flex items-center gap-1 rounded-[4px] border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-rose-700 hover:border-rose-700 hover:bg-rose-50 transition-colors shrink-0"
                                title={t.removeCommentLabel}
                                aria-label={t.removeCommentLabel}
                              >
                                <Trash2 className="w-3 h-3" />
                                <span className="hidden sm:inline">{t.removeCommentLabel}</span>
                              </button>
                            )}
                          </div>
                          <p className="mt-1 text-slate-800 leading-snug">{comment.text}</p>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form onSubmit={(e) => handleSubmit(e, post.id)} className="pt-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {!isAnon && (
                        <div className="relative flex-1 min-w-[140px]">
                          <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            maxLength={60}
                            value={draftName}
                            onChange={(e) =>
                              setCustomNames((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder={t.yourNameInputPlaceholder}
                            className="w-full min-h-[38px] pixel-input bg-white pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playSound('tap', soundEnabled);
                          setAnonFlags((prev) => ({
                            ...prev,
                            [post.id]: !isAnon,
                          }));
                        }}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-[4px] border-2 px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          isAnon
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>{isAnon ? t.postingAnonymously : t.stayAnonymous}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={400}
                        value={drafts[post.id] ?? ''}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder={t.commentInputPlaceholder}
                        className="flex-1 min-h-[42px] pixel-input bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="submit"
                        disabled={submittingId === post.id || !(drafts[post.id] ?? '').trim()}
                        className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center gap-1.5 bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed pixel-btn shrink-0"
                        aria-label={t.postBtn}
                      >
                        <Send className="w-4 h-4" />
                        <span className="hidden sm:inline">{t.postBtn}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
