/* What's new. Newest entry FIRST. version = semver string (also the key for the unseen badge),
   date = ISO YYYY-MM-DD. Item type: feature | update | correction | content.
   Optional per item: href (an in-app '#/...' link) shown as "Open". Add an entry for every release,
   then bump APP_META.version, VERSION in sw.js, and "Latest version" in the footer / README. */
window.APP_CHANGELOG = [
  {
    version: '1.11.0',
    date: '2026-12-24',
    title: 'How to Use, with a guided tour',
    items: [
      { type: 'feature', text: 'New How to Use page in the menu: short guides to each part of the app. Tap Show me on a topic and the app points to the real buttons, one step at a time. New users are offered a short tour the first time they open the app.', href: '#/how-to-use' }
    ]
  },
  {
    version: '1.10.4',
    date: '2026-12-24',
    title: 'DSM-5-TR label corrections',
    items: [
      { type: 'correction', text: 'DSM-5-TR Mnemonics: 105 cards showed the words “DSM check” twice. They now show them once.', href: 'dsm/#/mnemonics' },
      { type: 'correction', text: 'DSM-5-TR Reference library: the Time criteria tile said “304 time rules”. It lists 304 diagnoses, and now says so.', href: 'dsm/#/library' }
    ]
  },
  {
    version: '1.10.3',
    date: '2026-12-24',
    title: 'DSM-5-TR case builder no longer assumes findings',
    items: [
      { type: 'correction', text: 'DSM-5-TR, Case presentation builder: the suggestions, likely questions and slide-by-slide script could state things you had not entered, such as schizophrenia, a response to olanzapine or a normal workup. They now use only what you entered, and mark the rest “if present”, “if true” or “confirm”. If you already inserted suggestions into a case, please read them again.', href: 'dsm/#/assess/case' },
      { type: 'correction', text: 'DSM-5-TR case tools no longer call every patient “he”.' },
      { type: 'correction', text: 'DSM-5-TR counts on the Home and Books pages: 3,038 flashcards and mnemonics, and about 5,700 cards, questions and drills in all.' },
      { type: 'correction', text: 'DSM-5-TR, Time criteria and Compare disorders: the charts and look-alikes now always appear in chapter order.' }
    ]
  },
  {
    version: '1.10.2',
    date: '2026-12-23',
    title: 'Drug pages show what is really in Kaplan’s 12th edition',
    items: [
      { type: 'correction', text: 'Drugs: Kaplan + Stahl tagged 22 drugs, such as suvorexant and xanomeline–trospium, as if they were in Kaplan’s 12th edition. They are now marked “Not in 12e”, and 8 drugs the book only names are marked “Listed only in 12e”, as in the Kaplan section. Corrected count: 110 of the 255 drugs are in both books.', href: '#/drugs' },
      { type: 'correction', text: 'Stahl: removed the Diagnostic helpers link, which opened an empty page. Stahl has no helpers; Kaplan and DSM-5-TR do.' },
      { type: 'correction', text: 'Mechanism drill: abbreviations such as EPS and QTc keep their capitals in the answer notes.', href: '#/drugs/mech' }
    ]
  },
  {
    version: '1.10.1',
    date: '2026-12-23',
    title: 'Cleaner Motivational Interviewing home',
    items: [
      { type: 'update', text: 'The Motivational Interviewing book opens on the same calm Home as the other books: search, today’s session, then its screens.' }
    ]
  },
  {
    version: '1.10.0',
    date: '2026-12-23',
    title: 'Full screen from the sidebar button',
    items: [
      { type: 'feature', text: 'On computers and iPad landscape, press the sidebar button once to hide the menu and again for full screen: the top bar, menu and bottom tabs disappear and the page fills the screen. On iPad portrait one press does it. The round button in the top-right corner, or Esc, brings everything back.' }
    ]
  },
  {
    version: '1.9.3',
    date: '2026-12-23',
    title: 'Top bar moved back up',
    items: [
      { type: 'correction', text: 'The top bar on iPhone sat too low after the last update. The extra space above it is now half as tall.' }
    ]
  },
  {
    version: '1.9.2',
    date: '2026-12-22',
    title: 'Clear top bar on iPhone',
    items: [
      { type: 'correction', text: 'On newer iPhones the top bar looked blurred when the app was opened from the Home Screen. The bar now sits below the blurred area.' },
      { type: 'update', text: 'Optional: to remove the extra space above the bar, export a backup first, here and also inside each book you use (Kaplan, Stahl, DSM-5-TR, Shea, MI), because each keeps its own. Then delete the app from the Home Screen and add it again from Safari. Deleting it can erase your progress, so do not skip the backup.' }
    ]
  },
  {
    version: '1.9.1',
    date: '2026-12-17',
    title: 'New app icon',
    items: [
      { type: 'update', text: 'PsychStudy has a new icon: a resident studying at her desk. If the old icon stays on your home screen, remove the app and add it again.' }
    ]
  },
  {
    version: '1.9.0',
    date: '2026-12-17',
    title: 'How sure were you, a mistake notebook, a board readiness map, and better Drugs filters',
    items: [
      { type: 'feature', text: 'How sure? Tap Guess, Unsure or Sure on any question in a board exam, monthly quiz, topic quiz, drill or Mistakes. Right answers you guessed go to Mistakes › Lucky guesses to recheck, and the results page shows how your sure answers scored. DSM-5-TR questions also count in DSM’s own “falsely confident” list.', href: '#/exam' },
      { type: 'feature', text: 'Mistake notebook: give each miss a reason (didn’t know it, misread, changed my answer, ran out of time) and a note; a chart shows which reason costs you the most. Changed answers and time-outs are filled in for you.', href: '#/notebook' },
      { type: 'feature', text: 'Board readiness map: all 28 topics against the five books, with how much of each you have met and how often you get it right, and a status for every topic.', href: '#/readiness' },
      { type: 'update', text: 'Drugs: Kaplan’s class and indication filters and the “Low weight gain, Low EPS, Low prolactin…” chips are here, every drug shows Kaplan’s coloured side-effect bars, and each Kaplan group has Drill and Compare buttons. The bars also replace the letters on class pages, drug pages and Compare.', href: '#/drugs' },
      { type: 'update', text: 'Weak topics shows your lucky guesses and the answers you were sure of but got wrong.', href: '#/weak' }
    ]
  },
  {
    version: '1.8.1',
    date: '2026-12-17',
    title: 'Motivational Interviewing gets the new top bar',
    items: [
      { type: 'update', text: 'The MI section now has the same phone top bar as the other books (search button and Aa), a Display sheet with text size, theme and colour, and a More tab.', href: '#/books' }
    ]
  },
  {
    version: '1.8.0',
    date: '2026-12-17',
    title: 'Weak topics by tag, drill your 3 weakest, and a streak with a daily goal',
    items: [
      { type: 'feature', text: 'Weak topics now looks inside your five weakest chapters and ranks the topics you miss most (the tag each book gives its cards and questions, such as “Ch 5 · Differential”), each with its own drill.', href: '#/weak' },
      { type: 'feature', text: 'Drill my 3 weakest: one tap for up to 20 untimed questions from your three weakest topics (or whole chapters when a topic has no questions).' },
      { type: 'feature', text: 'Streak and daily goal: set how many cards and questions you want to do each day; the home page shows today’s progress and your streak, and a five-week calendar shows the days you reached it.', href: '#/goal' },
      { type: 'update', text: 'Flashcards rated inside the Kaplan, Stahl and Shea sections, DSM-5-TR answers and ratings, MI cards and quiz answers, and Kaplan and Stahl exam answers all count toward the daily goal.' }
    ]
  },
  {
    version: '1.7.0',
    date: '2026-12-17',
    title: 'Board exam by chapter, unseen questions first, score trend, and download all',
    items: [
      { type: 'feature', text: 'Board exam: choose chapters for each book, as a range (for example Kaplan Ch 1–20) or one by one. The question counts update as you choose.', href: '#/exam' },
      { type: 'feature', text: 'Unseen questions first: questions you have not met in any exam, quiz, drill or mistakes list come first, and seen ones only fill the rest. Each book shows how many unseen questions are left.' },
      { type: 'feature', text: 'Score trend: a chart of your last 20 board exams and monthly quizzes on the Board exam page, with your last score, recent average and best, and a table view.' },
      { type: 'feature', text: 'Download all five books (and the Drugs section) for offline use in one tap on the Books page. Books already downloaded are skipped unless they have an update.', href: '#/books/offline' },
      { type: 'update', text: 'Topic mode: the six chapter placements that were waiting for review are confirmed.' }
    ]
  },
  {
    version: '1.6.0',
    date: '2026-12-16',
    title: 'Topic mode, and a board countdown and plan',
    items: [
      { type: 'feature', text: 'Topic mode gathers each disorder or theme from every book that covers it: the DSM-5-TR, Kaplan, Stahl, Shea and MI chapters, with each chapter’s high-yield points side by side.', href: '#/topic' },
      { type: 'feature', text: 'Each topic has a mixed quiz from all its books and a flashcard session (cards due first, then new ones); answers and ratings are saved in each book.' },
      { type: 'feature', text: 'Teach it back: explain the criteria, differential, treatment, mechanism or interview from memory, then compare with the books’ high yield and grade yourself. Prompts come back on a spaced schedule.' },
      { type: 'feature', text: 'Board countdown and plan: enter the Philippine board exam date and get a week-by-week plan to it, topic by topic through Kaplan (plus Stahl and DSM-5-TR if you choose), with review weeks at the end, chapter ticks and an on-track count.', href: '#/board' },
      { type: 'update', text: 'Topics are in the home search, and the topic list shows how you are doing in each from your exams, quizzes and flashcards.' }
    ]
  },
  {
    version: '1.5.0',
    date: '2026-12-16',
    title: 'Monthly quiz builder',
    items: [
      { type: 'feature', text: 'Monthly quiz builder: pick this month’s chapters in Kaplan, Stahl and DSM-5-TR and how many questions from each, check every question with its answer, swap or remove any, then save.', href: '#/quiz' },
      { type: 'feature', text: 'Share a quiz as a link or QR code. Everyone who opens it gets the same questions in the same order, with the same answer order, and takes it in the Board exam screen; wrong answers go to each book’s Mistakes.' },
      { type: 'feature', text: 'Print a quiz as a question sheet with name, date and score lines, and print its answer key with or without explanations.' },
      { type: 'feature', text: 'Run a quiz on a projector: a timer for each question, reveal the answer, and keep team scores, as in the Quiz Bee team round.' }
    ]
  },
  {
    version: '1.4.0',
    date: '2026-12-16',
    title: 'Daily review, board exam, mistakes and weak topics across all five books',
    items: [
      { type: 'feature', text: 'Daily review gathers the cards due today in Kaplan, Stahl, DSM-5-TR, MI and Shea into one session, with an option to add each book’s new cards for the day. Ratings are saved in each book, so the books stay in step.', href: '#/review' },
      { type: 'feature', text: 'Board exam mixes single-best-answer questions from the books you pick, 20 to 150 questions, with a one-minute-per-question timer, flags, a question grid and a full answer review. Stahl is included until your program confirms whether the board covers it.', href: '#/exam' },
      { type: 'feature', text: 'Mistakes lists every question you missed in any book and lets you redo them; a right answer clears it in the book too.', href: '#/mistakes' },
      { type: 'feature', text: 'Weak topics ranks your weakest chapters across the books from your exams, flashcard ratings, quiz answers and open mistakes, with a 10-question drill for each.', href: '#/weak' }
    ]
  },
  {
    version: '1.3.0',
    date: '2026-12-16',
    title: 'Shea and Motivational Interviewing join PsychStudy',
    items: [
      { type: 'feature', text: 'Shea is ready: each chapter’s high-yield box (must know, pitfalls, words to use) with its summarized cases and practice links, quick review, response practice, chapter quizzes, simulated interviews, technique drills, flashcards and Sa Tagalog.', href: 'shea/' },
      { type: 'feature', text: 'Motivational Interviewing (SAMHSA TIP 35) is ready: key messages and high-yield points, flashcards, quizzes, exams, daily review, stage by stage, skill drills, writing practice, role-play, the pocket card and the screening tools.', href: '#/books' },
      { type: 'feature', text: 'All five books are now open, and the home search looks inside Shea and MI too.', href: '#/search/change%20talk' },
      { type: 'update', text: 'Progress in the Shea Trainer and the MI Trainer carries over on the same device.' }
    ]
  },
  {
    version: '1.2.0',
    date: '2026-12-16',
    title: 'DSM-5-TR joins PsychStudy',
    items: [
      { type: 'feature', text: 'DSM-5-TR is ready: high-yield lists, criteria, differential, specifier and course cards, board questions and vignettes, mnemonics, drills, exam traps, exams, daily review and teaching mode, plus the disorder library with codes, look-alikes, diagnostic helpers, start-from-the-complaint, timelines and case tools. Each chapter has a new Cases & updates page.', href: 'dsm/' },
      { type: 'feature', text: 'The search bar on the home page now looks inside DSM-5-TR too, including disorders, codes and diagnostic helpers.', href: '#/search/schizophreniform' },
      { type: 'update', text: 'DSM-5-TR’s treatment-bridge links to Stahl now open the Stahl section here.' }
    ]
  },
  {
    version: '1.1.1',
    date: '2026-12-16',
    title: 'Search now looks inside the books',
    items: [
      { type: 'correction', text: 'The search bar on the PsychStudy home now finds what is inside Kaplan and Stahl: high-yield points, cards and questions, cases, glossary terms, drugs, look-alikes, receptors, circuits and more, each linking straight to the item. The first search loads the books’ index, so it takes a moment.', href: '#/search/lithium' },
      { type: 'feature', text: 'Each search also offers “Search inside Kaplan” and “Search inside Stahl” for the book’s own full search.' }
    ]
  },
  {
    version: '1.1.0',
    date: '2026-12-16',
    title: 'Stahl, and one Drugs section for both books',
    items: [
      { type: 'feature', text: 'Stahl is ready: high-yield lists and PDF handouts, five card decks, two-step vignettes, board questions, warm-ups, exams, reasoning questions, diagrams, teaching mode and the whole drug, receptor, neurotransmitter, circuit and monitoring library. Each chapter has a new Cases & updates page.', href: 'stahl/' },
      { type: 'feature', text: 'Drugs: Kaplan + Stahl. One page per drug (255 drugs) with both books side by side and the book named on every field.', href: '#/drugs' },
      { type: 'feature', text: 'Side effects and why: Kaplan’s rating of each effect next to the mechanism Stahl gives for it. Where only one book covers an effect, the row says so.', href: '#/drugs/d/clozapine' },
      { type: 'feature', text: 'Mechanism drill: why does this drug cause that side effect? Built from Stahl’s side-effect mechanisms.', href: '#/drugs/mech' },
      { type: 'feature', text: 'Compare two to four drugs, browse by Kaplan class or Stahl family, and drill one combined drug deck (Kaplan drill cards plus Stahl’s drug cards) with spaced repetition.', href: '#/drugs/compare' },
      { type: 'feature', text: 'Printable monitoring sheet: pick a patient’s drugs and print Kaplan’s monitoring points with Stahl’s checklists and tick boxes.', href: '#/drugs/monitor' },
      { type: 'update', text: 'Drugs can be downloaded for offline use on the Books page, like the books.', href: '#/books/drugs' }
    ]
  },
  {
    version: '1.0.0',
    date: '2026-12-16',
    title: 'PsychStudy opens with Kaplan',
    items: [
      { type: 'feature', text: 'One home for board, monthly quiz and Quiz Bee prep from Kaplan, Stahl, DSM-5-TR, Shea and Motivational Interviewing.' },
      { type: 'feature', text: 'Kaplan is ready: high-yield lists, four flashcard decks, clinical cases, board-style exam, Quiz Bee prep, look-alikes, drugs, glossary, diagnostic helpers, clinical tools, post-publication updates, mistakes, weak topics, teaching mode and a new Self-check page per chapter.', href: 'kaplan/' },
      { type: 'feature', text: 'Books page: see what is inside each book, and download any book to use it with no connection.', href: '#/books' },
      { type: 'feature', text: 'Four PsychStudy colour schemes in Aa (Lavender dusk, Lagoon, Sage and clay, Harbor), each in light and dark, applied across every book.' },
      { type: 'content', text: 'Stahl, DSM-5-TR, Shea and MI arrive in the next updates. The cross-book review, exam, mistakes, monthly quiz builder, topic mode and board countdown follow after that.' }
    ]
  }
];
