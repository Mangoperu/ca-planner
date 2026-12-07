// Exam calendar and syllabus for the CA Foundation January 2027 attempt.
// Weights are approximate % of the paper's 100 marks, from the new-scheme
// syllabus and past ICAI weightage tables. She can edit chapters in the app.

export const EXAMS = [
  { p: 1, name: 'Accounting', date: '2027-01-03' },
  { p: 2, name: 'Business Laws', date: '2027-01-05' },
  { p: 3, name: 'Quantitative Aptitude', date: '2027-01-07' },
  { p: 4, name: 'Business Economics', date: '2027-01-09' },
];

export const LAST_DAY = '2027-01-09';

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

export const SYLLABUS = {
  1: [
    ['Theoretical Framework', 8],
    ['Accounting Process (journal, ledger, trial balance, subsidiary books, rectification)', 15],
    ['Bank Reconciliation Statement', 5],
    ['Inventories', 5],
    ['Depreciation and Amortisation', 6],
    ['Bills of Exchange and Promissory Notes', 5],
    ['Final Accounts of Sole Proprietors', 10],
    ['Financial Statements of Not-for-Profit Organisations', 8],
    ['Accounts from Incomplete Records', 6],
    ['Partnership and LLP Accounts', 15],
    ['Company Accounts', 17],
  ],
  2: [
    ['Indian Regulatory Framework', 3],
    ['Contract Act: Nature of Contracts', 6],
    ['Contract Act: Consideration', 4],
    ['Contract Act: Other Essential Elements', 6],
    ['Contract Act: Performance of Contract', 5],
    ['Contract Act: Breach of Contract', 4],
    ['Contract Act: Contingent and Quasi Contracts', 4],
    ['Contract Act: Indemnity and Guarantee', 5],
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
    ['Equations and Matrices', 6],
    ['Linear Inequalities', 3],
    ['Mathematics of Finance (Time Value of Money)', 8],
    ['Permutations and Combinations', 5],
    ['Sequence and Series', 5],
    ['Sets, Relations, Functions, Limits and Continuity', 4],
    ['Differential and Integral Calculus', 3],
    ['LR: Number Series, Coding-Decoding, Odd Man Out', 6],
    ['LR: Direction Tests', 4],
    ['LR: Seating Arrangements', 5],
    ['LR: Blood Relations', 5],
    ['Statistical Description of Data', 5],
    ['Central Tendency and Dispersion', 10],
    ['Probability', 6],
    ['Theoretical Distributions', 6],
    ['Correlation and Regression', 7],
    ['Index Numbers', 6],
  ],
  4: [
    ['Nature and Scope of Business Economics', 5],
    ['Theory of Demand and Supply', 13],
    ['Theory of Production and Cost', 11],
    ['Price Determination in Different Markets', 11],
    ['Determination of National Income', 15],
    ['Business Cycles', 5],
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
