import { BookOpen, ChevronsDownUp, ChevronsUpDown, Eye, FileText, Layers, Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { pad2, RESOURCES } from '../data/seed';
import type { Resource } from '../types/schema';
import { MathText } from './MathText';

interface MindMapBranch {
  id: string;
  code: string;
  title: string;
  accentVar: string;
  pills: { label: string; formula: string }[];
  quickCheckQuestion: string;
  quickCheckAnswer: string;
  watchUrl: string;
  watchLabel: string;
}

const CHAPTER_MINDMAPS: Record<string, MindMapBranch[]> = {
  'ch-01': [
    {
      id: 'b1',
      code: 'L01–L02',
      title: 'Coordinate Plane, Axes & Origin',
      accentVar: 'var(--station-2)',
      pills: [
        { label: 'Ordered pair', formula: '$(x, y)$' },
        { label: 'Origin', formula: '$O(0, 0)$' },
        { label: 'On $x$-axis', formula: '$(x, 0)$' },
        { label: 'On $y$-axis', formula: '$(0, y)$' },
      ],
      quickCheckQuestion: 'Where does $(0, -6)$ lie?',
      quickCheckAnswer: 'On the negative $y$-axis',
      watchUrl: '/watch/ch01-l02-axes-origin-points?t=274',
      watchLabel: 'Watch L02 · 04:34',
    },
    {
      id: 'b2',
      code: 'L03',
      title: 'The Four Quadrants',
      accentVar: 'var(--station-3)',
      pills: [
        { label: 'Anti-clockwise Q-I', formula: '$(+, +)$' },
        { label: 'Q-II', formula: '$(-, +)$' },
        { label: 'Q-III', formula: '$(-, -)$' },
        { label: 'Q-IV', formula: '$(+, -)$' },
        { label: 'Coordinates', formula: 'Abscissa ($x$) vs Ordinate ($y$)' },
      ],
      quickCheckQuestion: 'Quadrant of $P(-4, 7)$?',
      quickCheckAnswer: 'Quadrant II $(-, +)$',
      watchUrl: '/watch/ch01-l03-quadrants-coordinates?t=152',
      watchLabel: 'Watch L03 · 02:32',
    },
    {
      id: 'b3',
      code: 'L04',
      title: 'Distance Formula & Circles',
      accentVar: 'var(--station-4)',
      pills: [
        { label: 'Axis-parallel shift', formula: '$|x_2 - x_1|$ or $|y_2 - y_1|$' },
        { label: 'Distance formula', formula: '$AB = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$' },
        { label: 'From origin', formula: '$\\sqrt{x^2 + y^2}$' },
        { label: 'Circle rule', formula: 'Inside $OP < r$ · On $OP = r$ · Outside $OP > r$' },
      ],
      quickCheckQuestion: 'Distance from $A(-2, 3)$ to $B(3, -2)$?',
      quickCheckAnswer: '$\\sqrt{50} = 5\\sqrt{2}$ units',
      watchUrl: '/watch/ch01-l04-distance-between-points?t=168',
      watchLabel: 'Watch L04 · 02:48',
    },
    {
      id: 'b4',
      code: 'L05',
      title: 'Mirror Reflections & Invariance',
      accentVar: 'var(--station-5)',
      pills: [
        { label: 'Across $x$-axis', formula: '$(x, y) \\to (x, -y)$' },
        { label: 'Across $y$-axis', formula: '$(x, y) \\to (-x, y)$' },
        { label: 'Length invariance', formula: "Reflection preserves all lengths ($M'N' = MN$)" },
      ],
      quickCheckQuestion: 'Reflection of $(5, -3)$ across $x$-axis?',
      quickCheckAnswer: '$(5, 3)$',
      watchUrl: '/watch/ch01-l05-reflection-keeps-lengths?t=0',
      watchLabel: 'Watch L05 · 00:00',
    },
  ],
  'ch-02': [
    {
      id: 'ch02-b1',
      code: 'L01',
      title: 'Expressions, Polynomials & Degree',
      accentVar: 'var(--station-1)',
      pills: [
        { label: 'Parts of a term', formula: 'Sign + coefficient + variable (in $-3x$, coeff is $-3$)' },
        { label: 'One-variable polynomial', formula: 'Whole-number powers $0, 1, 2, \\dots$' },
        { label: 'Degree of polynomial', formula: 'Highest power of the variable' },
        { label: 'Non-zero constant', formula: 'Degree $0$ (e.g. $7 = 7x^0$)' },
      ],
      quickCheckQuestion: 'Coefficient of $x$ in $6x^2 - 3x + 7$?',
      quickCheckAnswer: '$-3$',
      watchUrl: '/watch/ch02-l01-expressions-to-polynomials?t=104',
      watchLabel: 'Watch L01 · 01:44',
    },
    {
      id: 'ch02-b2',
      code: 'L03',
      title: 'Linear Patterns & the nth Term',
      accentVar: 'var(--station-3)',
      pills: [
        { label: 'Linear pattern test', formula: 'Constant difference $a$ between consecutive terms' },
        { label: 'General $n$-th term', formula: '$a \\cdot n + b$' },
        { label: 'Step size $a$', formula: 'Change for every $+1$ step in $n$' },
        { label: 'Odd-number pattern', formula: 'Stage $n = 2n - 1$' },
      ],
      quickCheckQuestion: 'Value of $120 - 9n$ when $n = 3$?',
      quickCheckAnswer: '$93$',
      watchUrl: '/watch/ch02-l03-linear-patterns-nth-term?t=293',
      watchLabel: 'Watch L03 · 04:53',
    },
    {
      id: 'ch02-b3',
      code: 'L04',
      title: 'Linear Growth & Linear Decay',
      accentVar: 'var(--station-4)',
      pills: [
        { label: 'Linear growth ($a > 0$)', formula: 'Same step $\\to$ same $+a$ rise (e.g. $C(d) = 100 + 60d$)' },
        { label: 'Linear decay ($a < 0$)', formula: 'Same step $\\to$ same $-|a|$ drop (e.g. $10000 - 800t$)' },
        { label: 'Non-linear trap', formula: 'Doubling or halving each step is NOT linear' },
        { label: 'Quick check rule', formula: 'Same step, same change $\\implies$ linear' },
      ],
      quickCheckQuestion: 'Is $V(t) = 10000 - 800t$ growth or decay?',
      quickCheckAnswer: 'Linear decay ($-800$/year)',
      watchUrl: '/watch/ch02-l04-linear-growth-and-decay?t=287',
      watchLabel: 'Watch L04 · 04:47',
    },
    {
      id: 'ch02-b4',
      code: 'L05',
      title: 'Finding a and b in y = ax + b',
      accentVar: 'var(--station-5)',
      pills: [
        { label: 'Linear rule', formula: '$y = ax + b$' },
        { label: 'Rate $a$', formula: 'Change in $y$ per $+1$ unit of $x$' },
        { label: 'Fixed part $b$', formula: 'Starting value when $x = 0$' },
        { label: 'From two pairs', formula: 'Substitute both $(x, y)$ pairs $\\to$ solve for $a$, then $b$' },
      ],
      quickCheckQuestion: 'If $y = 76$ at $x = 1$ and $y = 92$ at $x = 2$, find $a, b$.',
      quickCheckAnswer: '$a = 16,\\; b = 60$',
      watchUrl: '/watch/ch02-l05-linear-relationships-a-and-b?t=272',
      watchLabel: 'Watch L05 · 04:32',
    },
  ],
};

interface FoldedMindMapProps {
  chapterId: string;
  chapterNumber: number;
  onOpenPdf: (resource: Resource) => void;
}

export function FoldedMindMap({ chapterId, chapterNumber, onOpenPdf }: FoldedMindMapProps) {
  const branches = CHAPTER_MINDMAPS[chapterId] ?? [];
  const [openBranches, setOpenBranches] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(branches.map((b, index) => [b.id, index === 0]))
  );
  const [recallMode, setRecallMode] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});

  if (branches.length === 0) {
    return null;
  }

  const mindMapResource = RESOURCES.find((r) => r.chapter_id === chapterId && r.type === 'mindmap');
  const allExpanded = branches.every((b) => openBranches[b.id]);

  const toggleExpandAll = () => {
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = {};
    for (const b of branches) {
      updated[b.id] = nextState;
    }
    setOpenBranches(updated);
  };

  const toggleRecallMode = () => {
    setRecallMode((prev) => !prev);
    setRevealedKeys({});
  };

  const revealItem = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <section
      className="surface-card paper-notebook mindmap-sheet"
      aria-labelledby="folded-mindmap-heading"
      style={{ marginBottom: 28 }}
    >
      <div className="mindmap-header">
        <div>
          <div className="mindmap-eyebrow-row">
            <div className="eyebrow">
              <BookOpen size={13} aria-hidden="true" />
              <span>Chapter {pad2(chapterNumber)} · Tactile Folded Revision Sheet</span>
            </div>
            <span className="pill pill-accent mindmap-interactive-badge">
              <Layers size={12} aria-hidden="true" />
              <span>Interactive · Tap to fold &amp; recall</span>
            </span>
          </div>
          <h2 id="folded-mindmap-heading" className="section-title" style={{ marginTop: 6 }}>
            Interactive Folded Mind Map
          </h2>
        </div>

        <div className="mindmap-controls">
          <button
            type="button"
            role="switch"
            aria-checked={recallMode}
            onClick={toggleRecallMode}
            className={`btn btn-sm mindmap-recall-switch ${recallMode ? 'active' : ''}`}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Recall Mode</span>
            <span className="mindmap-switch-track" aria-hidden="true">
              <span className="mindmap-switch-thumb" />
            </span>
          </button>

          <button
            type="button"
            className="btn btn-sm mindmap-expand-btn"
            aria-expanded={allExpanded}
            onClick={toggleExpandAll}
          >
            {allExpanded ? (
              <ChevronsDownUp size={14} aria-hidden="true" />
            ) : (
              <ChevronsUpDown size={14} aria-hidden="true" />
            )}
            <span>{allExpanded ? 'Collapse all' : 'Expand all'}</span>
          </button>

          {mindMapResource && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onOpenPdf(mindMapResource)}
            >
              <FileText size={14} aria-hidden="true" />
              <span>Open Mind Map PDF</span>
            </button>
          )}
        </div>
      </div>

      {recallMode && (
        <div className="mindmap-recall-banner small">
          <strong>Recall Mode active:</strong> Key formulas and Quick Check answers are folded away. Recite each one
          first, then tap to verify.
        </div>
      )}

      <div className="mindmap-branches">
        {branches.map((branch) => {
          const isOpen = Boolean(openBranches[branch.id]);
          const checkKey = `${branch.id}-check`;
          const checkVisible = !recallMode || Boolean(revealedKeys[checkKey]);

          return (
            <details
              key={branch.id}
              className="mindmap-branch"
              open={isOpen}
              onToggle={(e) => {
                const next = e.currentTarget.open;
                setOpenBranches((prev) => (prev[branch.id] === next ? prev : { ...prev, [branch.id]: next }));
              }}
              style={{ ['--branch-accent' as string]: branch.accentVar }}
            >
              <summary className="mindmap-summary">
                <span className="mindmap-summary-text">
                  <span className="mono mindmap-branch-code">{branch.code}</span>
                  <span className="mindmap-branch-title">{branch.title}</span>
                </span>
                <span className="mono mindmap-pill-count">{branch.pills.length} rules</span>
              </summary>

              <div className="mindmap-branch-body">
                <div className="mindmap-pill-grid">
                  {branch.pills.map((pill, idx) => {
                    const pillKey = `${branch.id}-pill-${idx}`;
                    const pillVisible = !recallMode || Boolean(revealedKeys[pillKey]);

                    return (
                      <div key={pillKey} className="mindmap-formula-card">
                        <div className="mindmap-formula-label">
                          <MathText text={pill.label} />
                        </div>
                        {pillVisible ? (
                          <div className="mindmap-formula-value">
                            <MathText text={pill.formula} />
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm mindmap-reveal-btn"
                            onClick={() => revealItem(pillKey)}
                          >
                            <Eye size={13} />
                            <span>Tap to reveal</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mindmap-quickcheck">
                  <div className="mindmap-quickcheck-content">
                    <span className="pill pill-amber mono" style={{ fontSize: '0.68rem' }}>
                      QUICK CHECK
                    </span>
                    <span className="small" style={{ fontWeight: 600 }}>
                      <MathText text={branch.quickCheckQuestion} />
                    </span>
                    <span className="muted" aria-hidden="true">
                      →
                    </span>
                    {checkVisible ? (
                      <span className="pill pill-emerald small" style={{ fontWeight: 600 }}>
                        <MathText text={branch.quickCheckAnswer} />
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm mindmap-reveal-btn"
                        onClick={() => revealItem(checkKey)}
                      >
                        <Eye size={13} />
                        <span>Tap to reveal</span>
                      </button>
                    )}
                  </div>

                  <Link to={branch.watchUrl} className="btn btn-sm">
                    <Play size={13} />
                    <span>{branch.watchLabel}</span>
                  </Link>
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
