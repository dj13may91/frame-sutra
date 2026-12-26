import { BookOpen, ChevronsDownUp, ChevronsUpDown, Eye, FileText, Layers, Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RESOURCES } from '../data/seed';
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

const CH1_BRANCHES: MindMapBranch[] = [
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
];

interface FoldedMindMapProps {
  onOpenPdf: (resource: Resource) => void;
}

export function FoldedMindMap({ onOpenPdf }: FoldedMindMapProps) {
  const [openBranches, setOpenBranches] = useState<Record<string, boolean>>({
    b1: true,
    b2: false,
    b3: false,
    b4: false,
  });
  const [recallMode, setRecallMode] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});

  const mindMapResource = RESOURCES.find((r) => r.id === 'res-ch01-mindmap');
  const allExpanded = CH1_BRANCHES.every((b) => openBranches[b.id]);

  const toggleExpandAll = () => {
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = {};
    for (const b of CH1_BRANCHES) {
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
              <span>Chapter 01 · Tactile Folded Revision Sheet</span>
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
        {CH1_BRANCHES.map((branch) => {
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
