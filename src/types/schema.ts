/* ==========================================================================
   Frame Sutra — Core Data Models (v1 + v2-Ready)
   ========================================================================== */

export type LessonKind = 'lesson' | 'revision' | 'practice' | 'short';
export type ResourceType = 'mindmap' | 'worksheet' | 'test_pdf' | 'solution_pdf';
export type AccessTier = 'free' | 'paid';
export type GradingMode = 'auto' | 'llm_future';

export type AvatarRole =
  | 'faculty'
  | 'librarian'
  | 'bursar'
  | 'proctor'
  | 'examiner'
  | 'quartermaster';

export type SubjectName = 'Maths' | 'Science' | 'SST' | 'English';
export type SubjectSlug = 'maths' | 'science' | 'sst' | 'english';

export interface Course {
  id: string;
  slug: string;
  class_grade: 9 | 10;
  subject: SubjectName;
  subject_slug: SubjectSlug;
  board_edition: string;
  title: string;
  subtitle: string;
  chapter_count: number;
  status: 'active' | 'upcoming';
}

export interface LessonChapterMark {
  time_sec: number;
  label: string;
  exercise_ref?: string;
}

export interface Lesson {
  id: string;
  chapter_id: string;
  slug: string;
  code: string; // L01 - L08
  order_index: number;
  title: string;
  duration_sec: number;
  youtube_video_id: string | null; // null for upcoming scheduled lessons
  kind: LessonKind;
  station_color_var: string;
  chapters_json: LessonChapterMark[];
  concepts: string[];
  verified_by_note: string;
  summary: string;
}

export interface Chapter {
  id: string;
  course_id: string;
  slug: string;
  number: number;
  title: string;
  summary: string;
  edition_tag: string;
  diagram_note: string;
  worked_solution_note: string;
  is_published: boolean;
}

export interface Resource {
  id: string;
  chapter_id: string;
  title: string;
  subtitle: string;
  type: ResourceType;
  access_tier: AccessTier;
  url: string;
  pages_label: string;
}

export interface Question {
  id: string;
  prompt: string; // supports inline LaTeX $...$
  options: string[];
  correct_index: number;
  explanation: string;
  concept_tag: string;
  remediation_lesson_slug: string;
  remediation_time_sec: number;
  exercise_ref?: string;
}

export interface TestPack {
  id: string;
  chapter_id: string;
  slug: string;
  title: string;
  subtitle: string;
  price_inr: number;
  grading_mode: GradingMode;
  max_llm_attempts: number | null; // v2-ready schema field, not rendered in v1 UI
  question_count: number;
  duration_min: number;
  included_pdfs: string[];
  specimen_question: Question;
  questions: Question[];
}

export interface Entitlement {
  user_id: string;
  test_pack_id: string;
  granted_at: string;
  source_order_id: string;
}

export interface AttemptAnswer {
  question_id: string;
  selected_index: number | null;
  is_correct: boolean;
}

export interface AttemptRecord {
  id: string;
  test_pack_id: string;
  pack_slug: string;
  pack_title: string;
  chapter_slug: string;
  submitted_at: string;
  score: number;
  total: number;
  answers: AttemptAnswer[];
}

export type BadgeId =
  | 'spine_complete'
  | 'oneshot_ready'
  | 'exercise_clear'
  | 'paper_finisher'
  | 'syllabus_anchor';

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  serial: string;
  criteria: string;
  requirement_label: string;
}

export interface LastStudied {
  lesson_slug: string;
  chapter_slug: string;
  code: string;
  time_sec: number;
  updated_at: string;
}

export interface StudyPlan {
  classGrade: 9 | 10;
  board: 'CBSE' | 'State Board' | 'ICSE';
  subjects: SubjectName[];
  examGoal: 'Unit test' | 'Half-yearly' | 'Annual / Board';
  examMonth: string;
  language: 'Hinglish' | 'English';
  updatedAt: string;
}

export interface LessonNote {
  id: string;
  lesson_slug: string;
  chapter_slug: string;
  lesson_code: string;
  lesson_title: string;
  time_sec: number;
  text: string;
  created_at: string;
}

export interface WeakTopic {
  id: string;
  concept_tag: string;
  lesson_slug: string;
  lesson_code: string;
  lesson_title: string;
  chapter_slug: string;
  time_sec: number;
  miss_count: number;
  last_missed_at: string;
  sample_prompt: string;
}

export interface TodayPlanItem {
  id: string;
  kind: 'lesson' | 'weak_spot' | 'test';
  title: string;
  subtitle: string;
  ctaLabel: string;
  to: string;
  durationLabel: string;
}

export interface ChapterProgressState {
  watchedCount: number;
  totalLiveCount: number;
  practisedCount: number;
  testedCount: number;
  bestScorePct: number | null;
}

