export type Language = 'en' | 'ms';

export type AvatarKey =
  | 'tiger'
  | 'owl'
  | 'panda'
  | 'fox'
  | 'lion'
  | 'rabbit'
  | 'koala'
  | 'bear'
  | 'cat'
  | 'frog'
  | 'penguin'
  | 'dino'
  | 'unicorn'
  | 'robot'
  | 'duck'
  | 'butterfly';

export type AppMode = 'dashboard' | 'pupil' | 'parent' | 'teacher';

export type UserRoleLabel = 'Pupil' | 'Parent' | 'Teacher' | 'Visitor';

export type ThemePreset = 'sunny' | 'mint' | 'berry' | 'rainbow';

export type ColorMode = 'light' | 'dark';

export type BadgeIconType =
  | 'book'
  | 'phonics'
  | 'heart'
  | 'team'
  | 'mic'
  | 'star'
  | 'math'
  | 'ear'
  | 'tidy'
  | 'art'
  | 'globe'
  | 'smile'
  | 'pencil'
  | 'trophy';

export interface BadgeDefinition {
  id: string;
  nameEn: string;
  nameMs: string;
  earnedDescEn: string;
  earnedDescMs: string;
  howToEarnEn: string;
  howToEarnMs: string;
  bgClass: string;
  accentHex: string;
  iconType: BadgeIconType;
}

export const DEFAULT_YEAR1_SUBJECTS = [
  'Bahasa Melayu',
  'Bahasa Inggeris',
  'Matematik',
  'Pendidikan Islam atau Pendidikan Moral',
  'Alam dan Manusia: Pembelajaran Bersepadu',
  'Pendidikan Jasmani',
] as const;

export const DEFAULT_MATERIAL_TYPES = [
  'Homework',
  'Module',
  'Class Task',
  'DELIMa Resource',
] as const;

export const REACTION_EMOJIS = ['👍', '❤️', '⭐', '👏', '🎉', '😢'] as const;

export interface CustomSiteBlock {
  id: string;
  targetPage: 'dashboard' | 'pupil' | 'parent';
  columnSpan: 1 | 2 | 3;
  title: string;
  body: string;
  tone: 'white' | 'sky' | 'amber' | 'emerald' | 'rose';
  linkLabel?: string;
  linkUrl?: string;
}

export interface LayoutConfig {
  themePreset: ThemePreset;
  soundEnabled: boolean;
  pupilGridCols: 2 | 3 | 4;
  summaryGridCols: 2 | 3 | 4;
  dashboardColumns: 1 | 2;
  customGridCols: 1 | 2 | 3;
  showHeroBanner: boolean;
  showSummaryCards: boolean;
  showSpotlight: boolean;
  showNotices: boolean;
  showAnnouncementFeed: boolean;
  dashboardOrder: ('spotlight' | 'notices' | 'feed')[];
  pupilSectionOrder: ('scoreboard' | 'tasks' | 'announcement')[];
  parentSectionOrder: ('progress' | 'announcement' | 'feedback')[];
  customSubjects: string[];
  customMaterialTypes: string[];
  customBlocks: CustomSiteBlock[];
  textOverrides: Record<string, string>;
  heroTitleOverride?: string;
  heroSubtitleOverride?: string;
}

export interface RewardSkill {
  id: string;
  type: 'positive' | 'needs_work';
  delta: number;
  labelEn: string;
  labelMs: string;
  badge?: string;
}

export interface VisitorIdentity {
  name: string;
  isAnonymous: boolean;
  role: UserRoleLabel;
}

export interface Pupil {
  id: string;
  name: string;
  nickname: string;
  avatarKey: AvatarKey;
  photoUrl?: string;
  secretCode?: string;
  points: number;
  badges: string[];
}

export interface BehaviourEntry {
  id: string;
  pupilId: string;
  type: 'positive' | 'needs_work' | 'reminder';
  category: string;
  pointsDelta: number;
  note: string;
  authorName: string;
  createdAt: string;
}

export type TaskSubject = string;
export type TaskKind = string;

export interface HomeworkTask {
  id: string;
  title: string;
  subject: TaskSubject;
  type: TaskKind;
  instructions: string;
  dueDate: string;
  resourceUrl?: string;
  resourceLabel?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  createdAt: string;
}

export interface HomeworkSubmission {
  id: string;
  taskId: string;
  pupilId: string;
  status: 'done';
  note?: string;
  link?: string;
  marks?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  submittedAt: string;
}

export interface FeedComment {
  id: string;
  authorName: string;
  isAnonymous: boolean;
  authorRole: UserRoleLabel;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  title: string;
  caption: string;
  mediaType: 'image' | 'video' | 'file' | 'none';
  mediaUrl?: string;
  mediaName?: string;
  authorName: string;
  createdAt: string;
  isPinned?: boolean;
  comments: FeedComment[];
  reactions: Record<string, number>;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  dateLabel: string;
  createdAt: string;
  reactions: Record<string, number>;
}

export type FeedbackCategory = 'Feedback' | 'Question' | 'Concern' | 'Suggestion';

export interface ParentFeedback {
  id: string;
  senderName: string;
  isAnonymous: boolean;
  pupilName?: string;
  category: FeedbackCategory;
  urgency?: 'Normal' | 'Urgent';
  isPrivate?: boolean;
  trackingCode?: string;
  message: string;
  status: 'New' | 'Reviewed' | 'Replied';
  teacherReply?: string;
  createdAt: string;
}

export interface FeedbackLookupResult {
  trackingCode: string;
  category: FeedbackCategory;
  urgency: 'Normal' | 'Urgent';
  status: 'New' | 'Reviewed' | 'Replied';
  message: string;
  teacherReply?: string;
  createdAt: string;
}

export interface ClassInfo {
  className: string;
  schoolName: string;
  year: string;
  teacherName: string;
}

export interface DbStats {
  engine: string;
  pupils: number;
  behaviourLogs: number;
  tasks: number;
  feedPosts: number;
  parentFeedback: number;
  announcements: number;
}

export interface PublicHubState {
  classInfo: ClassInfo;
  layoutConfig: LayoutConfig;
  rewardSkills: RewardSkill[];
  badgeDefinitions: BadgeDefinition[];
  isDefaultPin: boolean;
  dbStats: DbStats;
  pupils: Pupil[];
  behaviourLogs: BehaviourEntry[];
  tasks: HomeworkTask[];
  submissions: HomeworkSubmission[];
  feedPosts: FeedPost[];
  announcements: Announcement[];
  parentFeedback: ParentFeedback[];
}
