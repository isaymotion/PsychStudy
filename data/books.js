/* The five books in PsychStudy. status: 'ready' (section open) or 'soon' (section coming in a later pass).
   Each ready book lives in its own folder (href) and loads only when opened. Counts are for the home and Books pages. */
window.BOOKS = [
  {
    id: 'kaplan', href: 'kaplan/', status: 'ready', dot: '#C2483F',
    name: 'Kaplan & Sadock', short: 'Kaplan', source: 'Synopsis of Psychiatry, 12th ed.',
    stat: '84 sections · 13,100 cards and cases',
    counts: [['84', 'chapter sections'], ['10,983', 'high-yield points'], ['9,098', 'flashcards'], ['4,014', 'clinical cases'], ['3,220', 'self-check questions'], ['26', 'look-alike comparisons']],
    tools: [
      ['High yield', '#/c/ch01/high-yield'], ['Self-check', '#/c/ch01/guide'], ['Daily review', '#/review'], ['Board exam', '#/exam'],
      ['Quiz Bee prep', '#/bee'], ['Mistakes', '#/mistakes'], ['Weak topics', '#/weak'], ['Look-alikes', '#/compare'],
      ['All high-yield (PDF)', '#/all-highyield'], ['Drugs', '#/drugs'], ['Glossary', '#/glossary'], ['Diagnostic helpers', '#/helpers'],
      ['Clinical tools', '#/tools'], ['Post-publication updates', '#/updates'], ['Teaching mode', '#/teach'], ['Chapters', '#/chapters']
    ]
  },
  {
    id: 'stahl', href: 'stahl/', status: 'ready', dot: '#2F8F6B',
    name: 'Stahl', short: 'Stahl', source: 'Essential Psychopharmacology, 5th ed.',
    stat: '13 chapters · 2,000 cards and questions',
    counts: [['13', 'chapters'], ['1,102', 'high-yield points'], ['1,194', 'flashcards'], ['608', 'board questions'], ['170', 'two-step vignettes'], ['183', 'drugs'], ['105', 'receptors and targets'], ['62', 'chapter cases']],
    tools: [
      ['High yield', '#/c/ch01/high-yield'], ['Cases & updates', '#/c/ch01/guide'], ['Daily review', '#/review'], ['Board exam', '#/exam'],
      ['Warm-up', '#/warmup'], ['Mistakes', '#/mistakes'], ['Topics and weak spots', '#/topics'], ['Reasoning', '#/reason'],
      ['Drugs', '#/drugs'], ['Receptors & targets', '#/targets'], ['Neurotransmitters', '#/nt'], ['Circuits', '#/circuits'],
      ['Diagrams', '#/diagrams'], ['Monitoring', '#/monitoring'], ['Cheat sheets', '#/cheat'], ['Glossary', '#/glossary'],
      ['Diagnostic helpers', '#/helpers'], ['All high-yield (PDF)', '#/print-all'], ['Post-publication updates', '#/updates'], ['Teaching mode', '#/teach'], ['Chapters', '#/chapters']
    ]
  },
  {
    id: 'dsm', href: 'dsm/', status: 'ready', dot: '#A33A55',
    name: 'DSM-5-TR', short: 'DSM-5-TR', source: 'Diagnostic and Statistical Manual, text revision',
    stat: '26 chapters · 6,200 cards, questions and drills',
    counts: [['26', 'chapters'], ['3,429', 'high-yield points'], ['3,216', 'flashcards and mnemonics'], ['996', 'board questions'], ['600', 'board vignettes'], ['1,080', 'drills and traps'], ['304', 'disorders'], ['41', 'diagnostic helpers']],
    tools: [
      ['High yield', '#/c/ch01/high-yield'], ['Cases & updates', '#/c/ch01/guide'], ['Today', '#/today'], ['Daily review', '#/review'], ['Board exam', '#/exam'],
      ['Mistakes', '#/mistakes'], ['Progress', '#/progress'], ['Mnemonics', '#/mnemonics'], ['Start from the complaint', '#/complaints'],
      ['Disorder library', '#/library'], ['Codes', '#/codes'], ['Look-alikes', '#/compare'], ['Diagnostic helpers', '#/helpers'], ['Timelines', '#/time'],
      ['Case tools', '#/assess'], ['Glossary', '#/glossary'], ['All high-yield (PDF)', '#/print-all'], ['Post-publication updates', '#/updates'],
      ['Notes and highlights', '#/notes'], ['Teaching mode', '#/teach'], ['Chapters', '#/chapters']
    ]
  },
  {
    id: 'shea', href: 'shea/', status: 'ready', dot: '#3E7A4A',
    name: 'Shea', short: 'Shea', source: 'Psychiatric Interviewing, 3rd ed.',
    stat: '18 chapters · 1,200 points, cards and questions',
    counts: [['18', 'chapters'], ['587', 'high-yield points'], ['75', 'chapter cases'], ['87', 'response-practice moments'], ['108', 'quiz questions'], ['385', 'glossary flashcards'], ['19', 'simulated interviews'], ['13', 'technique drills']],
    tools: [
      ['High yield', '#/learn/ch1'], ['Quick review', '#/learn/ch1/review'], ['Response practice', '#/practice/all'], ['Chapter quizzes', '#/quiz'],
      ['Simulated interviews', '#/simulate'], ['Technique drills', '#/drills'], ['Flashcards', '#/cards/all'], ['Sa Tagalog', '#/tagalog'],
      ['Bookmarks', '#/bookmarks'], ['Progress', '#/progress'], ['Chapters', '#/learn']
    ]
  },
  {
    id: 'mi', href: 'mi/', status: 'ready', dot: '#B7791F',
    name: 'Motivational Interviewing', short: 'MI', source: 'SAMHSA TIP 35 (2019)',
    stat: '8 chapters · 750 points, cards and questions',
    counts: [['8', 'chapters'], ['159', 'high-yield points'], ['27', 'key messages'], ['403', 'flashcards'], ['160', 'quiz questions'], ['179', 'glossary terms'], ['14', 'screening tools']],
    tools: [
      ['High yield', '#/c/1/hy'], ['Today', '#/today'], ['Daily review', '#/review'], ['Exam', '#/exam'], ['Mistakes', '#/mistakes'],
      ['Stage by stage', '#/stages'], ['Skill drills', '#/drills'], ['Write a response', '#/write'], ['Role-play', '#/roleplay'],
      ['Pocket card', '#/pocket'], ['Screening tools', '#/tools'], ['Glossary', '#/glossary'], ['Progress', '#/progress'], ['Chapters', '#/chapters']
    ]
  }
];

/* Hub sections that draw on more than one book. Shown on the Books page (with their own offline download), not in
   the home Books grid. `base` is the folder holding offline-files.json; `open` is the hub route. */
window.EXTRAS = [
  {
    id: 'drugs', base: 'drugs/', open: '#/drugs', href: '', status: 'ready', dot: '#6E58B0', extra: true,
    name: 'Drugs: Kaplan + Stahl', short: 'Drugs', source: 'Kaplan’s drug chapter and Stahl’s drug library, merged',
    stat: '255 drugs · 124 in both books',
    counts: [['255', 'drugs'], ['124', 'in both books'], ['72', 'Kaplan only'], ['59', 'Stahl only'], ['28', 'classes and families']],
    tools: [['All drugs', '#/drugs'], ['Compare', '#/drugs/compare'], ['Mechanism drill', '#/drugs/mech'], ['Drug deck', '#/drugs/deck'], ['Monitoring sheet', '#/drugs/monitor']]
  }
];
