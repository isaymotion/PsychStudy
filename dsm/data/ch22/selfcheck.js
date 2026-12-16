/* Cases & updates scaffold for PsychStudy: section titles and manual pages, the chapter's clinical vignettes
   and post-publication updates only. The study-guide text is not included. Source: DSM-5-TR (APA, 2022). */
SP.add("ch22", "guide", {
 "parts": [
  {
   "title": "Overview",
   "sections": [
    {
     "id": "s22-map",
     "title": "What the chapter is for, and the four reasons to code",
     "pages": "821–822",
     "blocks": [
      {
       "type": "update",
       "kind": "tr",
       "title": "What the text revision changed (app comparison)",
       "text": "The app’s own comparison with DSM-5 (2013): the text revision **added** the group “Suicidal behavior and nonsuicidal self-injury” with its codes (p. 822; DSM-5 had only a general personal history of self-harm code, Z91.5, per the Preface to DSM-5-TR), while Section III keeps the proposed **suicidal behavior disorder** and **nonsuicidal self-injury disorder** as conditions for further study; it split homelessness into **sheltered** (Z59.01) and **unsheltered** (Z59.02) and split the former single entry “lack of adequate food or safe drinking water” (Z59.4) into **food insecurity** (Z59.41) and **lack of safe drinking water** (Z58.6); it split parent-child relational problem into four codes by relationship (Z62.820 biological, Z62.821 adopted, Z62.822 foster, Z62.898 other caregiver); and it dropped the ICD-9-CM (V) codes. Confirm against pp. 821–836."
      }
     ]
    },
    {
     "id": "s22-how-to-code",
     "title": "How the codes work: confirmed or suspected, initial or subsequent, victim or perpetrator",
     "pages": "822–823",
     "blocks": []
    }
   ]
  },
  {
   "title": "Suicidal behavior and nonsuicidal self-injury",
   "sections": [
    {
     "id": "s22-suicidal",
     "title": "Suicidal behavior",
     "pages": "822",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 29-year-old man is seen in the emergency department after taking a handful of his prescribed tablets, telling the triage nurse he wanted to die. He has no physical sequelae. He also reports an overdose 6 years ago.",
       "point": "Current suicidal behavior, initial encounter, **T14.91XA** (intent explicit; injury not required), with **Z91.51** for the earlier attempt (p. 822). His mental disorder, if any, is diagnosed separately; the behavior code does not replace it (app guidance)."
      }
     ]
    },
    {
     "id": "s22-nssi",
     "title": "Nonsuicidal self-injury",
     "pages": "822",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 17-year-old girl tells her new psychiatrist that for 2 years she has scratched her forearms with a sharp object when overwhelmed, enough to bleed, to “feel something”; she is clear that she has never wanted to die and has never tried to.",
       "point": "Current nonsuicidal self-injury, **R45.88** (self-inflicted damage likely to cause bleeding, no suicidal intent; p. 822), recorded alongside whatever disorder is diagnosed. If she had stopped a year ago, the history code **Z91.52** would apply. Intent must still be re-asked at each visit (app guidance)."
      }
     ]
    }
   ]
  },
  {
   "title": "Abuse and neglect",
   "sections": [
    {
     "id": "s22-child-abuse",
     "title": "Child physical abuse and child sexual abuse",
     "pages": "823–824",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 7-year-old boy is admitted with a spiral fracture of the humerus; the history given does not fit the injury, and the child protection team is investigating. He is seen by the consultation psychiatry service for the first time.",
       "point": "The event is not yet confirmed: **T76.12XA**, suspected child physical abuse, initial encounter (evaluation by a new clinician is active treatment) (p. 823). If the psychiatric visit is specifically to provide mental health services to the victim and the suspected abuser is a parent, **Z69.010** is added (p. 823). Reporting duties follow local law (app guidance; see the coding section)."
      }
     ]
    },
    {
     "id": "s22-child-neglect-psych",
     "title": "Child neglect and child psychological abuse",
     "pages": "824–825",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 10-year-old girl is referred by her school for weight loss and exhaustion; she has been left alone most nights for months to care for two toddlers, misses meals and rarely attends school. Social services have confirmed the circumstances. She is now in outpatient follow-up with the same child psychiatrist who assessed her in hospital.",
       "point": "Confirmed child neglect, subsequent encounter: **T74.02XD** (deprivation of supervision, nourishment and education with harm; routine follow-up after the active phase) (pp. 823–824), with **Z69.010** if the visit is for mental health services to the victim of parental neglect (p. 824)."
      }
     ]
    },
    {
     "id": "s22-partner-violence",
     "title": "Spouse or partner violence: physical and sexual",
     "pages": "826",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 34-year-old woman attends a first psychiatric appointment arranged by a domestic violence service after her husband repeatedly grabbed her by the throat during arguments over the past year, documented by the police; she has nightmares and avoids home.",
       "point": "Confirmed partner physical violence, initial encounter with a new clinician: **T74.11XA**, with **Z69.11** because the encounter is to provide mental health services to the victim (p. 826). Her symptoms are assessed for [[dx:ptsd|PTSD]] or another disorder in their own right; the Z codes do not replace that (app guidance). Safety planning comes first (app guidance)."
      }
     ]
    },
    {
     "id": "s22-partner-neglect-psych",
     "title": "Spouse or partner neglect and psychological abuse",
     "pages": "826–827",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 45-year-old man seen for depressive symptoms describes 3 years in which his wife has controlled all money, taken his phone, forbidden contact with his siblings and told him he is “mad” when he objects; there is no physical violence and he is not dependent on her for care. This is his second visit; the first was 2 weeks ago.",
       "point": "Confirmed partner psychological abuse, subsequent encounter: **T74.31XD** (economic control, isolation, gaslighting; routine follow-up) with **Z69.11** if the visit is to provide mental health services to the victim (p. 827). Neglect does not apply: he is not a dependent partner (pp. 826–827). His depressive disorder is diagnosed separately (app guidance)."
      }
     ]
    },
    {
     "id": "s22-adult-nonpartner",
     "title": "Adult abuse by a nonspouse or nonpartner",
     "pages": "827–828",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 78-year-old widow living with her adult son is brought by a neighbor; she has bruises on both upper arms, is afraid of her son, and says he shouts at her, takes her pension and will not let her see friends. Adult protective services have been notified but have not completed their assessment. She is being seen for the first time.",
       "point": "Abuse of an adult by a **nonpartner** (her son): suspected physical abuse **T76.11XA** and suspected psychological abuse **T76.31XA**, initial encounter, with **Z69.81** if the encounter is to provide her with mental health services (pp. 827–828). Partner codes do not apply. Assess for cognitive disorder and depression separately (app guidance)."
      }
     ]
    }
   ]
  },
  {
   "title": "Relational and family problems",
   "sections": [
    {
     "id": "s22-relational",
     "title": "Parent-child, sibling and partner relational problems",
     "pages": "828–829",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "The parents of a 14-year-old boy with well-controlled ADHD ask for family sessions: every evening ends in shouting over homework and screens, the father has twice threatened to “knock sense into him”, and the boy now avoids both parents. There is no injury and no fear of violence.",
       "point": "The focus is the **quality of the parent-child relationship** (arguments escalating to threats of violence, avoidance) and it is affecting the management of a disorder: **Z62.820** parent–biological child relational problem, alongside ADHD (p. 829). A threat without force or injury is not physical abuse (pp. 823, 826); if threats became a pattern that could cause significant psychological harm, child psychological abuse would need consideration (p. 825; app guidance)."
      }
     ]
    },
    {
     "id": "s22-family",
     "title": "Problems related to the family environment",
     "pages": "829–830",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 23-year-old man with schizophrenia relapses for the third time within months of each discharge home. His parents, who love him, check on him hourly, criticize his smoking and inactivity constantly and argue about his care in front of him. The team plans family psychoeducation.",
       "point": "**Z63.8** high expressed emotion level within family: hostility, overinvolvement and criticism toward the identified patient, affecting the course of his disorder (p. 830), recorded with schizophrenia. Family intervention is standard care (app guidance, outside the DSM)."
      }
     ]
    }
   ]
  },
  {
   "title": "Psychosocial and environmental problems",
   "sections": [
    {
     "id": "s22-education-work",
     "title": "Educational and occupational problems",
     "pages": "830–831",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 19-year-old university student is referred after failing her second-year examinations; testing shows average ability, she has no mood, anxiety or attention disorder, and she describes a part-time job that leaves no time to study. She is not distressed beyond the practical problem.",
       "point": "No mental disorder; the focus is an educational problem, **Z55.2** failed school examinations (or Z55.3 underachievement if the point is performance below capacity), with **Z56.3** stressful work schedule if the job is a focus too (pp. 830–831). If a full evaluation had found nothing to address at all, Z03.89 would apply instead (Chapter 20; app guidance)."
      }
     ]
    },
    {
     "id": "s22-housing-economic",
     "title": "Housing and economic problems",
     "pages": "831–832",
     "blocks": [
      {
       "type": "update",
       "kind": "post",
       "year": "2024",
       "title": "Codes that changed after printing",
       "source": "APA DSM-5-TR coding updates, September 2023 and September 2024 (psychiatry.org); ICD-10-CM FY2024 and FY2025 code tables; checked October 27, 2026",
       "text": "Two printed codes in this section are no longer valid as complete codes. **Z59.1 inadequate housing** became **Z59.10** (inadequate housing, unspecified) on **October 1, 2023**, when ICD-10-CM added Z59.11 (environmental temperature), Z59.12 (utilities) and Z59.19 (other). **Z59.7** became **Z59.71 insufficient health insurance coverage** and **Z59.72 insufficient welfare support** on **October 1, 2024**; choose by the kind of support that is lacking. Neither has changed since (FY2026, FY2027). ICD-10-CM also carries social-determinant codes the DSM does not list, such as Z59.81- housing instability, Z59.82 transportation insecurity, Z59.86- financial insecurity and Z59.87 material hardship (app note; confirm against the official tabular list)."
      },
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 52-year-old man with bipolar I disorder has missed his depot injections since being evicted; he sleeps in a bus station and eats irregularly from a soup kitchen. The team arranges a shelter place and social work review.",
       "point": "**Z59.02** unsheltered homelessness (a public space not meant for habitation) and **Z59.41** food insecurity, each coded because it affects treatment and belongs in the management plan (pp. 821, 831–832), beside bipolar I disorder. Once in a shelter the code changes to **Z59.01** (p. 831)."
      }
     ]
    },
    {
     "id": "s22-social-legal",
     "title": "Problems of the social environment and the legal system",
     "pages": "832–833",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 15-year-old boy with autism spectrum disorder has stopped attending school; classmates have for months mocked his speech, excluded him from every group activity and posted humiliating videos. He has no new depressive or anxiety disorder on assessment.",
       "point": "**Z60.4** social exclusion or rejection (recurrent bullying and purposeful exclusion with a power imbalance), coded with autism spectrum disorder because it affects his course and management (pp. 821, 832). School-based intervention is part of the plan (app guidance)."
      }
     ]
    },
    {
     "id": "s22-other-circumstances",
     "title": "Other circumstances, access to care, personal history and counseling",
     "pages": "833–834",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 30-year-old woman whose brother and mother have bipolar I disorder asks, before trying to conceive, what the risk is for her and for a child. She has no symptoms and no diagnosis.",
       "point": "**Z31.5** genetic counseling: she seeks to understand the risk of a disorder with a significant genetic component for herself and her future children (p. 833). Nothing else from the chapter is needed; if the evaluation finds no disorder and no other problem, that is the record (app guidance)."
      }
     ]
    }
   ]
  },
  {
   "title": "Additional conditions",
   "sections": [
    {
     "id": "s22-additional",
     "title": "Wandering, uncomplicated bereavement, phase of life, religious or spiritual problem",
     "pages": "834",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "An 81-year-old woman with major neurocognitive disorder due to Alzheimer’s disease has twice been found by police several streets from the care home at night; she was not trying to leave but “looking for her mother”. Staff want a management plan. She takes no antipsychotic.",
       "point": "Code the disorder first, then **Z91.83** wandering associated with major neurocognitive disorder due to Alzheimer’s disease: a restless urge to wander with safety concerns and leaving a supervised setting (p. 834). No akathisia (no dopamine blocker) and no intent to escape."
      }
     ]
    },
    {
     "id": "s22-behavior-adherence",
     "title": "Antisocial behavior, nonadherence, overweight or obesity",
     "pages": "835",
     "blocks": [
      {
       "type": "update",
       "kind": "post",
       "year": "2022",
       "title": "Z91.19 became Z91.199",
       "source": "APA DSM-5-TR coding update, September 2022 (effective October 1, 2022); ICD-10-CM FY2023 code tables; checked October 27, 2026",
       "text": "ICD-10-CM split Z91.19 on **October 1, 2022** into **Z91.190** (patient’s noncompliance with other medical treatment and regimen due to financial hardship), **Z91.198** (for other reason) and **Z91.199** (unspecified reason); the APA’s September 2022 update assigns DSM-5-TR nonadherence to medical treatment to **Z91.199**. ICD-10-CM also has more specific nonadherence codes (Z91.11- dietary regimen, Z91.12- intentional underdosing, Z91.13- unintentional underdosing, Z91.14- other medication regimen, Z91.15- renal dialysis) that the DSM does not list (ICD-10-CM; app note). No later change was found (confirm against the official tabular list)."
      }
     ]
    },
    {
     "id": "s22-malingering",
     "title": "Malingering (Z76.5)",
     "pages": "835",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 38-year-old man referred by his lawyer while a compensation claim is pending reports constant severe back pain and “total memory loss” after a minor workplace fall; he walks normally when he thinks he is unobserved, refuses the recommended tests, and has a documented antisocial personality disorder. He states openly that he needs the payout.",
       "point": "All four indicators are present (medicolegal context, marked discrepancy, lack of cooperation, antisocial personality disorder) and the incentive is external: **Z76.5 malingering**, recorded with the personality disorder (p. 835). Factitious disorder is excluded by the obvious incentive (p. 835)."
      }
     ]
    },
    {
     "id": "s22-cognitive",
     "title": "Age-related cognitive decline and borderline intellectual functioning",
     "pages": "835–836",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 72-year-old retired teacher worries that she forgets names and takes longer to plan a trip; cognitive testing is within the normal range for her age and education, she manages her finances and household fully, and neurological examination and imaging are normal. She has no depression.",
       "point": "Objective performance within normal limits for age, with a specific disorder and a neurological cause excluded: **R41.81** age-related cognitive decline (pp. 835–836). Mild neurocognitive disorder would need decline beyond the expected range (Chapter 17)."
      }
     ]
    }
   ]
  },
  {
   "title": "Using the chapter",
   "sections": [
    {
     "id": "s22-coding",
     "title": "Coding and recording, current to October 2026",
     "pages": "821–836",
     "blocks": [
      {
       "type": "update",
       "kind": "post",
       "year": "2026",
       "title": "Code changes since printing, and what did not change",
       "source": "APA DSM-5-TR coding updates, September 2022, 2023, 2024 and 2025 (psychiatry.org); ICD-10-CM FY2023–FY2027 code tables (icd10data.com; the official CDC addenda were not consulted directly); checked October 27, 2026",
       "text": "**Changed:** T14.91A/D → **T14.91XA/XD** (correction, September 2022); Z91.19 → **Z91.199** (October 1, 2022); Z59.1 → **Z59.10** (October 1, 2023); Z59.7 → **Z59.71** insufficient health insurance coverage and **Z59.72** insufficient welfare support (October 1, 2024). **Not changed** in any APA update; and for the codes checked (Z91.51, Z91.52, R45.88, T14.91, the T74/T76 abuse codes, Z58.6, Z59.0-, Z59.1-, Z59.41, Z59.7-, Z62.81-, Z62.82-, Z63.-, Z91.4-, E66.9), no change was found in FY2026–FY2027. The other codes listed (Z69.-, Z55–Z56, Z60.-, Z64.-, Z65.-, Z72.-, Z75.-, Z76.5, Z91.49/.82/.83, R41.81, R41.83) appear in no APA update, but their FY2026–FY2027 history was not checked individually (E66.811–E66.813, obesity class 1–3, were added to ICD-10-CM on October 1, 2024 but the DSM text keeps E66.9). ICD-10-CM also has abuse codes the DSM does not list (T74.4 shaken infant syndrome, T74.5/T76.5 forced sexual exploitation, T74.6/T76.6 forced labor exploitation, T76.A financial abuse) and the history codes Z62.813–Z62.815 and Z91.42 (app note). No September 2026 APA update existed on the check date. **ICD-11** (outside the DSM): the equivalents sit in Chapter 24, “Factors influencing health status or contact with health services” (blocks QD50–QD9Z and QE00–QE9Z). Confirm every code against the tabular list in force on the date of service."
      }
     ]
    },
    {
     "id": "s22-exam",
     "title": "How this chapter is tested",
     "pages": "821–836",
     "blocks": []
    }
   ]
  }
 ]
});
