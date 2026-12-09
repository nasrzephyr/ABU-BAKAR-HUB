import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_MATERIAL_TYPES,
  DEFAULT_YEAR1_SUBJECTS,
  REACTION_EMOJIS,
} from './src/types.ts';
import type {
  Announcement,
  AvatarKey,
  BadgeDefinition,
  BadgeIconType,
  BehaviourEntry,
  ClassInfo,
  FeedComment,
  FeedPost,
  FeedbackCategory,
  FeedbackLookupResult,
  HomeworkSubmission,
  HomeworkTask,
  LayoutConfig,
  ParentFeedback,
  PublicHubState,
  Pupil,
  RewardSkill,
  TaskKind,
  TaskSubject,
  ThemePreset,
  UserRoleLabel,
} from './src/types.ts';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'abubakar_hub.db');

const VALID_AVATARS: AvatarKey[] = [
  'tiger',
  'owl',
  'panda',
  'fox',
  'lion',
  'rabbit',
  'koala',
  'bear',
  'cat',
  'frog',
  'penguin',
  'dino',
  'unicorn',
  'robot',
  'duck',
  'butterfly',
];

const VALID_BADGE_ICONS: BadgeIconType[] = [
  'book',
  'phonics',
  'heart',
  'team',
  'mic',
  'star',
  'math',
  'ear',
  'tidy',
  'art',
  'globe',
  'smile',
  'pencil',
  'trophy',
];

const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  themePreset: 'rainbow',
  soundEnabled: true,
  pupilGridCols: 4,
  summaryGridCols: 4,
  dashboardColumns: 2,
  customGridCols: 2,
  showHeroBanner: true,
  showSummaryCards: true,
  showSpotlight: true,
  showNotices: true,
  showAnnouncementFeed: true,
  dashboardOrder: ['spotlight', 'notices', 'feed'],
  pupilSectionOrder: ['scoreboard', 'tasks', 'announcement'],
  parentSectionOrder: ['progress', 'announcement', 'feedback'],
  customSubjects: [],
  customMaterialTypes: [],
  customBlocks: [],
  textOverrides: {},
};

const DEFAULT_REWARD_SKILLS: RewardSkill[] = [
  { id: 'skill-help', type: 'positive', delta: 1, labelEn: 'Helping Others', labelMs: 'Membantu Rakan', badge: 'Kind Helper' },
  { id: 'skill-bm', type: 'positive', delta: 2, labelEn: 'BM Reading & Spelling', labelMs: 'Bacaan & Ejaan BM', badge: 'BM Star' },
  { id: 'skill-math', type: 'positive', delta: 2, labelEn: 'Counting & Math Effort', labelMs: 'Usaha Matematik', badge: 'Math Whiz' },
  { id: 'skill-nature', type: 'positive', delta: 2, labelEn: 'Science & Nature Explorer', labelMs: 'Peneroka Alam', badge: 'Science Explorer' },
  { id: 'skill-focus', type: 'positive', delta: 2, labelEn: 'On Task & Focus', labelMs: 'Fokus Tugasan' },
  { id: 'skill-reader', type: 'positive', delta: 3, labelEn: 'Star Reader', labelMs: 'Pembaca Bintang', badge: 'Star Reader' },
  { id: 'skill-teamwork', type: 'positive', delta: 2, labelEn: 'Teamwork Hero', labelMs: 'Kerjasama Hebat', badge: 'Teamwork Hero' },
  { id: 'skill-neat', type: 'positive', delta: 1, labelEn: 'Neat & Tidy', labelMs: 'Kemas & Teratur', badge: 'Neat & Tidy' },
  { id: 'skill-offtask', type: 'needs_work', delta: -1, labelEn: 'Off Task', labelMs: 'Kurang Fokus' },
  { id: 'skill-interrupt', type: 'needs_work', delta: -1, labelEn: 'Interrupting', labelMs: 'Menyampuk' },
  { id: 'skill-unprepared', type: 'needs_work', delta: -1, labelEn: 'Unprepared', labelMs: 'Tidak Bersedia' },
  { id: 'skill-disrespect', type: 'needs_work', delta: -2, labelEn: 'Disrespectful', labelMs: 'Kurang Sopan' },
  { id: 'skill-reminder', type: 'needs_work', delta: 0, labelEn: 'Gentle Reminder', labelMs: 'Peringatan Mesra' },
];

const DEFAULT_BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'BM Star',
    nameEn: 'BM Star',
    nameMs: 'Bintang Bahasa Melayu',
    earnedDescEn: 'Great reading and syllable mastery in Bahasa Melayu!',
    earnedDescMs: 'Cemerlang membaca suku kata dan perkataan Bahasa Melayu!',
    howToEarnEn: 'Read Bahasa Melayu words aloud clearly and complete BM activities.',
    howToEarnMs: 'Baca perkataan Bahasa Melayu dengan jelas dan siapkan aktiviti BM.',
    bgClass: 'bg-sky-200',
    accentHex: '#0284C7',
    iconType: 'book',
  },
  {
    id: 'Math Whiz',
    nameEn: 'Math Whiz',
    nameMs: 'Bijak Matematik',
    earnedDescEn: 'Great number sense and counting skills in Matematik!',
    earnedDescMs: 'Hebat mengira dan menyelesaikan soalan Matematik!',
    howToEarnEn: 'Count accurately and complete Matematik activities carefully.',
    howToEarnMs: 'Mengira dengan tepat dan siapkan tugasan Matematik dengan kemas.',
    bgClass: 'bg-emerald-200',
    accentHex: '#059669',
    iconType: 'math',
  },
  {
    id: 'Science Explorer',
    nameEn: 'Nature Explorer',
    nameMs: 'Peneroka Alam',
    earnedDescEn: 'Curious explorer in Alam dan Manusia lessons!',
    earnedDescMs: 'Peneroka yang aktif dalam Pembelajaran Bersepadu Alam dan Manusia!',
    howToEarnEn: 'Ask thoughtful questions and join Alam dan Manusia hands-on projects.',
    howToEarnMs: 'Aktif bertanya dan menyertai projek Alam dan Manusia.',
    bgClass: 'bg-teal-200',
    accentHex: '#0D9488',
    iconType: 'globe',
  },
  {
    id: 'Star Reader',
    nameEn: 'Star Reader',
    nameMs: 'Pembaca Bintang',
    earnedDescEn: 'Reads stories and words aloud with confidence!',
    earnedDescMs: 'Membaca cerita dan ayat dengan penuh keyakinan!',
    howToEarnEn: 'Read aloud clearly during morning reading or story time.',
    howToEarnMs: 'Membaca dengan kuat dan jelas semasa sesi membaca di kelas.',
    bgClass: 'bg-amber-200',
    accentHex: '#D97706',
    iconType: 'book',
  },
  {
    id: 'Kind Helper',
    nameEn: 'Kind Helper',
    nameMs: 'Pembantu Baik Hati',
    earnedDescEn: 'Always ready to help classmates and teachers kindly!',
    earnedDescMs: 'Sentiasa sudi membantu rakan sekelas dan guru dengan mesra!',
    howToEarnEn: 'Share supplies, help tidy up, or comfort a friend in need.',
    howToEarnMs: 'Berkongsi alat tulis, bantu mengemas, atau membantu rakan di kelas.',
    bgClass: 'bg-rose-200',
    accentHex: '#E11D48',
    iconType: 'heart',
  },
  {
    id: 'Teamwork Hero',
    nameEn: 'Teamwork Hero',
    nameMs: 'Wira Kerjasama',
    earnedDescEn: 'Works happily and cooperatively with group friends!',
    earnedDescMs: 'Bekerjasama dengan gembira bersama kumpulan di dalam kelas!',
    howToEarnEn: 'Take turns, listen to teammates, and finish group work together.',
    howToEarnMs: 'Bergilir-gilir dan menyiapkan tugasan kumpulan bersama-sama.',
    bgClass: 'bg-violet-200',
    accentHex: '#7C3AED',
    iconType: 'team',
  },
  {
    id: 'Brave Speaker',
    nameEn: 'Brave Speaker',
    nameMs: 'Penutur Berani',
    earnedDescEn: 'Spoke clearly and politely in front of the class!',
    earnedDescMs: 'Berani bercakap dengan sopan dan jelas di hadapan kelas!',
    howToEarnEn: 'Greet the class, answer a question, or share an idea bravely.',
    howToEarnMs: 'Memberi salam, menjawab soalan, atau berkongsi idea dengan berani.',
    bgClass: 'bg-orange-200',
    accentHex: '#EA580C',
    iconType: 'mic',
  },
  {
    id: 'Listening Ears',
    nameEn: 'Listening Ears',
    nameMs: 'Pendengar Setia',
    earnedDescEn: 'Listens carefully and follows every instruction!',
    earnedDescMs: 'Mendengar dengan teliti dan mengikut arahan guru dengan baik!',
    howToEarnEn: 'Keep eyes on the speaker and follow instructions step by step.',
    howToEarnMs: 'Beri perhatian penuh ketika guru mengajar dan ikut arahan.',
    bgClass: 'bg-cyan-200',
    accentHex: '#0891B2',
    iconType: 'ear',
  },
  {
    id: 'Neat & Tidy',
    nameEn: 'Neat & Tidy',
    nameMs: 'Kemas & Teratur',
    earnedDescEn: 'Keeps desk, books, and pencil case neat every day!',
    earnedDescMs: 'Menjaga meja, buku latihan dan alat tulis agar sentiasa kemas!',
    howToEarnEn: 'Write neatly and keep your table tidy before going home.',
    howToEarnMs: 'Tulis dengan kemas dan susun meja sebelum waktu pulang.',
    bgClass: 'bg-lime-200',
    accentHex: '#65A30D',
    iconType: 'tidy',
  },
  {
    id: 'Art Explorer',
    nameEn: 'Art & Craft Star',
    nameMs: 'Bintang Seni & Kraf',
    earnedDescEn: 'Created joyful, colourful artwork in class!',
    earnedDescMs: 'Menghasilkan karya seni yang kreatif dan berwarna-warni!',
    howToEarnEn: 'Express creativity carefully during drawing and craft projects.',
    howToEarnMs: 'Hasilkan lukisan dan kraf tangan dengan penuh kreativiti.',
    bgClass: 'bg-pink-200',
    accentHex: '#DB2777',
    iconType: 'art',
  },
  {
    id: 'Polite Friend',
    nameEn: 'Good Character',
    nameMs: 'Sahsiah Terpuji',
    earnedDescEn: 'Shows respect, good manners, and kindness every day!',
    earnedDescMs: 'Menunjukkan adab sopan dan budi pekerti mulia setiap hari!',
    howToEarnEn: 'Say "please", "thank you", and greet teachers and friends politely.',
    howToEarnMs: 'Ucap terima kasih, beri salam, dan bersopan santun di sekolah.',
    bgClass: 'bg-yellow-200',
    accentHex: '#CA8A04',
    iconType: 'smile',
  },
  {
    id: 'Active Mover',
    nameEn: 'Active Mover',
    nameMs: 'Cergas Jasmani',
    earnedDescEn: 'Enthusiastic and energetic during Pendidikan Jasmani!',
    earnedDescMs: 'Cergas, berdisiplin dan bersemangat semasa Pendidikan Jasmani!',
    howToEarnEn: 'Join warm-ups and outdoor games safely with full energy.',
    howToEarnMs: 'Sertai aktiviti senaman dan sukan dengan selamat dan bersemangat.',
    bgClass: 'bg-indigo-200',
    accentHex: '#4F46E5',
    iconType: 'trophy',
  },
];

const OFFICIAL_PUPILS_2027: {
  id: string;
  name: string;
  nickname: string;
  avatarKey: AvatarKey;
  points: number;
  badges: string[];
}[] = [
  { id: 'pupil-01', name: 'AHMAD UKASYAH THALHAH BIN AHMAD FIRDAUS', nickname: 'Ukasyah', avatarKey: 'lion', points: 24, badges: ['Brave Speaker', 'BM Star'] },
  { id: 'pupil-02', name: 'ARMEL IZZ NUHA BINTI MOHD SHAFIQ AZAHARI', nickname: 'Armel', avatarKey: 'butterfly', points: 27, badges: ['BM Star', 'Kind Helper'] },
  { id: 'pupil-03', name: 'MOHAMAD ADYAN FAYYADH BIN MOHAMAD BADRUL HISYAM', nickname: 'Adyan', avatarKey: 'tiger', points: 22, badges: ['Teamwork Hero'] },
  { id: 'pupil-04', name: 'MUHAMAD ADAM MIKHAIL BIN ABDULLAH', nickname: 'Adam', avatarKey: 'dino', points: 25, badges: ['Brave Speaker', 'Science Explorer'] },
  { id: 'pupil-05', name: 'MUHAMAD ADIB RYAN BIN MUHAMAD ASRI', nickname: 'Adib', avatarKey: 'fox', points: 23, badges: ['Math Whiz'] },
  { id: 'pupil-06', name: 'MUHAMMAD AQEEF ZIQRI BIN MUHAMMAD ARIFF', nickname: 'Aqeef', avatarKey: 'robot', points: 26, badges: ['Listening Ears', 'Active Mover'] },
  { id: 'pupil-07', name: 'MUHAMMAD IMAN AL SAQEEF BIN MOHD SUFIAN', nickname: 'Iman', avatarKey: 'koala', points: 21, badges: ['Polite Friend'] },
  { id: 'pupil-08', name: 'MUHAMMAD KHAIRUL ANAS BIN MOHD KAMEL', nickname: 'Khairul', avatarKey: 'penguin', points: 24, badges: ['Neat & Tidy'] },
  { id: 'pupil-09', name: 'NUR AAFIYYAH MUZAYYANAH BINTI MOHAMAD HAFIZ', nickname: 'Aafiyyah', avatarKey: 'panda', points: 29, badges: ['Star Reader', 'BM Star'] },
  { id: 'pupil-10', name: 'NUR ADRIANA QISTINA BINTI MUHAMMAD FARIEHAN', nickname: 'Adriana', avatarKey: 'unicorn', points: 25, badges: ['Art Explorer'] },
  { id: 'pupil-11', name: 'NUR AISHAH HUMAIRA BINTI ABDUL HALIM', nickname: 'Aishah', avatarKey: 'owl', points: 30, badges: ['Star Reader', 'Kind Helper', 'Math Whiz'] },
  { id: 'pupil-12', name: 'NUR AISYAH ADRIANA BINTI LUQMAN JAMRI', nickname: 'Aisyah Adriana', avatarKey: 'cat', points: 26, badges: ['Polite Friend', 'BM Star'] },
  { id: 'pupil-13', name: 'NUR SAMAIRA BINTI ABDUL MUJIB', nickname: 'Samaira', avatarKey: 'rabbit', points: 24, badges: ['Star Reader'] },
  { id: 'pupil-14', name: 'WARDATUL SAFFIYYA BINTI MOHD FAUZI', nickname: 'Wardatul', avatarKey: 'duck', points: 28, badges: ['Kind Helper', 'Neat & Tidy'] },
];

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function generateTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 4; i++) {
    part += chars[crypto.randomInt(0, chars.length)];
  }
  return `AB-${part}`;
}

function generatePupilSecretCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const chars = [
    letters[crypto.randomInt(0, letters.length)],
    letters[crypto.randomInt(0, letters.length)],
    letters[crypto.randomInt(0, letters.length)],
    digits[crypto.randomInt(0, digits.length)],
    digits[crypto.randomInt(0, digits.length)],
  ];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function normalizeLegacySubject(subject: string): string {
  const map: Record<string, string> = {
    English: 'Bahasa Inggeris',
    Mathematics: 'Matematik',
    Science: 'Alam dan Manusia: Pembelajaran Bersepadu',
    'Pendidikan Islam / Moral': 'Pendidikan Islam atau Pendidikan Moral',
    'Art & Music': 'Alam dan Manusia: Pembelajaran Bersepadu',
  };
  return map[subject] ?? subject;
}

function initDatabase(): DatabaseSync {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS class_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      class_name TEXT NOT NULL,
      school_name TEXT NOT NULL,
      year TEXT NOT NULL,
      teacher_name TEXT NOT NULL,
      teacher_pin TEXT NOT NULL,
      layout_config_json TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS reward_skills (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      delta INTEGER NOT NULL,
      label_en TEXT NOT NULL,
      label_ms TEXT NOT NULL,
      badge TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS pupils (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      nickname TEXT NOT NULL,
      avatar_key TEXT NOT NULL,
      photo_url TEXT,
      secret_code TEXT,
      points INTEGER NOT NULL DEFAULT 0,
      badges_json TEXT NOT NULL DEFAULT '[]',
      streak_days INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS behaviour_logs (
      id TEXT PRIMARY KEY,
      pupil_id TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      points_delta INTEGER NOT NULL,
      note TEXT NOT NULL,
      author_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      type TEXT NOT NULL,
      instructions TEXT NOT NULL,
      due_date TEXT NOT NULL,
      resource_url TEXT,
      resource_label TEXT,
      attachment_name TEXT,
      attachment_url TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      pupil_id TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT,
      link TEXT,
      marks TEXT,
      attachment_name TEXT,
      attachment_url TEXT,
      submitted_at TEXT NOT NULL,
      UNIQUE(task_id, pupil_id)
    );

    CREATE TABLE IF NOT EXISTS feed_posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      media_type TEXT NOT NULL,
      media_url TEXT,
      media_name TEXT,
      author_name TEXT NOT NULL,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feed_comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      author_role TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      date_label TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reactions (
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (target_type, target_id, emoji)
    );

    CREATE TABLE IF NOT EXISTS parent_feedback (
      id TEXT PRIMARY KEY,
      sender_name TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      pupil_name TEXT,
      category TEXT NOT NULL,
      urgency TEXT NOT NULL DEFAULT 'Normal',
      is_private INTEGER NOT NULL DEFAULT 1,
      tracking_code TEXT,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      teacher_reply TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS badge_definitions (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_ms TEXT NOT NULL,
      earned_desc_en TEXT NOT NULL,
      earned_desc_ms TEXT NOT NULL,
      how_to_earn_en TEXT NOT NULL,
      how_to_earn_ms TEXT NOT NULL,
      bg_class TEXT NOT NULL,
      accent_hex TEXT NOT NULL,
      icon_type TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Safe migrations for existing DBs
  const settingsCols = db.prepare(`PRAGMA table_info(class_settings)`).all() as { name: string }[];
  if (!settingsCols.some((c) => c.name === 'layout_config_json')) {
    db.exec(`ALTER TABLE class_settings ADD COLUMN layout_config_json TEXT NOT NULL DEFAULT '{}'`);
  }

  const pupilCols = db.prepare(`PRAGMA table_info(pupils)`).all() as { name: string }[];
  if (!pupilCols.some((c) => c.name === 'photo_url')) {
    db.exec(`ALTER TABLE pupils ADD COLUMN photo_url TEXT`);
  }
  if (!pupilCols.some((c) => c.name === 'secret_code')) {
    db.exec(`ALTER TABLE pupils ADD COLUMN secret_code TEXT`);
  }

  const subCols = db.prepare(`PRAGMA table_info(submissions)`).all() as { name: string }[];
  if (!subCols.some((c) => c.name === 'marks')) {
    db.exec(`ALTER TABLE submissions ADD COLUMN marks TEXT`);
  }
  if (!subCols.some((c) => c.name === 'attachment_name')) {
    db.exec(`ALTER TABLE submissions ADD COLUMN attachment_name TEXT`);
  }
  if (!subCols.some((c) => c.name === 'attachment_url')) {
    db.exec(`ALTER TABLE submissions ADD COLUMN attachment_url TEXT`);
  }

  const postCols = db.prepare(`PRAGMA table_info(feed_posts)`).all() as { name: string }[];
  if (!postCols.some((c) => c.name === 'media_name')) {
    db.exec(`ALTER TABLE feed_posts ADD COLUMN media_name TEXT`);
  }

  const fbCols = db.prepare(`PRAGMA table_info(parent_feedback)`).all() as { name: string }[];
  if (!fbCols.some((c) => c.name === 'urgency')) {
    db.exec(`ALTER TABLE parent_feedback ADD COLUMN urgency TEXT NOT NULL DEFAULT 'Normal'`);
  }
  if (!fbCols.some((c) => c.name === 'is_private')) {
    db.exec(`ALTER TABLE parent_feedback ADD COLUMN is_private INTEGER NOT NULL DEFAULT 1`);
  }
  if (!fbCols.some((c) => c.name === 'tracking_code')) {
    db.exec(`ALTER TABLE parent_feedback ADD COLUMN tracking_code TEXT`);
  }

  const existing = db.prepare('SELECT id FROM class_settings WHERE id = 1').get();
  if (!existing) {
    seedDatabase(db, '1234');
  } else {
    const skillCount = db.prepare('SELECT COUNT(*) AS c FROM reward_skills').get() as { c: number };
    if ((skillCount?.c ?? 0) === 0) {
      seedDefaultSkills(db);
    }

    const badgeCount = db.prepare('SELECT COUNT(*) AS c FROM badge_definitions').get() as { c: number };
    if ((badgeCount?.c ?? 0) === 0) {
      seedDefaultBadges(db);
    }

    // Normalize legacy subject names in existing rows
    const taskRows = db.prepare('SELECT id, subject FROM tasks').all() as { id: string; subject: string }[];
    const updSubj = db.prepare('UPDATE tasks SET subject = ? WHERE id = ?');
    for (const row of taskRows) {
      const normalized = normalizeLegacySubject(row.subject);
      if (normalized !== row.subject) {
        updSubj.run(normalized, row.id);
      }
    }

    // Ensure tracking codes exist on legacy feedback rows
    const missingCodes = db.prepare('SELECT id FROM parent_feedback WHERE tracking_code IS NULL').all() as { id: string }[];
    const updCode = db.prepare('UPDATE parent_feedback SET tracking_code = ? WHERE id = ?');
    for (const r of missingCodes) {
      updCode.run(generateTrackingCode(), r.id);
    }

    // Ensure every pupil has a short 5-character alphanumeric secret code (no dashes)
    const missingOrDashCodes = db
      .prepare("SELECT id FROM pupils WHERE secret_code IS NULL OR secret_code = '' OR secret_code LIKE '%-%' OR LENGTH(secret_code) != 5")
      .all() as { id: string }[];
    const updPupilCode = db.prepare('UPDATE pupils SET secret_code = ? WHERE id = ?');
    for (const r of missingOrDashCodes) {
      updPupilCode.run(generatePupilSecretCode(), r.id);
    }
  }
  return db;
}

function seedDefaultSkills(db: DatabaseSync): void {
  const insertSkill = db.prepare(
    `INSERT INTO reward_skills (id, type, delta, label_en, label_ms, badge, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  DEFAULT_REWARD_SKILLS.forEach((s, idx) => {
    insertSkill.run(s.id, s.type, s.delta, s.labelEn, s.labelMs, s.badge ?? null, idx + 1);
  });
}

function seedDefaultBadges(db: DatabaseSync): void {
  const insertBadge = db.prepare(
    `INSERT INTO badge_definitions (id, name_en, name_ms, earned_desc_en, earned_desc_ms, how_to_earn_en, how_to_earn_ms, bg_class, accent_hex, icon_type, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  DEFAULT_BADGE_DEFINITIONS.forEach((b, idx) => {
    insertBadge.run(
      b.id,
      b.nameEn,
      b.nameMs,
      b.earnedDescEn,
      b.earnedDescMs,
      b.howToEarnEn,
      b.howToEarnMs,
      b.bgClass,
      b.accentHex,
      b.iconType,
      idx + 1
    );
  });
}

function seedDatabase(db: DatabaseSync, pinToKeep: string): void {
  db.exec(`
    DELETE FROM reactions;
    DELETE FROM feed_comments;
    DELETE FROM feed_posts;
    DELETE FROM submissions;
    DELETE FROM tasks;
    DELETE FROM behaviour_logs;
    DELETE FROM announcements;
    DELETE FROM parent_feedback;
    DELETE FROM pupils;
    DELETE FROM reward_skills;
    DELETE FROM badge_definitions;
    DELETE FROM class_settings;
  `);

  db.prepare(
    `INSERT INTO class_settings (id, class_name, school_name, year, teacher_name, teacher_pin, layout_config_json)
     VALUES (1, ?, ?, ?, ?, ?, ?)`
  ).run(
    '1 SAIDINA ABU BAKAR',
    'SK MELA, LIPIS',
    '2027',
    'Teacher Nasreen',
    pinToKeep,
    JSON.stringify(DEFAULT_LAYOUT_CONFIG)
  );

  seedDefaultSkills(db);
  seedDefaultBadges(db);

  const insertPupil = db.prepare(
    `INSERT INTO pupils (id, name, nickname, avatar_key, secret_code, points, badges_json, streak_days, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  OFFICIAL_PUPILS_2027.forEach((p, idx) => {
    insertPupil.run(p.id, p.name, p.nickname, p.avatarKey, generatePupilSecretCode(), p.points, JSON.stringify(p.badges), 1, idx + 1);
  });

  const insertBeh = db.prepare(
    `INSERT INTO behaviour_logs (id, pupil_id, type, category, points_delta, note, author_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const seedBeh = [
    ['beh-1', 'pupil-11', 'positive', 'BM Star', 3, 'Membaca suku kata terbuka dan tertutup Bahasa Melayu dengan sangat lancar!', 'Teacher Nasreen', '2027-02-18T08:40:00.000Z'],
    ['beh-2', 'pupil-09', 'positive', 'Star Reader', 3, 'Read a short storybook aloud clearly during morning reading circle.', 'Teacher Nasreen', '2027-02-18T09:15:00.000Z'],
    ['beh-3', 'pupil-02', 'positive', 'Kind Helper', 2, 'Helped tidy up the classroom reading corner and shared colour pencils with friends.', 'Teacher Nasreen', '2027-02-17T10:10:00.000Z'],
    ['beh-4', 'pupil-04', 'positive', 'Science Explorer', 2, 'Shared thoughtful observations about plant leaves during Alam dan Manusia.', 'Teacher Nasreen', '2027-02-17T09:30:00.000Z'],
    ['beh-5', 'pupil-03', 'needs_work', 'Off Task', -1, 'Needed a gentle reminder to stay seated and focus during class writing practice.', 'Teacher Nasreen', '2027-02-17T11:20:00.000Z'],
    ['beh-6', 'pupil-06', 'positive', 'Active Mover', 2, 'Showed great teamwork and discipline during Pendidikan Jasmani warm-up!', 'Teacher Nasreen', '2027-02-16T11:30:00.000Z'],
    ['beh-7', 'pupil-05', 'positive', 'Math Whiz', 2, 'Counted 1 to 20 and solved addition cards neatly in Matematik!', 'Teacher Nasreen', '2027-02-16T09:50:00.000Z'],
    ['beh-8', 'pupil-14', 'positive', 'Neat & Tidy', 2, 'Kept exercise books and colour pencils neatly arranged all week.', 'Teacher Nasreen', '2027-02-15T10:45:00.000Z'],
  ] as const;
  for (const row of seedBeh) {
    insertBeh.run(...row);
  }

  const insertTask = db.prepare(
    `INSERT INTO tasks (id, title, subject, type, instructions, due_date, resource_url, resource_label, attachment_name, attachment_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const seedTasks = [
    ['task-bm-suku', 'Bacaan Suku Kata KV (ba, bi, bu)', 'Bahasa Melayu', 'Homework', 'Eja dan baca 5 perkataan mudah bersama keluarga: baju, buku, batu, bola, biru. Tandakan selesai selepas membaca.', '2027-02-25', null, null, 'SENARAI NAMA MURID TAHUN 1 SAIDINA ABU BAKAR 2027.pdf', '/assets/aistudio/SENARAI_NAMA_MURID_TAHUN_1_SAIDINA_ABU_BAKAR_2027_2335e80f.pdf', '2027-02-18T08:00:00.000Z'],
    ['task-math-count', 'Modul 2: Kira & Padankan Nombor 1 hingga 20', 'Matematik', 'Module', 'Count spoons, blocks, or buttons at home from 1 to 20. Write numbers 11–20 neatly in your blue exercise book.', '2027-02-23', null, null, null, null, '2027-02-17T10:00:00.000Z'],
    ['task-alam-nature', 'Projek Alam dan Manusia: Kenali Bahagian Tumbuhan', 'Alam dan Manusia: Pembelajaran Bersepadu', 'Class Task', 'Lukis satu pokok kecil dan labelkan daun, batang, dan akar bersama keluarga di rumah.', '2027-02-24', null, null, null, null, '2027-02-16T09:00:00.000Z'],
    ['task-pi-adab', 'Amalan Adab Mulia & Hormat Ibu Bapa', 'Pendidikan Islam atau Pendidikan Moral', 'Class Task', 'Amalkan ucapan salam, terima kasih, dan bantu ibu bapa mengemas meja makan minggu ini.', '2027-02-26', null, null, null, null, '2027-02-15T09:00:00.000Z'],
    ['task-eng-phonics', 'Unit 1: Short Vowel Sounds Practice', 'Bahasa Inggeris', 'Homework', 'Read these 6 words aloud with family: cat, hat, bag, sun, cup, bug. Colour the matching pictures on Worksheet Page 4.', '2027-02-21', 'https://www.starfall.com/h/ltr-classic/', 'Practice Sounds Online', null, null, '2027-02-14T07:30:00.000Z'],
  ];
  for (const row of seedTasks) {
    insertTask.run(...row);
  }

  const insertSub = db.prepare(
    `INSERT INTO submissions (id, task_id, pupil_id, status, note, link, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insertSub.run('sub-1', 'task-bm-suku', 'pupil-11', 'done', 'Aishah sudah baca semua perkataan dengan lancar!', null, '2027-02-18T12:15:00.000Z');
  insertSub.run('sub-2', 'task-eng-phonics', 'pupil-09', 'done', 'Done and coloured neatly!', null, '2027-02-18T11:20:00.000Z');
  insertSub.run('sub-3', 'task-alam-nature', 'pupil-04', 'done', 'Sudah lukis pokok dan labelkan daun serta akar.', null, '2027-02-17T14:00:00.000Z');
  insertSub.run('sub-4', 'task-math-count', 'pupil-05', 'done', 'Counted 20 Lego bricks!', null, '2027-02-17T15:30:00.000Z');

  const insertPost = db.prepare(
    `INSERT INTO feed_posts (id, title, caption, media_type, media_url, media_name, author_name, is_pinned, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertPost.run('post-phonics-mat', 'Aktiviti Bacaan & Permainan Kad Kata Tahun 1', 'Murid-murid 1 Saidina Abu Bakar seronok bekerjasama membaca kad perkataan Bahasa Melayu, Matematik dan Bahasa Inggeris pagi tadi! Semua mendapat +2 mata kerjasama.', 'image', '/src/assets/images/feed_english_phonics_1796802265589.jpg', 'aktiviti_bacaan.jpg', 'Teacher Nasreen', 1, '2027-02-18T09:30:00.000Z');
  insertPost.run('post-art-rainforest', 'Alam dan Manusia: Projek Pokok & Kraf Bintang', 'Kami belajar menjaga alam sekitar di Lipis dan menghasilkan kraf bintang serta lukisan tumbuhan yang kini dipamerkan di sudut kelas!', 'image', '/src/assets/images/feed_art_craft_1796802265948.jpg', 'projek_alam.jpg', 'Teacher Nasreen', 0, '2027-02-16T13:15:00.000Z');
  insertPost.run('post-phonics-video', 'Lagu Senaman Pagi & Aktiviti Ceria Tahun 1', 'Ibu bapa dan murid boleh ulang tonton video lagu ceria ini bersama-sama di rumah selama 3 minit.', 'video', 'https://www.youtube.com/watch?v=U2HYM9VXz9k', null, 'Teacher Nasreen', 0, '2027-02-15T10:00:00.000Z');

  const insertCom = db.prepare(
    `INSERT INTO feed_comments (id, post_id, author_name, is_anonymous, author_role, text, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insertCom.run('com-1', 'post-phonics-mat', 'Puan Salma (Ibu Aishah)', 0, 'Parent', 'Seronok melihat anak-anak bersemangat membaca dan mengira bersama! Terima kasih Cikgu.', '2027-02-18T11:05:00.000Z');
  insertCom.run('com-2', 'post-phonics-mat', 'Adam', 0, 'Pupil', 'Seronok sangat dapat bintang kerjasama hari ini!', '2027-02-18T12:10:00.000Z');
  insertCom.run('com-3', 'post-art-rainforest', 'Anonymous', 1, 'Parent', 'Cantik sungguh hasil lukisan dan sudut seni kelas Tahun 1!', '2027-02-16T16:40:00.000Z');

  const insertAnn = db.prepare(
    `INSERT INTO announcements (id, title, message, date_label, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );
  insertAnn.run('ann-1', 'Friday Reading Buddy Day & Pendidikan Jasmani Attire', 'This Friday, pupils may wear their clean school house t-shirt with track pants for Pendidikan Jasmani warm-up, followed by Reading Buddy story time in the library.', 'Fri, 21 Feb 2027', '2027-02-18T07:45:00.000Z');
  insertAnn.run('ann-2', 'Label Water Bottles & Pencil Cases', 'Gentle reminder for parents to label water bottles and colour pencils clearly with your child’s name so nothing gets mixed up.', 'Mon, 17 Feb 2027', '2027-02-17T07:15:00.000Z');

  const insertReact = db.prepare(
    `INSERT INTO reactions (target_type, target_id, emoji, count) VALUES (?, ?, ?, ?)`
  );
  insertReact.run('post', 'post-phonics-mat', '❤️', 5);
  insertReact.run('post', 'post-phonics-mat', '⭐', 4);
  insertReact.run('post', 'post-phonics-mat', '👏', 3);
  insertReact.run('post', 'post-art-rainforest', '👍', 4);
  insertReact.run('post', 'post-art-rainforest', '🎉', 2);
  insertReact.run('notice', 'ann-1', '👍', 6);
  insertReact.run('notice', 'ann-1', '⭐', 3);

  const insertFb = db.prepare(
    `INSERT INTO parent_feedback (id, sender_name, is_anonymous, pupil_name, category, urgency, is_private, tracking_code, message, status, teacher_reply, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertFb.run('fb-1', 'Encik Badrul (Adyan’s Dad)', 0, 'Adyan', 'Question', 'Normal', 1, 'AB-4K9P', 'Cikgu, is the DELIMa 3.0 sight words link accessible from an iPad Safari browser without special software?', 'Replied', 'Yes Encik Badrul! It opens right inside Safari or Chrome, and no extra app install is needed.', '2027-02-17T15:00:00.000Z');
  insertFb.run('fb-2', 'Anonymous Parent', 1, null, 'Suggestion', 'Normal', 1, 'AB-7M2Q', 'Could we have a quick audio/video guide for parents on how to pronounce the short vowel sounds correctly at home?', 'New', null, '2027-02-18T13:20:00.000Z');
}

function getTeacherPin(db: DatabaseSync): string {
  const row = db.prepare('SELECT teacher_pin FROM class_settings WHERE id = 1').get() as
    | { teacher_pin: string }
    | undefined;
  return row?.teacher_pin ?? '1234';
}

function parseLayoutConfig(rawJson: string): LayoutConfig {
  try {
    const parsed = JSON.parse(rawJson) as Partial<LayoutConfig>;
    const validThemes: ThemePreset[] = ['sunny', 'mint', 'berry', 'rainbow'];
    const customSubjects = Array.isArray(parsed.customSubjects)
      ? Array.from(new Set(parsed.customSubjects.map((s) => cleanText(s, 70)).filter(Boolean))).slice(0, 20)
      : [];
    const customMaterialTypes = Array.isArray(parsed.customMaterialTypes)
      ? Array.from(new Set(parsed.customMaterialTypes.map((s) => cleanText(s, 40)).filter(Boolean))).slice(0, 20)
      : [];

    const validTones = ['white', 'sky', 'amber', 'emerald', 'rose'] as const;
    const validPages = ['dashboard', 'pupil', 'parent'] as const;
    const customBlocks = Array.isArray(parsed.customBlocks)
      ? parsed.customBlocks
          .filter((b) => b && typeof b === 'object')
          .slice(0, 24)
          .map((b) => ({
            id: cleanText(b.id, 60) || newId('blk'),
            targetPage: validPages.includes(b.targetPage) ? b.targetPage : 'dashboard',
            columnSpan: b.columnSpan === 2 ? (2 as const) : b.columnSpan === 3 ? (3 as const) : (1 as const),
            title: cleanText(b.title, 120) || 'Class Note',
            body: cleanText(b.body, 1500),
            tone: validTones.includes(b.tone) ? b.tone : 'white',
            linkLabel: cleanText(b.linkLabel, 60) || undefined,
            linkUrl: cleanText(b.linkUrl, 400) || undefined,
          }))
      : [];

    const textOverrides: Record<string, string> = {};
    if (parsed.textOverrides && typeof parsed.textOverrides === 'object') {
      for (const [k, v] of Object.entries(parsed.textOverrides)) {
        const ck = cleanText(k, 60);
        const cv = cleanText(v, 300);
        if (ck && cv) textOverrides[ck] = cv;
      }
    }

    return {
      themePreset:
        parsed.themePreset && validThemes.includes(parsed.themePreset)
          ? parsed.themePreset
          : DEFAULT_LAYOUT_CONFIG.themePreset,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_LAYOUT_CONFIG.soundEnabled,
      pupilGridCols: parsed.pupilGridCols === 2 ? 2 : parsed.pupilGridCols === 3 ? 3 : 4,
      summaryGridCols: parsed.summaryGridCols === 2 ? 2 : parsed.summaryGridCols === 3 ? 3 : 4,
      dashboardColumns: parsed.dashboardColumns === 1 ? 1 : 2,
      customGridCols: parsed.customGridCols === 1 ? 1 : parsed.customGridCols === 3 ? 3 : 2,
      showHeroBanner:
        typeof parsed.showHeroBanner === 'boolean' ? parsed.showHeroBanner : true,
      showSummaryCards:
        typeof parsed.showSummaryCards === 'boolean' ? parsed.showSummaryCards : true,
      showSpotlight:
        typeof parsed.showSpotlight === 'boolean' ? parsed.showSpotlight : true,
      showNotices:
        typeof parsed.showNotices === 'boolean' ? parsed.showNotices : true,
      showAnnouncementFeed:
        typeof parsed.showAnnouncementFeed === 'boolean'
          ? parsed.showAnnouncementFeed
          : true,
      dashboardOrder:
        Array.isArray(parsed.dashboardOrder) && parsed.dashboardOrder.length === 3
          ? parsed.dashboardOrder
          : DEFAULT_LAYOUT_CONFIG.dashboardOrder,
      pupilSectionOrder:
        Array.isArray(parsed.pupilSectionOrder) && parsed.pupilSectionOrder.length === 3
          ? parsed.pupilSectionOrder
          : DEFAULT_LAYOUT_CONFIG.pupilSectionOrder,
      parentSectionOrder:
        Array.isArray(parsed.parentSectionOrder) && parsed.parentSectionOrder.length === 3
          ? parsed.parentSectionOrder
          : DEFAULT_LAYOUT_CONFIG.parentSectionOrder,
      customSubjects,
      customMaterialTypes,
      customBlocks,
      textOverrides,
      heroTitleOverride: cleanText(parsed.heroTitleOverride, 120) || undefined,
      heroSubtitleOverride: cleanText(parsed.heroSubtitleOverride, 300) || undefined,
    };
  } catch {
    return DEFAULT_LAYOUT_CONFIG;
  }
}

function getPublicState(db: DatabaseSync, includePrivateFeedback = false): PublicHubState {
  const settings = db
    .prepare(
      'SELECT class_name, school_name, year, teacher_name, teacher_pin, layout_config_json FROM class_settings WHERE id = 1'
    )
    .get() as {
    class_name: string;
    school_name: string;
    year: string;
    teacher_name: string;
    teacher_pin: string;
    layout_config_json: string;
  };

  const classInfo: ClassInfo = {
    className: settings.class_name,
    schoolName: settings.school_name,
    year: settings.year,
    teacherName: settings.teacher_name,
  };

  const layoutConfig = parseLayoutConfig(settings.layout_config_json);

  const skillRows = db
    .prepare(
      'SELECT id, type, delta, label_en, label_ms, badge FROM reward_skills ORDER BY sort_order ASC, label_en ASC'
    )
    .all() as {
    id: string;
    type: string;
    delta: number;
    label_en: string;
    label_ms: string;
    badge: string | null;
  }[];

  const rewardSkills: RewardSkill[] = skillRows.map((s) => ({
    id: s.id,
    type: s.type === 'needs_work' ? 'needs_work' : 'positive',
    delta: s.delta,
    labelEn: s.label_en,
    labelMs: s.label_ms,
    badge: s.badge ?? undefined,
  }));

  const badgeRows = db
    .prepare(
      'SELECT id, name_en, name_ms, earned_desc_en, earned_desc_ms, how_to_earn_en, how_to_earn_ms, bg_class, accent_hex, icon_type FROM badge_definitions ORDER BY sort_order ASC, name_en ASC'
    )
    .all() as {
    id: string;
    name_en: string;
    name_ms: string;
    earned_desc_en: string;
    earned_desc_ms: string;
    how_to_earn_en: string;
    how_to_earn_ms: string;
    bg_class: string;
    accent_hex: string;
    icon_type: string;
  }[];

  const badgeDefinitions: BadgeDefinition[] = badgeRows.map((b) => ({
    id: b.id,
    nameEn: b.name_en,
    nameMs: b.name_ms,
    earnedDescEn: b.earned_desc_en,
    earnedDescMs: b.earned_desc_ms,
    howToEarnEn: b.how_to_earn_en,
    howToEarnMs: b.how_to_earn_ms,
    bgClass: b.bg_class,
    accentHex: b.accent_hex,
    iconType: VALID_BADGE_ICONS.includes(b.icon_type as BadgeIconType)
      ? (b.icon_type as BadgeIconType)
      : 'trophy',
  }));

  const pupilRows = db
    .prepare(
      'SELECT id, name, nickname, avatar_key, photo_url, secret_code, points, badges_json FROM pupils ORDER BY sort_order ASC, name ASC'
    )
    .all() as {
    id: string;
    name: string;
    nickname: string;
    avatar_key: string;
    photo_url: string | null;
    secret_code: string | null;
    points: number;
    badges_json: string;
  }[];

  const pupils: Pupil[] = pupilRows.map((r) => {
    let badges: string[] = [];
    try {
      badges = JSON.parse(r.badges_json) as string[];
    } catch {
      badges = [];
    }
    return {
      id: r.id,
      name: r.name,
      nickname: r.nickname,
      avatarKey: VALID_AVATARS.includes(r.avatar_key as AvatarKey)
        ? (r.avatar_key as AvatarKey)
        : 'owl',
      photoUrl: r.photo_url ?? undefined,
      secretCode: includePrivateFeedback ? (r.secret_code ?? undefined) : undefined,
      points: r.points,
      badges,
    };
  });

  const behaviourRows = db
    .prepare(
      'SELECT id, pupil_id, type, category, points_delta, note, author_name, created_at FROM behaviour_logs ORDER BY created_at DESC'
    )
    .all() as {
    id: string;
    pupil_id: string;
    type: string;
    category: string;
    points_delta: number;
    note: string;
    author_name: string;
    created_at: string;
  }[];

  // Keep negative/needs-work behaviour logs private unless teacher PIN is verified (or parent verifies pupil secret code)
  const behaviourLogs: BehaviourEntry[] = behaviourRows
    .map((r) => ({
      id: r.id,
      pupilId: r.pupil_id,
      type: (
        r.type === 'needs_work'
          ? 'needs_work'
          : r.type === 'reminder'
          ? 'reminder'
          : 'positive'
      ) as BehaviourEntry['type'],
      category: r.category,
      pointsDelta: r.points_delta,
      note: r.note,
      authorName: r.author_name,
      createdAt: r.created_at,
    }))
    .filter((entry) => includePrivateFeedback || entry.type === 'positive');

  const taskRows = db
    .prepare(
      'SELECT id, title, subject, type, instructions, due_date, resource_url, resource_label, attachment_name, attachment_url, created_at FROM tasks ORDER BY created_at DESC'
    )
    .all() as {
    id: string;
    title: string;
    subject: string;
    type: string;
    instructions: string;
    due_date: string;
    resource_url: string | null;
    resource_label: string | null;
    attachment_name: string | null;
    attachment_url: string | null;
    created_at: string;
  }[];

  const tasks: HomeworkTask[] = taskRows.map((r) => ({
    id: r.id,
    title: r.title,
    subject: r.subject as TaskSubject,
    type: r.type as TaskKind,
    instructions: r.instructions,
    dueDate: r.due_date,
    resourceUrl: r.resource_url ?? undefined,
    resourceLabel: r.resource_label ?? undefined,
    attachmentName: r.attachment_name ?? undefined,
    attachmentUrl: r.attachment_url ?? undefined,
    createdAt: r.created_at,
  }));

  const subRows = db
    .prepare(
      'SELECT id, task_id, pupil_id, status, note, link, marks, attachment_name, attachment_url, submitted_at FROM submissions ORDER BY submitted_at DESC'
    )
    .all() as {
    id: string;
    task_id: string;
    pupil_id: string;
    status: string;
    note: string | null;
    link: string | null;
    marks: string | null;
    attachment_name: string | null;
    attachment_url: string | null;
    submitted_at: string;
  }[];

  const submissions: HomeworkSubmission[] = subRows.map((r) => ({
    id: r.id,
    taskId: r.task_id,
    pupilId: r.pupil_id,
    status: 'done',
    note: r.note ?? undefined,
    link: r.link ?? undefined,
    marks: r.marks ?? undefined,
    attachmentName: r.attachment_name ?? undefined,
    attachmentUrl: r.attachment_url ?? undefined,
    submittedAt: r.submitted_at,
  }));

  // Reactions map
  const reactionRows = db
    .prepare('SELECT target_type, target_id, emoji, count FROM reactions WHERE count > 0')
    .all() as { target_type: string; target_id: string; emoji: string; count: number }[];
  const reactionMap = new Map<string, Record<string, number>>();
  for (const r of reactionRows) {
    const key = `${r.target_type}:${r.target_id}`;
    const existingObj = reactionMap.get(key) ?? {};
    existingObj[r.emoji] = r.count;
    reactionMap.set(key, existingObj);
  }

  const commentRows = db
    .prepare(
      'SELECT id, post_id, author_name, is_anonymous, author_role, text, created_at FROM feed_comments ORDER BY created_at ASC'
    )
    .all() as {
    id: string;
    post_id: string;
    author_name: string;
    is_anonymous: number;
    author_role: string;
    text: string;
    created_at: string;
  }[];

  const commentsByPost = new Map<string, FeedComment[]>();
  for (const c of commentRows) {
    const list = commentsByPost.get(c.post_id) ?? [];
    list.push({
      id: c.id,
      authorName: c.author_name,
      isAnonymous: Boolean(c.is_anonymous),
      authorRole: c.author_role as UserRoleLabel,
      text: c.text,
      createdAt: c.created_at,
    });
    commentsByPost.set(c.post_id, list);
  }

  const postRows = db
    .prepare(
      'SELECT id, title, caption, media_type, media_url, media_name, author_name, is_pinned, created_at FROM feed_posts ORDER BY is_pinned DESC, created_at DESC'
    )
    .all() as {
    id: string;
    title: string;
    caption: string;
    media_type: string;
    media_url: string | null;
    media_name: string | null;
    author_name: string;
    is_pinned: number;
    created_at: string;
  }[];

  const feedPosts: FeedPost[] = postRows.map((r) => ({
    id: r.id,
    title: r.title,
    caption: r.caption,
    mediaType:
      r.media_type === 'image' || r.media_type === 'video' || r.media_type === 'file'
        ? r.media_type
        : 'none',
    mediaUrl: r.media_url ?? undefined,
    mediaName: r.media_name ?? undefined,
    authorName: r.author_name,
    isPinned: Boolean(r.is_pinned),
    createdAt: r.created_at,
    comments: commentsByPost.get(r.id) ?? [],
    reactions: reactionMap.get(`post:${r.id}`) ?? {},
  }));

  const annRows = db
    .prepare(
      'SELECT id, title, message, date_label, created_at FROM announcements ORDER BY created_at DESC'
    )
    .all() as {
    id: string;
    title: string;
    message: string;
    date_label: string;
    created_at: string;
  }[];

  const announcements: Announcement[] = annRows.map((r) => ({
    id: r.id,
    title: r.title,
    message: r.message,
    dateLabel: r.date_label,
    createdAt: r.created_at,
    reactions: reactionMap.get(`notice:${r.id}`) ?? {},
  }));

  const fbCountRow = db.prepare('SELECT COUNT(*) AS c FROM parent_feedback').get() as { c: number };
  let parentFeedback: ParentFeedback[] = [];
  if (includePrivateFeedback) {
    const fbRows = db
      .prepare(
        'SELECT id, sender_name, is_anonymous, pupil_name, category, urgency, is_private, tracking_code, message, status, teacher_reply, created_at FROM parent_feedback ORDER BY created_at DESC'
      )
      .all() as {
      id: string;
      sender_name: string;
      is_anonymous: number;
      pupil_name: string | null;
      category: string;
      urgency: string | null;
      is_private: number | null;
      tracking_code: string | null;
      message: string;
      status: string;
      teacher_reply: string | null;
      created_at: string;
    }[];

    parentFeedback = fbRows.map((r) => ({
      id: r.id,
      senderName: r.sender_name,
      isAnonymous: Boolean(r.is_anonymous),
      pupilName: r.pupil_name ?? undefined,
      category: r.category as FeedbackCategory,
      urgency: r.urgency === 'Urgent' ? 'Urgent' : 'Normal',
      isPrivate: r.is_private === 0 ? false : true,
      trackingCode: r.tracking_code ?? undefined,
      message: r.message,
      status: r.status === 'Replied' ? 'Replied' : r.status === 'Reviewed' ? 'Reviewed' : 'New',
      teacherReply: r.teacher_reply ?? undefined,
      createdAt: r.created_at,
    }));
  }

  return {
    classInfo,
    layoutConfig,
    rewardSkills,
    badgeDefinitions,
    isDefaultPin: settings.teacher_pin === '1234',
    dbStats: {
      engine: 'SQLite (abubakar_hub.db)',
      pupils: pupils.length,
      behaviourLogs: behaviourLogs.length,
      tasks: tasks.length,
      feedPosts: feedPosts.length,
      parentFeedback: fbCountRow?.c ?? 0,
      announcements: announcements.length,
    },
    pupils,
    behaviourLogs,
    tasks,
    submissions,
    feedPosts,
    announcements,
    parentFeedback,
  };
}

async function startServer() {
  const db = initDatabase();

  const app = express();
  app.use(express.json({ limit: '30mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  const requireTeacherPin = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const provided = cleanText(req.header('x-teacher-pin'), 12);
    if (!provided || provided !== getTeacherPin(db)) {
      res.status(401).json({ error: 'Invalid or missing Teacher PIN.' });
      return;
    }
    next();
  };

  const hasValidPinHeader = (req: express.Request): boolean => {
    const provided = cleanText(req.header('x-teacher-pin'), 12);
    return Boolean(provided && provided === getTeacherPin(db));
  };

  app.get('/api/hub', (req, res) => {
    res.json(getPublicState(db, hasValidPinHeader(req)));
  });

  app.post('/api/pupil/upload', (req, res) => {
    const filename = cleanText(req.body?.filename, 140) || 'pupil-work.bin';
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
    if (!dataBase64) {
      res.status(400).json({ error: 'No file data received.' });
      return;
    }

    const stripped = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(stripped, 'base64');
    if (buffer.length > 12 * 1024 * 1024) {
      res.status(400).json({ error: 'File must be smaller than 12 MB.' });
      return;
    }

    const ext = path.extname(filename).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12) || '.bin';
    const safeBase =
      path
        .basename(filename, path.extname(filename))
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 40) || 'pupil-work';
    const storedName = `pupil-${Date.now()}-${safeBase}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, storedName), buffer);

    res.json({ url: `/uploads/${storedName}`, filename });
  });

  app.post('/api/pupil/submit-task', (req, res) => {
    const taskId = cleanText(req.body?.taskId, 80);
    const pupilId = cleanText(req.body?.pupilId, 80);
    const note = cleanText(req.body?.note, 400);
    const link = cleanText(req.body?.link, 500);
    const marks = cleanText(req.body?.marks, 40);
    const attachmentName = cleanText(req.body?.attachmentName, 140);
    const attachmentUrl = cleanText(req.body?.attachmentUrl, 500);
    const remove = Boolean(req.body?.remove);

    const taskExists = db.prepare('SELECT id FROM tasks WHERE id = ?').get(taskId);
    const pupilExists = db.prepare('SELECT id FROM pupils WHERE id = ?').get(pupilId);
    if (!taskExists || !pupilExists) {
      res.status(400).json({ error: 'Material or pupil not found.' });
      return;
    }

    if (remove) {
      db.prepare('DELETE FROM submissions WHERE task_id = ? AND pupil_id = ?').run(taskId, pupilId);
      res.json(getPublicState(db, hasValidPinHeader(req)));
      return;
    }

    const existing = db
      .prepare('SELECT id FROM submissions WHERE task_id = ? AND pupil_id = ?')
      .get(taskId, pupilId) as { id: string } | undefined;

    if (existing) {
      db.prepare(
        'UPDATE submissions SET note = ?, link = ?, marks = ?, attachment_name = ?, attachment_url = ?, submitted_at = ? WHERE id = ?'
      ).run(
        note || null,
        link || null,
        marks || null,
        attachmentName || null,
        attachmentUrl || null,
        new Date().toISOString(),
        existing.id
      );
    } else {
      db.prepare(
        'INSERT INTO submissions (id, task_id, pupil_id, status, note, link, marks, attachment_name, attachment_url, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(
        newId('sub'),
        taskId,
        pupilId,
        'done',
        note || null,
        link || null,
        marks || null,
        attachmentName || null,
        attachmentUrl || null,
        new Date().toISOString()
      );
    }

    res.json(getPublicState(db, hasValidPinHeader(req)));
  });

  // Verify a pupil's Parent Secret Code to unlock negative / needs-work behaviour logs
  app.post('/api/parent/verify-pupil-code', (req, res) => {
    const pupilId = cleanText(req.body?.pupilId, 80);
    const secretCode = cleanText(req.body?.secretCode, 30).toUpperCase();
    if (!pupilId || !secretCode) {
      res.status(400).json({ ok: false, error: 'Secret code is required.' });
      return;
    }

    const pupil = db
      .prepare('SELECT id, secret_code FROM pupils WHERE id = ?')
      .get(pupilId) as { id: string; secret_code: string | null } | undefined;

    if (!pupil || !pupil.secret_code || pupil.secret_code.toUpperCase() !== secretCode) {
      res.status(401).json({ ok: false, error: 'Incorrect secret code for this pupil.' });
      return;
    }

    const negRows = db
      .prepare(
        "SELECT id, pupil_id, type, category, points_delta, note, author_name, created_at FROM behaviour_logs WHERE pupil_id = ? AND type IN ('needs_work', 'reminder') ORDER BY created_at DESC"
      )
      .all(pupilId) as {
      id: string;
      pupil_id: string;
      type: string;
      category: string;
      points_delta: number;
      note: string;
      author_name: string;
      created_at: string;
    }[];

    const logs: BehaviourEntry[] = negRows.map((r) => ({
      id: r.id,
      pupilId: r.pupil_id,
      type: r.type === 'reminder' ? 'reminder' : 'needs_work',
      category: r.category,
      pointsDelta: r.points_delta,
      note: r.note,
      authorName: r.author_name,
      createdAt: r.created_at,
    }));

    res.json({ ok: true, logs });
  });

  // Pupil Profile Photo upload or removal (alongside pixel avatar)
  app.post('/api/pupil/:pupilId/photo', (req, res) => {
    const pupilId = cleanText(req.params.pupilId, 80);
    const pupil = db.prepare('SELECT id FROM pupils WHERE id = ?').get(pupilId) as { id: string } | undefined;
    if (!pupil) {
      res.status(404).json({ error: 'Pupil not found.' });
      return;
    }

    if (req.body?.remove) {
      db.prepare('UPDATE pupils SET photo_url = NULL WHERE id = ?').run(pupilId);
      res.json(getPublicState(db, hasValidPinHeader(req)));
      return;
    }

    const directUrl = cleanText(req.body?.photoUrl, 500);
    if (directUrl && (directUrl.startsWith('/uploads/') || directUrl.startsWith('http://') || directUrl.startsWith('https://'))) {
      db.prepare('UPDATE pupils SET photo_url = ? WHERE id = ?').run(directUrl, pupilId);
      res.json(getPublicState(db, hasValidPinHeader(req)));
      return;
    }

    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
    const filename = cleanText(req.body?.filename, 140) || 'pupil-photo.jpg';
    if (!dataBase64) {
      res.status(400).json({ error: 'Please select an image file.' });
      return;
    }

    const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i.exec(dataBase64);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPG, GIF, or WEBP photos are allowed.' });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 6 * 1024 * 1024) {
      res.status(400).json({ error: 'Profile photo must be smaller than 6 MB.' });
      return;
    }

    const extFromMime = match[1].toLowerCase().includes('png')
      ? '.png'
      : match[1].toLowerCase().includes('webp')
      ? '.webp'
      : match[1].toLowerCase().includes('gif')
      ? '.gif'
      : '.jpg';
    const safeBase =
      path
        .basename(filename, path.extname(filename))
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 30) || 'pupil';
    const storedName = `avatar-${Date.now()}-${safeBase}${extFromMime}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, storedName), buffer);

    const url = `/uploads/${storedName}`;
    db.prepare('UPDATE pupils SET photo_url = ? WHERE id = ?').run(url, pupilId);
    res.json(getPublicState(db, hasValidPinHeader(req)));
  });

  // Emoji Reactions for posts & notices
  app.post('/api/reactions', (req, res) => {
    const targetType = req.body?.targetType === 'notice' ? 'notice' : 'post';
    const targetId = cleanText(req.body?.targetId, 80);
    const emoji = cleanText(req.body?.emoji, 12);
    const delta = req.body?.delta === -1 ? -1 : 1;

    if (!targetId || !(REACTION_EMOJIS as readonly string[]).includes(emoji)) {
      res.status(400).json({ error: 'Invalid reaction.' });
      return;
    }

    const existing = db
      .prepare('SELECT count FROM reactions WHERE target_type = ? AND target_id = ? AND emoji = ?')
      .get(targetType, targetId, emoji) as { count: number } | undefined;

    if (!existing && delta > 0) {
      db.prepare('INSERT INTO reactions (target_type, target_id, emoji, count) VALUES (?, ?, ?, 1)').run(
        targetType,
        targetId,
        emoji
      );
    } else if (existing) {
      const nextCount = Math.max(0, existing.count + delta);
      db.prepare('UPDATE reactions SET count = ? WHERE target_type = ? AND target_id = ? AND emoji = ?').run(
        nextCount,
        targetType,
        targetId,
        emoji
      );
    }

    res.json(getPublicState(db, hasValidPinHeader(req)));
  });

  app.post('/api/feed/:postId/comments', (req, res) => {
    const postId = cleanText(req.params.postId, 80);
    const post = db.prepare('SELECT id FROM feed_posts WHERE id = ?').get(postId);
    if (!post) {
      res.status(404).json({ error: 'Announcement post not found.' });
      return;
    }

    const isAnonymous = Boolean(req.body?.isAnonymous);
    const rawName = cleanText(req.body?.authorName, 80);
    const authorName = isAnonymous ? 'Anonymous' : rawName || 'Anonymous';
    const text = cleanText(req.body?.text, 500);
    const allowedRoles: UserRoleLabel[] = ['Pupil', 'Parent', 'Teacher', 'Visitor'];
    const roleInput = cleanText(req.body?.authorRole, 20) as UserRoleLabel;
    const authorRole: UserRoleLabel = allowedRoles.includes(roleInput) ? roleInput : 'Visitor';

    if (!text) {
      res.status(400).json({ error: 'Please write a comment before posting.' });
      return;
    }

    db.prepare(
      'INSERT INTO feed_comments (id, post_id, author_name, is_anonymous, author_role, text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(newId('com'), postId, authorName, isAnonymous ? 1 : 0, authorRole, text, new Date().toISOString());

    res.json(getPublicState(db, hasValidPinHeader(req)));
  });

  // Safe & Private Parent Feedback submission (returns secret tracking code, does NOT expose feedback list)
  app.post('/api/feedback', (req, res) => {
    const isAnonymous = Boolean(req.body?.isAnonymous);
    const rawName = cleanText(req.body?.senderName, 80);
    const senderName = isAnonymous ? 'Anonymous Parent' : rawName || 'Anonymous Parent';
    const pupilName = isAnonymous ? '' : cleanText(req.body?.pupilName, 80);
    const message = cleanText(req.body?.message, 1000);
    const allowedCategories: FeedbackCategory[] = ['Feedback', 'Question', 'Concern', 'Suggestion'];
    const catInput = cleanText(req.body?.category, 30) as FeedbackCategory;
    const category: FeedbackCategory = allowedCategories.includes(catInput) ? catInput : 'Feedback';
    const urgency = req.body?.urgency === 'Urgent' ? 'Urgent' : 'Normal';

    if (!message) {
      res.status(400).json({ error: 'Please write your message before sending.' });
      return;
    }

    const trackingCode = generateTrackingCode();
    db.prepare(
      'INSERT INTO parent_feedback (id, sender_name, is_anonymous, pupil_name, category, urgency, is_private, tracking_code, message, status, teacher_reply, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)'
    ).run(
      newId('fb'),
      senderName,
      isAnonymous ? 1 : 0,
      pupilName || null,
      category,
      urgency,
      trackingCode,
      message,
      'New',
      null,
      new Date().toISOString()
    );

    res.json({
      ok: true,
      trackingCode,
      hub: getPublicState(db, hasValidPinHeader(req)),
    });
  });

  // Private Reply Lookup using Secret Tracking Code (single-item confidential lookup)
  app.post('/api/feedback/lookup', (req, res) => {
    const code = cleanText(req.body?.trackingCode, 20).toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Please enter a secret tracking code.' });
      return;
    }

    const row = db
      .prepare(
        'SELECT tracking_code, category, urgency, status, message, teacher_reply, created_at FROM parent_feedback WHERE UPPER(tracking_code) = ?'
      )
      .get(code) as
      | {
          tracking_code: string;
          category: string;
          urgency: string | null;
          status: string;
          message: string;
          teacher_reply: string | null;
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Code not found.' });
      return;
    }

    const result: FeedbackLookupResult = {
      trackingCode: row.tracking_code,
      category: row.category as FeedbackCategory,
      urgency: row.urgency === 'Urgent' ? 'Urgent' : 'Normal',
      status: row.status === 'Replied' ? 'Replied' : row.status === 'Reviewed' ? 'Reviewed' : 'New',
      message: row.message,
      teacherReply: row.teacher_reply ?? undefined,
      createdAt: row.created_at,
    };

    res.json(result);
  });

  app.post('/api/admin/verify-pin', (req, res) => {
    const pin = cleanText(req.body?.pin, 12);
    if (pin === getTeacherPin(db)) {
      res.json({ ok: true, hub: getPublicState(db, true) });
    } else {
      res.status(401).json({ ok: false, error: 'Incorrect 4-digit PIN.' });
    }
  });

  app.post('/api/admin/upload', requireTeacherPin, (req, res) => {
    const filename = cleanText(req.body?.filename, 140) || 'upload.bin';
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
    if (!dataBase64) {
      res.status(400).json({ error: 'No file data received.' });
      return;
    }
    const stripped = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(stripped, 'base64');
    if (buffer.length > 22 * 1024 * 1024) {
      res.status(400).json({ error: 'File is too large (maximum 20 MB).' });
      return;
    }

    const ext = path.extname(filename).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12) || '.bin';
    const safeBase =
      path
        .basename(filename, path.extname(filename))
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 40) || 'file';
    const storedName = `${Date.now()}-${safeBase}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, storedName), buffer);

    res.json({ url: `/uploads/${storedName}`, filename });
  });

  app.get('/api/admin/export-db', requireTeacherPin, (_req, res) => {
    const snapshot = getPublicState(db, true);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="abu-bakar-hub-database-backup.json"');
    res.send(JSON.stringify(snapshot, null, 2));
  });

  app.post('/api/admin/change-pin', requireTeacherPin, (req, res) => {
    const newPin = cleanText(req.body?.newPin, 4);
    if (!/^\d{4}$/.test(newPin)) {
      res.status(400).json({ error: 'PIN must be exactly 4 digits (0-9).' });
      return;
    }
    db.prepare('UPDATE class_settings SET teacher_pin = ? WHERE id = 1').run(newPin);
    res.json(getPublicState(db, true));
  });

  // Update class info, layout config, custom subjects & custom material types
  app.patch('/api/admin/class-info', requireTeacherPin, (req, res) => {
    const current = db
      .prepare('SELECT class_name, school_name, year, teacher_name, layout_config_json FROM class_settings WHERE id = 1')
      .get() as {
      class_name: string;
      school_name: string;
      year: string;
      teacher_name: string;
      layout_config_json: string;
    };

    const nextClassName = cleanText(req.body?.className, 80) || current.class_name;
    const nextSchoolName = cleanText(req.body?.schoolName, 80) || current.school_name;
    const nextYear = cleanText(req.body?.year, 10) || current.year;
    const nextTeacherName = cleanText(req.body?.teacherName, 80) || current.teacher_name;

    let nextLayoutJson = current.layout_config_json;
    if (req.body?.layoutConfig && typeof req.body.layoutConfig === 'object') {
      const merged = parseLayoutConfig(
        JSON.stringify({
          ...parseLayoutConfig(current.layout_config_json),
          ...req.body.layoutConfig,
        })
      );
      nextLayoutJson = JSON.stringify(merged);
    }

    db.prepare(
      'UPDATE class_settings SET class_name = ?, school_name = ?, year = ?, teacher_name = ?, layout_config_json = ? WHERE id = 1'
    ).run(nextClassName, nextSchoolName, nextYear, nextTeacherName, nextLayoutJson);

    res.json(getPublicState(db, true));
  });

  // Add custom subject or custom material type quickly
  app.post('/api/admin/options', requireTeacherPin, (req, res) => {
    const kind = req.body?.kind === 'materialType' ? 'materialType' : 'subject';
    const value = cleanText(req.body?.value, 70);
    if (!value) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }

    const row = db.prepare('SELECT layout_config_json FROM class_settings WHERE id = 1').get() as {
      layout_config_json: string;
    };
    const cfg = parseLayoutConfig(row.layout_config_json);

    if (kind === 'subject') {
      const existsDefault = (DEFAULT_YEAR1_SUBJECTS as readonly string[]).some(
        (s) => s.toLowerCase() === value.toLowerCase()
      );
      if (!existsDefault && !cfg.customSubjects.some((s) => s.toLowerCase() === value.toLowerCase())) {
        cfg.customSubjects = [...cfg.customSubjects, value];
      }
    } else {
      const existsDefault = (DEFAULT_MATERIAL_TYPES as readonly string[]).some(
        (m) => m.toLowerCase() === value.toLowerCase()
      );
      if (!existsDefault && !cfg.customMaterialTypes.some((m) => m.toLowerCase() === value.toLowerCase())) {
        cfg.customMaterialTypes = [...cfg.customMaterialTypes, value];
      }
    }

    db.prepare('UPDATE class_settings SET layout_config_json = ? WHERE id = 1').run(
      JSON.stringify(cfg)
    );
    res.json(getPublicState(db, true));
  });

  // Reward Skills CRUD
  app.post('/api/admin/skills', requireTeacherPin, (req, res) => {
    const type = req.body?.type === 'needs_work' ? 'needs_work' : 'positive';
    const deltaRaw = Number(req.body?.delta);
    const delta = Number.isFinite(deltaRaw) ? Math.max(-20, Math.min(20, Math.round(deltaRaw))) : type === 'positive' ? 1 : -1;
    const labelEn = cleanText(req.body?.labelEn, 50);
    const labelMs = cleanText(req.body?.labelMs, 50) || labelEn;
    const badge = cleanText(req.body?.badge, 40);

    if (!labelEn) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM reward_skills').get() as { m: number };
    db.prepare(
      'INSERT INTO reward_skills (id, type, delta, label_en, label_ms, badge, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(newId('skill'), type, delta, labelEn, labelMs, badge || null, (maxOrder?.m ?? 0) + 1);

    res.json(getPublicState(db, true));
  });

  app.delete('/api/admin/skills/:id', requireTeacherPin, (req, res) => {
    db.prepare('DELETE FROM reward_skills WHERE id = ?').run(req.params.id);
    res.json(getPublicState(db, true));
  });

  // Badge Definitions CRUD (Teacher can add, edit, or delete earnable badges + how to earn)
  app.post('/api/admin/badges', requireTeacherPin, (req, res) => {
    const nameEn = cleanText(req.body?.nameEn, 40);
    const nameMs = cleanText(req.body?.nameMs, 40) || nameEn;
    const howToEarnEn = cleanText(req.body?.howToEarnEn, 240);
    const howToEarnMs = cleanText(req.body?.howToEarnMs, 240) || howToEarnEn;
    const earnedDescEn = cleanText(req.body?.earnedDescEn, 240) || `Earned for achieving: ${nameEn}!`;
    const earnedDescMs = cleanText(req.body?.earnedDescMs, 240) || `Dianugerahkan atas pencapaian: ${nameMs}!`;
    const bgClass = cleanText(req.body?.bgClass, 40) || 'bg-amber-200';
    const accentHex = cleanText(req.body?.accentHex, 20) || '#D97706';
    const rawIcon = cleanText(req.body?.iconType, 20) as BadgeIconType;
    const iconType: BadgeIconType = VALID_BADGE_ICONS.includes(rawIcon) ? rawIcon : 'trophy';

    if (!nameEn || !howToEarnEn) {
      res.status(400).json({ error: 'Badge name and how to achieve it are required.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM badge_definitions WHERE LOWER(id) = LOWER(?)')
      .get(nameEn) as { id: string } | undefined;
    if (existing) {
      res.status(400).json({ error: 'A badge with this name already exists.' });
      return;
    }

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM badge_definitions').get() as { m: number };
    db.prepare(
      `INSERT INTO badge_definitions (id, name_en, name_ms, earned_desc_en, earned_desc_ms, how_to_earn_en, how_to_earn_ms, bg_class, accent_hex, icon_type, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      nameEn,
      nameEn,
      nameMs,
      earnedDescEn,
      earnedDescMs,
      howToEarnEn,
      howToEarnMs,
      bgClass,
      accentHex,
      iconType,
      (maxOrder?.m ?? 0) + 1
    );

    res.json(getPublicState(db, true));
  });

  app.patch('/api/admin/badges/:id', requireTeacherPin, (req, res) => {
    const existing = db
      .prepare('SELECT * FROM badge_definitions WHERE id = ?')
      .get(req.params.id) as {
      id: string;
      name_en: string;
      name_ms: string;
      earned_desc_en: string;
      earned_desc_ms: string;
      how_to_earn_en: string;
      how_to_earn_ms: string;
      bg_class: string;
      accent_hex: string;
      icon_type: string;
    } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Badge not found.' });
      return;
    }

    const nameEn = cleanText(req.body?.nameEn, 40) || existing.name_en;
    const nameMs = cleanText(req.body?.nameMs, 40) || existing.name_ms;
    const howToEarnEn = cleanText(req.body?.howToEarnEn, 240) || existing.how_to_earn_en;
    const howToEarnMs = cleanText(req.body?.howToEarnMs, 240) || existing.how_to_earn_ms;
    const earnedDescEn = cleanText(req.body?.earnedDescEn, 240) || existing.earned_desc_en;
    const earnedDescMs = cleanText(req.body?.earnedDescMs, 240) || existing.earned_desc_ms;
    const bgClass = cleanText(req.body?.bgClass, 40) || existing.bg_class;
    const accentHex = cleanText(req.body?.accentHex, 20) || existing.accent_hex;
    const rawIcon = cleanText(req.body?.iconType, 20) as BadgeIconType;
    const iconType: BadgeIconType = VALID_BADGE_ICONS.includes(rawIcon)
      ? rawIcon
      : (existing.icon_type as BadgeIconType);

    db.prepare(
      `UPDATE badge_definitions SET name_en = ?, name_ms = ?, earned_desc_en = ?, earned_desc_ms = ?, how_to_earn_en = ?, how_to_earn_ms = ?, bg_class = ?, accent_hex = ?, icon_type = ? WHERE id = ?`
    ).run(
      nameEn,
      nameMs,
      earnedDescEn,
      earnedDescMs,
      howToEarnEn,
      howToEarnMs,
      bgClass,
      accentHex,
      iconType,
      existing.id
    );

    res.json(getPublicState(db, true));
  });

  app.delete('/api/admin/badges/:id', requireTeacherPin, (req, res) => {
    const badgeId = req.params.id;
    db.prepare('DELETE FROM badge_definitions WHERE id = ?').run(badgeId);
    res.json(getPublicState(db, true));
  });

  // Pupils CRUD
  app.post('/api/admin/pupils', requireTeacherPin, (req, res) => {
    const name = cleanText(req.body?.name, 100);
    const nickname = cleanText(req.body?.nickname, 30) || name.split(' ')[0] || 'Star';
    const avatarInput = cleanText(req.body?.avatarKey, 20) as AvatarKey;
    const avatarKey = VALID_AVATARS.includes(avatarInput) ? avatarInput : 'owl';
    const photoUrl = cleanText(req.body?.photoUrl, 500) || null;
    const points = Math.max(0, Math.min(9999, Number(req.body?.points) || 0));
    const badgesRaw = Array.isArray(req.body?.badges) ? req.body.badges : [];
    const badges = badgesRaw.map((b: unknown) => cleanText(b, 40)).filter(Boolean).slice(0, 8);

    if (!name) {
      res.status(400).json({ error: 'Pupil name is required.' });
      return;
    }

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM pupils').get() as { m: number };
    db.prepare(
      'INSERT INTO pupils (id, name, nickname, avatar_key, photo_url, secret_code, points, badges_json, streak_days, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      newId('pupil'),
      name,
      nickname,
      avatarKey,
      photoUrl,
      generatePupilSecretCode(),
      points,
      JSON.stringify(badges.length > 0 ? badges : ['New Star']),
      1,
      (maxOrder?.m ?? 0) + 1
    );

    res.json(getPublicState(db, true));
  });

  app.post('/api/admin/pupils/:id/regenerate-code', requireTeacherPin, (req, res) => {
    const id = req.params.id;
    const pupil = db.prepare('SELECT id FROM pupils WHERE id = ?').get(id);
    if (!pupil) {
      res.status(404).json({ error: 'Pupil not found.' });
      return;
    }
    db.prepare('UPDATE pupils SET secret_code = ? WHERE id = ?').run(generatePupilSecretCode(), id);
    res.json(getPublicState(db, true));
  });

  app.patch('/api/admin/pupils/:id', requireTeacherPin, (req, res) => {
    const pupil = db.prepare('SELECT * FROM pupils WHERE id = ?').get(req.params.id) as {
      id: string;
      name: string;
      nickname: string;
      avatar_key: string;
      photo_url: string | null;
      points: number;
      badges_json: string;
    } | undefined;

    if (!pupil) {
      res.status(404).json({ error: 'Pupil not found.' });
      return;
    }

    const nextName = typeof req.body?.name === 'string' && req.body.name.trim() ? cleanText(req.body.name, 100) : pupil.name;
    const nextNick = typeof req.body?.nickname === 'string' && req.body.nickname.trim() ? cleanText(req.body.nickname, 30) : pupil.nickname;
    const nextAvatar = typeof req.body?.avatarKey === 'string' && VALID_AVATARS.includes(req.body.avatarKey as AvatarKey) ? req.body.avatarKey : pupil.avatar_key;
    const nextPhotoUrl = typeof req.body?.photoUrl === 'string' ? (cleanText(req.body.photoUrl, 500) || null) : pupil.photo_url;
    const nextPoints = typeof req.body?.points === 'number' && !Number.isNaN(req.body.points) ? Math.max(0, Math.min(9999, Math.round(req.body.points))) : pupil.points;
    const nextBadges = Array.isArray(req.body?.badges)
      ? JSON.stringify(req.body.badges.map((b: unknown) => cleanText(b, 40)).filter(Boolean).slice(0, 10))
      : pupil.badges_json;

    db.prepare('UPDATE pupils SET name = ?, nickname = ?, avatar_key = ?, photo_url = ?, points = ?, badges_json = ? WHERE id = ?').run(
      nextName,
      nextNick,
      nextAvatar,
      nextPhotoUrl,
      nextPoints,
      nextBadges,
      pupil.id
    );

    res.json(getPublicState(db, true));
  });

  app.delete('/api/admin/pupils/:id', requireTeacherPin, (req, res) => {
    const id = req.params.id;
    db.prepare('DELETE FROM pupils WHERE id = ?').run(id);
    db.prepare('DELETE FROM behaviour_logs WHERE pupil_id = ?').run(id);
    db.prepare('DELETE FROM submissions WHERE pupil_id = ?').run(id);
    res.json(getPublicState(db, true));
  });

  app.post('/api/admin/behaviour', requireTeacherPin, (req, res) => {
    const pupilId = cleanText(req.body?.pupilId, 80);
    const pupil = db
      .prepare('SELECT id, points, badges_json FROM pupils WHERE id = ?')
      .get(pupilId) as { id: string; points: number; badges_json: string } | undefined;

    if (!pupil) {
      res.status(404).json({ error: 'Pupil not found.' });
      return;
    }

    const rawType = req.body?.type;
    const type: 'positive' | 'needs_work' | 'reminder' =
      rawType === 'needs_work' ? 'needs_work' : rawType === 'reminder' ? 'reminder' : 'positive';

    const category =
      cleanText(req.body?.category, 50) ||
      (type === 'positive' ? 'Star Effort' : type === 'needs_work' ? 'Needs Focus' : 'Gentle Reminder');
    const pointsDeltaRaw = Number(req.body?.pointsDelta);
    const pointsDelta = Number.isFinite(pointsDeltaRaw) ? Math.max(-20, Math.min(20, Math.round(pointsDeltaRaw))) : 0;
    const note = cleanText(req.body?.note, 400) || `${category} (${pointsDelta >= 0 ? `+${pointsDelta}` : pointsDelta} pts)`;

    const settings = db.prepare('SELECT teacher_name FROM class_settings WHERE id = 1').get() as { teacher_name: string };
    const authorName = cleanText(req.body?.authorName, 60) || settings.teacher_name;
    const newBadge = cleanText(req.body?.awardBadge, 40);

    const nextPoints = Math.max(0, pupil.points + pointsDelta);

    let badges: string[] = [];
    try {
      badges = JSON.parse(pupil.badges_json) as string[];
    } catch {
      badges = [];
    }
    if (newBadge && !badges.includes(newBadge)) {
      badges = [newBadge, ...badges].slice(0, 10);
    }

    db.prepare('UPDATE pupils SET points = ?, badges_json = ? WHERE id = ?').run(
      nextPoints,
      JSON.stringify(badges),
      pupil.id
    );

    db.prepare(
      'INSERT INTO behaviour_logs (id, pupil_id, type, category, points_delta, note, author_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(newId('beh'), pupil.id, type, category, pointsDelta, note, authorName, new Date().toISOString());

    res.json(getPublicState(db, true));
  });

  app.post('/api/admin/behaviour/class-reward', requireTeacherPin, (req, res) => {
    const delta = Math.max(-5, Math.min(10, Math.round(Number(req.body?.pointsDelta) || 1)));
    const category = cleanText(req.body?.category, 50) || 'Whole Class Teamwork';
    const note = cleanText(req.body?.note, 300) || 'Great teamwork from 1 Saidina Abu Bakar!';
    const settings = db.prepare('SELECT teacher_name FROM class_settings WHERE id = 1').get() as { teacher_name: string };

    const allPupils = db.prepare('SELECT id, points FROM pupils').all() as { id: string; points: number }[];
    const now = new Date().toISOString();
    const updateStmt = db.prepare('UPDATE pupils SET points = ? WHERE id = ?');
    const logStmt = db.prepare(
      'INSERT INTO behaviour_logs (id, pupil_id, type, category, points_delta, note, author_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );

    for (const p of allPupils) {
      updateStmt.run(Math.max(0, p.points + delta), p.id);
      logStmt.run(newId('beh'), p.id, delta >= 0 ? 'positive' : 'needs_work', category, delta, note, settings.teacher_name, now);
    }

    res.json(getPublicState(db, true));
  });

  app.post('/api/admin/tasks', requireTeacherPin, (req, res) => {
    const title = cleanText(req.body?.title, 140);
    const instructions = cleanText(req.body?.instructions, 1200);
    const dueDate = cleanText(req.body?.dueDate, 30) || '2027-03-01';
    const subject = cleanText(req.body?.subject, 70) || 'Bahasa Melayu';
    const type = cleanText(req.body?.type, 40) || 'Homework';

    if (!title || !instructions) {
      res.status(400).json({ error: 'Title and instructions are required.' });
      return;
    }

    db.prepare(
      'INSERT INTO tasks (id, title, subject, type, instructions, due_date, resource_url, resource_label, attachment_name, attachment_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      newId('task'),
      title,
      subject,
      type,
      instructions,
      dueDate,
      cleanText(req.body?.resourceUrl, 500) || null,
      cleanText(req.body?.resourceLabel, 100) || null,
      cleanText(req.body?.attachmentName, 140) || null,
      cleanText(req.body?.attachmentUrl, 500) || null,
      new Date().toISOString()
    );

    res.json(getPublicState(db, true));
  });

  app.patch('/api/admin/tasks/:id', requireTeacherPin, (req, res) => {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as {
      id: string;
      title: string;
      subject: string;
      type: string;
      instructions: string;
      due_date: string;
      resource_url: string | null;
      resource_label: string | null;
      attachment_name: string | null;
      attachment_url: string | null;
    } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Material not found.' });
      return;
    }

    db.prepare(
      'UPDATE tasks SET title = ?, subject = ?, type = ?, instructions = ?, due_date = ?, resource_url = ?, resource_label = ?, attachment_name = ?, attachment_url = ? WHERE id = ?'
    ).run(
      cleanText(req.body?.title, 140) || existing.title,
      cleanText(req.body?.subject, 70) || existing.subject,
      cleanText(req.body?.type, 40) || existing.type,
      cleanText(req.body?.instructions, 1200) || existing.instructions,
      cleanText(req.body?.dueDate, 30) || existing.due_date,
      typeof req.body?.resourceUrl === 'string' ? cleanText(req.body.resourceUrl, 500) || null : existing.resource_url,
      typeof req.body?.resourceLabel === 'string' ? cleanText(req.body.resourceLabel, 100) || null : existing.resource_label,
      typeof req.body?.attachmentName === 'string' ? cleanText(req.body.attachmentName, 140) || null : existing.attachment_name,
      typeof req.body?.attachmentUrl === 'string' ? cleanText(req.body.attachmentUrl, 500) || null : existing.attachment_url,
      existing.id
    );

    res.json(getPublicState(db, true));
  });

  app.delete('/api/admin/tasks/:id', requireTeacherPin, (req, res) => {
    const id = req.params.id;
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    db.prepare('DELETE FROM submissions WHERE task_id = ?').run(id);
    res.json(getPublicState(db, true));
  });

  // Feed Posts Create, Edit & Delete
  app.post('/api/admin/feed', requireTeacherPin, (req, res) => {
    const title = cleanText(req.body?.title, 140);
    const caption = cleanText(req.body?.caption, 1200);
    const mediaTypeRaw = cleanText(req.body?.mediaType, 20);
    const mediaUrl = cleanText(req.body?.mediaUrl, 600);
    const mediaName = cleanText(req.body?.mediaName, 140);
    const mediaType: 'image' | 'video' | 'file' | 'none' =
      mediaUrl && (mediaTypeRaw === 'image' || mediaTypeRaw === 'video' || mediaTypeRaw === 'file')
        ? mediaTypeRaw
        : 'none';
    const settings = db.prepare('SELECT teacher_name FROM class_settings WHERE id = 1').get() as { teacher_name: string };
    const authorName = cleanText(req.body?.authorName, 60) || settings.teacher_name;
    const isPinned = req.body?.isPinned ? 1 : 0;

    if (!title || !caption) {
      res.status(400).json({ error: 'Announcement title and caption are required.' });
      return;
    }

    db.prepare(
      'INSERT INTO feed_posts (id, title, caption, media_type, media_url, media_name, author_name, is_pinned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(newId('post'), title, caption, mediaType, mediaUrl || null, mediaName || null, authorName, isPinned, new Date().toISOString());

    res.json(getPublicState(db, true));
  });

  app.patch('/api/admin/feed/:id', requireTeacherPin, (req, res) => {
    const existing = db.prepare('SELECT * FROM feed_posts WHERE id = ?').get(req.params.id) as {
      id: string;
      title: string;
      caption: string;
      media_type: string;
      media_url: string | null;
      media_name: string | null;
      is_pinned: number;
    } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Announcement post not found.' });
      return;
    }

    const title = cleanText(req.body?.title, 140) || existing.title;
    const caption = cleanText(req.body?.caption, 1200) || existing.caption;
    const mediaTypeRaw = typeof req.body?.mediaType === 'string' ? cleanText(req.body.mediaType, 20) : existing.media_type;
    const mediaUrl = typeof req.body?.mediaUrl === 'string' ? cleanText(req.body.mediaUrl, 600) : existing.media_url ?? '';
    const mediaName = typeof req.body?.mediaName === 'string' ? cleanText(req.body.mediaName, 140) : existing.media_name ?? '';
    const mediaType: 'image' | 'video' | 'file' | 'none' =
      mediaUrl && (mediaTypeRaw === 'image' || mediaTypeRaw === 'video' || mediaTypeRaw === 'file')
        ? mediaTypeRaw
        : 'none';
    const isPinned = typeof req.body?.isPinned === 'boolean' ? (req.body.isPinned ? 1 : 0) : existing.is_pinned;

    db.prepare('UPDATE feed_posts SET title = ?, caption = ?, media_type = ?, media_url = ?, media_name = ?, is_pinned = ? WHERE id = ?').run(
      title,
      caption,
      mediaType,
      mediaUrl || null,
      mediaName || null,
      isPinned,
      existing.id
    );

    res.json(getPublicState(db, true));
  });

  app.delete('/api/admin/feed/:id', requireTeacherPin, (req, res) => {
    const id = req.params.id;
    db.prepare('DELETE FROM feed_posts WHERE id = ?').run(id);
    db.prepare('DELETE FROM feed_comments WHERE post_id = ?').run(id);
    db.prepare("DELETE FROM reactions WHERE target_type = 'post' AND target_id = ?").run(id);
    res.json(getPublicState(db, true));
  });

  app.delete('/api/admin/feed/:postId/comments/:commentId', requireTeacherPin, (req, res) => {
    db.prepare('DELETE FROM feed_comments WHERE id = ? AND post_id = ?').run(req.params.commentId, req.params.postId);
    res.json(getPublicState(db, true));
  });

  app.post('/api/admin/announcements', requireTeacherPin, (req, res) => {
    const title = cleanText(req.body?.title, 120);
    const message = cleanText(req.body?.message, 600);
    const dateLabel =
      cleanText(req.body?.dateLabel, 40) ||
      new Date().toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

    if (!title || !message) {
      res.status(400).json({ error: 'Notice title and message are required.' });
      return;
    }

    db.prepare('INSERT INTO announcements (id, title, message, date_label, created_at) VALUES (?, ?, ?, ?, ?)').run(
      newId('ann'),
      title,
      message,
      dateLabel,
      new Date().toISOString()
    );

    res.json(getPublicState(db, true));
  });

  app.patch('/api/admin/announcements/:id', requireTeacherPin, (req, res) => {
    const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(req.params.id) as {
      id: string;
      title: string;
      message: string;
      date_label: string;
    } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Notice not found.' });
      return;
    }
    db.prepare('UPDATE announcements SET title = ?, message = ?, date_label = ? WHERE id = ?').run(
      cleanText(req.body?.title, 120) || existing.title,
      cleanText(req.body?.message, 600) || existing.message,
      cleanText(req.body?.dateLabel, 40) || existing.date_label,
      existing.id
    );
    res.json(getPublicState(db, true));
  });

  app.delete('/api/admin/announcements/:id', requireTeacherPin, (req, res) => {
    const id = req.params.id;
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    db.prepare("DELETE FROM reactions WHERE target_type = 'notice' AND target_id = ?").run(id);
    res.json(getPublicState(db, true));
  });

  app.patch('/api/admin/feedback/:id', requireTeacherPin, (req, res) => {
    const existing = db.prepare('SELECT id, status, teacher_reply FROM parent_feedback WHERE id = ?').get(req.params.id) as
      | { id: string; status: string; teacher_reply: string | null }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Feedback item not found.' });
      return;
    }

    const statusInput = cleanText(req.body?.status, 20);
    let nextStatus =
      statusInput === 'New' || statusInput === 'Reviewed' || statusInput === 'Replied'
        ? statusInput
        : existing.status;

    let nextReply = existing.teacher_reply;
    if (typeof req.body?.teacherReply === 'string') {
      const cleanedReply = cleanText(req.body.teacherReply, 600);
      nextReply = cleanedReply || null;
      if (cleanedReply) nextStatus = 'Replied';
    }

    db.prepare('UPDATE parent_feedback SET status = ?, teacher_reply = ? WHERE id = ?').run(
      nextStatus,
      nextReply,
      existing.id
    );

    res.json(getPublicState(db, true));
  });

  app.post('/api/admin/reset-demo', requireTeacherPin, (_req, res) => {
    const currentPin = getTeacherPin(db);
    seedDatabase(db, currentPin);
    res.json(getPublicState(db, true));
  });

  const httpServer = http.createServer(app);
  let viteServer: { middlewares: express.RequestHandler; close: () => Promise<void> } | null = null;

  if (process.env.NODE_ENV !== 'production') {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  let listenRetries = 0;
  const bindServer = () => {
    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Abu Bakar Hub server running on http://0.0.0.0:${PORT}`);
    });
  };

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && listenRetries < 6) {
      listenRetries += 1;
      setTimeout(bindServer, 400);
      return;
    }
    console.error('HTTP server error:', err);
    process.exit(1);
  });

  const shutdown = async () => {
    try {
      if (viteServer) {
        await viteServer.close();
      }
    } catch {
      // ignore
    }
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 1000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  bindServer();
}

startServer().catch((err) => {
  console.error('Failed to start Abu Bakar Hub server:', err);
  process.exit(1);
});
