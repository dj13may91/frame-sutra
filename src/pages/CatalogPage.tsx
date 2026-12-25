import { ArrowRight, CheckCircle2, Filter, Lock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CHAPTERS, COURSES, TEST_PACKS, getLessonsForChapter } from '../data/seed';
import { useStudy } from '../state/StudyContext';

interface CatalogPageProps {
  onOpenJump: () => void;
}

export function CatalogPage({ onOpenJump }: CatalogPageProps) {
  const { classSlug, subjectSlug } = useParams();
  const { completedLessonIds, isPackUnlocked } = useStudy();

  const initialGrade = classSlug === 'class-9' ? 9 : classSlug === 'class-10' ? 10 : 'all';
  const initialSubject =
    subjectSlug === 'maths' ? 'Maths' : subjectSlug === 'science' ? 'Science' : 'all';

  const [gradeFilter, setGradeFilter] = useState<'all' | 9 | 10>(initialGrade);
  const [subjectFilter, setSubjectFilter] = useState<'all' | 'Maths' | 'Science'>(initialSubject);
  const [availability, setAvailability] = useState<'all' | 'free' | 'pack'>('all');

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
            <div className="eyebrow">Catalog Explorer</div>
            <h1 className="page-title">Structured NCERT Chapters</h1>
            <p className="muted small" style={{ marginTop: 8 }}>
              Filter by grade, subject, or availability—or press <kbd className="mono">⌘K</kbd> to jump directly to any
              lesson code or exercise.
            </p>
          </div>
          <button type="button" className="btn" onClick={onOpenJump}>
            <Search size={15} />
            <span>Syllabus Jump (⌘K)</span>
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
            <Filter size={13} />
            <span>Filters</span>
          </span>

          <div className="segmented" role="group" aria-label="Grade filter">
            <button type="button" aria-pressed={gradeFilter === 'all'} onClick={() => setGradeFilter('all')}>
              All Grades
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
              All Subjects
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
              Free Lessons
            </button>
            <button type="button" aria-pressed={availability === 'pack'} onClick={() => setAvailability('pack')}>
              Test Pack
            </button>
          </div>
        </div>

        {/* Chapter Rows */}
        <div style={{ marginTop: 22, display: 'grid', gap: 14 }}>
          {filteredChapters.length === 0 ? (
            <div className="surface-card" style={{ padding: 28, textAlign: 'center' }}>
              <div style={{ fontWeight: 600 }}>No published chapters for this filter yet.</div>
              <p className="small muted" style={{ marginTop: 6 }}>
                Class 9 Mathematics (NCERT Ganita Manjari Part 1) is live first; Class 9 Science and Class 10 tracks
                are queued next.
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

              return (
                <div
                  key={ch.id}
                  className="surface-card"
                  style={{
                    padding: 20,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    gap: 18,
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="mono pill pill-accent" style={{ fontSize: '0.72rem' }}>
                        CH0{ch.number}
                      </span>
                      <span className="small muted">{course?.board_edition}</span>
                      {ch.is_published ? (
                        <span className="pill pill-emerald mono" style={{ fontSize: '0.7rem' }}>
                          {liveCount} FREE VIDEOS
                        </span>
                      ) : (
                        <span className="pill mono" style={{ fontSize: '0.7rem' }}>
                          COMING SOON
                        </span>
                      )}
                      {pack && (
                        <span className="pill pill-amber mono" style={{ fontSize: '0.7rem' }}>
                          {unlocked ? <CheckCircle2 size={12} /> : <Lock size={12} />}
                          <span>{unlocked ? 'PACK UNLOCKED' : `TEST PACK ₹${pack.price_inr}`}</span>
                        </span>
                      )}
                    </div>

                    <h2 style={{ margin: '10px 0 4px', fontSize: '1.15rem', fontWeight: 700 }}>{ch.title}</h2>
                    <p className="small muted" style={{ margin: 0, maxWidth: 680 }}>
                      {ch.summary}
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
                    {lessons.length > 0 && (
                      <div style={{ textAlign: 'right' }}>
                        <div className="mono" style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                          {doneCount}/{lessons.length}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Completed</div>
                      </div>
                    )}
                    <Link to={`/chapter/${ch.slug}`} className="btn btn-sm btn-primary">
                      <span>Open Hub</span>
                      <ArrowRight size={14} />
                    </Link>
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
