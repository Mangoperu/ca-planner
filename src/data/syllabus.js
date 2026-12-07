// Exam calendar and syllabus for the CA Foundation January 2027 attempt.
// Weights are approximate % of the paper's 100 marks, from the new-scheme
// syllabus and past ICAI weightage tables. She can edit chapters in the app.
// Chapter titles and order checked against ICAI BoS study material
// (applicable for May 2026 exams onwards) on 7 Dec 2026.

export const EXAMS = [
  { p: 1, name: 'Accounting', date: '2027-01-03' },
  { p: 2, name: 'Business Laws', date: '2027-01-05' },
  { p: 3, name: 'Quantitative Aptitude', date: '2027-01-07' },
  { p: 4, name: 'Business Economics', date: '2027-01-09' },
];

export const LAST_DAY = '2027-01-09';

// Her plan starts on this day; nothing is scheduled before it.
export const START_DAY = '2026-12-10';

// Revisions per chapter (R1, R2). The day before each paper adds a quick skim.
export const REVISIONS = 2;

// ICAI mock test days: the plan goes lighter on these.
export const EVENTS = {
  '2026-12-09': 'ICAI mock test (Series I): Paper 4',
  '2026-12-14': 'ICAI mock test (Series II): Paper 1',
  '2026-12-16': 'ICAI mock test (Series II): Paper 2',
  '2026-12-18': 'ICAI mock test (Series II): Paper 3',
  '2026-12-21': 'ICAI mock test (Series II): Paper 4',
};

// The day before each paper is for that paper only.
export const FOCUS = { '2027-01-02': 1, '2027-01-04': 2, '2027-01-06': 3, '2027-01-08': 4 };

// A third entry 'skip' leaves the chapter out of her plan (she can add it back
// from the Chapters tab). Skipped at her request, 7 Dec 2026.
export const SYLLABUS = {
  1: [
    ['Theoretical Framework', 8, 'skip'],
    ['Accounting Process (journal, ledger, trial balance, subsidiary books, rectification)', 15],
    ['Bank Reconciliation Statement', 5],
    ['Inventories', 5],
    ['Depreciation and Amortisation', 6],
    ['Bills of Exchange and Promissory Notes', 5],
    ['Preparation of Final Accounts of Sole Proprietors', 10],
    ['Financial Statements of Not-for-Profit Organisations', 8, 'skip'],
    ['Accounts from Incomplete Records', 6],
    ['Partnership and LLP Accounts', 15],
    ['Company Accounts', 17],
  ],
  2: [
    ['Indian Regulatory Framework', 3, 'skip'],
    ['Contract Act: Nature of Contracts', 6],
    ['Contract Act: Consideration', 4],
    ['Contract Act: Other Essential Elements of a Contract', 6],
    ['Contract Act: Performance of Contract', 5],
    ['Contract Act: Breach of Contract and its Remedies', 4],
    ['Contract Act: Contingent and Quasi Contracts', 4],
    ['Contract Act: Contract of Indemnity and Guarantee', 5],
    ['Contract Act: Bailment and Pledge', 5],
    ['Contract Act: Agency', 5],
    ['Sale of Goods Act, 1930', 15],
    ['Indian Partnership Act, 1932', 12],
    ['LLP Act, 2008', 8],
    ['Companies Act, 2013', 10],
    ['Negotiable Instruments Act, 1881', 8],
  ],
  3: [
    ['Ratio and Proportion, Indices, Logarithms', 6],
    ['Equations', 6],
    ['Linear Inequalities', 3],
    ['Mathematics of Finance', 8],
    ['Basic Concepts of Permutations and Combinations', 5],
    ['Sequence and Series (Arithmetic and Geometric Progressions)', 5],
    ['Sets, Relations and Functions, Basics of Limits and Continuity', 4],
    ['Basic Applications of Differential and Integral Calculus', 3, 'skip'],
    ['LR: Number Series, Coding-Decoding, Odd Man Out', 6],
    ['LR: Direction Sense Test', 4],
    ['LR: Seating Arrangements', 5],
    ['LR: Blood Relations', 5],
    ['Statistical Description of Data', 5],
    ['Measures of Central Tendency and Dispersion', 10],
    ['Probability', 6],
    ['Theoretical Distributions', 6],
    ['Correlation and Regression', 7],
    ['Index Numbers', 6],
  ],
  4: [
    ['Nature and Scope of Business Economics', 5, 'skip'],
    ['Theory of Demand and Supply', 13],
    ['Theory of Production and Cost', 11],
    ['Price Determination in Different Markets', 11],
    ['Business Cycles', 5],
    ['Determination of National Income', 15],
    ['Public Finance', 10],
    ['Money Market', 10],
    ['International Trade', 10],
    ['Indian Economy', 10],
  ],
};

export const MOCK_ROWS = ['ICAI Series I', 'ICAI Series II', 'Own mock 1', 'Own mock 2', 'Own mock 3'];

// Pass rule: 40 in each paper and 200 of 400 in total.
export const PASS_EACH = 40;
export const PASS_TOTAL = 200;
