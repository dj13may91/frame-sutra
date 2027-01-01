import { BRAND } from '../config/brand';
import {
  CHAPTERS,
  COURSES,
  TEST_PACKS,
  formatDuration,
  getLessonBySlug,
  getLessonsForChapter,
} from '../data/seed';
import type {
  AttemptRecord,
  ChapterProgressState,
  LastStudied,
  TestPack,
  TodayPlanItem,
  WeakTopic,
} from '../types/schema';

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function compareIsoDatesDesc(a: string, b: string): number {
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (!Number.isNaN(ta) && !Number.isNaN(tb)) {
    return tb - ta;
  }
  return b.localeCompare(a);
}

function isNewerIso(candidate: string, current: string): boolean {
  return compareIsoDatesDesc(candidate, current) < 0;
}

export function computeWeakTopics(attempts: AttemptRecord[]): WeakTopic[] {
  const map = new Map<string, WeakTopic>();

  for (const attempt of attempts) {
    const pack = TEST_PACKS.find(
      (p) => p.id === attempt.test_pack_id || p.slug === attempt.pack_slug
    );
    if (!pack) continue;

    for (const ans of attempt.answers) {
      if (ans.is_correct) continue;
      const question = pack.questions.find((q) => q.id === ans.question_id);
      if (!question) continue;

      const lessonSlug = question.remediation_lesson_slug;
      const timeSec = question.remediation_time_sec;
      const conceptTag = question.concept_tag;
      const key = `${lessonSlug}:${timeSec}:${conceptTag}`;

      const lesson = getLessonBySlug(lessonSlug);
      const chapter = lesson
        ? CHAPTERS.find((c) => c.id === lesson.chapter_id)
        : CHAPTERS.find((c) => c.slug === attempt.chapter_slug);

      const existing = map.get(key);
      if (existing) {
        existing.miss_count += 1;
        if (isNewerIso(attempt.submitted_at, existing.last_missed_at)) {
          existing.last_missed_at = attempt.submitted_at;
          existing.sample_prompt = question.prompt;
        }
      } else {
        map.set(key, {
          id: key,
          concept_tag: conceptTag,
          lesson_slug: lessonSlug,
          lesson_code: lesson?.code ?? '',
          lesson_title: lesson?.title ?? '',
          chapter_slug: chapter?.slug ?? attempt.chapter_slug,
          time_sec: timeSec,
          miss_count: 1,
          last_missed_at: attempt.submitted_at,
          sample_prompt: question.prompt,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.miss_count !== a.miss_count) {
      return b.miss_count - a.miss_count;
    }
    return compareIsoDatesDesc(a.last_missed_at, b.last_missed_at);
  });
}

export function computeAttemptFixList(attempt: AttemptRecord): WeakTopic[] {
  return computeWeakTopics([attempt]);
}

/**
 * Concept mastery for one test pack, judged on the latest answer to each question.
 * A concept is mastered only when every question tagged with it was last answered correctly.
 */
export function computeConceptMastery(
  pack: TestPack,
  attempts: AttemptRecord[]
): { total: number; mastered: number; tested: boolean; toFix: WeakTopic[] } {
  const own = attempts
    .filter((a) => a.test_pack_id === pack.id || a.pack_slug === pack.slug)
    .sort((a, b) => compareIsoDatesDesc(b.submitted_at, a.submitted_at)); // oldest first

  const latest = new Map<string, AttemptRecord['answers'][number]>();
  for (const attempt of own) {
    for (const ans of attempt.answers) latest.set(ans.question_id, ans);
  }

  const concepts = Array.from(new Set(pack.questions.map((q) => q.concept_tag)));
  const mastered = concepts.filter((tag) =>
    pack.questions.filter((q) => q.concept_tag === tag).every((q) => latest.get(q.id)?.is_correct)
  ).length;

  const newest = own[own.length - 1];
  const toFix = newest
    ? computeWeakTopics([{ ...newest, answers: Array.from(latest.values()) }])
    : [];

  return { total: concepts.length, mastered, tested: own.length > 0, toFix };
}

export function computeChapterProgress(
  chapterId: string,
  completedLessonIds: string[],
  attempts: AttemptRecord[]
): ChapterProgressState {
  const completedSet = new Set(completedLessonIds);
  const chapter = CHAPTERS.find((c) => c.id === chapterId);
  const chapterLessons = getLessonsForChapter(chapterId);
  const liveLessons = chapterLessons.filter((l) => Boolean(l.youtube_video_id));

  const watchedCount = liveLessons.filter((l) => completedSet.has(l.id)).length;
  const totalLiveCount = liveLessons.length;
  const practisedCount = chapterLessons.filter(
    (l) => (l.kind === 'practice' || l.kind === 'revision') && completedSet.has(l.id)
  ).length;

  const chapterPackIds = new Set(
    TEST_PACKS.filter((p) => p.chapter_id === chapterId).map((p) => p.id)
  );
  const chapterAttempts = attempts.filter(
    (a) => chapterPackIds.has(a.test_pack_id) || (chapter ? a.chapter_slug === chapter.slug : false)
  );

  const testedCount = chapterAttempts.length;
  const bestScorePct =
    chapterAttempts.length === 0
      ? null
      : Math.max(
          ...chapterAttempts.map((a) =>
            a.total > 0 ? Math.round((a.score / a.total) * 100) : 0
          )
        );

  return {
    watchedCount,
    totalLiveCount,
    practisedCount,
    testedCount,
    bestScorePct,
  };
}

export function computeExamCountdown(
  examMonth: string
): { daysLeft: number; weeksLeft: number; label: string } | null {
  const trimmed = examMonth.trim();
  if (!trimmed) return null;

  const match = /^([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (!match) return null;

  const monthIdx = MONTH_INDEX[match[1].toLowerCase()];
  const year = Number(match[2]);
  if (monthIdx === undefined || !Number.isFinite(year)) return null;

  const target = new Date(year, monthIdx, 1);
  if (Number.isNaN(target.getTime())) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  const daysLeft = Math.round(diffMs / 86_400_000);

  if (daysLeft <= 0) return null;

  const weeksLeft = Math.max(1, Math.ceil(daysLeft / 7));
  const label =
    daysLeft < 14
      ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`
      : `${weeksLeft} week${weeksLeft === 1 ? '' : 's'} left`;

  return { daysLeft, weeksLeft, label };
}

export function buildTodayPlan(args: {
  grade: 9 | 10;
  completedLessonIds: string[];
  lastStudied: LastStudied | null;
  weakTopics: WeakTopic[];
  attempts: AttemptRecord[];
}): TodayPlanItem[] {
  const { grade, completedLessonIds, lastStudied, weakTopics, attempts } = args;
  const completedSet = new Set(completedLessonIds);
  const items: TodayPlanItem[] = [];

  const gradeCourseIds = new Set(
    COURSES.filter((c) => c.class_grade === grade).map((c) => c.id)
  );
  const gradeChapters = CHAPTERS.filter(
    (ch) => ch.is_published && gradeCourseIds.has(ch.course_id)
  ).sort((a, b) => a.number - b.number);

  const targetChapters =
    gradeChapters.length > 0
      ? gradeChapters
      : CHAPTERS.filter((ch) => ch.is_published).sort((a, b) => a.number - b.number);

  const targetChapterIds = new Set(targetChapters.map((c) => c.id));

  const liveLessons = targetChapters.flatMap((ch) =>
    getLessonsForChapter(ch.id).filter((l) => Boolean(l.youtube_video_id))
  );

  // 1) Resume active unwatched/unfinished lesson OR pick next unwatched live lesson
  const resumedLesson = lastStudied ? getLessonBySlug(lastStudied.lesson_slug) : undefined;
  const canResume =
    Boolean(resumedLesson) &&
    Boolean(resumedLesson?.youtube_video_id) &&
    !completedSet.has(resumedLesson!.id) &&
    (gradeChapters.length === 0 || targetChapterIds.has(resumedLesson!.chapter_id));

  if (canResume && resumedLesson && lastStudied) {
    const resumedChapter = CHAPTERS.find((c) => c.id === resumedLesson.chapter_id);
    items.push({
      id: `plan-resume-${resumedLesson.id}`,
      kind: 'lesson',
      title: `Resume ${resumedLesson.code}: ${resumedLesson.title}`,
      subtitle: `${resumedChapter ? `Ch. ${resumedChapter.number} · ` : ''}Continue from ${formatDuration(lastStudied.time_sec)}`,
      ctaLabel: 'Resume lesson',
      to:
        lastStudied.time_sec > 0
          ? `/watch/${resumedLesson.slug}?t=${lastStudied.time_sec}`
          : `/watch/${resumedLesson.slug}`,
      durationLabel: formatDuration(resumedLesson.duration_sec),
    });
  } else {
    const nextUnwatched = liveLessons.find((l) => !completedSet.has(l.id));
    if (nextUnwatched) {
      const ch = CHAPTERS.find((c) => c.id === nextUnwatched.chapter_id);
      items.push({
        id: `plan-lesson-${nextUnwatched.id}`,
        kind: 'lesson',
        title: `${nextUnwatched.code}: ${nextUnwatched.title}`,
        subtitle: ch
          ? `Ch. ${ch.number} · ${ch.title}`
          : nextUnwatched.summary,
        ctaLabel: 'Watch lesson',
        to: `/watch/${nextUnwatched.slug}`,
        durationLabel: formatDuration(nextUnwatched.duration_sec),
      });
    } else if (liveLessons.length > 0) {
      const reviewLesson =
        liveLessons.find((l) => l.kind === 'revision') ?? liveLessons[0];
      const ch = CHAPTERS.find((c) => c.id === reviewLesson.chapter_id);
      items.push({
        id: `plan-review-${reviewLesson.id}`,
        kind: 'lesson',
        title: `Quick recap · ${reviewLesson.code}: ${reviewLesson.title}`,
        subtitle: ch
          ? `Ch. ${ch.number} · All live lessons complete`
          : 'Revisit core concepts',
        ctaLabel: 'Review lesson',
        to: `/watch/${reviewLesson.slug}`,
        durationLabel: formatDuration(reviewLesson.duration_sec),
      });
    }
  }

  // 2) Top weak spot if any missed concepts exist
  if (weakTopics.length > 0) {
    const top = weakTopics[0];
    const codePrefix = top.lesson_code ? `${top.lesson_code}/` : '';
    const timeStr = formatDuration(top.time_sec);
    items.push({
      id: `plan-weak-${top.id}`,
      kind: 'weak_spot',
      title: `Fix weak spot: ${top.concept_tag} · Rewatch ${codePrefix}${timeStr}`,
      subtitle: `Missed ${top.miss_count}× · ${top.lesson_title || top.lesson_slug}`,
      ctaLabel: `Rewatch ${timeStr}`,
      to: `/watch/${top.lesson_slug}?t=${top.time_sec}`,
      durationLabel: '5 min fix',
    });
  }

  // 3) Chapter test prompt if >= 2 lessons watched and no attempt yet (or score < 80%)
  for (const ch of targetChapters) {
    const pack = TEST_PACKS.find((p) => p.chapter_id === ch.id);
    if (!pack) continue;

    const progress = computeChapterProgress(ch.id, completedLessonIds, attempts);
    const needsTest =
      progress.watchedCount >= 2 &&
      (progress.testedCount === 0 ||
        (progress.bestScorePct !== null && progress.bestScorePct < 80));

    if (needsTest) {
      items.push({
        id: `plan-test-${pack.id}`,
        kind: 'test',
        title:
          progress.testedCount === 0
            ? `Test readiness: ${pack.title}`
            : `Improve score: ${pack.title}`,
        subtitle:
          progress.testedCount === 0
            ? `${progress.watchedCount} lessons watched · ${pack.question_count} auto-scored questions`
            : `Best score ${progress.bestScorePct}% · Aim for 80%+`,
        ctaLabel: progress.testedCount === 0 ? 'Take chapter test' : 'Retake test',
        to: `/tests/${pack.slug}`,
        durationLabel: `${pack.duration_min} min`,
      });
      break;
    }
  }

  return items.slice(0, 3);
}

export function buildParentWeeklySummary(args: {
  studentName: string;
  grade: 9 | 10;
  board: string;
  completedCount: number;
  totalLiveCount: number;
  streakDays: number;
  attempts: AttemptRecord[];
  weakTopics: WeakTopic[];
}): {
  headline: string;
  lessonsSummary: string;
  testSummary: string;
  weakSpotsSummary: string;
  shareText: string;
} {
  const cleanName = args.studentName.trim() || 'Student';
  const headline = `${cleanName} · Class ${args.grade} (${args.board}) Weekly Study Update`;

  const completionPct =
    args.totalLiveCount > 0
      ? Math.round((args.completedCount / args.totalLiveCount) * 100)
      : 0;
  const streakNote =
    args.streakDays > 0 ? ` · ${args.streakDays}-day study streak` : '';
  const lessonsSummary = `${args.completedCount} of ${args.totalLiveCount} live lessons completed (${completionPct}%)${streakNote}.`;

  let testSummary = 'No scored chapter tests attempted yet.';
  if (args.attempts.length > 0) {
    const sorted = [...args.attempts].sort((a, b) =>
      compareIsoDatesDesc(a.submitted_at, b.submitted_at)
    );
    const latest = sorted[0];
    const latestPct =
      latest.total > 0 ? Math.round((latest.score / latest.total) * 100) : 0;
    const bestPct = Math.max(
      ...args.attempts.map((a) =>
        a.total > 0 ? Math.round((a.score / a.total) * 100) : 0
      )
    );
    testSummary = `${args.attempts.length} test attempt${args.attempts.length === 1 ? '' : 's'} completed · Latest: ${latest.pack_title} (${latest.score}/${latest.total}, ${latestPct}%) · Best: ${bestPct}%.`;
  }

  let weakSpotsSummary = 'No flagged weak topics to revise right now.';
  if (args.weakTopics.length > 0) {
    const topItems = args.weakTopics
      .slice(0, 3)
      .map(
        (w) =>
          `${w.concept_tag} (${w.lesson_code || w.lesson_slug} at ${formatDuration(w.time_sec)})`
      )
      .join(', ');
    weakSpotsSummary = `Focus next on: ${topItems}.`;
  }

  const shareText = [
    headline,
    `Lessons: ${lessonsSummary}`,
    `Tests: ${testSummary}`,
    `Revision: ${weakSpotsSummary}`,
    `Shared from ${BRAND.name} (${BRAND.handle})`,
  ].join('\n');

  return {
    headline,
    lessonsSummary,
    testSummary,
    weakSpotsSummary,
    shareText,
  };
}
