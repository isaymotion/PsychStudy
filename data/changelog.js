/* What's new. Newest entry FIRST. version = semver string (also the key for the unseen badge),
   date = ISO YYYY-MM-DD. Item type: feature | update | correction | content.
   Optional per item: href (an in-app '#/...' link) shown as "Open". Add an entry for every release,
   then bump APP_META.version, VERSION in sw.js, and "Latest version" in the footer / README. */
window.APP_CHANGELOG = [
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
