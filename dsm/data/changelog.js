/* What's new. Newest entry FIRST. version = semver string (also the key for the unseen badge),
   date = ISO YYYY-MM-DD, title, optional summary, items: [{ type, text }].
   Item types: "chapter", "feature", "correction", "update", "content".
   Optional per item: `ch` (chapter id: tags that chapter "Updated" on the home page while the entry is unseen),
   `href` (link into the app, e.g. "#/c/ch05/guide") and `link` (link text, defaults to "Open").
   Every entry below the newest is a release listed in the app before the design refresh: dates, titles and
   text unchanged; each old integer id n became version "n.0.0" (same date order), so id 54 is the release before this one.
   For every release: add an entry at the top, then bump APP_META.version (data/app-meta.js), VERSION in sw.js,
   and "Latest version <Month YYYY>" in the footer (index.html), data/app-meta.js and README.md. */
window.APP_CHANGELOG = [
  {
    version: '60.5.0',
    date: '2026-12-15',
    title: 'Easier navigation',
    items: [
      { type: 'update', text: 'Calmer top bar on phones: menu, back and forward, then DSM-5-TR, Search and Aa in one row. Search opens full screen.' },
      { type: 'update', text: 'Aa now opens a Display sheet with text size, light or dark mode and the colour themes in one place.' },
      { type: 'update', text: 'New tab bar: Home, Chapters, Review, Library and More (menu, What’s new, Display, backup). Board-style exam is in the library row on Home and in the menu.' },
      { type: 'feature', text: 'A shorter home screen: search, a card to start or continue your chapter, today’s review beside Today’s 10 minutes, the chapter’s study tools as tiles and the library as a swipe row.', href: '#/' },
      { type: 'feature', text: 'All chapters, your progress and how to study a chapter now have their own Chapters page.', href: '#/chapters' }
    ]
  },
  {
    version: '60.4.0',
    date: '2026-12-15',
    title: 'Colour themes',
    items: [
      { type: 'feature', text: "Colour themes: tap Aa to pick one of 12 colours for the app — App colour, Pocket LCD, 8-bit Red, Indigo, Pastel, Sepia, High contrast, OLED black, Ube, Mango, Jeepney and Manila Bay sunset. Each works in light and dark mode (Pocket LCD is light only, OLED black is dark only). Your choice is saved on this device and in backups, and is also in About › Settings." }
    ]
  },
  {
    "version": "60.3.0",
    "date": "2026-12-06",
    "title": "Change chapters in full screen",
    "items": [
      { "type": "feature", "text": "In full screen, round ‹ › buttons beside the exit button take you to the previous or next chapter without leaving full screen. On a keyboard, [ and ] do the same." }
    ]
  },
  {
    "version": "60.2.0",
    "date": "2026-12-06",
    "title": "Easier getting around",
    "items": [
      { "type": "feature", "text": "The sidebar now stays open beside the page from 1000px wide, so the 13-inch iPad held upright and the 10.2-inch iPad held sideways get it too. On a keyboard, Ctrl+\\ (Cmd+\\ on a Mac) presses the sidebar button and / jumps to search. The sidebar now starts with Recently opened: the last five pages you visited, one tap away (Clear empties it)." },
      { "type": "correction", "text": "Full screen now stretches the page across the whole screen instead of keeping a narrow reading column, and its exit button sits in the top-right corner so it no longer covers the chapter bar." }
    ]
  },
  {
    "version": "60.1.0",
    "date": "2026-12-06",
    "title": "Full screen from the sidebar button",
    "items": [
      { "type": "feature", "text": "On iPad and computers the sidebar button now has a third step: press it once to hide the sidebar, again for full screen (top bar, sidebar, chapter contents and bottom tabs all hidden), and the floating button in the same corner, or Esc, brings everything back. On iPad held upright the button goes straight to full screen. Your place on the page stays put each time." }
    ]
  },
  {
    "version": "60.0.0",
    "date": "2026-11-11",
    "title": "Chapter 12 treatment bridges sourced; September 2025 wording note",
    "items": [
      { "type": "correction", "ch": "ch12", "href": "#/dx/narcolepsy", "link": "Narcolepsy", "text": "Every treatment-bridge point for the Chapter 12 sleep-wake disorders was checked against current guidelines and labels (AASM, ATS, VA/DoD, FDA, MSD Manual) and now shows a Sources line. Corrected: adaptive servo-ventilation in heart failure with reduced ejection fraction is limited to experienced centers (AASM 2025) instead of simply avoided; obesity hypoventilation with severe OSA starts with CPAP; the AASM suggests against melatonin for irregular sleep-wake rhythm in dementia; for shift work, melatonin, ramelteon or an orexin antagonist can help daytime sleep; imagery rehearsal therapy is the one recommended first-line treatment for nightmares; stimulants can cause psychotic or manic symptoms even at usual doses. Points that could not be confirmed are marked \u201capp guidance; not verified\u201d." },
      { "type": "update", "ch": "ch12", "href": "#/dx/other-specified-insomnia", "link": "Other specified insomnia disorder", "text": "APA\u2019s September 2025 update shortens the first other specified insomnia example from \u201cshort-term insomnia disorder\u201d to \u201cshort-term insomnia\u201d; a labeled box in the guide and the library entry now say so. The code G47.09 is not described as changed." }
    ]
  },
  {
    "version": "59.0.0",
    "date": "2026-11-11",
    "title": "Chapter 16 treatment bridges sourced",
    "items": [
      { "type": "correction", "ch": "ch16", "href": "#/dx/alcohol-withdrawal", "link": "Alcohol withdrawal", "text": "Every treatment-bridge point for the Chapter 16 disorders was checked against current guidelines and labels (ASAM, APA, USPSTF, FDA, DEA, CDC, the 2025 benzodiazepine-tapering guideline). Corrected: thiamine can be given before, with or after glucose (never delay glucose); antipsychotics in alcohol withdrawal only for hallucinations or delirium not controlled by benzodiazepines; MDMA hyponatremia is treated by fluid restriction; smoke (not nicotine) induces CYP1A2; observe at least 4 hours after naloxone. Points that could not be confirmed are marked \u201capp guidance; not verified\u201d." },
      { "type": "feature", "text": "Treatment bridges can now show a Sources line linking to the guidelines and labels behind them (Chapter 16 first)." }
    ]
  },
  {
    "version": "58.0.0",
    "date": "2026-11-11",
    "title": "APA text updates of September 2023 and September 2024",
    "items": [
      { "type": "update", "ch": "ch07", "href": "#/c/ch07/guide", "text": "Adjustment disorders: the subtype definitions follow the APA's September 2024 revision, which defines \u201cdisturbance of conduct\u201d for the first time (codes unchanged). Prolonged grief disorder: the normal-grief differential now asks for clinically significant distress or impairment." },
      { "type": "update", "ch": "ch02", "href": "#/c/ch02/guide", "text": "Delusional disorder and schizophrenia differentials: the absent-insight rule now covers hoarding disorder as well as OCD and body dysmorphic disorder (APA, September 2023)." },
      { "type": "update", "ch": "ch04", "href": "#/c/ch04/guide", "text": "DMDD differential: note on the contradictory sentence about ODD that the APA removed in September 2024." },
      { "type": "update", "ch": "ch15", "href": "#/c/ch15/guide", "text": "Conduct disorder differential: note on the APA's September 2023 correction of the adjustment disorder entry (\u201cresolve\u201d within 6 months, not \u201cdo not resolve\u201d)." }
    ]
  },
  {
    "version": "57.0.0",
    "date": "2026-11-09",
    "title": "Fact-check: Chapters 2–11 and 16–18",
    "items": [
      {
        "type": "correction",
        "text": "Fact-check of Chapters 2–11 and 16–18 against the DSM-5-TR text: practice cases, drills and vignettes now meet the criteria their answers depend on; wrong pages, dropped hedges and several wrong facts are fixed."
      },
      {
        "type": "update",
        "text": "Hepatic encephalopathy is now coded K76.82 (changed from K72.90 in October 2022), with a labeled update note in Chapter 2.",
        "ch": "ch02"
      },
      {
        "type": "update",
        "text": "Labeled notes for the APA's September 2025 “-like” wording of other specified examples in Chapters 3, 4, 9 and 10."
      },
      {
        "type": "correction",
        "text": "Treatment notes that could not be verified are labeled “app guidance; not verified” or removed (including the Chapter 18 therapy names)."
      },
      {
        "type": "correction",
        "text": "Answer positions and lengths in practice questions are mixed so the right answer is no longer predictable."
      },
      {
        "type": "correction",
        "text": "Chapters 22 and 25 now give the verified NCMH crisis-line numbers."
      }
    ]
  },
  {
    "version": "56.0.0",
    "date": "2026-11-06",
    "title": "App icon update",
    "items": [
      {
        "type": "update",
        "text": "The app icon now reads DSM-V-TR (home screen, browser tab and home page)."
      }
    ]
  },
  {
    "version": "55.0.0",
    "date": "2026-11-05",
    "title": "Design refresh",
    "items": [
      {
        "type": "feature",
        "text": "Match-device theme option, Alt+arrow back/forward, and your scroll position kept when you go back — the same controls as the other isaymotion apps."
      },
      {
        "type": "feature",
        "text": "Language switch on the About page (Tagalog interface strings are a draft)."
      }
    ]
  },
  {
    "version": "54.0.0",
    "date": "2026-11-02",
    "title": "Chapter 26: Alternative DSM-5 Model for Personality Disorders",
    "items": [
      {
        "type": "chapter",
        "ch": "ch26",
        "text": "Chapter 26, the last chapter, is ready: the Section III alternative model. Study guide (31 sections: the general criteria A–G, the four elements of personality functioning and the five LPFS levels, the five trait domains with their adaptive poles and the 25 facets, the six proposed criteria sets and PD-TS, rating the LPFS, traits versus symptoms, the PID-5 review-of-systems approach, clinical utility, and labeled sections on charting with Section II codes, ICD-11, the instruments, treatment evidence and Philippine context), high yield, three card decks, board questions, glossary, six original mnemonics, a practice pack (vignettes, drills, traps), ten library entries (the six disorders, PD-TS, the general criteria, the LPFS and the trait model), compare presets, the “ampd” diagnostic helper and clinical extras with a new complaint-hub entry, Describing personality dimensionally."
      },
      {
        "type": "feature",
        "text": "With Chapter 26 the chapter list is complete: all 22 Section II chapters and the four Section III chapters are built."
      }
    ]
  },
  {
    "version": "53.0.0",
    "date": "2026-11-02",
    "title": "Text size",
    "items": [
      {
        "type": "feature",
        "text": "Text size: tap Aa in the top bar to make text smaller or larger. Your choice is saved on this device."
      }
    ]
  },
  {
    "version": "52.0.0",
    "date": "2026-10-30",
    "title": "Chapter 23: Assessment Measures (Section III)",
    "summary": "The third Section III chapter and the last of the measures: the manual’s case for dimensional assessment; the DSM-5 Level 1 Cross-Cutting Symptom Measure (23 items in 13 domains for adults, 25 items in 12 domains for a parent or guardian of a child aged 6–17, past 2 weeks) with its mild-or-greater threshold, the slight-or-greater exceptions and the Level 2 measures that follow a flagged domain; the Clinician-Rated Dimensions of Psychosis Symptom Severity (8 items, 0–4, worst in the past 7 days) behind the Chapter 2 severity specifier; and the WHODAS 2.0 (36 items, 6 domains, past 30 days) with WHO’s two scoring methods, DSM-5-TR’s average scores and the missing-data rule. The forms are copyrighted: the app describes what each item asks and never reprints them. No score is a diagnosis.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch23",
        "text": "Chapter 23: a 23-section study guide, high-yield points, three card decks, board questions, glossary, four mnemonics, board vignettes, plan-line and scoring drills, exam traps, six library entries (the adult and child Level 1 measures, the Level 2 measures, the disorder-specific severity measures, the psychosis severity dimensions and the WHODAS 2.0), compare presets and a recall-window ladder, the measures helper, scripts for introducing the forms, and labeled research and Philippine sections outside the DSM.",
        "href": "#/c/ch23",
        "link": "Open Chapter 23"
      },
      {
        "type": "feature",
        "text": "New helper: from a clinical purpose (screen, follow a flagged domain, rate psychosis severity, measure disability, track change) to the right measure, its rater, recall window, threshold or score, and the next step.",
        "href": "#/helpers/measures",
        "link": "The measures helper"
      },
      {
        "type": "update",
        "text": "Schizophrenia, schizophreniform, schizoaffective, brief psychotic, delusional, substance/medication-induced psychotic and psychotic disorder due to another medical condition now point to the psychosis severity dimensions behind their “specify current severity” line; major neurocognitive disorder points to the informant and proxy versions of the measures.",
        "href": "#/dx/psychosis-severity-dimensions",
        "link": "Psychosis severity dimensions"
      },
      {
        "type": "feature",
        "text": "New complaint-hub entries “A screening form flags a domain” and “How do I show whether the patient is getting better?”; the psychosis, low-mood, anxiety, suicidal-thoughts, heavy-use, inattention, memory, bodily-symptom and elevated-mood entries now name their Level 1 domain, threshold and Level 2 measure.",
        "href": "#/complaints/screen-positive",
        "link": "A screening form flags a domain"
      }
    ]
  },
  {
    "version": "51.0.0",
    "date": "2026-10-28",
    "title": "Chapter 24: Culture and Psychiatric Diagnosis (Section III)",
    "summary": "The second Section III chapter: culture, race and ethnicity as the manual defines them; the Outline for Cultural Formulation and the Cultural Formulation Interview (16 core questions in four domains, the Informant version, the online modules, the seven situations where it helps most); cultural idioms, explanations and syndromes in place of “culture-bound syndromes”; and the ten worked examples from ataque de nervios to taijin kyofusho, each tied to the DSM-5-TR conditions the manual lists. Nothing in the chapter is a diagnosis: the chart gets the Section II disorder that is met, or an other specified category, with the concept in the formulation.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch24",
        "text": "Chapter 24: a 23-section study guide (the CFI described question by question in the app’s own words, never reprinted), high-yield points, three card decks, board questions, glossary, mnemonics, board vignettes, write-the-formulation and counting drills, exam traps, 11 library entries (the cultural formulation tool and the ten concepts), compare presets and a time ladder, the cultural helper, interview questions, a care orientation and complaint-hub entries, plus a labeled Philippine section (nerbyos, pasma, usog, kulam, sapi, bangungot and others) that is outside the DSM.",
        "href": "#/c/ch24",
        "link": "Open Chapter 24"
      },
      {
        "type": "feature",
        "text": "New helper: from a cultural idiom, explanation or syndrome to the Section II conditions the manual lists and to the recording route on p. 873.",
        "href": "#/helpers/cultural",
        "link": "The cultural helper"
      },
      {
        "type": "update",
        "text": "Panic disorder, social anxiety disorder, other specified anxiety disorder, body dysmorphic disorder, other specified obsessive-compulsive and related disorder, PTSD, other specified trauma- and stressor-related disorder, other specified dissociative disorder, somatic symptom disorder and delusional disorder now point to the Chapter 24 concepts in their differential lists.",
        "href": "#/dx/other-specified-anxiety",
        "link": "Other specified anxiety disorder"
      },
      {
        "type": "feature",
        "text": "New complaint-hub entries “The family explains it with a spiritual, supernatural or traditional cause” and “A young person who has not left home or their room for months”; the panic, anxiety, bodily-symptom, low-mood, avoidance, trauma and stress entries now list the cultural concepts.",
        "href": "#/complaints/cultural-explanation",
        "link": "Cultural explanation"
      }
    ]
  },
  {
    "version": "50.0.0",
    "date": "2026-10-28",
    "title": "Practice pack for Chapter 25, and Section II links to the proposed conditions",
    "summary": "Board vignettes, write-the-diagnosis and counting drills and exam traps for the seven Section III proposed criteria sets, with the chart answer always a Section II category or Chapter 22 code. Chapters 1, 2, 3, 16 and 22 now point to the new entries where they name these conditions.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch25",
        "text": "Chapter 25: 22 board vignettes, eight in two parts (attenuated psychosis that converts; a 4-day hypomania that makes it bipolar II for good; caffeine withdrawal after stopping; panic attacks that outlast the caffeine; gaming severity by disruption; prenatal alcohol exposure versus ADHD; the 12-month boundary of suicidal behavior disorder; the suicide-risk evaluation that every self-injury case needs), 12 “Write the diagnosis” lines from F28 to R45.88 (three of them Section II diagnoses: bipolar II, gambling disorder and trichotillomania), 9 counting drills (the first-three-of-nine caffeine rule, 5 of 9 for gaming, the adaptive rule for prenatal alcohol exposure, 5 days of self-injury) and 22 exam traps.",
        "href": "#/c/ch25/practice",
        "link": "Chapter 25 drills"
      },
      {
        "type": "update",
        "text": "Other specified neurodevelopmental disorder, ADHD, other specified psychotic disorder, schizotypal personality disorder, other specified bipolar disorder, bipolar II, caffeine withdrawal, gambling disorder, suicidal behavior and nonsuicidal self-injury now link to the matching Section III proposed set in their differential lists.",
        "href": "#/dx/other-specified-bipolar",
        "link": "Other specified bipolar disorder"
      }
    ]
  },
  {
    "version": "49.0.0",
    "date": "2026-10-28",
    "title": "Chapter 25: Conditions for Further Study (the first Section III chapter)",
    "summary": "The app now goes beyond Section II. The seven proposed criteria sets of Section III (attenuated psychosis syndrome, depressive episodes with short-duration hypomania, caffeine use disorder, Internet gaming disorder, neurobehavioral disorder associated with prenatal alcohol exposure, suicidal behavior disorder and nonsuicidal self-injury disorder) get a study guide, high-yield points, three card decks, board questions, glossary, mnemonics, a library entry each, a decision tree and complaint-hub links. Every entry says what the manual says: these are research sets, not diagnoses, and the chart carries the Section II category or Chapter 22 code.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch25",
        "text": "Chapter 25 study guide: 19 sections from what Section III is and how its conditions are recorded, through each proposed set with its thresholds (weekly for a month and within a year; two or more 2–3 day periods; the first three of nine caffeine criteria; 5 of 9 gaming criteria; more than minimal prenatal exposure and the B–D thresholds; an attempt within 24 months; 5 or more days of self-injury), to a side-by-side comparison, cross-chapter look-alikes and an exam section.",
        "href": "#/c/ch25/guide",
        "link": "Open the guide"
      },
      {
        "type": "feature",
        "text": "Library entries for the seven conditions with the recording route for each (F28, F31.89, F88, T14.91XA/XD, R45.88, and the no-code situation of caffeine use disorder and Internet gaming disorder), eight comparison presets and a time ladder; the “Conditions for further study” decision tree; and new complaints “Gaming or screen use that has taken over” and “Can’t cut down on coffee or energy drinks”.",
        "href": "#/dx/attenuated-psychosis-syndrome",
        "link": "Attenuated psychosis syndrome"
      },
      {
        "type": "feature",
        "text": "Section III chapters 23 (Assessment Measures), 24 (Culture and Psychiatric Diagnosis) and 26 (Alternative DSM-5 Model for Personality Disorders) are listed as coming soon; the numbering is the app’s, not the manual’s."
      }
    ]
  },
  {
    "version": "48.0.0",
    "date": "2026-10-27",
    "title": "Practice pack for Chapter 22, and Section II complete",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, bedside questions and a labeled documentation-and-safety orientation for the conditions that may be a focus of clinical attention, with two new complaints in the hub. All 22 chapters of Section II now have a study guide and a practice pack.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch22",
        "text": "Chapter 22: 25 board vignettes, most in two parts (a suicide attempt without injury and its follow-up, the changed-mind case, self-injury past and present, suspected then confirmed child abuse, reasonable discipline versus excessive discipline and confinement, noncontact sexual exploitation, neglect versus poverty, partner violence that causes fear, partner neglect of a dependent husband, economic control and gaslighting, elder abuse by a son, the grandparent caregiver code, couple distress and the child it affects, high expressed emotion, deployment status versus adjustment disorder, inadequate housing and shelters, bullying and discrimination, genetic counseling and the four reasons, wandering versus akathisia, bereavement versus prolonged grief disorder, retirement and a crisis of faith, an isolated antisocial act and borderline intellectual functioning, nonadherence versus PFAMC, malingering versus factitious disorder, age-related cognitive decline), 14 “Write the diagnosis” lines from T14.91XA to R41.81, 10 counting drills and 24 exam traps.",
        "href": "#/c/ch22/practice",
        "link": "Chapter 22 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” for all 34 Chapter 22 conditions and five labeled care orientations: risk assessment and the crisis lines for suicidal behavior and self-injury; safety, nonleading history, the suspected codes and Philippine reporting duties (RA 7610, RA 9262, RA 11036) for abuse and neglect; relational, psychosocial and additional-condition orientations.",
        "href": "#/dx/suicidal-behavior",
        "link": "Suicidal behavior"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: a life problem, stressor or circumstance rather than a disorder; and a suicide attempt or self-injury, documenting the behavior. Chapter 22 items added to suicidal thoughts, grief, the neglected child, feigned illness, memory complaints in older adults, school problems, rule-breaking, conduct problems and stress reactions. Earlier chapters’ references to malingering, normal grief, nonsuicidal self-injury and adult antisocial behavior now link to the new library entries.",
        "href": "#/complaints/life-problem",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "47.0.0",
    "date": "2026-10-27",
    "title": "Chapter 22: Other Conditions That May Be a Focus of Clinical Attention",
    "summary": "The last chapter of Section II is ready: suicidal behavior and nonsuicidal self-injury, abuse and neglect with their coding system, relational and family problems, the psychosocial and environmental Z codes, the additional conditions from wandering to malingering, and the codes corrected or changed since 2022.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch22",
        "text": "Chapter 22 study guide in 21 sections: the four reasons a condition may be coded and the rule that none of these is a mental disorder; how the T74/T76, A/D, Z69 and history codes fit together; suicidal behavior (intent to die, initiated, injury not required) and nonsuicidal self-injury; child physical and sexual abuse, neglect and psychological abuse; partner physical and sexual violence, neglect and psychological abuse; abuse of an adult by a nonpartner; parent-child, sibling and partner relational problems and the family-environment codes; educational, occupational, housing, economic, social, legal and other circumstances with the manual’s exclusions; wandering, uncomplicated bereavement, phase of life and religious problems; antisocial behavior, nonadherence, obesity, malingering and its four indicators; age-related cognitive decline and borderline intellectual functioning; coding current to October 2026 and a labeled Philippine legal note.",
        "href": "#/c/ch22/guide",
        "link": "Open Chapter 22"
      },
      {
        "type": "feature",
        "text": "167 high-yield points, 44/44/44 criteria, differential and clinical cards, 40 board questions, 55 glossary terms and 8 mnemonics for Chapter 22, and 34 new library entries (conditions and codes rather than disorders) with compare presets.",
        "href": "#/c/ch22/high-yield",
        "link": "Chapter 22 high yield"
      },
      {
        "type": "feature",
        "text": "New diagnostic helper: “A problem rather than a disorder: which Z code, and is a disorder present too?”",
        "href": "#/helpers/psychosocial",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch22",
        "text": "Codes current to October 2026: four printed codes have changed since 2022, each marked in the chapter: T14.91A/D → T14.91XA/XD (APA correction, September 2022), Z91.19 → Z91.199 (October 2022), Z59.1 → Z59.10 (October 2023), Z59.7 → Z59.71/Z59.72 (October 2024). Every other code in the chapter is unchanged through the October 2026 (FY2027) update, and no APA DSM-5-TR update of 2025 or 2026 touches it. ICD-10-CM titles that differ from the DSM names are listed in the coding section.",
        "href": "#/c/ch22/guide/s22-coding",
        "link": "Coding and recording"
      }
    ]
  },
  {
    "version": "46.0.0",
    "date": "2026-10-27",
    "title": "Practice pack for Chapter 21",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, bedside questions and a dated, labeled treatment orientation for the medication-induced movement disorders, and a new complaint in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch21",
        "text": "Chapter 21: 25 board vignettes (drug-induced versus idiopathic parkinsonism, depression and catatonia look-alikes, NMS before the fever and its differential from malignant catatonia and serotonin syndrome, oculogyric crisis and laryngeal dystonia, akathisia versus anxiety and restless legs, the tardive dyskinesia time rules including the 1-month rule after 60, withdrawal dyskinesia, benztropine worsening TD, lithium tremor and toxicity, NMS-like syndromes without a dopamine blocker, antidepressant discontinuation versus relapse, and priapism as another adverse effect), 14 “Write the diagnosis” cases from G21.11 to T50.905A, 10 counting drills and 24 exam traps.",
        "href": "#/c/ch21/practice",
        "link": "Chapter 21 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” for the 11 Chapter 21 conditions, and a dated orientation to management (stop or reduce the agent, anticholinergics, beta-blockers, VMAT2 inhibitors, NMS supportive care and rechallenge, gradual antidepressant tapers) with Stahl links, labeled as outside the DSM.",
        "href": "#/dx/tardive-dyskinesia",
        "link": "Tardive dyskinesia"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: abnormal movements, stiffness or restlessness on a medication. Chapter 21 items added to leg restlessness, not moving or speaking, sudden confusion, anxiety, after a substance and neurological symptoms. Earlier chapters’ references to neuroleptic malignant syndrome, akathisia, parkinsonism and tardive dyskinesia now link to the new library entries.",
        "href": "#/complaints/abnormal-movements",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "45.0.0",
    "date": "2026-10-27",
    "title": "Chapter 21: Medication-Induced Movement Disorders and Other Adverse Effects of Medication",
    "summary": "Chapter 21 is ready: parkinsonism, neuroleptic malignant syndrome, acute dystonia, acute akathisia, tardive dyskinesia and the other tardive syndromes, postural tremor, antidepressant discontinuation syndrome and the adverse-effect codes, with every time rule and figure the manual gives.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch21",
        "text": "Chapter 21 study guide in 24 sections: why these non-mental-disorder conditions are in Section II and which drugs count as dopamine receptor blocking agents; medication-induced parkinsonism in three sections (causes and time course, the motor features and their consequences, the differential); neuroleptic malignant syndrome in three (the picture and thresholds, the figures, course and risk, the look-alikes); acute dystonia and acute akathisia with their differentials; tardive dyskinesia in three sections plus tardive dystonia and akathisia; postural tremor, the residual movement category, antidepressant discontinuation syndrome and the optional adverse-effect code; then a timing-and-type sorter, coding with the ICD-10-CM titles and seventh characters, a dated treatment orientation labeled as outside the DSM, and how the chapter is tested.",
        "href": "#/c/ch21/guide",
        "link": "Open Chapter 21"
      },
      {
        "type": "feature",
        "text": "178 high-yield points, 44/44/44 criteria, differential and clinical cards, 40 board questions, 55 glossary terms and 8 mnemonics (including the published FINISH), and 11 new library entries with four compare presets and an onset time ladder.",
        "href": "#/c/ch21/high-yield",
        "link": "Chapter 21 high yield"
      },
      {
        "type": "feature",
        "text": "New diagnostic helper: “Which medication-induced movement disorder, or something else?”, which rules out NMS first and then sorts by movement type and timing.",
        "href": "#/helpers/movement",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch21",
        "text": "Current to October 2026: every code in the chapter (G21.11, G21.19, G21.0, G24.02, G25.71, G24.01, G24.09, G25.1, G25.79, T43.205A/D/S, T50.905A/D/S) is unchanged from FY2016 through the October 2026 ICD-10-CM update, and no APA DSM-5-TR update touches the chapter; the ICD-10-CM titles differ from the DSM names and G25.71 serves both acute and tardive akathisia. Treatment notes cover the 2020 APA guideline, the VMAT2 inhibitors and the 2024–2025 discontinuation-syndrome meta-analyses, labeled as outside the DSM.",
        "href": "#/c/ch21/guide/s21-coding",
        "link": "Coding and recording"
      }
    ]
  },
  {
    "version": "44.0.0",
    "date": "2026-10-27",
    "title": "Practice pack for Chapter 20",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview prompts and a practical orientation for the residual categories, and a new complaint in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch20",
        "text": "Chapter 20: 10 board vignettes (seizure-related dissociation and the F06.8 recording line, F09 in the emergency room, a specific due-to-AMC disorder and delirium beating the residual categories, subthreshold depression taking the chapter residual, a true F99 other specified case, the night admission and the chapter’s unspecified category, Z03.89 versus a relational Z code, principal diagnosis and the medical condition listed first, and a provisional diagnosis), 6 “Write the diagnosis” lines, 6 counting drills and 10 exam traps.",
        "href": "#/c/ch20/practice",
        "link": "Chapter 20 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” for the five Chapter 20 entries and a dated orientation to using residual categories in practice (record the reason, medical condition first, reassess every unspecified diagnosis, safety independent of the code), labeled as outside the DSM.",
        "href": "#/dx/unspecified-mental-disorder",
        "link": "Unspecified mental disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: symptoms that fit no specific diagnosis. Chapter 20 items added to weakness/seizures with normal tests, feeling unreal, gaps in memory and sudden confusion.",
        "href": "#/complaints/no-clear-fit",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "43.0.0",
    "date": "2026-10-27",
    "title": "Chapter 20: Other Mental Disorders and Additional Codes",
    "summary": "Chapter 20 is ready: the four chapter-wide residual categories (F06.8, F09 and the shared F99), the additional code Z03.89, other specified versus unspecified, the medical-condition-first recording rule and the Section I conventions the chapter relies on.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch20",
        "text": "Chapter 20 study guide in 10 sections: how the four-page chapter is built, what makes a presentation a mental disorder and the four conditions for the chapter-wide categories, other specified and unspecified mental disorder due to another medical condition with the manual’s recording examples, other specified and unspecified mental disorder (both F99), Z03.89 no diagnosis or condition, the decision in order (chapter-specific residuals first), coding and recording with the Section I rules on principal diagnosis and provisional diagnoses (labeled), and how the chapter is tested.",
        "href": "#/c/ch20/guide",
        "link": "Open Chapter 20"
      },
      {
        "type": "feature",
        "text": "High-yield points, criteria, differential and clinical decks, 16 board questions, glossary terms and 4 mnemonics for Chapter 20, and 5 new library entries (the four residual categories and the no-diagnosis code) with compare presets.",
        "href": "#/c/ch20/high-yield",
        "link": "Chapter 20 high yield"
      },
      {
        "type": "feature",
        "text": "New diagnostic helper: “It fits no criteria set: which residual category, or no diagnosis?”",
        "href": "#/helpers/residual",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch20",
        "text": "Current to October 2026: F06.8, F09, F99 and Z03.89 are unchanged in the October 2024, 2025 and 2026 ICD-10-CM updates, and no APA DSM-5-TR update (September 2022–2025) touches the chapter. The ICD-10-CM titles differ from the DSM names (Z03.89 is an “encounter for observation” code); record the DSM name. Since October 2022, mild neurocognitive disorder due to a medical condition is F06.70/F06.71, not F06.8.",
        "href": "#/c/ch20/guide/s20-coding",
        "link": "Coding and recording"
      }
    ]
  },
  {
    "version": "42.0.0",
    "date": "2026-10-27",
    "title": "Practice pack for Chapter 19",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and a dated care orientation for the paraphilic disorders, and a new complaint in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch19",
        "text": "Chapter 19: 25 board vignettes (paraphilia versus disorder, nondisclosing presentations, the disinhibition and antisocial look-alikes, instrumental pain versus sadism, the pedophilic age rules and specifiers, Criterion C of fetishistic disorder, transvestic disorder and gender dysphoria, remission and controlled-environment specifiers, the residual categories, and two labeled next-step items on asphyxiophilia and confidentiality), 14 “Write the diagnosis” cases from F65.3 in full remission to other specified paraphilic disorder, zoophilia, 10 counting drills and 24 exam traps.",
        "href": "#/c/ch19/practice",
        "link": "Chapter 19 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” for the 10 Chapter 19 diagnoses, with a confidentiality-first frame, and a dated orientation to assessment, risk and the WFSBP treatment framework (2010, updated 2020) and the Philippine legal context (RA 11648, RA 7610), labeled as outside the DSM.",
        "href": "#/dx/pedophilic-disorder",
        "link": "Pedophilic disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: an unusual, intense or troubling sexual interest or behavior. Chapter 19 items added to sexual problems, distress about gender, rule-breaking, intrusive thoughts and suicidal thoughts. Chapter 14’s transvestic disorder references now link to the new library entry.",
        "href": "#/complaints/unusual-sexual-interest",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "41.0.0",
    "date": "2026-10-27",
    "title": "Chapter 19: Paraphilic Disorders",
    "summary": "Chapter 19 is ready: paraphilia versus paraphilic disorder, the three courtship disorders, the two algolagnic disorders, pedophilic, fetishistic and transvestic disorders, the shared rules and specifiers, the differential, the residual categories and the F65 codes.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch19",
        "text": "Chapter 19 study guide in 19 sections: the definitions of paraphilia and paraphilic disorder, the template every criteria set follows and its exceptions (age rules, the three shapes of Criterion B, the disorder with no remission specifier), voyeuristic, exhibitionistic and frotteuristic disorders with their shared differential, sexual masochism and sadism with BDSM, consent and the instrumental-pain rule, pedophilic disorder in three sections (criteria and specifiers; features, course, risk and diagnostic markers; differential and comorbidity), fetishistic and transvestic disorders and their three-way comparison with gender dysphoria, the residual categories, coding, and a dated assessment-and-treatment orientation labeled as outside the DSM.",
        "href": "#/c/ch19/guide",
        "link": "Open Chapter 19"
      },
      {
        "type": "feature",
        "text": "High-yield points, criteria, differential and clinical decks, 40 board questions, glossary terms and 8 mnemonics for Chapter 19, and 10 new disorder library entries with compare presets and a time ladder.",
        "href": "#/c/ch19/high-yield",
        "link": "Chapter 19 high yield"
      },
      {
        "type": "feature",
        "text": "New diagnostic helper: “Paraphilic disorders: interest, disorder, or something else?”",
        "href": "#/helpers/paraphilic",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch19",
        "text": "Current to October 2026: no F65 code was added, deleted or retitled in the October 2024, 2025 or 2026 ICD-10-CM updates, and no APA DSM-5-TR update (September 2022–2025) touches the chapter. The ICD-10-CM titles (fetishism, transvestic fetishism, pedophilia, frotteurism, other paraphilias) differ from the DSM names; record the DSM name.",
        "href": "#/c/ch19/guide/s19-coding",
        "link": "Coding and recording"
      }
    ]
  },
  {
    "version": "40.0.0",
    "date": "2026-10-27",
    "title": "Practice pack for Chapter 14",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and a care orientation for gender dysphoria, and a new complaint in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch14",
        "text": "Chapter 14: 25 board vignettes, 12 “Write the diagnosis” cases from F64.2 with a coded DSD to F64.0 posttransition, brief gender dysphoria (F64.8) and the no-code presentations, 10 counting drills (the A1 rule, 2 of 6, Criterion B, posttransition, the DSD specifier, the differential, suicide risk factors) and 20 exam traps.",
        "href": "#/c/ch14/practice",
        "link": "Chapter 14 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” for the 4 Chapter 14 diagnoses, and a neutral, dated orientation to assessment and the guideline and policy landscape (WPATH SOC-8 2022, Endocrine Society 2017, Cass Review 2024, US developments 2025–2026, the Philippine context), labeled as outside the DSM.",
        "href": "#/dx/gender-dysphoria-adults",
        "link": "Gender dysphoria in adolescents and adults"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: distress about gender or about one’s sex characteristics. Chapter 14 items added to preoccupied with appearance, school refusal, social differences, and suicidal thoughts.",
        "href": "#/complaints/gender-distress",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "39.0.0",
    "date": "2026-10-27",
    "title": "Chapter 14: Gender Dysphoria",
    "summary": "Chapter 14 is ready: the manual’s vocabulary of sex and gender, gender dysphoria in children and in adolescents and adults, the two specifiers, course, risk, suicide risk, the differential, the residual categories and the codes, including the new ICD-10-CM code F64.A.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch14",
        "text": "Chapter 14 study guide in 16 sections: the manual’s definitions, the 6-of-8 (A1 required) and 2-of-6 criteria sets, the DSD and posttransition specifiers, diagnostic features by age, associated features, prevalence and the shifting sex ratio, the two trajectories and persistence figures, risk factors with and without a DSD, suicide risk and comorbidity, the differential with gender nonconformity, transvestic disorder, BDD, autism and psychosis, the residual categories, and a neutral, dated orientation to assessment and the guideline landscape (outside the DSM).",
        "href": "#/c/ch14/guide",
        "link": "Open Chapter 14"
      },
      {
        "type": "feature",
        "text": "High-yield points, criteria, differential and clinical decks, 38 board questions, glossary terms and mnemonics for Chapter 14, and 4 new disorder library entries.",
        "href": "#/c/ch14/high-yield",
        "link": "Chapter 14 high yield"
      },
      {
        "type": "feature",
        "text": "New diagnostic helper: “Gender dysphoria: is it the diagnosis, and which criteria set?”",
        "href": "#/helpers/gender",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch14",
        "text": "Current to October 2026: ICD-10-CM added F64.A, “gender identity disorder, in remission,” on October 1, 2026; F64.0, F64.2, F64.8 and F64.9 are unchanged and the APA has issued no DSM-5-TR coding update for the chapter. ICD-11’s gender incongruence (HA60–HA6Z) sits outside the mental disorders chapter.",
        "href": "#/c/ch14/guide/s14-coding",
        "link": "Codes and how to record them"
      }
    ]
  },
  {
    "version": "38.0.0",
    "date": "2026-10-26",
    "title": "Practice pack for Chapter 13",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the sexual dysfunctions, three new complaints in the hub, and accuracy fixes from a full check against the manual.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch13",
        "text": "Chapter 13: 25 board vignettes, 14 “Write the diagnosis” cases from F52.21 and F52.4 with latency severity to F10.281 with alcohol-induced sexual dysfunction, F19.981 paroxetine-induced and F13.981, 10 counting drills and 28 exam traps.",
        "href": "#/c/ch13/practice",
        "link": "Chapter 13 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges for 8 Chapter 13 diagnoses: PDE5 inhibitors, behavioral methods and SSRIs for early ejaculation, sex therapy and directed masturbation, flibanserin, bremelanotide and testosterone for low desire, pelvic floor physical therapy and CBT for genito-pelvic pain, and managing antidepressant and antipsychotic sexual side effects, current to October 2026.",
        "href": "#/dx/substance-sexual",
        "link": "Medication-induced sexual dysfunction"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: sexual problems (low desire, erections or orgasm); pain or difficulty with penetration; sexual side effects of a medication or drug. Chapter 13 items added to loss of interest or pleasure and to mood change after a new medicine or drug.",
        "href": "#/complaints/sexual-problems",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "37.0.0",
    "date": "2026-10-26",
    "title": "Chapter 13: Sexual Dysfunctions",
    "summary": "Chapter 13 is ready: male hypoactive sexual desire disorder, female sexual interest/arousal disorder, erectile disorder, delayed and premature ejaculation, female orgasmic disorder, genito-pelvic pain/penetration disorder, substance/medication-induced sexual dysfunction and the residual categories.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch13",
        "text": "Chapter 13 study guide in 25 sections, from the shared frame (75%–100% of occasions, about 6 months, distress, four exclusions) and the subtype table to FSIAD’s 3 of 6, the both-parts rule for male HSDD, organic versus psychogenic erectile problems, premature ejaculation graded in seconds, the four dimensions of GPPPD, coding the induced disorder by use disorder, which drugs do what, and what is not a dysfunction.",
        "href": "#/c/ch13/guide",
        "link": "Open Chapter 13"
      },
      {
        "type": "feature",
        "text": "High-yield points, criteria, differential and clinical decks, 40 board questions, glossary terms and mnemonics for Chapter 13, and 10 new disorder library entries.",
        "href": "#/c/ch13/high-yield",
        "link": "Chapter 13 high yield"
      },
      {
        "type": "feature",
        "text": "Two new diagnostic helpers: “Sexual problem: a dysfunction, or something else?” and “Which sexual dysfunction?”",
        "href": "#/helpers/sexual",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch13",
        "text": "Current to October 2026: no ICD-10-CM changes for F52.x or the F10–F19 sexual dysfunction codes through FY2027, and no APA coding updates for the chapter. Treatment bridge (outside the DSM) includes the December 2025 FDA expansion of flibanserin to postmenopausal women under 65.",
        "href": "#/c/ch13/guide/s13-map",
        "link": "Chapter map and codes"
      }
    ]
  },
  {
    "version": "36.0.0",
    "date": "2026-10-26",
    "title": "Practice pack for Chapter 15",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the disruptive, impulse-control and conduct disorders, four new complaints in the hub, and accuracy fixes from a full check against the manual.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch15",
        "text": "Chapter 15: 25 board vignettes, 14 “Write the diagnosis” cases from F91.3 and F63.81 to F91.1 with limited prosocial emotions, F91.9 and the combined lines with ADHD and autism, 10 counting drills and 24 exam traps.",
        "href": "#/c/ch15/practice",
        "link": "Chapter 15 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges for the Chapter 15 diagnoses: parent management training and multisystemic therapy, treating comorbid ADHD, risperidone only for severe aggression, CBT and fluoxetine for IED, and naltrexone for kleptomania, current to October 2026.",
        "href": "#/dx/conduct-disorder",
        "link": "Conduct disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: aggression, lying, stealing or truancy in a child or teen; explosive anger in an adult; repeated fire setting; repeated stealing. Chapter 15 items added to irritability in a child and to rule-breaking in an adult, and links from Chapters 1, 4, 5, 11 and 18 now open the Chapter 15 library pages.",
        "href": "#/complaints/conduct-problems",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "35.0.0",
    "date": "2026-10-26",
    "title": "Chapter 15: Disruptive, Impulse-Control, and Conduct Disorders",
    "summary": "Chapter 15 is ready: oppositional defiant disorder, intermittent explosive disorder, conduct disorder, antisocial personality disorder as a cross-listing, pyromania, kleptomania and the residual categories.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch15",
        "text": "Chapter 15 study guide in 22 sections, from the ODD 4-of-8 rule, its age-based frequency guide and severity by settings to IED’s A1 and A2 routes, the 15 conduct disorder behaviors with onset subtypes and limited prosocial emotions, the motives that rule out pyromania and kleptomania, the DMDD exclusions and a page of age, duration and double-diagnosis rules.",
        "href": "#/c/ch15/guide",
        "link": "Open Chapter 15"
      },
      {
        "type": "feature",
        "text": "High-yield points, criteria, differential and clinical decks, 40 board questions, glossary terms and mnemonics for Chapter 15, and 7 new disorder library entries.",
        "href": "#/c/ch15/high-yield",
        "link": "Chapter 15 high yield"
      },
      {
        "type": "feature",
        "text": "Two new diagnostic helpers: “Which disruptive behavior disorder?” and “Fire setting or stealing: which disorder?”",
        "href": "#/helpers/disruptive",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch15",
        "text": "Current to October 2026: no ICD-10-CM changes for F91.x, F63.1, F63.2 or F63.81 through FY2027, and no APA coding updates for the chapter; F91.9 remains shared by conduct disorder, unspecified onset, and the unspecified category.",
        "href": "#/c/ch15/guide/s15-map",
        "link": "Chapter map and codes"
      }
    ]
  },
  {
    "version": "34.0.0",
    "date": "2026-10-26",
    "title": "Practice pack for Chapter 12",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the sleep-wake disorders, three new complaints in the hub, and accuracy fixes from a full check against the manual.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch12",
        "text": "Chapter 12: 25 board vignettes (9 in two parts), 15 “Write the diagnosis” cases from F51.01 with comorbidity codes to G71.11 + G47.429, F11.20 + G47.37 and the substance-induced codes, 10 counting drills and 26 exam traps.",
        "href": "#/c/ch12/practice",
        "link": "Chapter 12 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges for 17 Chapter 12 diagnoses, from CBT-I and orexin antagonists to oxybates, oveporexton, tirzepatide for sleep apnea, light and melatonin timing, imagery rehearsal and the 2024 restless legs guideline, current to October 2026.",
        "href": "#/dx/insomnia",
        "link": "Insomnia disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: snoring or stopping breathing in sleep; strange behavior, screaming or bad dreams at night; restless legs at night. Chapter 12 items added to sleeping too much or too little and to fatigue, and links from Chapters 4, 10 and 11 now open the Chapter 12 library pages.",
        "href": "#/complaints/night-behaviors",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "33.0.0",
    "date": "2026-10-26",
    "title": "Chapter 12: Sleep-Wake Disorders",
    "summary": "Chapter 12 is ready: insomnia and hypersomnolence, narcolepsy types 1 and 2, the breathing-related sleep disorders, the five circadian types, the parasomnias, restless legs syndrome and substance/medication-induced sleep disorder.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch12",
        "text": "Chapter 12 study guide in 31 sections, from sleep stages, PSG and the MSLT to the insomnia comorbidity specifiers, cataplexy and CSF hypocretin, AHI severity, Cheyne-Stokes and opioid-related central apnea, the circadian types, NREM versus REM parasomnias, RLS versus akathisia and the substance code table.",
        "href": "#/c/ch12/guide",
        "link": "Open Chapter 12"
      },
      {
        "type": "feature",
        "text": "High-yield points, criteria, differential and clinical decks, 44 board questions, glossary terms and mnemonics for Chapter 12, and 23 new disorder library entries.",
        "href": "#/c/ch12/high-yield",
        "link": "Chapter 12 high yield"
      },
      {
        "type": "feature",
        "text": "Two new diagnostic helpers: “Which sleep-wake disorder?” and “Which nighttime behavior?”",
        "href": "#/helpers/sleep",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch12",
        "text": "Current to October 2026: no ICD-10-CM changes for the chapter through FY2027; tirzepatide approved for obstructive sleep apnea with obesity (2024); the AASM restless legs guideline (2024); oveporexton, the first orexin agonist, approved for narcolepsy type 1 (August 2026).",
        "href": "#/c/ch12/guide/s12-treatment",
        "link": "Treatment in 2026"
      }
    ]
  },
  {
    "version": "32.0.0",
    "date": "2026-10-28",
    "title": "Practice pack for Chapter 1",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the neurodevelopmental disorders, five new complaints in the hub, and accuracy fixes from a full check against the manual.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch01",
        "text": "Chapter 1: 25 board vignettes (6 in two parts), 15 “Write the diagnosis” cases with F70–F73, F80.x, F81.x, F84.0 + F06.1, F90.x and F95.x codes, 10 counting drills and 26 exam traps.",
        "href": "#/c/ch01/practice",
        "link": "Chapter 1 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges for 13 Chapter 1 diagnoses, from ADHD stimulants and nonstimulants (with the 2023 and 2025 FDA label changes) to irritability in autism, CBIT and Tourette’s medications, current to October 2026.",
        "href": "#/dx/adhd",
        "link": "ADHD"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: inattention; tics and repetitive movements; late talking; social differences and narrow interests; learning problems at school. Chapter 1 items added to irritability, school refusal, rule-breaking, odd behavior and neglect, and links from other chapters now open the Chapter 1 library pages.",
        "href": "#/complaints/inattention",
        "link": "Open the complaint"
      },
      {
        "type": "correction",
        "ch": "ch01",
        "text": "Chapter 1 accuracy pass: stuttering after a stroke or head injury is recorded with that condition, not as F98.5; page references, wording and a few overstatements corrected throughout.",
        "href": "#/c/ch01/guide/s1-stuttering",
        "link": "Stuttering"
      }
    ]
  },
  {
    "version": "31.0.0",
    "date": "2026-10-28",
    "title": "Chapter 1: Neurodevelopmental Disorders",
    "summary": "The first chapter of Section II is ready: intellectual developmental disorders, communication disorders, autism spectrum disorder, ADHD, specific learning disorder, and the motor and tic disorders.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch01",
        "text": "Chapter 1 study guide in 27 sections, from IDD severity by adaptive functioning and the IQ band to the ASD two-domain severity levels, the ADHD thresholds and presentations, SLD domains and the tic hierarchy, plus a chapter-wide page of age, duration and double-diagnosis rules.",
        "href": "#/c/ch01/guide",
        "link": "Open Chapter 1"
      },
      {
        "type": "feature",
        "text": "High-yield points, criteria, differential and clinical decks, 44 board questions, glossary terms and mnemonics for Chapter 1, and 22 new disorder library entries.",
        "href": "#/c/ch01/high-yield",
        "link": "Chapter 1 high yield"
      },
      {
        "type": "feature",
        "text": "Two new diagnostic helpers: “Which neurodevelopmental disorder?” and “Tic, stereotypy or something else?”",
        "href": "#/helpers/neurodevelopmental",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "ch": "ch01",
        "text": "Current to October 2026: no ICD-10-CM changes for the chapter through FY2027; the CDC’s 2025 autism prevalence report (about 1 in 31 eight-year-olds); FDA stimulant labeling updates; ecopipam under review for Tourette syndrome.",
        "href": "#/c/ch01/guide/s1-asd-course",
        "link": "Autism prevalence"
      }
    ]
  },
  {
    "version": "30.0.0",
    "date": "2026-10-27",
    "title": "Practice pack for Chapter 17",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the neurocognitive disorders, plus a new complaint in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch17",
        "text": "Chapter 17: 25 board vignettes (6 in two parts), 14 “Write the diagnosis” cases with the current F01/F02/F03, F06.7x and substance codes, 10 counting drills and 22 exam traps.",
        "href": "#/c/ch17/practice",
        "link": "Chapter 17 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges for 13 Chapter 17 diagnoses, from delirium work-up and antipsychotic caution to cholinesterase inhibitors, memantine, anti-amyloid antibodies, brexpiprazole and pimavanserin, current to October 2026.",
        "href": "#/dx/ncd-alzheimers",
        "link": "Alzheimer’s disease"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: sudden confusion or acute change in mental state; Chapter 17 items added to memory complaints in older adults and memory gaps, and links from other chapters now open the Chapter 17 library pages.",
        "href": "#/complaints/confusion",
        "link": "Open the complaint"
      }
    ]
  },
  {
    "version": "29.0.0",
    "date": "2026-10-27",
    "title": "Chapter 17: Neurocognitive Disorders",
    "summary": "A 28-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and 19 library entries for delirium, major and mild NCD and every etiological subtype, with the post-2022 F01/F02/F03 and F06.7x codes.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch17",
        "text": "Study guide (pp. 667–732): the six cognitive domains; delirium criteria, specifiers, substance and medication codes, features, course and differential; major versus mild NCD, testing thresholds, behavioral symptoms, epidemiology and suicide risk; Alzheimer’s, frontotemporal, Lewy body, Parkinson’s, Huntington’s and prion disease; vascular, TBI (with the severity table), substance/medication-induced, HIV and other medical causes; multiple and unknown etiologies; a comparison table and a work-up and treatment orientation.",
        "href": "#/c/ch17/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch17",
        "text": "High yield (19 topics), 40 criteria cards, 38 differential cards, 40 clinical cards, 44 board-style questions and 87 glossary terms.",
        "href": "#/c/ch17",
        "link": "Chapter 17"
      },
      {
        "type": "update",
        "text": "Codes follow the APA’s September 2022 rebuild (severity in the 4th character, disturbance type in the 5th–6th, possible etiologies in F03, mild NCD as F06.70/F06.71 or G31.84, other specified and unspecified delirium as F05, S06.2XAS, K76.82), G20.C for Parkinson’s disease (2023), the 2024 removal of the mixed-etiology item from the Alzheimer’s criteria, and G35.D for multiple sclerosis (2025); no changes in FY2027. Evidence boxes cover blood biomarkers, anti-amyloid antibodies, brexpiprazole for agitation and the 2024 Lancet Commission.",
        "href": "#/c/ch17/guide/s17-coding",
        "link": "Codes"
      },
      {
        "type": "feature",
        "text": "New helpers: “Is it delirium?” and “Which neurocognitive disorder?”, and 10 mnemonics, from A-B-C-D-E and I-B-D to DASH-P and F-V-P + R-N.",
        "href": "#/helpers/neurocognitive",
        "link": "Open the helper"
      }
    ]
  },
  {
    "version": "28.0.0",
    "date": "2026-10-26",
    "title": "Practice pack for Chapter 11",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the elimination disorders, plus two new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch11",
        "text": "Chapter 11: 25 board vignettes (7 in two parts), 10 “Write the diagnosis” cases with the residual-category codes (N39.498, R32, R15.9), 10 counting drills and 18 exam traps.",
        "href": "#/c/ch11/practice",
        "link": "Chapter 11 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” for all 4 Chapter 11 diagnoses, and treatment bridges for enuresis (alarm, oral desmopressin with fluid limits, imipramine as third line) and encopresis (disimpaction and maintenance polyethylene glycol per the 2026 ESPGHAN/NASPGHAN guideline), current to October 2026.",
        "href": "#/dx/enuresis",
        "link": "Enuresis"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: bedwetting or daytime wetting, and soiling or fecal accidents; Chapter 11 items added to the neglected child and irritable child.",
        "href": "#/complaints",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "27.0.0",
    "date": "2026-10-26",
    "title": "Chapter 11: Elimination Disorders",
    "summary": "A 15-section study guide, high yield, four flashcard decks, glossary, mnemonics, a diagnostic helper and 4 library entries for enuresis, encopresis and the residual categories, with codes checked through October 2026.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch11",
        "text": "Study guide (pp. 399–406): enuresis criteria and the two ways to meet Criterion B, the nocturnal, diurnal and combined subtypes, primary and secondary course, the sleep and arousal model, genetics, culture and sex differences, medical and medication look-alikes; encopresis criteria and the constipation exception, the withholding cycle, both subtypes, diagnostic markers, the residual categories, an orientation to assessment and treatment, and a step-by-step approach.",
        "href": "#/c/ch11/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch11",
        "text": "High yield (10 topics), 24 criteria cards, 24 differential cards, 24 clinical cards, 38 board-style questions and 38 glossary terms.",
        "href": "#/c/ch11",
        "link": "Chapter 11"
      },
      {
        "type": "update",
        "text": "Codes checked against the ICD-10-CM updates of October 2024, 2025 and 2026: F98.0, F98.1, N39.498, R15.9 and R32 are unchanged. Evidence boxes summarize the 2025 Cochrane review of desmopressin and the 2026 ESPGHAN/NASPGHAN constipation guideline.",
        "href": "#/c/ch11/guide/s11-coding",
        "link": "Codes"
      },
      {
        "type": "feature",
        "text": "New helper: “Which elimination disorder?” and mnemonics Pee 5 Poo 4, 2-W 1-M 3-M, WET-5 and Hard and leaky vs soft and placed.",
        "href": "#/helpers/elimination",
        "link": "Open the helper"
      }
    ]
  },
  {
    "version": "26.0.0",
    "date": "2026-10-25",
    "title": "Case presentation: timeline slide, one-page handout and script",
    "summary": "The case builder now sends a hospitalization timeline to PsychInterview, prints a one-page handout for consultants, and writes a timed slide-by-slide script with likely questions.",
    "items": [
      {
        "type": "feature",
        "text": "One-page consultant handout: identifying data, admissions timeline and summary, substance history with codes and scale scores, working diagnosis, formulation, risk, prognosis, management, take-home points and key references, auto-sized to fit one Letter page.",
        "href": "#/assess/case/handout",
        "link": "Open the handout"
      },
      {
        "type": "feature",
        "text": "Slide-by-slide script in the case protocol order, timed to your slot (e.g., 45 minutes), with what to say, transitions, tips and the likely question on each slide, plus a question-and-answer rehearsal section.",
        "href": "#/assess/case/script",
        "link": "Open the script"
      },
      {
        "type": "feature",
        "text": "Send to PsychInterview now includes the admissions chart (drawn there as a Hospitalization timeline slide), the presenter and the supervising consultant and resident.",
        "href": "#/assess/case",
        "link": "Case builder"
      }
    ]
  },
  {
    "version": "25.0.0",
    "date": "2026-10-25",
    "title": "Case tools: assess a patient and build a case presentation",
    "summary": "A new Case tools section in the library: substance use and schizophrenia assessments, five rating scales, and a case presentation builder that sends its work to PsychInterview for slides.",
    "items": [
      {
        "type": "feature",
        "text": "Substance use assessment: the 11 criteria with interview questions for each substance, severity, remission, the prescribed-medication rule, withdrawal checklists with their thresholds, perceptual disturbances and delirium, and the combined ICD-10-CM code.",
        "href": "#/assess/substance",
        "link": "Open it"
      },
      {
        "type": "feature",
        "text": "Rating scales with live scoring: AUDIT (with AUDIT-C), CIWA-Ar, Fagerström (with the Heaviness of Smoking Index), COWS, and the DSM-5-TR psychosis severity dimensions.",
        "href": "#/assess",
        "link": "Case tools"
      },
      {
        "type": "feature",
        "text": "Schizophrenia assessment: Criteria A–F, course specifiers, current severity, substance-induced versus independent psychosis, adherence (how it was established and why he stops) and violence and suicide risk.",
        "href": "#/assess/psychosis",
        "link": "Open it"
      },
      {
        "type": "feature",
        "text": "Case presentation builder following the residency case protocol: one-liner, hospitalization history with a timeline and summary figures, working diagnosis with codes, differentials, the 4 × 4 biopsychosocial grid, risk, prognosis, goals, plans, discussion points, anticipated questions and references. Print it, or send it to your case in PsychInterview, which merges it without overwriting and builds the slides.",
        "href": "#/assess/case",
        "link": "Open the builder"
      }
    ]
  },
  {
    "version": "24.0.0",
    "date": "2026-10-25",
    "title": "Practice pack for Chapter 10",
    "summary": "Board vignettes, write-the-diagnosis drills with the October 2024 codes, counting drills, exam traps, interview questions and treatment bridges for the feeding and eating disorders, plus four new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch10",
        "text": "Chapter 10: 25 board vignettes (2 in two parts), 14 “Write the diagnosis” cases using the codes in force since October 2024 (anorexia F50.01x/F50.02x, bulimia F50.2x, binge-eating disorder F50.81x, adult pica F50.83), 10 counting drills and 22 exam traps.",
        "href": "#/c/ch10/practice",
        "link": "Chapter 10 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges for 7 Chapter 10 disorders, current to October 2026: family-based treatment and CBT-ED with careful refeeding for anorexia, fluoxetine 60 mg for bulimia (bupropion contraindicated), lisdexamfetamine for moderate to severe binge-eating disorder, CBT-AR for ARFID, diaphragmatic breathing for rumination.",
        "href": "#/dx/anorexia",
        "link": "Anorexia nervosa"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: weight loss or not eating, binge eating or purging, eating nonfood things or regurgitating, and a child who eats very few foods; Chapter 10 items added to appearance, neglected child and avoidance.",
        "href": "#/complaints",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "23.0.0",
    "date": "2026-10-25",
    "title": "Chapter 10: Feeding and Eating Disorders",
    "summary": "A 21-section study guide, high yield, four flashcard decks, glossary, mnemonics, a diagnostic helper and 8 library entries, with the ICD-10-CM eating disorder codes that took effect on October 1, 2024.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch10",
        "text": "Study guide (pp. 371–398): pica, rumination disorder, ARFID and its three presentations, anorexia nervosa (types, BMI rules and severity, medical findings, suicide), what counts as a binge, bulimia nervosa, binge-eating disorder, the other specified examples, comparison tables and a step-by-step approach.",
        "href": "#/c/ch10/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch10",
        "text": "High yield (9 topics), 28 criteria cards, 28 differential cards, 29 clinical cards, 38 board-style questions and 48 glossary terms.",
        "href": "#/c/ch10",
        "link": "Chapter 10"
      },
      {
        "type": "update",
        "text": "Post-publication code update: from October 1, 2024, anorexia nervosa (F50.010–F50.029), bulimia nervosa (F50.20–F50.25) and binge-eating disorder (F50.810–F50.819) are coded with severity and remission; pica in adults is F50.83 and rumination disorder in adults F50.84. Shown in labeled boxes, on the codes page and in the library.",
        "href": "#/c/ch10/guide/s10-coding",
        "link": "The coding table"
      },
      {
        "type": "feature",
        "text": "New helper: “Which feeding or eating disorder?” and mnemonics W-F-I, 17 · 16 · 15, BIG + LOST, RUN-AD, SAL, ABB-PN and the SCOFF screen.",
        "href": "#/helpers/eating",
        "link": "Open the helper"
      }
    ]
  },
  {
    "version": "22.0.0",
    "date": "2026-10-25",
    "title": "Practice pack for Chapter 16",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the substance-related disorders and gambling, plus four new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch16",
        "text": "Chapter 16: 25 board vignettes, 14 “Write the diagnosis” cases (combined F1x codes, perceptual disturbances, remission and maintenance, Z72.0, caffeine, HPPD, gambling), 10 counting drills and 22 exam traps.",
        "href": "#/c/ch16/practice",
        "link": "Chapter 16 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges for 12 Chapter 16 disorders, current to October 2026 (medications for alcohol and opioid use disorder, withdrawal management, naloxone, contingency management for stimulants; no FDA-approved drug for stimulant, cannabis or gambling disorders; cytisinicline not yet approved).",
        "href": "#/dx/opioid-use",
        "link": "Opioid use disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: new entries for substance use getting out of hand, intoxication or overdose, withdrawal and gambling, and Chapter 16 items in psychosis, panic, memory gaps and mood after a drug.",
        "href": "#/complaints",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "21.0.0",
    "date": "2026-10-25",
    "title": "Chapter 16: Substance-Related and Addictive Disorders",
    "summary": "The largest chapter: a 23-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and 30 library entries covering every substance class and gambling disorder.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch16",
        "text": "Study guide (pp. 543–665): the 11 use disorder criteria, remission and maintenance, induced disorders and the 1-month rule, the F1x coding logic, then alcohol, caffeine, cannabis, phencyclidine and other hallucinogens with HPPD, inhalants, opioids, sedatives, stimulants, tobacco, other substances and gambling disorder, with class comparison tables.",
        "href": "#/c/ch16/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch16",
        "text": "High yield (9 topics), 34 criteria cards, 32 differential cards, 36 clinical cards, 42 board-style questions and 55 glossary terms.",
        "href": "#/c/ch16",
        "link": "Chapter 16"
      },
      {
        "type": "feature",
        "text": "Two new helpers: “Which substance diagnosis?” (use disorder severity, intoxication and withdrawal syndromes, gambling, with codes) and “Induced or independent?”",
        "href": "#/helpers/substance",
        "link": "Open the helper"
      },
      {
        "type": "feature",
        "text": "Mnemonics: CSRP (use disorder criteria), HANGOVERS (alcohol withdrawal), YAWNS DRIP (opioid withdrawal), RAD T (cannabis), RAGE NASH (PCP), FAVIP (stimulant withdrawal) and GAMBLER IS.",
        "href": "#/c/ch16/cards/mnemonics",
        "link": "Chapter 16 mnemonics"
      }
    ]
  },
  {
    "version": "20.0.0",
    "date": "2026-10-22",
    "title": "Practice pack for Chapter 18",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the personality disorders, plus new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch18",
        "text": "Chapter 18: 25 board vignettes (1 in two parts), 13 “Write the diagnosis” cases (every code including F21, F60.81 and F07.0 with its subtypes, “premorbid”, mixed features), 10 counting drills and 20 exam traps.",
        "href": "#/c/ch18/practice",
        "link": "Chapter 18 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges on every Chapter 18 disorder page, current to October 2026 (the APA borderline guideline of December 2024: structured psychotherapy first, medication only time-limited and targeted; no FDA-approved drug for any personality disorder).",
        "href": "#/dx/borderline-pd",
        "link": "Borderline personality disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: emotional storms and self-harm; long-standing difficulties with people; lying, rule-breaking or violence in an adult; a personality change in midlife or later. Borderline and avoidant entries in older complaints now link to their library pages.",
        "href": "#/complaints/unstable",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "19.0.0",
    "date": "2026-10-22",
    "title": "Chapter 18: Personality Disorders",
    "summary": "The full personality disorders chapter: a 20-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and thirteen library entries.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch18",
        "text": "Study guide (pp. 733–778): general criteria and age rules, the three clusters, all ten personality disorders with thresholds and codes, antisocial personality disorder and conduct disorder, borderline course and suicide data, Cluster B and Cluster C comparison tables, personality change due to another medical condition, the residual categories, and an overview of the Section III alternative model.",
        "href": "#/c/ch18/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch18",
        "text": "High yield (8 topics), 32 criteria cards, 34 differential cards, 36 clinical cards, 40 board-style questions and 47 glossary terms.",
        "href": "#/c/ch18",
        "link": "Chapter 18"
      },
      {
        "type": "feature",
        "text": "Two new helpers: “Which personality disorder?” and “Personality look-alikes.”",
        "href": "#/helpers/pdpair",
        "link": "Open the helper"
      },
      {
        "type": "feature",
        "text": "Mnemonics for every disorder: SUSPECT, DISTANT, ME PECULIAR, CORRUPT, IMPULSIVE, PRAISE ME, SPECIAL ME, CRINGES, RELIANCE, PERFECTS, plus Weird, Wild, Worried and LAD APe.",
        "href": "#/c/ch18/cards/mnemonics",
        "link": "Chapter 18 mnemonics"
      }
    ]
  },
  {
    "version": "18.0.0",
    "date": "2026-10-22",
    "title": "Practice pack for Chapter 9",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the somatic symptom and related disorders, plus new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch09",
        "text": "Chapter 9: 25 board vignettes (1 in two parts), 12 “Write the diagnosis” cases (SSD severity and specifiers, IAD types, every F44 code with the acute or persistent and stressor specifiers, F54 severity, F68.10 and F68.A, brief illness anxiety), 10 counting drills and 19 exam traps.",
        "href": "#/c/ch09/practice",
        "link": "Chapter 9 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges on every Chapter 9 disorder page, current to October 2026 (CBT and scheduled visits for somatic symptom and illness anxiety disorders; positive explanation, physiotherapy and CBT for functional neurological disorder, with the CODES and Physio4FMD results; safety first in factitious disorder).",
        "href": "#/dx/fnd",
        "link": "Functional neurological symptom disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: physical symptoms that won’t go away; worried about having a serious illness; weakness, seizures or numbness with normal tests; suspected feigned or induced illness; and somatic entries added to fatigue and sudden attacks of fear.",
        "href": "#/complaints/neuro-symptoms",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "17.0.0",
    "date": "2026-10-22",
    "title": "Chapter 9: Somatic Symptom and Related Disorders",
    "summary": "The full somatic chapter: a 14-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and seven library entries.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch09",
        "text": "Study guide (pp. 349–370): from somatoform to positive criteria, somatic symptom disorder and its severity rule, illness anxiety disorder (care-seeking or care-avoidant), functional neurological symptom disorder with positive signs (Hoover’s sign, entrainment, functional seizures) and F44.4–F44.7 codes, F54 with severity, factitious disorder imposed on self (F68.10) or another (F68.A) versus malingering, and pseudocyesis.",
        "href": "#/c/ch09/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch09",
        "text": "High yield (7 topics), 28 criteria cards, 30 differential cards, 33 clinical cards, 40 board-style questions and 37 glossary terms.",
        "href": "#/c/ch09",
        "link": "Chapter 9"
      },
      {
        "type": "feature",
        "text": "Two new helpers: “Which somatic symptom disorder?” and “Feigned or genuine?”",
        "href": "#/helpers/deception",
        "link": "Open the helper"
      },
      {
        "type": "feature",
        "text": "Mnemonics: TAT (somatic symptom disorder Criterion B), HEALTH (illness anxiety disorder), HEFTS (positive functional signs), Move, Shake, Sense, Mix (F44 codes), EFSI (factitious methods) and MMSE (F54 severity).",
        "href": "#/c/ch09/cards/mnemonics",
        "link": "Chapter 9 mnemonics"
      }
    ]
  },
  {
    "version": "16.0.0",
    "date": "2026-10-22",
    "title": "Practice pack for Chapter 8",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the dissociative disorders, plus new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch08",
        "text": "Chapter 8: 25 board vignettes (1 in two parts), 10 “Write the diagnosis” cases (DID, the amnesia and fugue codes, DPDR’s F48.1, all four other specified examples, PTSD with dissociative amnesia), 8 counting drills and 16 exam traps.",
        "href": "#/c/ch08/practice",
        "link": "Chapter 8 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges on every Chapter 8 disorder page, current to October 2026 (phase-oriented therapy for DID; no approved medication for dissociation; CBT for depersonalization).",
        "href": "#/dx/did",
        "link": "Dissociative identity disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: gaps in memory or lost time; feeling unreal or detached; and dissociative entries added to hearing voices and symptoms after trauma.",
        "href": "#/complaints/memory-gaps",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "15.0.0",
    "date": "2026-10-22",
    "title": "Chapter 8: Dissociative Disorders",
    "summary": "The full dissociative chapter: a 13-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and five library entries.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch08",
        "text": "Study guide (pp. 329–348): positive and negative dissociation, DID (possession form, covert switching, suicide risk, DID vs bipolar disorder, schizophrenia and feigning), dissociative amnesia and its five forms with fugue, depersonalization/derealization disorder, and the four other specified examples.",
        "href": "#/c/ch08/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch08",
        "text": "High yield (6 topics), 24 criteria cards, 30 differential cards, 32 clinical cards, 40 board-style questions and 37 glossary terms.",
        "href": "#/c/ch08",
        "link": "Chapter 8"
      },
      {
        "type": "feature",
        "text": "Two new helpers: “Which dissociative disorder?” and “A gap in memory: dissociative or something else?”",
        "href": "#/helpers/memoryloss",
        "link": "Open the helper"
      },
      {
        "type": "feature",
        "text": "Mnemonics: SPLITS (DID), Let Some Stuff Go, Continuously (forms of amnesia), DREAM (depersonalization/derealization) and M-CAT (other specified examples).",
        "href": "#/c/ch08/cards/mnemonics",
        "link": "Chapter 8 mnemonics"
      }
    ]
  },
  {
    "version": "14.0.0",
    "date": "2026-10-22",
    "title": "Practice pack for Chapter 7",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the trauma- and stressor-related disorders, plus new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch07",
        "text": "Chapter 7: 25 board vignettes (3 in two parts), 12 “Write the diagnosis” cases (PTSD specifiers, the preschool criteria, acute stress disorder, adjustment disorder subtypes and duration, prolonged grief disorder with its current code), 10 counting drills and 18 exam traps.",
        "href": "#/c/ch07/practice",
        "link": "Chapter 7 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges on every Chapter 7 disorder page, linking to the Stahl Study Companion, current to October 2026 (trauma-focused therapy first; sertraline and paroxetine; no new PTSD drug after the FDA declined MDMA-assisted therapy and brexpiprazole plus sertraline).",
        "href": "#/dx/ptsd",
        "link": "PTSD"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: symptoms after a traumatic event; struggling after a life change; a young child after neglect or institutional care; and Chapter 7 additions to grief after a death.",
        "href": "#/complaints/after-trauma",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "13.0.0",
    "date": "2026-10-22",
    "title": "Chapter 7: Trauma- and Stressor-Related Disorders",
    "summary": "The full trauma chapter: a 21-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and eight library entries, plus the 2022 code changes for prolonged grief disorder.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch07",
        "text": "Study guide (pp. 295–328): Criterion A, RAD and DSED, PTSD in adults and in children 6 and younger, acute stress disorder, the six adjustment disorders, prolonged grief disorder and the other specified examples, with a time-rules ladder.",
        "href": "#/c/ch07/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch07",
        "text": "High yield (11 topics), 34 criteria cards, 36 differential cards, 38 clinical cards, 44 board-style questions and 40 glossary terms.",
        "href": "#/c/ch07",
        "link": "Chapter 7"
      },
      {
        "type": "feature",
        "text": "Two new helpers: “Which trauma- or stressor-related disorder?” and “RAD, DSED or something else?”",
        "href": "#/helpers/trauma",
        "link": "Open the helper"
      },
      {
        "type": "update",
        "text": "Prolonged grief disorder is now shown with its current code, F43.81 (other specified trauma- and stressor-related disorder: F43.89), effective October 2022; Chapter 4 references were updated too.",
        "href": "#/dx/pgd",
        "link": "Prolonged grief disorder"
      }
    ]
  },
  {
    "version": "12.0.0",
    "date": "2026-10-22",
    "title": "Practice pack for Chapter 6",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the obsessive-compulsive and related disorders, plus four new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch06",
        "text": "Chapter 6: 25 board vignettes (3 in two parts), 12 “Write the diagnosis” cases (insight and tic-related specifiers, muscle dysmorphia, hoarding specifiers, the .x88 substance codes, F06.8 after a stroke, OCD with OCPD), 10 counting drills and 18 exam traps.",
        "href": "#/c/ch06/practice",
        "link": "Chapter 6 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges on every Chapter 6 disorder page, linking to the Stahl Study Companion, current to October 2026 (ERP and high-dose SSRIs, augmentation, deep TMS and DBS, habit reversal for hair pulling and skin picking).",
        "href": "#/dx/ocd",
        "link": "Obsessive-compulsive disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: unwanted thoughts or rituals; preoccupied with appearance; can’t throw things away; picking skin, pulling hair or biting nails.",
        "href": "#/complaints/intrusive",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "11.0.0",
    "date": "2026-10-22",
    "title": "Chapter 6: Obsessive-Compulsive and Related Disorders",
    "summary": "The full OCD chapter: a 23-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and nine library entries.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch06",
        "text": "Study guide (pp. 263–294): obsessions and compulsions, insight and tic-related specifiers, symptom dimensions, OCD vs OCPD, body dysmorphic disorder and muscle dysmorphia, hoarding disorder, trichotillomania and excoriation disorder, substance-induced and medical causes (Sydenham’s chorea, PANDAS and PANS), and the seven other specified examples.",
        "href": "#/c/ch06/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch06",
        "text": "High yield (10 topics), 36 criteria cards, 38 differential cards, 47 clinical cards, 44 board-style questions and 58 glossary terms.",
        "href": "#/c/ch06",
        "link": "Chapter 6"
      },
      {
        "type": "feature",
        "text": "Two new helpers: “Which obsessive-compulsive or related disorder?” and “Why is this person picking, pulling, checking or saving?”",
        "href": "#/helpers/repetitive",
        "link": "Open the helper"
      },
      {
        "type": "feature",
        "text": "Mnemonics: CHeST (OCD dimensions), CAMERA (BDD behaviors), SAVED (hoarding), LASER (hair pulling and skin picking) and BBB-OOKS (other specified examples).",
        "href": "#/c/ch06/cards/mnemonics",
        "link": "Chapter 6 mnemonics"
      }
    ]
  },
  {
    "version": "10.0.0",
    "date": "2026-10-22",
    "title": "Practice pack for Chapter 5",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the anxiety disorders, plus four new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch05",
        "text": "Chapter 5: 25 board vignettes (2 in two parts), 12 “Write the diagnosis” cases (every phobia code, performance only, panic disorder plus agoraphobia, the substance-induced code table, medical causes), 10 counting drills and 17 exam traps.",
        "href": "#/c/ch05/practice",
        "link": "Chapter 5 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges on every anxiety disorder page, linking to the Stahl Study Companion, current to October 2026 (including the benzodiazepine boxed warning and the pediatric GAD approvals).",
        "href": "#/dx/gad",
        "link": "Generalized anxiety disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: anxiety or worry; sudden attacks of fear, palpitations or chest pain; avoiding places; and a child who won’t go to school or won’t speak there.",
        "href": "#/complaints/anxious",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "9.0.0",
    "date": "2026-10-22",
    "title": "Chapter 5: Anxiety Disorders",
    "summary": "The full anxiety chapter: a 28-section study guide, high yield, four flashcard decks, glossary, mnemonics, two diagnostic helpers and twelve library entries.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch05",
        "text": "Study guide (pp. 215–261): fear vs anxiety, separation anxiety and selective mutism, specific phobia with every stimulus code, social anxiety and performance only, the panic attack specifier, panic disorder, agoraphobia, GAD, induced and medical causes, and a master comparison of what each disorder fears.",
        "href": "#/c/ch05/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch05",
        "text": "High yield (13 topics), 44 criteria cards, 38 differential cards, 47 clinical cards, 44 board-style questions and 55 glossary terms.",
        "href": "#/c/ch05",
        "link": "Chapter 5"
      },
      {
        "type": "feature",
        "text": "Two new helpers: “Which anxiety disorder?” and “Panic attack or panic disorder?”",
        "href": "#/helpers/anxiety",
        "link": "Open the helper"
      },
      {
        "type": "feature",
        "text": "Mnemonics: SEPARATE, STUDENTS FEAR the 3 C’s, COAST (agoraphobia), C-FIRST (GAD), Big Animals Naturally Scare Others (phobia codes) and the chapter’s time rules.",
        "href": "#/c/ch05/cards/mnemonics",
        "link": "Chapter 5 mnemonics"
      }
    ]
  },
  {
    "version": "8.0.0",
    "date": "2026-10-21",
    "title": "Practice packs for Chapters 2 and 3",
    "summary": "Board vignettes, write-the-diagnosis and counting drills, exam traps, interview questions and treatment bridges for the psychotic and bipolar chapters, plus five new complaints in the hub.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch02",
        "text": "Chapter 2: 25 board vignettes (7 in two parts), 10 “Write the diagnosis” cases (codes, course specifiers, catatonia, substance and medical causes), 10 counting drills and 16 exam traps.",
        "href": "#/c/ch02/practice",
        "link": "Chapter 2 drills"
      },
      {
        "type": "chapter",
        "ch": "ch03",
        "text": "Chapter 3: 25 board vignettes, 11 “Write the diagnosis” cases (the full bipolar I code table, bipolar II, cyclothymia, induced and medical causes), 10 counting drills and 16 exam traps.",
        "href": "#/c/ch03/practice",
        "link": "Chapter 3 drills"
      },
      {
        "type": "feature",
        "text": "“How to ask it” and treatment bridges on every Chapter 2 and 3 disorder page, linking to the Stahl Study Companion, current to October 2026 (including the end of the clozapine REMS and newer approvals).",
        "href": "#/dx/bipolar-i",
        "link": "Bipolar I disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: new entries for mood swings, odd beliefs or eccentric behavior, not moving or speaking, and new psychosis in an older adult; the psychosis and elevated-mood entries now cover Chapters 2 and 3 fully.",
        "href": "#/complaints",
        "link": "Open the hub"
      }
    ]
  },
  {
    "version": "7.0.0",
    "date": "2026-10-21",
    "title": "Mnemonics PDFs",
    "summary": "Print or share the mnemonics in three layouts, and add them to any chapter’s high-yield PDF.",
    "items": [
      {
        "type": "feature",
        "text": "Mnemonics PDF: a study sheet with every detail and DSM check, a fill-in worksheet with an answer key at the end, or a one-page pocket card. All chapters or one, A4 or Letter.",
        "href": "#/mnemonics/pdf",
        "link": "Create a mnemonics PDF"
      },
      {
        "type": "feature",
        "text": "Chapter high-yield PDFs can now end with the chapter’s mnemonics (on by default; in the worksheet version, each word becomes a blank).",
        "href": "#/c/ch04/handout",
        "link": "Chapter 4 PDF"
      }
    ]
  },
  {
    "version": "6.0.0",
    "date": "2026-10-21",
    "title": "Mnemonics, with a spell-it-out drill",
    "summary": "A Mnemonics page in the Library and a Mnemonics deck in each chapter, on the same review schedule as the flashcards.",
    "items": [
      {
        "type": "feature",
        "text": "Mnemonics page: every mnemonic letter by letter, with a “DSM check” that says where it differs from the criteria. Filter by chapter or search.",
        "href": "#/mnemonics",
        "link": "Open Mnemonics"
      },
      {
        "type": "feature",
        "text": "Spell-it-out drill: see the letters, say each word, tap to check, then rate yourself. Mnemonics come back in Daily review and Today’s 10 minutes.",
        "href": "#/mnemonics/drill",
        "link": "Start the drill"
      },
      {
        "type": "chapter",
        "ch": "ch02",
        "text": "Chapter 2: HD-SB Network (Criterion A), the 5 A’s of negative symptoms, and 1 day, 1 month, 6 months.",
        "href": "#/c/ch02/cards/mnemonics",
        "link": "Chapter 2 mnemonics"
      },
      {
        "type": "chapter",
        "ch": "ch03",
        "text": "Chapter 3: DIGFAST, Hypo 4 Mania 7, and PHI makes it mania.",
        "href": "#/c/ch03/cards/mnemonics",
        "link": "Chapter 3 mnemonics"
      },
      {
        "type": "chapter",
        "ch": "ch04",
        "text": "Chapter 4: SIGECAPS, HE’S 2 SAD, R + HEAL (atypical features), DIP (what doesn’t count toward mixed features) and the DMDD numbers.",
        "href": "#/c/ch04/cards/mnemonics",
        "link": "Chapter 4 mnemonics"
      }
    ]
  },
  {
    "version": "5.0.0",
    "date": "2026-10-21",
    "title": "Practice pack for Chapter 4, and a new “Start from the complaint” hub",
    "summary": "Board vignettes, write-the-diagnosis and criteria-counting drills, exam traps, interview questions and treatment bridges, piloted on Chapter 4.",
    "items": [
      {
        "type": "feature",
        "ch": "ch04",
        "text": "25 board vignettes: longer cases, seven in two parts, with an explanation for every answer choice. They join the exam, daily review, mistakes and teaching mode.",
        "href": "#/c/ch04/cards/vignettes",
        "link": "Open the vignettes"
      },
      {
        "type": "feature",
        "ch": "ch04",
        "text": "Practice drills: 11 “Write the diagnosis” cases (diagnosis, specifiers and code in recording order) and 10 “Count the criteria” cases.",
        "href": "#/c/ch04/practice",
        "link": "Open the drills"
      },
      {
        "type": "feature",
        "ch": "ch04",
        "text": "16 exam traps, each with the rule that beats it: in Practice drills (with rules hidden), at the end of the study guide and in high yield.",
        "href": "#/c/ch04/practice/traps",
        "link": "See the traps"
      },
      {
        "type": "feature",
        "ch": "ch04",
        "text": "Disorder pages now have “How to ask it” interview questions for each criterion and a treatment bridge, labeled as outside the DSM, that links to the Stahl Study Companion.",
        "href": "#/dx/mdd",
        "link": "Major depressive disorder"
      },
      {
        "type": "feature",
        "text": "Start from the complaint: 14 presenting complaints (low mood, irritable child, after childbirth, suicidal thoughts and more) with the diagnoses to consider across chapters, first questions and must-not-miss causes.",
        "href": "#/complaints",
        "link": "Open the hub"
      },
      {
        "type": "feature",
        "text": "Teaching mode: new “Board vignettes” and “Exam traps” slide types and a “Vignettes and traps” preset.",
        "href": "#/teach",
        "link": "Teaching mode"
      }
    ]
  },
  {
    "version": "4.0.0",
    "date": "2026-10-21",
    "title": "New study tools: daily session, progress, time drill, notes, listen mode",
    "summary": "Seven new ways to study every chapter, built from the content that is already in the app.",
    "items": [
      {
        "type": "feature",
        "text": "Today’s 10 minutes: due flashcards, three board questions and five time rules in one short daily session, with a study streak.",
        "href": "#/today",
        "link": "Start today’s session"
      },
      {
        "type": "feature",
        "text": "My progress: accuracy by chapter and topic (weakest first), a 14-day activity chart, “falsely confident” answers, and a weak-spot drill for the whole app, a chapter or a single topic.",
        "href": "#/progress",
        "link": "Open My progress"
      },
      {
        "type": "feature",
        "text": "“How sure?” on every card: tap Guess, Unsure or Sure before you answer. Sure-but-wrong and lucky guesses feed the weak-spot drill. You can turn it off in My progress.",
        "href": "#/progress",
        "link": "Settings"
      },
      {
        "type": "feature",
        "text": "Time-rule drill: a 60-second sprint or 10 untimed questions on every duration rule, with your best score saved.",
        "href": "#/time-drill",
        "link": "Try the drill"
      },
      {
        "type": "feature",
        "text": "Notes and highlights in the study guides: select a sentence to highlight it, or tap the pencil beside a section title to write a note. All are listed on one page and included in progress backups.",
        "href": "#/notes",
        "link": "My notes"
      },
      {
        "type": "feature",
        "text": "Listen mode: high yield and study guides read aloud by your device’s voice, with speed control. On an iPhone, keep the screen on while listening."
      },
      {
        "type": "feature",
        "text": "One-page summary for each chapter: every diagnosis with code, core picture, time rule and main exclusion, designed to print on a single sheet.",
        "href": "#/c/ch04/summary",
        "link": "Chapter 4 summary"
      },
      {
        "type": "feature",
        "text": "Teaching mode: a “Show of hands” scoring option that tallies votes for each answer and shows the room’s spread, plus discussion prompts after every board question and vignette.",
        "href": "#/teach",
        "link": "Teaching mode"
      }
    ]
  },
  {
    "version": "3.0.0",
    "date": "2026-10-15",
    "title": "Chapter 4 added: Depressive Disorders",
    "summary": "The full depressive disorders chapter with two new diagnostic helpers, eight new disorder library entries and a depressive time ladder.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch04",
        "text": "Chapter 4 study guide: 26 sections on DMDD, major depressive disorder (criteria, full coding table, symptom-by-symptom features, course, risk and suicide), grief and its look-alikes, persistent depressive disorder and its course specifiers, PMDD, substance- and medically caused depression, the other specified presentations, every specifier, and a step-by-step approach.",
        "href": "#/c/ch04/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch04",
        "text": "High yield, criteria, differential and specifier/course flashcards, and 44 board questions.",
        "href": "#/c/ch04/high-yield",
        "link": "High yield"
      },
      {
        "type": "feature",
        "ch": "ch04",
        "text": "New diagnostic helpers: “Which depressive disorder?” and “Grief, depression or something else?”",
        "href": "#/helpers",
        "link": "Open the helpers"
      },
      {
        "type": "feature",
        "ch": "ch04",
        "text": "Disorder library: DMDD, MDD, persistent depressive disorder, PMDD, substance-induced, due to another medical condition, other specified and unspecified depressive disorder, with six new compare presets and a depressive time ladder.",
        "href": "#/dx",
        "link": "Open the library"
      },
      {
        "type": "update",
        "text": "Glossary: 47 new depressive terms, tap-to-define everywhere. The bipolar helper now links to the depressive helper."
      }
    ]
  },
  {
    "version": "2.0.0",
    "date": "2026-10-15",
    "title": "Chapter 3 added: Bipolar and Related Disorders",
    "summary": "The full bipolar chapter with two new diagnostic helpers, eight new disorder library entries and a bipolar time ladder.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch03",
        "text": "Chapter 3 study guide: 23 sections on manic, hypomanic and major depressive episodes, treatment-emergent mania, bipolar I and II (with full coding tables), cyclothymic disorder, substance and medical causes, the other specified presentations, every specifier, and a step-by-step diagnostic approach.",
        "href": "#/c/ch03/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch03",
        "text": "High yield, criteria, differential and specifier/course flashcards, and 44 board questions.",
        "href": "#/c/ch03/high-yield",
        "link": "High yield"
      },
      {
        "type": "feature",
        "ch": "ch03",
        "text": "New diagnostic helpers: “Manic, hypomanic or neither?” and “Which bipolar disorder?”",
        "href": "#/helpers",
        "link": "Open the helpers"
      },
      {
        "type": "feature",
        "ch": "ch03",
        "text": "Disorder library: bipolar I, bipolar II, cyclothymic, substance-induced, due to another medical condition, other specified, unspecified bipolar and unspecified mood disorder, with new compare presets and a bipolar time ladder.",
        "href": "#/dx",
        "link": "Open the library"
      },
      {
        "type": "update",
        "text": "Glossary: 45 new bipolar terms, tap-to-define everywhere."
      }
    ]
  },
  {
    "version": "1.0.0",
    "date": "2026-10-15",
    "title": "First release: Chapter 2, Schizophrenia Spectrum and Other Psychotic Disorders",
    "summary": "The app opens with the full psychotic disorders chapter, a disorder library, diagnostic helpers, and the study, review and teaching tools from the companion apps, in a maroon and dark orange theme.",
    "items": [
      {
        "type": "chapter",
        "ch": "ch02",
        "text": "Chapter 2 study guide: 24 sections across the five psychotic domains, schizotypal PD, delusional, brief psychotic, schizophreniform, schizophrenia and schizoaffective disorders, substance and medical causes, catatonia, specifiers and a step-by-step diagnostic approach, with page references, criteria boxes, time ladders and clinical vignettes.",
        "href": "#/c/ch02/guide",
        "link": "Open the guide"
      },
      {
        "type": "chapter",
        "ch": "ch02",
        "text": "High yield (95 points), criteria, differential and specifier/course flashcards, and 44 board questions.",
        "href": "#/c/ch02/high-yield",
        "link": "High yield"
      },
      {
        "type": "feature",
        "text": "Diagnostic helpers: “Which psychotic disorder?” and “Is it catatonia, and which kind?”, step-by-step decision trees with the reasoning shown. A new helper comes with each chapter.",
        "href": "#/helpers",
        "link": "Open the helpers"
      },
      {
        "type": "feature",
        "text": "Disorder library with 13 entries, compare disorders, time criteria and ICD-10-CM code pages.",
        "href": "#/dx",
        "link": "Open the library"
      },
      {
        "type": "feature",
        "text": "Tap-to-define glossary, bookmarks for every guide section, daily review with spaced repetition, board-style exam, mistakes, teaching mode with “Name that disorder,” printable high-yield PDFs and progress backup."
      },
      {
        "type": "feature",
        "text": "☰ menu in the upper left on every screen size: all 22 chapters, study tools, the library and the educator pages."
      }
    ]
  }
];
