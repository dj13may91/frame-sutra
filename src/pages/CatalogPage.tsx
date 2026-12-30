import { ArrowRight, Bell, BellRing, CheckCircle2, Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CHAPTERS, COURSES, TEST_PACKS, getLessonsForChapter, pad2 } from '../data/seed';
import { useStudy } from '../state/StudyContext';

interface CatalogPageProps {
  onOpenJump: () => void;
}

export function CatalogPage({ onOpenJump: _onOpenJump }: CatalogPageProps) {
  const { classSlug } = useParams();
  const {
    completedLessonIds,
    isPackUnlocked,
    studyPlan,
    notifyChapterIds,
    toggleNotifyChapter,
  } = useStudy();

  const urlGrade = classSlug === 'class-9' ? 9 : classSlug === 'class-10' ? 10 : null;
  const routeKey = classSlug ?? '';
  const [gradeOverride, setGradeOverride] = useState<{ key: string; grade: 9 | 10 } | null>(null);
  const gradeFilter: 9 | 10 =
    (gradeOverride?.key === routeKey ? gradeOverride.grade : null) ??
    urlGrade ??
    studyPlan?.classGrade ??
    9;
  const setGradeFilter = (grade: 9 | 10) => setGradeOverride({ key: routeKey, grade });

  const gradeChapters = useMemo(() => {
    return CHAPTERS.filter((ch) => {
      const course = COURSES.find((c) => c.id === ch.course_id);
      return course?.class_grade === gradeFilter;
    });
  }, [gradeFilter]);

  const publishedChapters = useMemo(
    () => gradeChapters.filter((ch) => ch.is_published),
    [gradeChapters]
  );

  const upcomingChapters = useMemo(
    () => gradeChapters.filter((ch) => !ch.is_published),
    [gradeChapters]
  );

  return (
    <main className="page">
      <div className="container">
        <div>
          <div className="eyebrow">Classes &amp; chapters</div>
          <h1 className="page-title">NCERT chapters</h1>
          <p className="muted small" style={{ marginTop: 8 }}>
            Browse chapter-by-chapter animated lessons, worked exercises, and practice packs.
          </p>
        </div>

        {/* Single Class 9 / Class 10 Switch */}
        <div style={{ marginTop: 20 }}>
          <div className="segmented" role="group" aria-label="Class filter">
            <button type="button" aria-pressed={gradeFilter === 9} onClick={() => setGradeFilter(9)}>
              Class 9
            </button>
            <button type="button" aria-pressed={gradeFilter === 10} onClick={() => setGradeFilter(10)}>
              Class 10
            </button>
          </div>
        </div>

        {/* Chapters */}
        {publishedChapters.length === 0 ? (
          <div className="surface-card" style={{ marginTop: 22, padding: 24 }}>
            <div className="eyebrow">Class {gradeFilter}</div>
            <h2 style={{ margin: '6px 0 6px', fontSize: '1.15rem', fontWeight: 700 }}>
              Class {gradeFilter} — Coming soon
            </h2>
            <p className="small muted" style={{ margin: 0, maxWidth: 620 }}>
              Class 9 Mathematics (NCERT Ganita Manjari Part 1) is live first. Class {gradeFilter} chapters are next in
              production.
            </p>
            {gradeFilter !== 9 && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                style={{ marginTop: 14 }}
                onClick={() => setGradeFilter(9)}
              >
                Browse Class 9 chapters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Published Chapters */}
            <div style={{ marginTop: 22, display: 'grid', gap: 14 }}>
              {publishedChapters.map((ch) => {
                const course = COURSES.find((c) => c.id === ch.course_id);
                const lessons = getLessonsForChapter(ch.id);
                const doneCount = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
                const liveCount = lessons.filter((l) => Boolean(l.youtube_video_id)).length;
                const pack = TEST_PACKS.find((p) => p.chapter_id === ch.id);
                const unlocked = pack ? isPackUnlocked(pack.id) : false;

                return (
                  <div key={ch.id} className="surface-card catalog-row-card">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="mono pill pill-accent" style={{ fontSize: '0.76rem' }}>
                          CH{pad2(ch.number)}
                        </span>
                        <span className="small muted">{course?.board_edition}</span>
                        <span className="pill pill-emerald" style={{ fontSize: '0.78rem' }}>
                          {liveCount} free videos
                        </span>
                        {pack && (
                          <span className="pill pill-emerald" style={{ fontSize: '0.78rem' }}>
                            {unlocked ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                            {unlocked ? (
                              <span>Pack unlocked</span>
                            ) : (
                              <span>
                                Test pack <s className="mono price-strike-on-pill">₹{pack.price_inr}</s> Free
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <h2 style={{ margin: '10px 0 4px', fontSize: '1.15rem', fontWeight: 700 }}>{ch.title}</h2>
                      <p className="small muted" style={{ margin: 0, maxWidth: 680 }}>
                        {ch.summary}
                      </p>
                    </div>

                    <div
                      className="catalog-row-actions"
                      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}
                    >
                      {lessons.length > 0 && (
                        <div style={{ textAlign: 'right' }}>
                          <div className="mono" style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                            {doneCount}/{lessons.length}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Watched</div>
                        </div>
                      )}
                      <Link to={`/chapter/${ch.slug}`} className="btn btn-sm">
                        <span>Open chapter</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Unpublished Chapters — Single Compact Coming Soon List */}
            {upcomingChapters.length > 0 && (
              <section className="surface-card" style={{ marginTop: 22, padding: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <span className="eyebrow">Coming soon</span>
                  <span className="small muted">{upcomingChapters.length} upcoming chapters</span>
                </div>

                <div style={{ display: 'grid' }}>
                  {upcomingChapters.map((ch) => {
                    const isNotified = notifyChapterIds.includes(ch.id);

                    return (
                      <div
                        key={ch.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 12,
                          padding: '12px 0',
                          borderTop: '1px solid var(--border-hairline)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 260px' }}>
                          <span className="mono pill pill-accent" style={{ fontSize: '0.74rem', flexShrink: 0 }}>
                            CH{pad2(ch.number)}
                          </span>
                          <span style={{ fontWeight: 600, fontSize: '0.96rem' }}>{ch.title}</span>
                        </div>

                        <button
                          type="button"
                          className={`btn btn-sm ${isNotified ? 'btn-emerald' : ''}`}
                          onClick={() => toggleNotifyChapter(ch.id)}
                          aria-pressed={isNotified}
                        >
                          {isNotified ? (
                            <BellRing size={14} aria-hidden="true" />
                          ) : (
                            <Bell size={14} aria-hidden="true" />
                          )}
                          <span>{isNotified ? 'Notified ✓' : 'Notify me'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
