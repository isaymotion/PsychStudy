/* Cases & updates scaffold for PsychStudy: section titles and book pages, the chapter's clinical vignettes,
   interactive diagrams and post-publication updates only. The study-guide text is not included.
   Source: Stahl's Essential Psychopharmacology, 5th ed. */
SP.add("ch02", "guide", {
 "parts": [
  {
   "title": "The few targets of many drugs",
   "sections": [
    {
     "id": "s2-targets",
     "title": "Five molecular targets for over 100 drugs",
     "pages": "29–30",
     "blocks": []
    }
   ]
  },
  {
   "title": "Neurotransmitter transporters",
   "sections": [
    {
     "id": "s2-classes",
     "title": "Classification and structure of transporters",
     "pages": "29–31",
     "blocks": []
    },
    {
     "id": "s2-monoamine",
     "title": "Monoamine transporters: SERT, NET and DAT",
     "pages": "31–34",
     "blocks": []
    },
    {
     "id": "s2-other",
     "title": "Other transporters: GABA, glycine and glutamate",
     "pages": "34–35",
     "blocks": [
      {
       "type": "update",
       "year": "2025",
       "title": "Glycine transporter inhibitors in schizophrenia",
       "text": "The most advanced GlyT1 inhibitor, **iclepertin** (BI 425809), was tested for cognitive impairment associated with schizophrenia in the phase III **CONNEX** program. In January 2025 Boehringer Ingelheim reported that the trials **did not meet their primary or key secondary endpoints**. No GlyT1 inhibitor is approved.",
       "source": "Boehringer Ingelheim CONNEX top-line results, January 2025"
      }
     ]
    },
    {
     "id": "s2-missing",
     "title": "Where are the transporters for histamine and neuropeptides?",
     "pages": "35",
     "blocks": []
    },
    {
     "id": "s2-vesicular",
     "title": "Vesicular transporters and the drugs that target them",
     "pages": "35",
     "blocks": [
      {
       "type": "update",
       "year": "2023",
       "title": "Valbenazine for Huntington’s disease chorea",
       "text": "In August 2023 the FDA approved **valbenazine** for **chorea associated with Huntington’s disease**, in addition to tardive dyskinesia.",
       "source": "FDA approval announced by Neurocrine Biosciences, August 2023"
      }
     ]
    }
   ]
  },
  {
   "title": "G-protein-linked receptors and the agonist spectrum",
   "sections": [
    {
     "id": "s2-gpcr",
     "title": "G-protein-linked receptors: structure and function",
     "pages": "36–37",
     "blocks": []
    },
    {
     "id": "s2-spectrum",
     "title": "The agonist spectrum",
     "pages": "36–45",
     "blocks": [
      {
       "type": "diagram",
       "label": "Agonist slider: inverse agonist, antagonist, partial agonist, full agonist",
       "dia": {
        "kind": "spectrum"
       }
      }
     ]
    },
    {
     "id": "s2-receptor-tables",
     "title": "Key G-protein-linked receptors targeted by drugs",
     "pages": "39–40",
     "blocks": [
      {
       "type": "update",
       "year": "2024",
       "title": "A muscarinic agonist is now approved for schizophrenia",
       "text": "Table 2-4 lists M1 and M4 **agonism** as antipsychotic. In September 2024 the FDA approved **xanomeline–trospium** (Cobenfy) for schizophrenia in adults: xanomeline is an M1/M4-preferring muscarinic agonist, and trospium is a peripherally restricted muscarinic antagonist added to reduce peripheral cholinergic side effects. It is the first approved antipsychotic that does not act directly at dopamine D2 receptors.",
       "source": "FDA approval, September 26, 2024"
      },
      {
       "type": "update",
       "year": "2024",
       "title": "MDMA-assisted therapy for PTSD",
       "text": "In August 2024 the FDA issued a **complete response letter** declining to approve MDMA-assisted therapy (midomafetamine) for PTSD and requested an additional phase III trial. MDMA remains unapproved for any indication.",
       "source": "FDA complete response letter to Lykos Therapeutics, August 9, 2024"
      }
     ]
    }
   ]
  },
  {
   "title": "Enzymes as drug targets",
   "sections": [
    {
     "id": "s2-enzymes",
     "title": "Enzyme inhibitors: reversible and irreversible",
     "pages": "45–48",
     "blocks": []
    },
    {
     "id": "s2-cyp",
     "title": "Cytochrome P450 drug-metabolizing enzymes",
     "pages": "49–50",
     "blocks": []
    }
   ]
  },
  {
   "title": "Putting it together",
   "sections": [
    {
     "id": "s2-summary",
     "title": "Summary",
     "pages": "50",
     "blocks": []
    },
    {
     "id": "s2-vignettes",
     "title": "Clinical vignettes: applying the chapter",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette: the “antidepressant” for panic",
       "text": "A patient with panic disorder is surprised to be offered an “antidepressant” and asks whether her doctor thinks she is depressed.",
       "point": "Drugs that block monoamine transporters treat **anxiety disorders**, pain, OCD, PTSD and more. Naming them by mechanism (e.g., **serotonin transport inhibitor**) avoids exactly this confusion."
      },
      {
       "type": "case",
       "title": "Clinical vignette: the partial agonist in two rooms",
       "text": "A student asks how one drug at a receptor could reduce symptoms of excess activity in one patient and of deficient activity in another.",
       "point": "A **partial agonist** acts as a **net antagonist** when natural agonist is abundant and a **net agonist** when it is scarce: the **rheostat** analogy."
      },
      {
       "type": "case",
       "title": "Clinical vignette: high levels at a normal dose",
       "text": "A patient develops marked side effects at a standard dose of a drug that is cleared by CYP2D6.",
       "point": "She may be a **poor or intermediate metabolizer**, with reduced enzyme activity and higher drug levels. **Genotyping**, ideally with **therapeutic drug monitoring**, can guide a lower dose."
      },
      {
       "type": "case",
       "title": "Clinical vignette: one drug, two targets",
       "text": "A resident asks why amphetamine and methylphenidate are grouped together for ADHD yet described differently.",
       "point": "Both act at **DAT and NET**, but **amphetamine** is also a **transported substrate** and acts at **VMAT2**; methylphenidate (like cocaine) acts **only at the transporters**."
      }
     ]
    }
   ]
  }
 ]
});
