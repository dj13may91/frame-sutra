export function CoordinatePlotPreview() {
  // Uniform 10 px/unit scale centered at origin (130, 84):
  // A(-2, 3) -> (110, 54), B(4, -5) -> (170, 134), right-angle corner -> (110, 134)
  // Δx = 60 px (6 units), Δy = 80 px (-8 units), d = 100 px (10 units)
  return (
    <div className="plot-frame" style={{ padding: '12px 14px' }}>
      <svg
        viewBox="0 0 320 168"
        width="100%"
        height="168"
        role="img"
        aria-label="Coordinate plane showing point A(-2, 3) and point B(4, -5) with horizontal change delta x equals 6, vertical change delta y equals minus 8, and distance 10 units"
        style={{ display: 'block', maxHeight: 168 }}
      >
        {/* Axes through origin (130, 84) */}
        <line x1="20" y1="84" x2="300" y2="84" stroke="var(--border-strong)" strokeWidth="1.25" />
        <line x1="130" y1="12" x2="130" y2="156" stroke="var(--border-strong)" strokeWidth="1.25" />
        <text x="292" y="78" fill="var(--ink-muted)" fontSize="11" fontFamily="var(--font-mono)">
          x
        </text>
        <text x="136" y="22" fill="var(--ink-muted)" fontSize="11" fontFamily="var(--font-mono)">
          y
        </text>

        {/* Right-triangle legs at uniform 10 px/unit scale */}
        <line
          x1="110"
          y1="54"
          x2="110"
          y2="134"
          stroke="var(--express-amber)"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <line
          x1="110"
          y1="134"
          x2="170"
          y2="134"
          stroke="var(--track-emerald)"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {/* Right-angle marker at (110, 134) */}
        <path
          d="M 110 124 L 120 124 L 120 134"
          fill="none"
          stroke="var(--ink-muted)"
          strokeWidth="1.4"
        />

        {/* Hypotenuse: A(110, 54) to B(170, 134), length = 100 px (10 units) */}
        <line
          x1="110"
          y1="54"
          x2="170"
          y2="134"
          stroke="var(--accent-primary)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Points */}
        <circle cx="110" cy="54" r="5" fill="var(--accent-primary)" stroke="var(--bg-card)" strokeWidth="2" />
        <circle cx="170" cy="134" r="5" fill="var(--express-amber)" stroke="var(--bg-card)" strokeWidth="2" />

        {/* Labels */}
        <text x="44" y="50" fill="var(--ink-primary)" fontSize="11.5" fontWeight="600" fontFamily="var(--font-mono)">
          A(-2, 3)
        </text>
        <text x="178" y="138" fill="var(--ink-primary)" fontSize="11.5" fontWeight="600" fontFamily="var(--font-mono)">
          B(4, -5)
        </text>
        <text x="50" y="104" fill="var(--express-amber)" fontSize="11" fontWeight="600" fontFamily="var(--font-mono)">
          Δy = -8
        </text>
        <text x="122" y="150" fill="var(--track-emerald)" fontSize="11" fontWeight="600" fontFamily="var(--font-mono)">
          Δx = 6
        </text>
        <text x="148" y="78" fill="var(--accent-primary)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-mono)">
          d = 10
        </text>
      </svg>
    </div>
  );
}
