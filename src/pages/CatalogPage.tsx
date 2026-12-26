import { ArrowRight, Bell, CheckCircle2, Filter, Lock, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CHAPTERS, COURSES, TEST_PACKS, getLessonsForChapter, pad2 } from '../data/seed';
import { useStudy } from '../state/StudyContext';

interface CatalogPageProps {
  onOpenJump: () => void;
}

export function CatalogPage({ onOpenJump }: CatalogPageProps) {
  const { classSlug, subjectSlug } = useParams();
  const { completedLessonIds, isPackUnlocked, studyPlan } = useStudy();

  const urlGrade = classSlug === 'class-9' ? 9 : classSlug === 'class-10' ? 10 : null;
  const urlSubject =
    subjectSlug === 'maths' ? 'Maths' : subjectSlug === 'science' ? 'Science' : null;

  const [gradeFilter, setGradeFilter] = useState<'all' | 9 | 10>(
    urlGrade ?? studyPlan?.classGrade ?? 'all'
  );
  const [subjectFilter, setSubjectFilter] = useState<'all' | 'Maths' | 'Science'>(
    urlSubject ?? (studyPlan?.subjects.length === 1 ? studyPlan.subjects[0] : 'all')
  );
  const [availability, setAvailability] = useState<'all' | 'free' | 'pack'>('all');

  useEffect(() => {
    if (urlGrade) {
      setGradeFilter(urlGrade);
    } else if (studyPlan) {
      setGradeFilter(studyPlan.classGrade);
    }
    if (urlSubject) {
      setSubjectFilter(urlSubject);
    } else if (studyPlan) {
      setSubjectFilter(studyPlan.subjects.length === 1 ? studyPlan.subjects[0] : 'all');
    }
  }, [urlGrade, urlSubject, studyPlan]);
  const [notifiedIds, setNotifiedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('fs-chapter-notify');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const toggleNotify = (chapterId: string) => {
    setNotifiedIds((prev) => {
      const next = prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId];
      try {
        localStorage.setItem('fs-chapter-notify', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const filteredChapters = useMemo(() => {
    return CHAPTERS.filter((ch) => {
      const course = COURSES.find((c) => c.id === ch.course_id);
      if (!course) return false;
      if (gradeFilter !== 'all' && course.class_grade !== gradeFilter) return false;
      if (subjectFilter !== 'all' && course.subject !== subjectFilter) return false;
      if (availability === 'free' && !ch.is_published) return false;
      if (availability === 'pack' && !TEST_PACKS.some((p) => p.chapter_id === ch.id)) return false;
      return true;
    });
  }, [gradeFilter, subjectFilter, availability]);

  return (
    <main className="page">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="eyebrow">Classes &amp; chapters</div>
            <h1 className="page-title">NCERT chapters</h1>
            <p className="muted small" style={{ marginTop: 8 }}>
              Filter by class or subject, or press <kbd className="mono">⌘K</kbd> to jump straight to any lesson or
              exercise.
            </p>
          </div>
          <button type="button" className="btn" onClick={onOpenJump}>
            <Search size={15} aria-hidden="true" />
            <span>Search lessons (⌘K)</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div
          className="surface-paper"
          style={{
            marginTop: 22,
            padding: 14,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span className="eyebrow" style={{ marginRight: 4 }}>
            <Filter size={13} aria-hidden="true" />
            <span>Filters</span>
          </span>

          <div className="segmented" role="group" aria-label="Class filter">
            <button type="button" aria-pressed={gradeFilter === 'all'} onClick={() => setGradeFilter('all')}>
              All classes
            </button>
            <button type="button" aria-pressed={gradeFilter === 9} onClick={() => setGradeFilter(9)}>
              Class 9
            </button>
            <button type="button" aria-pressed={gradeFilter === 10} onClick={() => setGradeFilter(10)}>
              Class 10
            </button>
          </div>

          <div className="segmented" role="group" aria-label="Subject filter">
            <button type="button" aria-pressed={subjectFilter === 'all'} onClick={() => setSubjectFilter('all')}>
              All subjects
            </button>
            <button type="button" aria-pressed={subjectFilter === 'Maths'} onClick={() => setSubjectFilter('Maths')}>
              Maths
            </button>
            <button type="button" aria-pressed={subjectFilter === 'Science'} onClick={() => setSubjectFilter('Science')}>
              Science
            </button>
          </div>

          <div className="segmented" role="group" aria-label="Availability filter">
            <button type="button" aria-pressed={availability === 'all'} onClick={() => setAvailability('all')}>
              All
            </button>
            <button type="button" aria-pressed={availability === 'free'} onClick={() => setAvailability('free')}>
              Free lessons
            </button>
            <button type="button" aria-pressed={availability === 'pack'} onClick={() => setAvailability('pack')}>
              Test pack
            </button>
          </div>
        </div>

        {/* Chapter Rows */}
        <div style={{ marginTop: 22, display: 'grid', gap: 14 }}>
          {filteredChapters.length === 0 ? (
            <div className="surface-card" style={{ padding: 28, textAlign: 'center' }}>
              <div style={{ fontWeight: 600 }}>Abhi is filter mein koi chapter live nahi hai.</div>
              <p className="small muted" style={{ marginTop: 6 }}>
                Class 9 Mathematics (NCERT Ganita Manjari Part 1) is live first; Class 9 Science and Class 10 chapters
                are coming next.
              </p>
              <button
                type="button"
                className="btn btn-sm"
                style={{ marginTop: 8 }}
                onClick={() => {
                  setGradeFilter('all');
                  setSubjectFilter('all');
                  setAvailability('all');
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredChapters.map((ch) => {
              const course = COURSES.find((c) => c.id === ch.course_id);
              const lessons = getLessonsForChapter(ch.id);
              const doneCount = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
              const liveCount = lessons.filter((l) => Boolean(l.youtube_video_id)).length;
              const pack = TEST_PACKS.find((p) => p.chapter_id === ch.id);
              const unlocked = pack ? isPackUnlocked(pack.id) : false;
              const isNotified = notifiedIds.includes(ch.id);

              return (
                <div key={ch.id} className="surface-card catalog-row-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="mono pill pill-accent" style={{ fontSize: '0.76rem' }}>
                        CH{pad2(ch.number)}
                      </span>
                      <span className="small muted">{course?.board_edition}</span>
                      {ch.is_published ? (
                        <span className="pill pill-emerald" style={{ fontSize: '0.78rem' }}>
                          {liveCount} free videos
                        </span>
                      ) : (
                        <span className="pill" style={{ fontSize: '0.78rem' }}>
                          Coming soon
                        </span>
                      )}
                      {pack && (
                        <span className="pill pill-amber" style={{ fontSize: '0.78rem' }}>
                          {unlocked ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                          <span>{unlocked ? 'Pack unlocked' : `Test pack ₹${pack.price_inr}`}</span>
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
                    {ch.is_published ? (
                      <Link to={`/chapter/${ch.slug}`} className="btn btn-sm btn-primary">
                        <span>Open chapter</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-sm" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }}>
                          Coming soon
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${isNotified ? 'btn-emerald' : ''}`}
                          onClick={() => toggleNotify(ch.id)}
                          aria-pressed={isNotified}
                        >
                          <Bell size={14} aria-hidden="true" />
                          <span>{isNotified ? 'Saved' : 'Notify me'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
