import type {
  BadgeDefinition,
  Chapter,
  Course,
  Lesson,
  Resource,
  TestPack,
} from '../types/schema';

export const COURSES: Course[] = [
  {
    id: 'course-c9-maths',
    slug: 'class-9-maths',
    class_grade: 9,
    subject: 'Maths',
    subject_slug: 'maths',
    board_edition: 'NCERT Ganita Manjari · Part 1',
    title: 'Class 9 Mathematics',
    subtitle: 'NCERT Ganita Manjari (Part 1) · Hinglish visual lessons',
    chapter_count: 3,
    status: 'active',
  },
  {
    id: 'course-c9-science',
    slug: 'class-9-science',
    class_grade: 9,
    subject: 'Science',
    subject_slug: 'science',
    board_edition: 'NCERT Curated · 2026',
    title: 'Class 9 Science',
    subtitle: 'Matter, Motion & Fundamental Units · Visual lab diagrams',
    chapter_count: 2,
    status: 'upcoming',
  },
  {
    id: 'course-c10-maths',
    slug: 'class-10-maths',
    class_grade: 10,
    subject: 'Maths',
    subject_slug: 'maths',
    board_edition: 'NCERT Board Edition',
    title: 'Class 10 Mathematics',
    subtitle: 'Real Numbers, Quadratic Equations & Coordinate Geometry',
    chapter_count: 2,
    status: 'upcoming',
  },
  {
    id: 'course-c10-science',
    slug: 'class-10-science',
    class_grade: 10,
    subject: 'Science',
    subject_slug: 'science',
    board_edition: 'NCERT Board Edition',
    title: 'Class 10 Science',
    subtitle: 'Light, Electricity & Chemical Reactions · Board-aligned',
    chapter_count: 2,
    status: 'upcoming',
  },
];

export const CHAPTERS: Chapter[] = [
  {
    id: 'ch-01',
    course_id: 'course-c9-maths',
    slug: 'orienting-yourself-coordinates',
    number: 1,
    title: 'Orienting Yourself – The Use of Coordinates',
    summary:
      'Build the Cartesian plane from scratch: grids, perpendicular axes, quadrants, distance formula, and mirror reflections.',
    edition_tag: 'NCERT Ganita Manjari · Part 1 (2026)',
    diagram_note:
      'Every coordinate plane, quadrant sign chart, and distance right-triangle redrawn to scale with tabular coordinates.',
    worked_solution_note:
      'All NCERT Exercise 1.1–1.3 examples, practice prompts, and test-pack keys independently checked against textbook answers.',
    is_published: true,
  },
  {
    id: 'ch-02',
    course_id: 'course-c9-maths',
    slug: 'linear-polynomials-relationships',
    number: 2,
    title: 'Linear Polynomials & Relationships',
    summary:
      'Move from algebraic expressions to polynomials, linear nth-term patterns, constant growth/decay, and finding a & b in y = ax + b.',
    edition_tag: 'NCERT Ganita Manjari · Part 1 (2026)',
    diagram_note:
      'Pattern-tile sequences, growth/decay tables, and linear machine diagrams verified for sign consistency.',
    worked_solution_note:
      'Lessons L01, L03, L04, and L05 are live on @motionpadhai; remaining lessons are in review.',
    is_published: true,
  },
  {
    id: 'ch-03',
    course_id: 'course-c9-maths',
    slug: 'geometry-shapes-symmetry',
    number: 3,
    title: 'Geometry of Lines, Angles & Symmetry',
    summary:
      'Upcoming chapter covering Euclidean axioms, parallel transversals, and geometric proofs.',
    edition_tag: 'NCERT Ganita Manjari · Part 1 (Upcoming)',
    diagram_note: 'Diagrams currently in drafting & verification.',
    worked_solution_note: 'Scheduled for publication after Chapter 2 PDFs ship.',
    is_published: false,
  },
];

export const LESSONS: Lesson[] = [
  // ==================== CHAPTER 1 (REAL @motionpadhai) ====================
  {
    id: 'ch01-l01',
    chapter_id: 'ch-01',
    slug: 'ch01-l01-why-coordinates',
    code: 'L01',
    order_index: 1,
    title: 'Why Coordinates: A Grid to Find Any Place',
    duration_sec: 412,
    youtube_video_id: 'BgO6ih5os_A',
    kind: 'lesson',
    station_color_var: 'var(--station-1)',
    concepts: ['grid', 'location', 'ordered pair', 'map'],
    summary:
      'Why a single number line is not enough to describe a point on a floor or map, and how two perpendicular references solve it.',
    verified_by_note: 'Verified against Ganita Manjari Ch. 1 §1.1 · Visual grid scale checked.',
    chapters_json: [
      { time_sec: 0, label: 'Locating a seat on a 2D grid' },
      { time_sec: 118, label: 'Why order matters: (3, 2) vs (2, 3)', exercise_ref: '1.1 Q1' },
      { time_sec: 265, label: 'Street-map coordinate convention' },
      { time_sec: 350, label: 'Lesson summary & desk takeaway' },
    ],
  },
  {
    id: 'ch01-l02',
    chapter_id: 'ch-01',
    slug: 'ch01-l02-axes-origin-points',
    code: 'L02',
    order_index: 2,
    title: 'Axes, Origin, and Points on the Axes',
    duration_sec: 448,
    youtube_video_id: '86s08AS0kgg',
    kind: 'lesson',
    station_color_var: 'var(--station-2)',
    concepts: ['x-axis', 'y-axis', 'origin', 'negative coordinates'],
    summary:
      'Two perpendicular number lines meeting at origin (0, 0), positive/negative directions, and points of the form (x, 0) and (0, y).',
    verified_by_note: 'Verified against Ganita Manjari Ch. 1 §1.2 · Axis sign conventions checked.',
    chapters_json: [
      { time_sec: 0, label: 'Perpendicular number lines & origin (0, 0)' },
      { time_sec: 145, label: 'Right/Up positive, Left/Down negative' },
      { time_sec: 274, label: 'Points on the x-axis (x, 0) & y-axis (0, y)', exercise_ref: '1.1 Q3' },
      { time_sec: 390, label: 'Why negative numbers unlock the full plane' },
    ],
  },
  {
    id: 'ch01-l03',
    chapter_id: 'ch-01',
    slug: 'ch01-l03-quadrants-coordinates',
    code: 'L03',
    order_index: 3,
    title: 'Quadrants and the Coordinates of Any Point',
    duration_sec: 486,
    youtube_video_id: 'M2t3YBKdkiQ',
    kind: 'lesson',
    station_color_var: 'var(--station-3)',
    concepts: ['quadrants', 'abscissa', 'ordinate', 'plotting'],
    summary:
      'Anti-clockwise numbering of Quadrants I–IV, sign patterns (+,+), (-,+), (-,-), (+,-), and reading any plotted point.',
    verified_by_note: 'Verified against Ganita Manjari Ch. 1 §1.3 · Quadrant signs double-checked.',
    chapters_json: [
      { time_sec: 0, label: 'Four quadrants in anti-clockwise order' },
      { time_sec: 152, label: 'Sign rules for Q-I through Q-IV', exercise_ref: '1.2 Q1' },
      { time_sec: 304, label: 'Plotting & reading off-axis points', exercise_ref: '1.2 Q2' },
      { time_sec: 428, label: 'Common sign mistakes to avoid' },
    ],
  },
  {
    id: 'ch01-l04',
    chapter_id: 'ch-01',
    slug: 'ch01-l04-distance-between-points',
    code: 'L04',
    order_index: 4,
    title: 'Distance Between Two Points',
    duration_sec: 518,
    youtube_video_id: 'BBMECeCzVq4',
    kind: 'lesson',
    station_color_var: 'var(--station-4)',
    concepts: ['distance formula', 'pythagoras', 'horizontal segment', 'circle radius'],
    summary:
      'From axis-parallel segments to the full distance formula via Pythagoras: square the shifts, add, and take the square root.',
    verified_by_note: 'Verified against Ganita Manjari Ch. 1 §1.4 · Worked examples checked.',
    chapters_json: [
      { time_sec: 0, label: 'Segments parallel to the x- or y-axis' },
      { time_sec: 168, label: 'Deriving the distance formula with Pythagoras' },
      { time_sec: 313, label: 'Worked example: points inside vs outside a circle', exercise_ref: '1.2 Q3' },
      { time_sec: 455, label: 'Formula checklist & verification' },
    ],
  },
  {
    id: 'ch01-l05',
    chapter_id: 'ch-01',
    slug: 'ch01-l05-reflection-keeps-lengths',
    code: 'L05',
    order_index: 5,
    title: 'Reflection Keeps Lengths the Same',
    duration_sec: 434,
    youtube_video_id: 'HX0rbuoIcaE',
    kind: 'lesson',
    station_color_var: 'var(--station-5)',
    concepts: ['reflection', 'mirror image', 'isometry', 'congruence'],
    summary:
      'Reflect points across the x-axis and y-axis, then prove with the distance formula that side lengths remain unchanged.',
    verified_by_note: 'Verified against Ganita Manjari Ch. 1 §1.5 · Reflection sign flips verified.',
    chapters_json: [
      { time_sec: 0, label: 'Mirror reflection across x-axis: (x, y) → (x, -y)' },
      { time_sec: 148, label: 'Mirror reflection across y-axis: (x, y) → (-x, y)' },
      { time_sec: 276, label: 'Distance check on reflected polygons', exercise_ref: '1.3 Q2' },
      { time_sec: 382, label: 'Key invariant: reflection preserves length' },
    ],
  },
  {
    id: 'ch01-l06',
    chapter_id: 'ch-01',
    slug: 'ch01-l06-chapter-revision-oneshot',
    code: 'L06',
    order_index: 6,
    title: 'Complete Chapter Revision [One-Shot]',
    duration_sec: 615,
    youtube_video_id: '6asHw4zC1Sw',
    kind: 'revision',
    station_color_var: 'var(--station-6)',
    concepts: ['one-shot', 'revision', 'quadrants', 'distance formula', 'reflection'],
    summary:
      'Express revision route: axes, origin, anti-clockwise quadrants, distance formula, and reflections in one compact pass.',
    verified_by_note: 'Express One-Shot synced to L01–L05 · Ideal before tests.',
    chapters_json: [
      { time_sec: 0, label: 'Axes, origin & coordinate reading' },
      { time_sec: 190, label: 'Quadrant sign map recap' },
      { time_sec: 365, label: 'Distance formula & reflection recap' },
      { time_sec: 540, label: 'Pre-test quick checklist' },
    ],
  },
  {
    id: 'ch01-l07',
    chapter_id: 'ch-01',
    slug: 'ch01-l07-ncert-practice-questions',
    code: 'L07',
    order_index: 7,
    title: 'NCERT Practice Questions',
    duration_sec: 562,
    youtube_video_id: 'hMCImjDZJZ4',
    kind: 'practice',
    station_color_var: 'var(--station-7)',
    concepts: ['ncert exercise', 'plotting', 'distance', 'worked solutions'],
    summary:
      'Step-by-step solved NCERT practice questions covering plotting, quadrant classification, and distance calculations.',
    verified_by_note: 'Every step independently verified against NCERT Exercise 1.1–1.3.',
    chapters_json: [
      { time_sec: 0, label: 'Q1–Q2: Plotting & identifying quadrants', exercise_ref: '1.2 Q1' },
      { time_sec: 198, label: 'Q3–Q4: Points on axes & distances', exercise_ref: '1.2 Q3' },
      { time_sec: 384, label: 'Q5: Reflection & triangle perimeter', exercise_ref: '1.3 Q4' },
    ],
  },
  {
    id: 'ch01-l08',
    chapter_id: 'ch-01',
    slug: 'ch01-l08-practice-test-free-pdfs',
    code: 'L08',
    order_index: 8,
    title: 'Practice & Test / Free PDFs Dock',
    duration_sec: 58,
    youtube_video_id: 'l-UTLp-JBAM',
    kind: 'short',
    station_color_var: 'var(--station-8)',
    concepts: ['mindmap', 'worksheet', 'chapter test', 'pdf'],
    summary:
      '58-second terminal walkthrough showing how to use the free Mind Map, Worksheet, and Chapter Test PDF before the scored pack.',
    verified_by_note: 'Links synced directly to the Chapter 1 Free Study Kit PDFs.',
    chapters_json: [
      { time_sec: 0, label: 'How to use Mind Map + Worksheet + Test PDF' },
      { time_sec: 32, label: 'Download links & study order' },
    ],
  },

  // ==================== CHAPTER 2 (REAL @motionpadhai) ====================
  {
    id: 'ch02-l01',
    chapter_id: 'ch-02',
    slug: 'ch02-l01-expressions-to-polynomials',
    code: 'L01',
    order_index: 1,
    title: 'From Expressions to Polynomials',
    duration_sec: 465,
    youtube_video_id: 'EbzX8Fic1gU',
    kind: 'lesson',
    station_color_var: 'var(--station-1)',
    concepts: ['terms', 'coefficients', 'polynomial', 'degree'],
    summary:
      'Parts of an algebraic expression (terms, variables, coefficients, constants), single-variable polynomials, and naming by degree.',
    verified_by_note: 'Live on @motionpadhai · Verified against Ganita Manjari Ch. 2.',
    chapters_json: [
      { time_sec: 0, label: 'Terms, coefficients (including signs) & constants' },
      { time_sec: 185, label: 'What qualifies as a polynomial' },
      { time_sec: 320, label: 'Degree: constant, linear, quadratic, cubic' },
    ],
  },
  {
    id: 'ch02-l02',
    chapter_id: 'ch-02',
    slug: 'ch02-l02-linear-polynomials-machines',
    code: 'L02',
    order_index: 2,
    title: 'Linear Polynomials as Machines & Equations',
    duration_sec: 420,
    youtube_video_id: null,
    kind: 'lesson',
    station_color_var: 'var(--station-2)',
    concepts: ['linear polynomial', 'input-output', 'equation'],
    summary:
      'Viewing ax + b both as an input-output rule and as a solvable linear equation. (Scheduled for upload)',
    verified_by_note: 'In final animation QA.',
    chapters_json: [{ time_sec: 0, label: 'Scheduled station — publishing soon' }],
  },
  {
    id: 'ch02-l03',
    chapter_id: 'ch-02',
    slug: 'ch02-l03-linear-patterns-nth-term',
    code: 'L03',
    order_index: 3,
    title: 'Linear Patterns and the nth Term',
    duration_sec: 452,
    youtube_video_id: 'NnVmU3ATuLo',
    kind: 'lesson',
    station_color_var: 'var(--station-3)',
    concepts: ['linear pattern', 'nth term', 'constant difference'],
    summary:
      'Spotting constant-difference sequences and writing the nth-term rule by pairing step size with n and fixing the starting value.',
    verified_by_note: 'Live on @motionpadhai · Worked sequence checks verified.',
    chapters_json: [
      { time_sec: 0, label: 'Constant difference in linear patterns' },
      { time_sec: 195, label: 'Writing the nth-term rule (120 - 9n example)' },
      { time_sec: 360, label: 'Checking the rule at n = 3' },
    ],
  },
  {
    id: 'ch02-l04',
    chapter_id: 'ch-02',
    slug: 'ch02-l04-linear-growth-and-decay',
    code: 'L04',
    order_index: 4,
    title: 'Linear Growth and Linear Decay',
    duration_sec: 440,
    youtube_video_id: '_vFIYSKaVPQ',
    kind: 'lesson',
    station_color_var: 'var(--station-4)',
    concepts: ['linear growth', 'linear decay', 'constant rate'],
    summary:
      'Same step + same change gives linear growth; same step − same change gives linear decay (e.g., ₹10,000 − 800t).',
    verified_by_note: 'Live on @motionpadhai · Real-life rate examples verified.',
    chapters_json: [
      { time_sec: 0, label: 'Tile growth vs Bela spending decay' },
      { time_sec: 190, label: 'Linear decay model: 10000 - 800t' },
      { time_sec: 345, label: 'When a pattern is NOT linear' },
    ],
  },
  {
    id: 'ch02-l05',
    chapter_id: 'ch-02',
    slug: 'ch02-l05-linear-relationships-a-and-b',
    code: 'L05',
    order_index: 5,
    title: 'Linear Relationships – Finding a and b',
    duration_sec: 478,
    youtube_video_id: 'elcYNk6X6tU',
    kind: 'lesson',
    station_color_var: 'var(--station-5)',
    concepts: ['y = ax + b', 'rate', 'fixed part', 'substitution'],
    summary:
      'In y = ax + b, identify rate a and fixed part b from two value pairs by forming two equations and solving by substitution.',
    verified_by_note: 'Live on @motionpadhai · Substitution algebra verified.',
    chapters_json: [
      { time_sec: 0, label: 'Rate a and fixed part b in y = ax + b' },
      { time_sec: 180, label: 'Building two equations from table pairs' },
      { time_sec: 330, label: 'Solving for a and b by substitution' },
    ],
  },
  {
    id: 'ch02-l06',
    chapter_id: 'ch-02',
    slug: 'ch02-l06-graphing-slope-oneshot',
    code: 'L06',
    order_index: 6,
    title: 'Plotting y = ax + b & Slope [Express]',
    duration_sec: 540,
    youtube_video_id: null,
    kind: 'revision',
    station_color_var: 'var(--station-6)',
    concepts: ['slope', 'graph', 'intercept'],
    summary: 'Upcoming Express lesson: plotting y = ax + b on the coordinate plane and reading slope sign.',
    verified_by_note: 'Scheduled next on @motionpadhai.',
    chapters_json: [{ time_sec: 0, label: 'Upcoming Express station' }],
  },
];

export const RESOURCES: Resource[] = [
  {
    id: 'res-ch01-mindmap',
    chapter_id: 'ch-01',
    title: 'Chapter 1 Mind Map',
    subtitle: 'One-page visual summary of axes, quadrants, distance & reflections',
    type: 'mindmap',
    access_tier: 'free',
    url: 'https://drive.google.com/file/d/1S--dySftAitlpQUNw3fT9L_Qlt05D5Tz/view?usp=sharing',
    pages_label: '1 page · Print A4',
  },
  {
    id: 'res-ch01-worksheet',
    chapter_id: 'ch-01',
    title: 'Free Practice Worksheet',
    subtitle: 'Graded plotting, quadrant sign drills & distance formula problems',
    type: 'worksheet',
    access_tier: 'free',
    url: 'https://drive.google.com/file/d/1RFrJOy8R8Ndl8a8HjZLGmqDMBvYjg731/view?usp=sharing',
    pages_label: '4 pages · Free PDF',
  },
  {
    id: 'res-ch01-testpdf',
    chapter_id: 'ch-01',
    title: 'Chapter Test PDF (Free)',
    subtitle: 'Printable 25-mark self-check paper aligned with NCERT Ganita Manjari',
    type: 'test_pdf',
    access_tier: 'free',
    url: 'https://drive.google.com/file/d/1CDN_wHspezT_d8TfmHj1pDseVhqCKxUh/view?usp=sharing',
    pages_label: '3 pages · Free PDF',
  },
  {
    id: 'res-ch01-solutions-paid',
    chapter_id: 'ch-01',
    title: 'Worked Solutions & Extra Bank PDF',
    subtitle: 'Step-by-step diagrams, common-trap notes & 2 printable mock sets',
    type: 'solution_pdf',
    access_tier: 'paid',
    url: 'https://drive.google.com/file/d/1CDN_wHspezT_d8TfmHj1pDseVhqCKxUh/view?usp=sharing',
    pages_label: '12 pages · Included in Pack',
  },
];

export const TEST_PACKS: TestPack[] = [
  {
    id: 'pack-ch01-coordinates',
    chapter_id: 'ch-01',
    slug: 'ch01-coordinates-pack',
    title: 'Chapter 1 · Coordinates Mastery Pack',
    subtitle: 'Deterministic auto-scored test + worked solution PDFs + remediation timestamps',
    price_inr: 79,
    grading_mode: 'auto',
    max_llm_attempts: null,
    question_count: 6,
    duration_min: 15,
    included_pdfs: [
      'Extra 25-question Coordinate Practice Bank (PDF)',
      'Human-verified Worked Solutions with redrawn grids',
      '2 Printable 20-mark Mock Papers (Set A & Set B)',
    ],
    specimen_question: {
      id: 'ch01-q1',
      prompt: 'Find the distance between the points $A(-2, 3)$ and $B(3, -2)$.',
      options: ['$5$ units', '$5\\sqrt{2}$ units', '$\\sqrt{26}$ units', '$10$ units'],
      correct_index: 1,
      explanation:
        'Using the distance formula: $AB = \\sqrt{(3 - (-2))^2 + (-2 - 3)^2} = \\sqrt{5^2 + (-5)^2} = \\sqrt{50} = 5\\sqrt{2}$ units.',
      concept_tag: 'Distance Formula',
      remediation_lesson_slug: 'ch01-l04-distance-between-points',
      remediation_time_sec: 168,
      exercise_ref: '1.2 Q3',
    },
    questions: [
      {
        id: 'ch01-q1',
        prompt: 'Find the distance between the points $A(-2, 3)$ and $B(3, -2)$.',
        options: ['$5$ units', '$5\\sqrt{2}$ units', '$\\sqrt{26}$ units', '$10$ units'],
        correct_index: 1,
        explanation:
          'Using the distance formula: $AB = \\sqrt{(3 - (-2))^2 + (-2 - 3)^2} = \\sqrt{25 + 25} = \\sqrt{50} = 5\\sqrt{2}$ units.',
        concept_tag: 'Distance Formula',
        remediation_lesson_slug: 'ch01-l04-distance-between-points',
        remediation_time_sec: 168,
        exercise_ref: '1.2 Q3',
      },
      {
        id: 'ch01-q2',
        prompt: 'In which quadrant does the point $P(-4, 7)$ lie?',
        options: ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV'],
        correct_index: 1,
        explanation:
          'Since $x = -4 < 0$ (left of origin) and $y = 7 > 0$ (above origin), the sign pair is $(-, +)$, which is Quadrant II.',
        concept_tag: 'Quadrant Signs',
        remediation_lesson_slug: 'ch01-l03-quadrants-coordinates',
        remediation_time_sec: 152,
        exercise_ref: '1.2 Q1',
      },
      {
        id: 'ch01-q3',
        prompt: 'Where does the point $Q(0, -6)$ lie on the Cartesian plane?',
        options: [
          'On the positive $x$-axis',
          'On the negative $x$-axis',
          'On the negative $y$-axis',
          'In Quadrant III',
        ],
        correct_index: 2,
        explanation:
          'Every point with $x = 0$ lies on the $y$-axis. Because $y = -6 < 0$, $Q(0, -6)$ lies $6$ units below the origin on the negative $y$-axis.',
        concept_tag: 'Points on Axes',
        remediation_lesson_slug: 'ch01-l02-axes-origin-points',
        remediation_time_sec: 274,
        exercise_ref: '1.1 Q3',
      },
      {
        id: 'ch01-q4',
        prompt:
          'What is the reflection (mirror image) of the point $R(5, -3)$ across the $x$-axis?',
        options: ['$R\'(-5, -3)$', '$R\'(5, 3)$', '$R\'(-5, 3)$', '$R\'(-3, 5)$'],
        correct_index: 1,
        explanation:
          'Reflecting across the $x$-axis keeps the $x$-coordinate unchanged and flips the sign of $y$: $(x, y) \\to (x, -y)$, so $(5, -3) \\to (5, 3)$.',
        concept_tag: 'Axis Reflection',
        remediation_lesson_slug: 'ch01-l05-reflection-keeps-lengths',
        remediation_time_sec: 0,
        exercise_ref: '1.3 Q2',
      },
      {
        id: 'ch01-q5',
        prompt:
          'A circle is centred at the origin $O(0, 0)$ with radius $8$ units. Where does the point $D(-5, 6)$ lie?',
        options: [
          'Inside the circle',
          'On the circle',
          'Outside the circle',
          'Cannot be determined',
        ],
        correct_index: 0,
        explanation:
          'The distance from origin is $OD = \\sqrt{(-5)^2 + 6^2} = \\sqrt{25 + 36} = \\sqrt{61} \\approx 7.81 < 8$. Since $OD < r$, $D$ lies inside the circle.',
        concept_tag: 'Distance & Circles',
        remediation_lesson_slug: 'ch01-l04-distance-between-points',
        remediation_time_sec: 313,
        exercise_ref: '1.2 Q3',
      },
      {
        id: 'ch01-q6',
        prompt:
          'Segment $MN$ has endpoints $M(1, 2)$ and $N(4, 6)$. After reflecting both points across the $y$-axis to $M\'$ and $N\'$, what is the length $M\'N\'$?',
        options: ['$3$ units', '$4$ units', '$5$ units', '$7$ units'],
        correct_index: 2,
        explanation:
          'Reflection preserves all distances (isometry). $MN = \\sqrt{(4-1)^2 + (6-2)^2} = \\sqrt{9 + 16} = 5$, so $M\'N\' = 5$ units.',
        concept_tag: 'Length Invariance',
        remediation_lesson_slug: 'ch01-l05-reflection-keeps-lengths',
        remediation_time_sec: 276,
        exercise_ref: '1.3 Q4',
      },
    ],
  },
  {
    id: 'pack-ch02-linear',
    chapter_id: 'ch-02',
    slug: 'ch02-linear-polynomials-pack',
    title: 'Chapter 2 · Linear Polynomials Pack',
    subtitle: 'Auto-scored practice on degrees, nth-term rules, growth/decay & finding a, b',
    price_inr: 79,
    grading_mode: 'auto',
    max_llm_attempts: null,
    question_count: 4,
    duration_min: 12,
    included_pdfs: [
      'Polynomial Degree & Coefficient Drill Sheet (PDF)',
      'Worked Solutions for Linear Growth/Decay Tables',
    ],
    specimen_question: {
      id: 'ch02-q1',
      prompt:
        'A sequence starts at $120$ and drops by $9$ at every step ($n = 0, 1, 2, \\dots$). What is the value at $n = 3$ using $120 - 9n$?',
      options: ['$102$', '$93$', '$84$', '$111$'],
      correct_index: 1,
      explanation: 'Substitute $n = 3$: $120 - 9(3) = 120 - 27 = 93$.',
      concept_tag: 'Linear nth Term',
      remediation_lesson_slug: 'ch02-l03-linear-patterns-nth-term',
      remediation_time_sec: 195,
    },
    questions: [
      {
        id: 'ch02-q1',
        prompt:
          'A sequence starts at $120$ and drops by $9$ at every step ($n = 0, 1, 2, \\dots$). What is the value at $n = 3$ using $120 - 9n$?',
        options: ['$102$', '$93$', '$84$', '$111$'],
        correct_index: 1,
        explanation: 'Substitute $n = 3$: $120 - 9(3) = 120 - 27 = 93$.',
        concept_tag: 'Linear nth Term',
        remediation_lesson_slug: 'ch02-l03-linear-patterns-nth-term',
        remediation_time_sec: 195,
      },
      {
        id: 'ch02-q2',
        prompt: 'In the polynomial $6x^2 - 3x + 7$, what is the coefficient of $x$?',
        options: ['$3$', '$-3$', '$6$', '$7$'],
        correct_index: 1,
        explanation: 'The sign belongs to the term: the $x$-term is $-3x$, so its coefficient is $-3$.',
        concept_tag: 'Coefficients',
        remediation_lesson_slug: 'ch02-l01-expressions-to-polynomials',
        remediation_time_sec: 0,
      },
      {
        id: 'ch02-q3',
        prompt:
          'An asset starts at $₹10,000$ and decreases by $₹800$ every year: $V(t) = 10000 - 800t$. Which statement is true?',
        options: [
          'It is linear growth with rate $+800$',
          'It is linear decay with constant drop $800$/year',
          'It is non-linear because the value drops',
          'The fixed starting part is $800$',
        ],
        correct_index: 1,
        explanation:
          'Equal time intervals produce the same constant decrease ($-800$), which is the definition of linear decay.',
        concept_tag: 'Linear Decay',
        remediation_lesson_slug: 'ch02-l04-linear-growth-and-decay',
        remediation_time_sec: 190,
      },
      {
        id: 'ch02-q4',
        prompt:
          'For $y = ax + b$, if $y = 76$ when $x = 1$ and $y = 92$ when $x = 2$, what are $a$ and $b$?',
        options: ['$a = 16, b = 60$', '$a = 60, b = 16$', '$a = 16, b = 76$', '$a = 8, b = 68$'],
        correct_index: 0,
        explanation:
          'Step change $a = 92 - 76 = 16$. Substituting into $16(1) + b = 76$ gives $b = 60$.',
        concept_tag: 'Finding a & b',
        remediation_lesson_slug: 'ch02-l05-linear-relationships-a-and-b',
        remediation_time_sec: 180,
      },
    ],
  },
];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'spine_complete',
    title: 'Core Lessons Complete',
    serial: 'FS-01',
    criteria: 'Complete all core lessons L01–L05 in Chapter 1',
    requirement_label: 'L01–L05',
  },
  {
    id: 'oneshot_ready',
    title: 'One-Shot Ready',
    serial: 'FS-02',
    criteria: 'Complete the one-shot revision lesson L06',
    requirement_label: 'L06 One-Shot',
  },
  {
    id: 'exercise_clear',
    title: 'Exercise Clear',
    serial: 'FS-03',
    criteria: 'Complete NCERT Practice Questions L07',
    requirement_label: 'L07 Practice',
  },
  {
    id: 'paper_finisher',
    title: 'Paper Finisher',
    serial: 'FS-04',
    criteria: 'Submit any auto-scored Chapter Test Pack',
    requirement_label: 'Test Pack',
  },
  {
    id: 'syllabus_anchor',
    title: 'Chapter Finisher',
    serial: 'FS-05',
    criteria: 'Complete all 8 lessons of Chapter 1 (L01–L08)',
    requirement_label: 'Full Chapter',
  },
];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getLessonsForChapter(chapterId: string): Lesson[] {
  return LESSONS.filter((l) => l.chapter_id === chapterId).sort(
    (a, b) => a.order_index - b.order_index
  );
}

export function getChapterBySlug(slug: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.slug === slug);
}

export function getLessonBySlug(slug: string): Lesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}

export function getPackBySlug(slug: string): TestPack | undefined {
  return TEST_PACKS.find((p) => p.slug === slug);
}
