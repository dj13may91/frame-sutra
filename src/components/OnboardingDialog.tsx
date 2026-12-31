import { Check, Moon, Notebook, Sparkles, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStudy, type ColorSchemePref, type StudyPlan } from '../state/StudyContext';

const EXAM_MONTHS = ['Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027', 'Sep 2027', 'Feb 2028'];

const THEME_PRESETS: {
  value: ColorSchemePref;
  label: string;
  tagline: string;
  bg: string;
  card: string;
  accent: string;
  ink: string;
  grid?: boolean;
}[] = [
  {
    value: 'light',
    label: 'Bento Daylight',
    tagline: 'Warm cream (Default)',
    bg: '#f5f2eb',
    card: '#ffffff',
    accent: '#2644cc',
    ink: '#181820',
  },
  {
    value: 'dark',
    label: 'Midnight Slate',
    tagline: 'Easy on eyes at night',
    bg: '#15181e',
    card: '#1e232c',
    accent: '#7fa3ff',
    ink: '#f2f4f7',
  },
  {
    value: 'paper',
    label: 'Graph Notebook',
    tagline: 'Crisp study paper grid',
    bg: '#faf9f5',
    card: '#ffffff',
    accent: '#2644cc',
    ink: '#16161c',
    grid: true,
  },
];

export function OnboardingDialog() {
  const {
    onboardingOpen,
    setOnboardingOpen,
    studyPlan,
    saveStudyPlan,
    user,
    colorScheme,
    setExplicitTheme,
  } = useStudy();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [classGrade, setClassGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);
  const [board, setBoard] = useState<StudyPlan['board']>(studyPlan?.board ?? 'CBSE');
  const [subjects, setSubjects] = useState<StudyPlan['subjects']>(
    studyPlan?.subjects ?? ['Maths']
  );
  const [examGoal, setExamGoal] = useState<StudyPlan['examGoal']>(
    studyPlan?.examGoal ?? 'Annual / Board'
  );
  const [examMonth, setExamMonth] = useState<string>(studyPlan?.examMonth ?? 'Mar 2027');
  const [language, setLanguage] = useState<StudyPlan['language']>(studyPlan?.language ?? 'Hinglish');

  useEffect(() => {
    if (!onboardingOpen) return;
    if (studyPlan) {
      setClassGrade(studyPlan.classGrade);
      setBoard(studyPlan.board);
      setSubjects(studyPlan.subjects);
      setExamGoal(studyPlan.examGoal);
      setExamMonth(studyPlan.examMonth);
      setLanguage(studyPlan.language);
    }
  }, [onboardingOpen, studyPlan]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (onboardingOpen && !dialog.open) dialog.showModal();
    if (!onboardingOpen && dialog.open) dialog.close();
  }, [onboardingOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setOnboardingOpen(false);
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, [setOnboardingOpen]);

  const toggleSubject = (sub: StudyPlan['subjects'][number]) => {
    setSubjects((prev) => {
      if (prev.includes(sub)) {
        return prev.length > 1 ? prev.filter((s) => s !== sub) : prev;
      }
      return [...prev, sub];
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveStudyPlan({
      classGrade,
      board,
      subjects,
      examGoal,
      examMonth,
      language,
    });
    setOnboardingOpen(false);
  };

  const firstName = user?.displayName?.split(/\s+/)[0];

  return (
    <dialog
      ref={dialogRef}
      className="fs-dialog"
      aria-labelledby="onboarding-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <form onSubmit={handleSave} style={{ padding: 24, display: 'grid', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div className="eyebrow">
              <Sparkles size={14} color="var(--accent-primary)" aria-hidden="true" />
              <span>Personalise your study plan</span>
            </div>
            <h2 id="onboarding-title" style={{ margin: '6px 0 4px', fontSize: '1.3rem', fontWeight: 700 }}>
              {firstName ? `Welcome, ${firstName}!` : 'Set up your study plan'}
            </h2>
            <p className="small muted" style={{ margin: 0 }}>
              Tell us your class, exam target, and reading theme so Frame Sutra feels built for you.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setOnboardingOpen(false)}
            aria-label="Close"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Class & Board */}
        <div className="grid-2" style={{ gap: 14 }}>
          <div>
            <div className="small" style={{ fontWeight: 600, marginBottom: 8 }}>
              Which class are you in?
            </div>
            <div className="segmented" role="group" aria-label="Choose class">
              <button type="button" aria-pressed={classGrade === 9} onClick={() => setClassGrade(9)}>
                Class 9
              </button>
              <button type="button" aria-pressed={classGrade === 10} onClick={() => setClassGrade(10)}>
                Class 10
              </button>
            </div>
          </div>

          <div>
            <div className="small" style={{ fontWeight: 600, marginBottom: 8 }}>
              Board
            </div>
            <div className="segmented" role="group" aria-label="Choose board">
              {(['CBSE', 'State Board', 'ICSE'] as const).map((b) => (
                <button key={b} type="button" aria-pressed={board === b} onClick={() => setBoard(b)}>
                  {b}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Subjects */}
        <div>
          <div className="small" style={{ fontWeight: 600, marginBottom: 8 }}>
            Subjects you want to focus on
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {(['Maths', 'Science', 'SST', 'English'] as const).map((sub) => {
              const active = subjects.includes(sub);
              return (
                <button
                  key={sub}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleSubject(sub)}
                >
                  {active && <Check size={14} aria-hidden="true" />}
                  <span>{sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Exam goal & month */}
        <div className="grid-2" style={{ gap: 14 }}>
          <div>
            <div className="small" style={{ fontWeight: 600, marginBottom: 8 }}>
              Next exam target
            </div>
            <div className="segmented" role="group" aria-label="Choose exam goal">
              {(['Unit test', 'Half-yearly', 'Annual / Board'] as const).map((g) => (
                <button key={g} type="button" aria-pressed={examGoal === g} onClick={() => setExamGoal(g)}>
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="onboarding-exam-month" className="small" style={{ display: 'block', fontWeight: 600, marginBottom: 8 }}>
              Exam month
            </label>
            <select
              id="onboarding-exam-month"
              value={examMonth}
              onChange={(e) => setExamMonth(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-paper)',
                fontSize: '0.9rem',
              }}
            >
              {EXAM_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Language */}
        <div>
          <div className="small" style={{ fontWeight: 600, marginBottom: 8 }}>
            Explanation style
          </div>
          <div className="segmented" role="group" aria-label="Preferred language">
            {(['Hinglish', 'English'] as const).map((lang) => (
              <button key={lang} type="button" aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Study Environment / Theme Picker */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="small" style={{ fontWeight: 600 }}>
              Choose your study theme
            </span>
            <span className="small muted" style={{ fontSize: '0.78rem' }}>
              You can change this anytime in Profile → Settings
            </span>
          </div>
          <div
            role="group"
            aria-label="Choose study theme"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}
          >
            {THEME_PRESETS.map((opt) => {
              const selected =
                colorScheme === opt.value || (opt.value === 'light' && colorScheme === 'light dark');
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setExplicitTheme(opt.value)}
                  style={{
                    display: 'grid',
                    gap: 8,
                    padding: 10,
                    textAlign: 'left',
                    borderRadius: 'var(--radius-sm)',
                    border: `2px solid ${selected ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                    background: 'var(--bg-paper)',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      height: 36,
                      borderRadius: 6,
                      backgroundColor: opt.bg,
                      backgroundImage: opt.grid
                        ? 'linear-gradient(to right, rgba(38,68,204,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(38,68,204,0.12) 1px, transparent 1px)'
                        : undefined,
                      backgroundSize: opt.grid ? '10px 10px' : undefined,
                      border: '1px solid rgba(128,128,128,0.22)',
                      padding: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        width: 28,
                        height: 8,
                        borderRadius: 4,
                        background: opt.accent,
                        display: 'inline-block',
                      }}
                    />
                    <span style={{ color: opt.ink, display: 'inline-flex' }}>
                      {opt.value === 'dark' ? (
                        <Moon size={13} />
                      ) : opt.value === 'paper' ? (
                        <Notebook size={13} />
                      ) : (
                        <Sun size={13} />
                      )}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>{opt.label}</span>
                      {selected && <Check size={13} color="var(--accent-primary)" aria-hidden="true" />}
                    </div>
                    <div className="muted" style={{ fontSize: '0.74rem' }}>
                      {opt.tagline}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--border-hairline)',
            flexWrap: 'wrap',
          }}
        >
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOnboardingOpen(false)}>
            Skip for now
          </button>
          <button type="submit" className="btn btn-primary">
            Save my study plan
          </button>
        </div>
      </form>
    </dialog>
  );
}
