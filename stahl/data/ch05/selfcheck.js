/* Cases & updates scaffold for PsychStudy: section titles and book pages, the chapter's clinical vignettes,
   interactive diagrams and post-publication updates only. The study-guide text is not included.
   Source: Stahl's Essential Psychopharmacology, 5th ed. */
SP.add("ch05", "guide", {
 "parts": [
  {
   "title": "Targeting D2 receptors",
   "sections": [
    {
     "id": "s5-intro",
     "title": "So-called antipsychotics: naming and scope",
     "pages": "159–161",
     "blocks": []
    },
    {
     "id": "s5-history",
     "title": "How D2 blockade was discovered",
     "pages": "161–162",
     "blocks": []
    },
    {
     "id": "s5-negative",
     "title": "Secondary negative symptoms",
     "pages": "162–164",
     "blocks": []
    },
    {
     "id": "s5-prolactin",
     "title": "Tuberoinfundibular D2 blockade: hyperprolactinemia",
     "pages": "164–165",
     "blocks": [
      {
       "type": "diagram",
       "label": "Dopamine pathways drawing: D2 antagonist, tuberoinfundibular pathway",
       "dia": {
        "kind": "pathways",
        "state": "d2",
        "path": "tubero"
       }
      }
     ]
    },
    {
     "id": "s5-motor",
     "title": "Nigrostriatal D2 blockade: acute motor side effects",
     "pages": "165–170",
     "blocks": [
      {
       "type": "diagram",
       "label": "Dopamine pathways drawing: D2 antagonist, nigrostriatal pathway",
       "dia": {
        "kind": "pathways",
        "state": "d2",
        "path": "nigrostriatal"
       }
      }
     ]
    },
    {
     "id": "s5-td",
     "title": "Tardive dyskinesia: how the brain “learns” it",
     "pages": "170–174",
     "blocks": []
    },
    {
     "id": "s5-vmat2",
     "title": "Treating TD with VMAT2 inhibitors",
     "pages": "174–179",
     "blocks": []
    }
   ]
  },
  {
   "title": "Three classes of drugs for psychosis",
   "sections": [
    {
     "id": "s5-fga",
     "title": "D2 antagonists: the so-called first generation",
     "pages": "179–183",
     "blocks": []
    },
    {
     "id": "s5-5ht2a",
     "title": "Adding 5HT2A antagonism",
     "pages": "183–184",
     "blocks": []
    },
    {
     "id": "s5-three-pathways",
     "title": "5HT2A receptors and three downstream dopamine pathways",
     "pages": "184–187",
     "blocks": [
      {
       "type": "diagram",
       "label": "Dopamine pathways drawing: D2 antagonist with 5HT2A antagonism",
       "dia": {
        "kind": "pathways",
        "state": "5ht2a"
       }
      }
     ]
    },
    {
     "id": "s5-5ht2a-prolactin",
     "title": "How 5HT2A antagonism lowers prolactin",
     "pages": "187–189",
     "blocks": []
    },
    {
     "id": "s5-pa",
     "title": "D2 partial agonism",
     "pages": "189–193",
     "blocks": [
      {
       "type": "diagram",
       "label": "Agonist slider: D2 partial agonists on the spectrum",
       "dia": {
        "kind": "spectrum",
        "preset": "d2"
       }
      }
     ]
    },
    {
     "id": "s5-5ht1a",
     "title": "5HT1A partial agonism",
     "pages": "193–195",
     "blocks": []
    }
   ]
  },
  {
   "title": "Beyond psychosis: other actions and side effects",
   "sections": [
    {
     "id": "s5-mania-dep",
     "title": "Mania and depression",
     "pages": "195–196",
     "blocks": []
    },
    {
     "id": "s5-other-uses",
     "title": "Anxiety, PTSD, dementia agitation and sedation",
     "pages": "196–198",
     "blocks": [
      {
       "type": "update",
       "year": "2025",
       "title": "Brexpiprazole: approved for Alzheimer agitation, not for PTSD",
       "text": "Brexpiprazole was approved by the FDA for agitation associated with dementia due to Alzheimer disease in May 2023. The application for brexpiprazole combined with sertraline for adults with PTSD received a complete response letter (not approved) in September 2025.",
       "source": "FDA, May 10, 2023; Otsuka/Lundbeck, September 2025"
      }
     ]
    },
    {
     "id": "s5-metabolic",
     "title": "Cardiometabolic actions",
     "pages": "198–201",
     "blocks": [
      {
       "type": "update",
       "year": "2021",
       "title": "Olanzapine–samidorphan approved",
       "text": "The combination of olanzapine and samidorphan (Lybalvi) was approved by the FDA for schizophrenia and bipolar I disorder in May 2021.",
       "source": "FDA, May 28, 2021"
      }
     ]
    }
   ]
  },
  {
   "title": "Individual agents",
   "sections": [
    {
     "id": "s5-binding",
     "title": "Reading binding profiles",
     "pages": "201, 204–222",
     "blocks": [
      {
       "type": "diagram",
       "label": "Occupancy meter: D2 receptor occupancy",
       "dia": {
        "kind": "occupancy",
        "target": "d2"
       }
      },
      {
       "type": "diagram",
       "label": "Receptor ring: binding profile of clozapine",
       "dia": {
        "kind": "ring",
        "drug": "clozapine"
       }
      }
     ]
    },
    {
     "id": "s5-first-agents",
     "title": "Selected first-generation D2 antagonists",
     "pages": "201–204",
     "blocks": []
    },
    {
     "id": "s5-pines",
     "title": "The pines",
     "pages": "222–234",
     "blocks": [
      {
       "type": "update",
       "year": "2025",
       "title": "Clozapine REMS removed",
       "text": "The FDA eliminated the clozapine Risk Evaluation and Mitigation Strategy (REMS) in 2025, so pharmacies and prescribers no longer have to report absolute neutrophil counts to a REMS program before dispensing. The FDA still advises monitoring ANC according to the prescribing information.",
       "source": "FDA Drug Safety Communication; REMS eliminated effective June 13, 2025"
      }
     ]
    },
    {
     "id": "s5-dones",
     "title": "Many dones and a rone",
     "pages": "234–239",
     "blocks": [
      {
       "type": "update",
       "year": "2025",
       "title": "New approvals for paliperidone and lumateperone",
       "text": "A **6-month** paliperidone palmitate long-acting injection (Invega Hafyera) was approved in August 2021. Lumateperone was approved for **bipolar I and II depression** (monotherapy and adjunct to lithium or valproate) in December 2021 and as an **adjunct for major depressive disorder** in November 2025.",
       "source": "FDA, August 30, 2021; December 2021; November 6, 2025"
      }
     ]
    },
    {
     "id": "s5-pips",
     "title": "Two pips and a rip",
     "pages": "239–240",
     "blocks": [
      {
       "type": "update",
       "year": "2022",
       "title": "Cariprazine approved for adjunctive treatment of depression",
       "text": "Cariprazine was approved by the FDA as an adjunct to antidepressants for major depressive disorder in adults in December 2022.",
       "source": "AbbVie/FDA, December 16, 2022"
      }
     ]
    },
    {
     "id": "s5-others",
     "title": "Pimavanserin and the others",
     "pages": "240–241",
     "blocks": [
      {
       "type": "update",
       "year": "2022",
       "title": "Pimavanserin beyond Parkinson’s disease psychosis",
       "text": "The FDA did not approve pimavanserin for dementia-related psychosis (April 2021) or for Alzheimer disease psychosis (August 2022).",
       "source": "FDA actions reported April 2021 and August 4, 2022"
      }
     ]
    }
   ]
  },
  {
   "title": "Future treatments",
   "sections": [
    {
     "id": "s5-future",
     "title": "New mechanisms for psychosis",
     "pages": "241–243",
     "blocks": [
      {
       "type": "update",
       "year": "2024",
       "title": "Xanomeline–trospium approved; other muscarinic and TAAR1 news",
       "text": "Xanomeline–trospium (Cobenfy) was approved for schizophrenia in adults in September 2024, the first approved drug for schizophrenia whose main mechanism is not D2 blockade. As an add-on to other antipsychotics it did not meet its primary endpoint in the phase III ARISE trial (April 2025). The M4 positive allosteric modulator **emraclidine** failed its phase II EMPOWER trials (November 2024).",
       "source": "FDA, September 26, 2024; Bristol Myers Squibb, April 2025; AbbVie, November 2024"
      },
      {
       "type": "update",
       "year": "2024",
       "title": "TAAR1 and roluperidone setbacks",
       "text": "SEP-363856 (**ulotaront**) did not separate from placebo in the phase III DIAMOND 1 and 2 trials (July 2023), with a high placebo response cited. **Roluperidone** received an FDA complete response letter for negative symptoms of schizophrenia in February 2024, which asked for an additional positive controlled study.",
       "source": "Sumitomo/Otsuka, July 31, 2023; Minerva Neurosciences, February 27, 2024"
      }
     ]
    },
    {
     "id": "s5-summary",
     "title": "Summary",
     "pages": "243",
     "blocks": []
    },
    {
     "id": "s5-vignettes",
     "title": "Clinical vignettes: applying the chapter",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette: the stiff first day",
       "text": "A 19-year-old given IM haloperidol for acute agitation develops sustained neck twisting and upward eye deviation a few hours later.",
       "point": "**Acute dystonia**, typical on first exposure to a D2 blocker without serotonergic or anticholinergic properties. An **IM anticholinergic** nearly always works within about 20 minutes, reflecting the striatal **dopamine–acetylcholine** balance."
      },
      {
       "type": "case",
       "title": "Clinical vignette: pacing the hall",
       "text": "Two weeks after starting aripiprazole, a patient feels an unbearable inner restlessness and cannot stop shifting from foot to foot.",
       "point": "**Akathisia**, the typical motor effect of D2 partial agonists. Anticholinergics help little; **β-blockers**, **benzodiazepines** or **5HT2A antagonism** are the book’s options."
      },
      {
       "type": "case",
       "title": "Clinical vignette: the chewing grandmother",
       "text": "A 72-year-old on a conventional D2 antagonist for many years has constant chewing and tongue protrusion. Her psychiatrist considers stopping the drug.",
       "point": "**TD** from upregulated, supersensitive indirect-pathway D2 receptors (“too much go”). Stopping often causes **immediate worsening** and rarely reverses long-standing TD; a **VMAT2 inhibitor** lowers dopamine without blocking D2. The elderly may reach **25% risk in the first year**."
      },
      {
       "type": "case",
       "title": "Clinical vignette: triglycerides before the scale moves",
       "text": "Two weeks after starting olanzapine, a patient’s fasting triglycerides have doubled although her weight is unchanged.",
       "point": "An early rise in triglycerides signals **insulin resistance** via the hypothetical **“receptor X,”** separate from H1/5HT2C-driven weight gain. Track **BMI, fasting triglycerides, fasting glucose and blood pressure**, and consider a **low-risk** agent."
      },
      {
       "type": "case",
       "title": "Clinical vignette: one drug, three doses",
       "text": "A resident sees quetiapine prescribed at 50 mg for sleep, 300 mg for bipolar depression and 800 mg for schizophrenia, and asks how one drug can do all three.",
       "point": "**Goldilocks and the three bears**: H1 antagonism alone at 50 mg; NET inhibition (norquetiapine), 5HT1A partial agonism and 5HT2A/2C/α2/5HT7 antagonism at 300 mg; D2 occupancy only at 800 mg."
      },
      {
       "type": "case",
       "title": "Clinical vignette: breast discharge on risperidone",
       "text": "A woman with schizophrenia stable on risperidone develops galactorrhea and amenorrhea but does not want to change drugs.",
       "point": "Risperidone **raises prolactin even at low doses**. Lactotroph D2 receptors read D2 **partial agonists** as agonists, so adding one can **reverse** hyperprolactinemia."
      }
     ]
    }
   ]
  }
 ]
});
