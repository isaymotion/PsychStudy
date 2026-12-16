/* Cases & updates scaffold for PsychStudy: section titles and book pages, the chapter's clinical vignettes,
   interactive diagrams and post-publication updates only. The study-guide text is not included.
   Source: Stahl's Essential Psychopharmacology, 5th ed. */
SP.add("ch03", "guide", {
 "parts": [
  {
   "title": "Ligand-gated ion channels",
   "sections": [
    {
     "id": "s3-intro",
     "title": "Two classes of ion channels",
     "pages": "51–53",
     "blocks": []
    },
    {
     "id": "s3-structure",
     "title": "Structure: pentameric and tetrameric channels",
     "pages": "53–56",
     "blocks": []
    },
    {
     "id": "s3-drugs",
     "title": "Drugs that act directly at ligand-gated channels",
     "pages": "55",
     "blocks": [
      {
       "type": "update",
       "year": "2023",
       "title": "An oral neuroactive steroid for postpartum depression",
       "text": "In August 2023 the FDA approved **zuranolone**, an oral GABA-A positive allosteric modulator (neuroactive steroid), as the first **oral** treatment for **postpartum depression** in adults, given as a 14-day course.",
       "source": "FDA approval, August 4, 2023"
      },
      {
       "type": "update",
       "year": "2022",
       "title": "Dextromethorphan for depression",
       "text": "In August 2022 the FDA approved **dextromethorphan–bupropion** (Auvelity) for **major depressive disorder** in adults. Dextromethorphan is an NMDA receptor antagonist; bupropion is added partly to slow dextromethorphan’s metabolism by CYP2D6.",
       "source": "FDA approval, August 2022"
      },
      {
       "type": "update",
       "year": "2025",
       "title": "Esketamine as monotherapy",
       "text": "Esketamine nasal spray (Spravato), the S-enantiomer of ketamine, was approved in 2019 as an add-on for treatment-resistant depression. In January 2025 the FDA approved it as **monotherapy** for adults with treatment-resistant depression.",
       "source": "FDA approval, January 2025"
      },
      {
       "type": "update",
       "year": "2024",
       "title": "Dextromethadone (esmethadone) development stopped",
       "text": "In December 2024 Relmada halted its phase III trials of **esmethadone** (dextromethadone, REL-1017) as adjunctive treatment for major depression after interim results showed little chance of success; it is not approved.",
       "source": "Relmada Therapeutics, December 2024"
      }
     ]
    },
    {
     "id": "s3-spectrum",
     "title": "The agonist spectrum at ion channels",
     "pages": "56–62",
     "blocks": []
    },
    {
     "id": "s3-states",
     "title": "Five states of ligand-gated channels, and nicotine",
     "pages": "63–64",
     "blocks": []
    },
    {
     "id": "s3-pam",
     "title": "Allosteric modulation: PAMs and NAMs",
     "pages": "64–66",
     "blocks": []
    }
   ]
  },
  {
   "title": "Voltage-sensitive ion channels",
   "sections": [
    {
     "id": "s3-ap",
     "title": "The action potential",
     "pages": "66–67",
     "blocks": []
    },
    {
     "id": "s3-vssc",
     "title": "Voltage-sensitive sodium channels (VSSCs)",
     "pages": "67–70",
     "blocks": []
    },
    {
     "id": "s3-vscc",
     "title": "Voltage-sensitive calcium channels (VSCCs)",
     "pages": "70–73",
     "blocks": []
    }
   ]
  },
  {
   "title": "Putting it together",
   "sections": [
    {
     "id": "s3-together",
     "title": "Ion channels working together in neurotransmission",
     "pages": "73–76",
     "blocks": []
    },
    {
     "id": "s3-summary",
     "title": "Summary",
     "pages": "76",
     "blocks": []
    },
    {
     "id": "s3-vignettes",
     "title": "Clinical vignettes: applying the chapter",
     "blocks": [
      {
       "type": "case",
       "title": "Clinical vignette: fast versus slow",
       "text": "A patient with an anxiety disorder notices that a benzodiazepine calmed her within the hour, while the SSRI started the same week has not yet helped. She asks why.",
       "point": "Drugs at **ionotropic receptors** change ion flow at once, so onset can be **almost immediate**. Many drugs at **G-protein-linked** receptors work through **signal transduction** cascades, with effects on mood that are **delayed**."
      },
      {
       "type": "case",
       "title": "Clinical vignette: a pack a day",
       "text": "A smoker says he lights up about every 45 minutes while awake and feels he “needs” the next cigarette just as the last one wears off.",
       "point": "Nicotine, unlike acetylcholine, is not hydrolyzed by acetylcholinesterase: it **desensitizes** nicotinic receptors within about one cigarette and **inactivates** them for about the interval between cigarettes. The partial agonist **varenicline** treats smoking cessation."
      },
      {
       "type": "case",
       "title": "Clinical vignette: a seizure drug for pain",
       "text": "A patient asks why an anticonvulsant has been prescribed for her neuropathic pain.",
       "point": "**Gabapentin and pregabalin** bind the **α2δ** subunit of presynaptic N and P/Q **VSCCs**. Keeping vesicles tethered can reduce release in states of **excessive neurotransmission** such as pain, seizures, mania or anxiety."
      },
      {
       "type": "case",
       "title": "Clinical vignette: the open-channel blocker",
       "text": "A student asks why ketamine affects active glutamate synapses more than quiet ones.",
       "point": "**Ketamine and PCP** bind **inside** the NMDA receptor’s calcium channel and can enter only **when the channel is open**, then prevent glutamate/glycine cotransmission from opening it."
      }
     ]
    }
   ]
  }
 ]
});
