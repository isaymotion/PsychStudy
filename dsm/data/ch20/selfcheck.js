/* Cases & updates scaffold for PsychStudy: section titles and manual pages, the chapter's clinical vignettes
   and post-publication updates only. The study-guide text is not included. Source: DSM-5-TR (APA, 2022). */
SP.add("ch20", "guide", {
 "parts": [
  {
   "title": "Overview",
   "sections": [
    {
     "id": "s20-map",
     "title": "How the chapter is built",
     "pages": "803–805",
     "blocks": [
      {
       "type": "update",
       "kind": "tr",
       "title": "What the text revision changed (app comparison)",
       "text": "The app’s own comparison: DSM-5 (2013) had the same four residual categories, printed with ICD-9-CM codes beside the ICD-10-CM ones (294.8 for F06.8, 294.9 for F09, 300.9 for F99); DSM-5-TR prints only **ICD-10-CM**. The visible change is the chapter’s second half: the title gained “and Additional Codes” and the code **Z03.89, No diagnosis or condition**, which DSM-IV had carried as V71.09 and DSM-5 had dropped, was reinstated here under its own heading (p. 805). Confirm against pp. 803–806 and the APA’s list of text-revision changes."
      }
     ]
    },
    {
     "id": "s20-when",
     "title": "What makes it a mental disorder, and what this chapter is for",
     "pages": "803",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette: the right chapter first",
       "text": "A 24-year-old woman presents with 3 weeks of low mood, poor sleep and tearfulness after a breakup, with reduced work performance. She has four of the nine major depressive symptoms.",
       "point": "This is a recognizable **depressive** picture that falls short of major depressive disorder, so a chapter-specific category applies: first [[dx:adjustment|adjustment disorder]] from Chapter 7, since the symptoms followed a stressor within 3 months, and only if that is not met a Chapter 4 residual such as [[dx:other-specified-depressive|other specified depressive disorder]] (app reading of Chapters 4 and 7). **F99 is wrong** here because the third condition on p. 803 is not met."
      }
     ]
    }
   ]
  },
  {
   "title": "The four residual categories",
   "sections": [
    {
     "id": "s20-amc-specified",
     "title": "Other specified mental disorder due to another medical condition (F06.8)",
     "pages": "803–804",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 31-year-old man with documented temporal lobe epilepsy (complex partial seizures) has, for 6 months, episodes of feeling detached from his body and his surroundings that begin minutes before some seizures and sometimes occur between them, confirmed on video-EEG monitoring to be ictal and peri-ictal. They frighten him and he has stopped driving and working. He is alert and oriented between episodes; no memory gaps, no identity disturbance.",
       "point": "Dissociative symptoms judged a **direct physiological consequence** of the seizure disorder, causing distress and impairment, not meeting depersonalization/derealization disorder (which excludes medical causes) or any “due to another medical condition” disorder: **G40.209 complex partial seizures; F06.8 other specified mental disorder due to complex partial seizures, dissociative symptoms** (pp. 803–804)."
      },
      {
       "type": "update",
       "kind": "post",
       "year": "2026",
       "title": "F06.8 unchanged through FY2027",
       "source": "ICD-10-CM FY2025, FY2026 and FY2027 code tables (effective October 1 of 2024, 2025 and 2026), read on icd10data.com, Find-A-Code and AAPC code pages; APA DSM-5-TR coding updates September 2022–2025; checked October 27, 2026",
       "text": "The ICD-10-CM title is “**Other specified mental disorders due to known physiological condition**”, with the instruction to **code first** the underlying physiological condition; it has no subcodes and has not changed since FY2016. Record the DSM name. One neighbor did change: the APA’s September 2022 coding update moved **mild neurocognitive disorder** due to a medical condition from G31.84 to **F06.70/F06.71** (Chapter 17), effective October 1, 2022; it was never F06.8. No APA DSM-5-TR update touches this chapter, and no 2026 update exists as of the check date. Confirm against the official tabular list in force on the date of service."
      }
     ]
    },
    {
     "id": "s20-amc-unspecified",
     "title": "Unspecified mental disorder due to another medical condition (F09)",
     "pages": "805",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette: the emergency room",
       "text": "A 58-year-old woman with known HIV disease is brought to the emergency department by her sister because of 2 weeks of new, unexplained behavioral change with distress and withdrawal from her usual activities. She is alert, attention is intact and she is oriented; the sister cannot describe the symptoms in detail, the patient is reluctant to talk, records are unavailable, and the team judges the change a direct effect of her HIV disease but cannot yet characterize the picture.",
       "point": "A mental disorder due to a medical condition, not meeting any specific set, with **too little information** to say more: **B20 HIV disease; F09 unspecified mental disorder due to HIV disease** (pp. 803, 805). Delirium is excluded by intact attention and orientation; if the picture later proves to be, say, a depressive syndrome, the diagnosis changes to [[dx:depressive-due-to-amc|depressive disorder due to HIV disease]]."
      },
      {
       "type": "update",
       "kind": "post",
       "year": "2026",
       "title": "F09 unchanged through FY2027",
       "source": "ICD-10-CM FY2025–FY2027 code tables (icd10data.com, Find-A-Code, AAPC); APA DSM-5-TR coding updates September 2022–2025; checked October 27, 2026",
       "text": "ICD-10-CM title “**Unspecified mental disorder due to known physiological condition**”, code first the underlying condition; its inclusion terms are the older “organic” labels (organic brain syndrome NOS, organic mental disorder NOS). It carries an Excludes1 note against **F06.7-** (mild neurocognitive disorder due to a known physiological condition) and **F29** (unspecified psychosis), so do not pair F09 with those on the same encounter for the same problem. Unchanged since FY2016; no APA update. Confirm against the official tabular list."
      }
     ]
    },
    {
     "id": "s20-other-specified",
     "title": "Other specified mental disorder (F99)",
     "pages": "805",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette: a picture that fits no chapter",
       "text": "A 40-year-old man has, for a year, a stable pattern of brief daily episodes of intense, unprovoked, non-sexual bodily excitement with racing thoughts lasting minutes, no mood change, no anxiety, no psychosis, no substance use, normal examination, EEG and bloods, and a neurology opinion that no medical cause is found. The episodes have cost him two jobs.",
       "point": "A mental disorder (impairment) that meets no criteria set and fits no chapter’s residual definition, with the reason recorded: **F99 other specified mental disorder, recurrent brief episodes of excitation without mood or anxiety features** (p. 805). If the clinician preferred not to characterize it, the same code with the name “unspecified mental disorder” would be used. (App vignette; the manual gives no example.)"
      }
     ]
    },
    {
     "id": "s20-unspecified",
     "title": "Unspecified mental disorder (F99)",
     "pages": "805",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette: the night admission",
       "text": "A 27-year-old man is admitted at 2 a.m. after being found agitated and tearful in the street, saying he cannot go on; he is uncooperative with the interview, there is no collateral, toxicology is pending, and the team cannot tell whether the picture is depressive, psychotic, substance-related or a reaction to an event. His presentation has clearly impaired him.",
       "point": "Too little information for any chapter, so the placeholder is **F99 unspecified mental disorder** (p. 805). If the team could at least name the prominent cluster (for example, psychotic symptoms), Section I would prefer that chapter’s unspecified category, such as [[dx:unspecified-psychotic|unspecified schizophrenia spectrum and other psychotic disorder]] (pp. 22–23). Suicide risk is managed regardless of the code (app guidance)."
      }
     ]
    }
   ]
  },
  {
   "title": "Additional code",
   "sections": [
    {
     "id": "s20-no-dx",
     "title": "Z03.89, No diagnosis or condition",
     "pages": "805",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette",
       "text": "A 35-year-old woman is referred by her employer’s occupational health service after a workplace incident in which she argued with a colleague. A full psychiatric assessment, collateral from her partner and a review of records find no symptoms, no distress, no impairment and no psychosocial problem she wants help with.",
       "point": "Evaluated, nothing found: **Z03.89 No diagnosis or condition** (p. 805). Had she wanted help with the conflict at work, a Z code for an occupational problem from Chapter 22 would be the record instead (app guidance)."
      },
      {
       "type": "update",
       "kind": "post",
       "year": "2026",
       "title": "Z03.89 and F99 unchanged through FY2027",
       "source": "ICD-10-CM FY2025–FY2027 code tables (icd10data.com, Find-A-Code, AAPC); APA DSM-5-TR coding updates September 2022–2025; checked October 27, 2026",
       "text": "**Z03.89** (billable; its parent Z03 is not) and **F99** (“Mental disorder, not otherwise specified”, inclusion term “mental illness NOS”) have not changed since FY2016, and neither appears in any APA DSM-5-TR coding update. F99 carries an Excludes1 note against **F09**, so a presentation attributed to a medical condition takes F06.8 or F09, never F99 alongside them. Confirm against the official tabular list."
      }
     ]
    }
   ]
  },
  {
   "title": "Using the chapter",
   "sections": [
    {
     "id": "s20-choose",
     "title": "Which residual category? The decision in order",
     "pages": "803–805",
     "blocks": []
    },
    {
     "id": "s20-coding",
     "title": "Coding and recording",
     "pages": "803–805",
     "blocks": [
      {
       "type": "update",
       "kind": "post",
       "year": "2026",
       "title": "Codes current to October 2026",
       "source": "ICD-10-CM FY2025, FY2026 and FY2027 code tables (icd10data.com, Find-A-Code, AAPC code pages; the official CDC files were not consulted directly); APA DSM-5-TR coding updates September 2022, 2023, 2024 and 2025; checked October 27, 2026",
       "text": "**F06.8, F09, F99 and Z03.89** are unchanged from FY2016 through FY2027 (effective October 1, 2026), and **G40.209** is unchanged through FY2026 with no FY2027 change documented. No APA DSM-5-TR update (September 2022–2025) touches pp. 803–806, and no 2026 APA update existed on the check date. **ICD-11** (outside the DSM): the closest equivalents are **6E8Y** other specified and **6E8Z** unspecified mental, behavioural or neurodevelopmental disorders, and, for the medical-condition categories, the **6E6** block of secondary mental or behavioural syndromes (residuals **6E6Y**, **6E6Z**), coded with the underlying disease; the mapping is the app’s own."
      }
     ]
    },
    {
     "id": "s20-exam",
     "title": "How this chapter is tested",
     "pages": "803–805",
     "blocks": []
    }
   ]
  }
 ]
});
