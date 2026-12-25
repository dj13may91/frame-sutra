import { ArrowRight, BookOpen, CheckCircle2, FileText, Play, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import { SubwaySpine, type PacingLens } from '../components/SubwaySpine';
import { CHAPTERS, COURSES, formatDuration, getLessonsForChapter } from '../data/seed';
import { useStudy } from '../state/StudyContext';

export function HomePage() {
  const [lens, setLens] = useState<PacingLens>('learn');
  const { lastStudied } = useStudy();
  const ch1 = CHAPTERS[0];
  const ch1Lessons = getLessonsForChapter(ch1.id);

  return (
    <main className="page">
      <div className="container">
        {/* Editorial Hero Band */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 0.7fr)',
            gap: 28,
            alignItems: 'end',
            marginBottom: 28,
          }}
        >
          <div>
            <div className="eyebrow">
              <span>Frame Sutra · @motionpadhai</span>
              <span>·</span>
              <span>CBSE Class 9–10</span>
            </div>
            <h1 className="page-title">
              A calm study desk for NCERT Maths &amp; Science.
            </h1>
            <p className="muted" style={{ margin: '12px 0 0', maxWidth: 580, fontSize: '1.02rem' }}>
              Free animated YouTube lessons, printable study PDFs, and auto-scored chapter tests—indexed into one
              transit-style curriculum spine with zero coaching hype.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
              <Link to={`/watch/${lastStudied.lesson_slug}?t=${lastStudied.time_sec}`} className="btn btn-primary">
                <Play size={15} />
                <span>
                  Resume {lastStudied.code} · {formatDuration(lastStudied.time_sec)}
                </span>
              </Link>
              <Link to={`/chapter/${ch1.slug}`} className="btn">
                <span>Open Chapter 1 Hub</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div
            className="surface-paper"
            style={{
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <DeskAvatar
              role="faculty"
              size={44}
              showLabel
              note="Avatar-taught visuals · Human-verified solutions"
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 10,
                borderTop: '1px solid var(--border-hairline)',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--track-emerald)', fontWeight: 600 }}>
                <ShieldCheck size={15} />
                Human-verified curriculum
              </span>
              <Link to="/methodology" className="muted" style={{ textDecoration: 'underline' }}>
                Standards
              </Link>
            </div>
          </div>
        </section>

        {/* Live Interactive Subway Spine Preview (Chapter 1) */}
        <section aria-label="Chapter 1 interactive syllabus spine">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 12,
            }}
          >
            <div>
              <span className="mono small muted">CHAPTER 01 · NCERT GANITA MANJARI PART 1</span>
              <h2 className="section-title" style={{ marginTop: 2 }}>
                {ch1.title}
              </h2>
            </div>

            <div className="segmented" role="group" aria-label="Pacing lens">
              <button
                type="button"
                aria-pressed={lens === 'learn'}
                onClick={() => setLens('learn')}
              >
                Learn
              </button>
              <button
                type="button"
                aria-pressed={lens === 'revise'}
                onClick={() => setLens('revise')}
              >
                Revise
              </button>
            </div>
          </div>

          <SubwaySpine lessons={ch1Lessons} lens={lens} />
        </section>

        <div className="coord-rule" />

        {/* Class 9-10 Subject Entry Cards */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Curriculum Index</div>
              <h2 className="section-title" style={{ marginTop: 4 }}>
                Class 9 &amp; 10 Study Tracks
              </h2>
            </div>
            <Link to="/classes" className="small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
              Explore full catalog →
            </Link>
          </div>

          <div className="grid-2">
            {COURSES.map((course) => (
              <Link
                key={course.id}
                to={`/class-${course.class_grade}/${course.subject_slug}`}
                className="surface-card"
                style={{
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span className="mono small muted">CLASS 0{course.class_grade} · {course.subject.toUpperCase()}</span>
                  <span
                    className={`pill mono ${course.status === 'active' ? 'pill-emerald' : ''}`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {course.status === 'active' ? 'LIVE NOW' : 'SCHEDULED'}
                  </span>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700 }}>{course.title}</h3>
                  <p className="small muted" style={{ margin: '4px 0 0' }}>
                    {course.subtitle}
                  </p>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 12,
                    borderTop: '1px solid var(--border-hairline)',
                    fontSize: '0.82rem',
                  }}
                >
                  <span className="muted">{course.board_edition}</span>
                  <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
                    Open →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <div className="coord-rule" />

        {/* 3-Step How It Works Strip */}
        <section>
          <div className="eyebrow" style={{ marginBottom: 12 }}>How Frame Sutra Works</div>
          <div className="grid-3">
            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span className="pill pill-accent mono">01</span>
                <BookOpen size={16} color="var(--accent-primary)" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Watch Free on the Spine</h3>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Every concept station (L01–L05), Express One-Shot (L06), and NCERT practice video is free and
                indexed with exact timestamps.
              </p>
            </div>

            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span className="pill pill-emerald mono">02</span>
                <FileText size={16} color="var(--track-emerald)" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Download Free Study PDFs</h3>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Grab the printable Mind Map, Worksheet, and Chapter Test PDF directly from the chapter shelf—no
                sign-up wall.
              </p>
            </div>

            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span className="pill pill-amber mono">03</span>
                <CheckCircle2 size={16} color="var(--express-amber)" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Unlock Auto-Graded Packs</h3>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Try a live specimen question first. Unlock deterministic auto-scored tests with missed-concept
                timestamp links and extra PDFs.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
