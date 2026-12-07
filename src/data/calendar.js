// Her own study calendar (from CA_Foundation_Horizontal_Subject_Calendar.xlsx,
// sent 7 Dec 2026), from the day the planner starts. Abbreviations spelled out.
// Each task: [paper, label, chapter keys]. A task whose chapters are all
// skipped in the Chapters tab is hidden; adding the chapter back shows it again.
// Blank cells in her sheet are simply left out.

// Chapter keys -> exact chapter names in syllabus.js
export const CH = {
  // Paper 1
  TF: 'Theoretical Framework',
  AP: 'Accounting Process (journal, ledger, trial balance, subsidiary books, rectification)',
  INV: 'Inventories',
  DEP: 'Depreciation and Amortisation',
  BOE: 'Bills of Exchange and Promissory Notes',
  FIN: 'Preparation of Final Accounts of Sole Proprietors',
  IR: 'Accounts from Incomplete Records',
  PART: 'Partnership and LLP Accounts',
  CO: 'Company Accounts',
  // Paper 2
  IRF: 'Indian Regulatory Framework',
  ICA: [
    'Contract Act: Nature of Contracts', 'Contract Act: Consideration',
    'Contract Act: Other Essential Elements of a Contract', 'Contract Act: Performance of Contract',
    'Contract Act: Breach of Contract and its Remedies', 'Contract Act: Contingent and Quasi Contracts',
    'Contract Act: Contract of Indemnity and Guarantee', 'Contract Act: Bailment and Pledge', 'Contract Act: Agency',
  ],
  SOGA: 'Sale of Goods Act, 1930',
  IPA: 'Indian Partnership Act, 1932',
  LLP: 'LLP Act, 2008',
  COS: 'Companies Act, 2013',
  NI: 'Negotiable Instruments Act, 1881',
  // Paper 3
  LOG: 'Ratio and Proportion, Indices, Logarithms',
  EQ: 'Equations',
  LIN: 'Linear Inequalities',
  MOF: 'Mathematics of Finance',
  PNC: 'Basic Concepts of Permutations and Combinations',
  SEQ: 'Sequence and Series (Arithmetic and Geometric Progressions)',
  LR: ['LR: Number Series, Coding-Decoding, Odd Man Out', 'LR: Direction Sense Test', 'LR: Seating Arrangements', 'LR: Blood Relations'],
  STAT: [
    'Statistical Description of Data', 'Measures of Central Tendency and Dispersion', 'Probability',
    'Theoretical Distributions', 'Correlation and Regression', 'Index Numbers',
  ],
  // Paper 4
  ECO1: 'Nature and Scope of Business Economics',
  DS: 'Theory of Demand and Supply',
  PC: 'Theory of Production and Cost',
  PD: 'Price Determination in Different Markets',
  BC: 'Business Cycles',
  NATI: 'Determination of National Income',
  PF: 'Public Finance',
  MM: 'Money Market',
  IT: 'International Trade',
  IE: 'Indian Economy',
};

export const CALENDAR = {
  '2026-12-10': [[1, 'Depreciation test + Inventories', ['DEP', 'INV']], [2, 'LLP Act', ['LLP']], [3, 'Permutations and Combinations', ['PNC']], [4, 'Classes', []]],
  '2026-12-11': [[1, 'Inventories + Final Accounts', ['INV', 'FIN']], [2, 'Negotiable Instruments Act', ['NI']], [3, 'Permutations and Combinations', ['PNC']], [4, 'Classes', []]],
  '2026-12-12': [[1, 'Final Accounts', ['FIN']], [2, 'Negotiable Instruments Act', ['NI']], [3, 'Permutations and Combinations', ['PNC']], [4, 'Classes', []]],
  '2026-12-13': [[1, 'Final Accounts', ['FIN']], [2, 'Writing practice', []], [2, 'Indian Regulatory Framework', ['IRF']], [3, 'Mathematics of Finance', ['MOF']]],
  '2026-12-14': [[1, 'Marathon: Company and Partnership Accounts', ['CO', 'PART']]],
  '2026-12-15': [[1, 'Marathon: Theory', ['TF']], [1, 'Marathon: T&F', []]],
  '2026-12-16': [[1, 'Theory', ['TF']], [1, 'Accounting Process', ['AP']], [2, 'Companies Act', ['COS']], [4, 'Chapter 1', ['ECO1']]],
  '2026-12-17': [[1, 'Bills of Exchange', ['BOE']], [2, 'Companies Act', ['COS']], [4, 'Demand and Supply', ['DS']]],
  '2026-12-18': [[1, 'Bills of Exchange', ['BOE']], [2, 'Indian Contract Act', ['ICA']], [4, 'Demand and Supply', ['DS']]],
  '2026-12-19': [[1, 'Incomplete Records', ['IR']], [2, 'Indian Contract Act', ['ICA']], [4, 'Money Market', ['MM']]],
  '2026-12-20': [[1, 'Incomplete Records', ['IR']], [2, 'Indian Contract Act', ['ICA']], [2, 'Writing practice', []], [4, 'Money Market', ['MM']]],
  '2026-12-21': [[1, 'Partnership', ['PART']], [2, 'Partnership Act', ['IPA']], [3, 'Logarithms + Equations', ['LOG', 'EQ']], [4, 'Public Finance', ['PF']]],
  '2026-12-22': [[1, 'Partnership', ['PART']], [2, 'Partnership Act', ['IPA']], [3, 'Linear Inequalities + Mathematics of Finance', ['LIN', 'MOF']], [4, 'Public Finance', ['PF']]],
  '2026-12-23': [[1, 'Partnership', ['PART']], [2, 'Sale of Goods Act', ['SOGA']], [3, 'Sequence and Series + Logical Reasoning', ['SEQ', 'LR']], [4, 'Business Cycles', ['BC']]],
  '2026-12-24': [[1, 'Company Accounts', ['CO']], [2, 'Sale of Goods Act', ['SOGA']], [3, 'Sequence and Series', ['SEQ']], [4, 'Production and Cost', ['PC']]],
  '2026-12-25': [[1, 'Company Accounts', ['CO']], [2, 'Partnership Act', ['IPA']], [3, 'Sequence and Series', ['SEQ']], [4, 'Production and Cost', ['PC']]],
  '2026-12-26': [[2, 'Sale of Goods Act', ['SOGA']], [3, 'Statistics', ['STAT']], [4, 'Price Determination in Markets', ['PD']]],
  '2026-12-27': [[2, 'Writing practice', []], [2, 'Indian Contract Act', ['ICA']], [3, 'Statistics', ['STAT']], [4, 'Price Determination in Markets', ['PD']]],
  '2026-12-28': [[3, 'Statistics', ['STAT']], [4, 'International Trade', ['IT']]],
  '2026-12-29': [[3, 'Statistics', ['STAT']], [4, 'International Trade + Indian Economy', ['IT', 'IE']]],
  '2026-12-30': [[3, 'Statistics', ['STAT']], [4, 'Indian Economy + National Income', ['IE', 'NATI']]],
  '2026-12-31': [[3, 'Statistics', ['STAT']], [4, 'National Income', ['NATI']]],
};
