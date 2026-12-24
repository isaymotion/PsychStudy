/* How to Use: PsychStudy's own guide topics and tour steps, for the home app only (the book pages have no tour). Shared topics (menu, Aa, install, updates) come from js/tour.js.
   Format and writing rules: app-howto-tour skill. Test after any change: python scripts/check_howto.py <app>.
   Steps stay on the home app: a step that opened a book folder would leave this page and end the tour. "backup" and "offline" are written
   here because PsychStudy's backup does not include the books' own progress, and offline downloads are per book. */
window.HOWTO = {
  prefix: 'p:v1:',
  shared: ['around', 'display', 'install', 'updates'],
  quick: ['around', 'books', 'review', 'exam', 'topic', 'display', 'backup'],
  topics: [
    {
      id: 'books', title: 'Open a book', summary: 'Kaplan, Stahl, DSM-5-TR, Shea and MI',
      body: [
        'Tap a book on Home. Each one opens in its own section with its high-yield lists, flashcards, questions and tools.',
        'To come back, tap the **house** button at the top of the book, or **PsychStudy home** at the top of its menu.',
        '**Books** lists everything inside each book and takes you straight to one tool.',
        { note: 'The full study guides are not here. They stay in the separate Kaplan, Stahl, DSM-5-TR and Shea apps. If you use those apps in the same browser, your progress is shared with PsychStudy.' }
      ],
      tour: [
        { quick: true, home: true, target: 'main .bk[href="kaplan/"]', title: 'Open a book', text: 'Each book has its own high-yield lists, flashcards and questions. The house button at the top brings you back here.' },
        { at: '#/books', target: ['#bk-kaplan .bkd__tools', '#bk-kaplan'], title: 'Go straight to a tool', text: 'The Books page lists what is inside each book. Tap one to open it right away.' }
      ]
    },
    {
      id: 'review', title: 'Do your daily review', summary: 'Due cards from every book in one go',
      body: [
        { steps: ['On Home, tap **Daily review**.', 'Leave the books you want ticked.', 'Choose **Due cards only**, or **Add each book’s new cards for today**.', 'Start, and rate each card honestly.'] },
        'Your ratings are saved in each book too, so you never review the same card twice.',
        { note: 'Just starting? Nothing is due yet, so choose **Add each book’s new cards for today**. Shea’s cards join after you start them inside the Shea section.' },
        '**Today’s goal** on Home counts the cards and questions you finish. Tap it to change the number.'
      ],
      tour: [
        { quick: true, home: true, target: 'main .hub[href="#/review"]', title: 'Start here each day', text: 'All the flashcards due today, from every book, in one session.' },
        { at: '#/review', target: 'main .x-row', title: 'Choose your books', text: 'Untick a book to leave it out today. The number shows how many cards are due.' },
        { home: true, target: 'main .goal', title: 'Your goal for today', text: 'Cards and questions in every book count. Tap this to set your own number.' }
      ]
    },
    {
      id: 'exam', title: 'Practice for boards', summary: 'Mixed exams, mistakes and weak topics',
      body: [
        'Open **Board exam**, tick the books, choose the chapters and the number of questions, and decide if you want a timer.',
        { list: ['**Mistakes**: every question you missed, in any book. Answer it correctly to clear it.', '**Weak topics**: your weakest chapters and topics.', '**Mistake notebook**: write down why you missed a question.', '**Board readiness map**: how much of each topic you have covered.'] },
        'Have an exam date? **Board countdown and plan** spreads the chapters over the weeks you have left.'
      ],
      tour: [
        { quick: true, home: true, target: 'main .hub[href="#/exam"]', title: 'Take a mixed exam', text: 'Questions from the books you choose, with or without a timer.' },
        { home: true, target: 'main .hub[href="#/mistakes"]', title: 'Go back to what you missed', text: 'Missed questions from every book are gathered here.' },
        { home: true, target: 'main .hub[href="#/board"]', title: 'Plan until your exam', text: 'Enter your exam date and get a plan, week by week.' }
      ]
    },
    {
      id: 'topic', title: 'Study one topic or drug', summary: 'What every book says, side by side',
      body: [
        '**Topic mode** takes one topic, such as bipolar disorders, and gathers what each book has on it, with a quiz and flashcards from all of them.',
        '**Drugs: Kaplan + Stahl** puts both books on one page for each drug, and always tells you which book a fact comes from.',
        { note: 'Check doses against current product labeling before you prescribe.' }
      ],
      tour: [
        { quick: true, home: true, target: 'main .hub[href="#/topic"]', title: 'One topic, every book', text: 'Study a disorder across the books at once, then quiz yourself on it.' },
        { at: '#/topic', target: '#tp-q', title: 'Find your topic', text: 'Type a disorder or a drug to shorten the list.' },
        { home: true, target: 'main .hub[href="#/drugs"]', title: 'Look up a drug', text: 'One page per drug, and each fact is marked with the book it comes from.' }
      ]
    },
    {
      id: 'quiz', title: 'Make a quiz for a group', summary: 'Monthly quiz builder',
      body: [
        'Open **Monthly quiz builder**. Choose how many questions to take from Kaplan, Stahl and DSM-5-TR, and from which chapters. You can check every question before you use it.',
        'Share it as a link or QR code, print it with an answer key, or run it on a projector. Everyone gets the same questions, and answers stay on each person’s phone.'
      ],
      tour: [{ home: true, target: 'main .hub[href="#/quiz"]', title: 'Make a quiz', text: 'Pick the chapters, check the questions, then share or print the quiz.' }]
    },
    {
      id: 'offline', title: 'Use it with no signal', summary: 'Download the books on Wi-Fi',
      body: [
        'Tap **Books**, then **Download all** for all five books and the drug pages. To save space, scroll to one book and tap **Download for offline** there instead.',
        'A book that is not downloaded opens only with internet.'
      ],
      tour: [{ at: '#/books', target: ['main [data-off-all-go]', 'main .bkd__off', 'main h1'], title: 'Download for offline', text: 'Do this on Wi-Fi. After that the books open even with no signal.' }]
    },
    {
      id: 'backup', title: 'Back up your progress', summary: 'PsychStudy and each book, separately',
      body: [
        'Everything is saved **only in this browser, on this device**. Clearing your browser data or deleting the app icon can erase it.',
        { note: 'The backup on this home app does **not** include your progress inside the books. Each book has its own.' },
        { steps: ['On Home, scroll to the bottom and tap **Export backup**. This keeps your goal, notebook, saved quizzes and other PsychStudy settings.', 'Open each book you use, scroll to the bottom and tap **Export backup** there too.', 'On the new phone, tap **Import backup** in the same places and choose the matching file.'] },
        'Importing replaces what is on that device. If you change your mind, use **Undo last import**.'
      ],
      tour: [
        { quick: true, home: true, target: '#bk-export', title: 'Keep a backup', text: 'This saves your PsychStudy goal, notes and quizzes. Flashcard schedules are backed up separately, at the bottom of each book.' },
        { home: true, target: '#bk-import-label', title: 'Restore it', text: 'On the new device, tap Import backup and choose the file from this page. Do the same inside each book.' }
      ]
    }
  ]
};
