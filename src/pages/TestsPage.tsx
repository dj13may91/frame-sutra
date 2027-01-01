import { ArrowRight, CheckCircle2, Layers, Play } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PriceTag } from '../components/PriceTag';
import { SpecimenPaywall } from '../components/SpecimenPaywall';
import { CHAPTERS, COURSES, TEST_PACKS, getPackBySlug, pad2 } from '../data/seed';
import { useStudy } from '../state/StudyContext';

export function TestsPage() {
  const { packSlug } = useParams();
  const { isPackUnlocked, studyPlan, saveStudyPlan } = useStudy();
  const focusedPack = packSlug ? getPackBySlug(packSlug) : undefined;
  const [selectedGrade, setSelectedGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);

  useEffect(() => {
    if (studyPlan?.classGrade) {
      setSelectedGrade(studyPlan.classGrade);
    }
  }, [studyPlan?.classGrade]);

  const handleSelectGrade = (grade: 9 | 10) => {
    setSelectedGrade(grade);
    saveStudyPlan({
      classGrade: grade,
      board: studyPlan?.board ?? 'CBSE',
      subjects: studyPlan?.subjects ?? ['Maths'],
      examGoal: studyPlan?.examGoal ?? 'Annual / Board',
      examMonth: studyPlan?.examMonth ?? 'Mar 2027',
      language: studyPlan?.language ?? 'Hinglish',
    });
  };

  const gradePacks = useMemo(() => {
    const gradeCourseIds = new Set(
      COURSES.filter((c) => c.class_grade === selectedGrade).map((c) => c.id)
    );
    return TEST_PACKS.filter((pack) => {
      const ch = CHAPTERS.find((c) => c.id === pack.chapter_id);
      return ch ? gradeCourseIds.has(ch.course_id) : false;
    });
  }, [selectedGrade]);

  if (focusedPack) {
    return (
      <main className="page">
        <div className="container">
          <div style={{ marginBottom: 14 }}>
            <Link to="/tests" className="btn btn-sm btn-ghost">
              ← All tests
            </Link>
          </div>

          <div style={{ maxWidth: 680, marginBottom: 24 }}>
            <div className="eyebrow">
              <Layers size={13} aria-hidden="true" />
              <span>Auto-scored chapter tests</span>
            </div>
            <h1 className="page-title">{focusedPack.title}</h1>
            <p className="muted" style={{ marginTop: 8 }}>
              {focusedPack.subtitle}
            </p>
          </div>

          <SpecimenPaywall pack={focusedPack} />
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div className="eyebrow">
              <Layers size={13} aria-hidden="true" />
              <span>Class {selectedGrade} · Auto-scored chapter tests</span>
            </div>
            <h1 className="page-title">Chapter test packs &amp; printable mocks</h1>
          </div>

          <div className="segmented" role="group" aria-label="Filter tests by class">
            <button
              type="button"
              aria-pressed={selectedGrade === 9}
              onClick={() => handleSelectGrade(9)}
            >
              Class 9
            </button>
            <button
              type="button"
              aria-pressed={selectedGrade === 10}
              onClick={() => handleSelectGrade(10)}
            >
              Class 10
            </button>
          </div>
        </div>

        {/* Single compact price & contents strip */}
        <div
          className="surface-paper"
          style={{
            marginBottom: 22,
            padding: '14px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <PriceTag variant="badge" />
            <span className="small" style={{ fontWeight: 500 }}>
              Auto-scored test, worked solution &amp; mock PDFs, and lesson timestamp links
            </span>
          </div>
          <span className="small muted">Try the Quick Concept Check before unlocking.</span>
        </div>

        {gradePacks.length === 0 ? (
          <div className="surface-card" style={{ padding: 28, display: 'grid', gap: 12, maxWidth: 620 }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
              Class {selectedGrade} chapter tests are launching soon
            </h2>
            <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>
              We are authoring visual New NCERT 2026-27 diagnostic packs for Class {selectedGrade}.
              Switch to Class 9 to try live auto-scored checks right now.
            </p>
            <div>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => handleSelectGrade(9)}>
                <span>View Class 9 Tests</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {gradePacks.map((pack) => {
              const unlocked = isPackUnlocked(pack.id);
              const chapter = CHAPTERS.find((c) => c.id === pack.chapter_id);

              return (
                <article key={pack.id} className="surface-card catalog-row-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {chapter && (
                        <span className="mono pill pill-accent" style={{ fontSize: '0.76rem' }}>
                          CH{pad2(chapter.number)}
                        </span>
                      )}
                      {unlocked ? (
                        <span className="pill pill-emerald" style={{ fontSize: '0.78rem' }}>
                          <CheckCircle2 size={13} aria-hidden="true" />
                          <span>Unlocked</span>
                        </span>
                      ) : (
                        <PriceTag priceInr={pack.price_inr} variant="badge" />
                      )}
                      <span className="small muted tabular">
                        {pack.question_count} questions · {pack.duration_min} min
                      </span>
                    </div>

                    <h2 style={{ margin: '10px 0 4px', fontSize: '1.12rem', fontWeight: 700 }}>
                      {chapter ? chapter.title : pack.title}
                    </h2>
                    <p className="small muted" style={{ margin: 0 }}>
                      {pack.title}
                    </p>
                  </div>

                  <div className="catalog-row-actions" style={{ display: 'flex', alignItems: 'center' }}>
                    {unlocked ? (
                      <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-sm btn-emerald">
                        <Play size={14} aria-hidden="true" />
                        <span>Start test</span>
                      </Link>
                    ) : (
                      <Link to={`/tests/${pack.slug}`} className="btn btn-sm">
                        <span>Try free question</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
