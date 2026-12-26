import { Check, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStudy, type StudyPlan } from '../state/StudyContext';

const EXAM_MONTHS = ['Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027', 'Sep 2027', 'Feb 2028'];

export function OnboardingDialog() {
  const { onboardingOpen, setOnboardingOpen, studyPlan, saveStudyPlan, user } = useStudy();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [classGrade, setClassGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);
  const [board, setBoard] = useState<StudyPlan['board']>(studyPlan?.board ?? 'CBSE');
  const [subjects, setSubjects] = useState<('Maths' | 'Science')[]>(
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

  const toggleSubject = (sub: 'Maths' | 'Science') => {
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
              Tell us your class and exam target so we show the right chapters and revision plan first.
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
            {(['Maths', 'Science'] as const).map((sub) => {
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
