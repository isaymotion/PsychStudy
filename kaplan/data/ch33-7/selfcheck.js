/* Self-check scaffold for PsychStudy: section titles, chapter cases and post-publication updates only.
   The study-guide text is not included. Check-yourself questions and visual summaries come from learning.js.
   Source: Kaplan & Sadock's Synopsis of Psychiatry, 12th ed. */
KS.add("ch33-7", "guide", {
 "parts": [
  {
   "title": "Genetic epidemiology and linkage",
   "sections": [
    {
     "id": "s337-epi",
     "title": "Neurogenetics: why map genes, and genetic epidemiologic approaches (family, twin and adoption studies)",
     "blocks": []
    },
    {
     "id": "s337-link",
     "title": "Basic concepts of gene mapping: recombination, linkage and LOD scores",
     "blocks": []
    },
    {
     "id": "s337-ld",
     "title": "Linkage disequilibrium and genetic markers (SSLPs/STRs, SNPs, CNVs)",
     "blocks": [
      {
       "type": "update",
       "year": 2008,
       "title": "Correction: r2 and D′",
       "text": "The chapter says that r2, unlike D′, does not depend on allele frequencies, and it describes r2 as the gap between observed and expected haplotype frequencies. Both points are reversed or mislabeled. The gap between the observed frequency of a two-locus haplotype and the frequency expected if the alleles were independent is **D**. **D′** divides D by its largest possible value for the observed allele frequencies, so it always runs from **-1 to 1** whatever the frequencies (though it is not fully independent of them). **r2** is the **squared correlation** between alleles at the two loci; its **maximum depends on the allele frequencies** at both loci, so two markers with very different frequencies can show D′ near 1 but a low r2. r2 matters for association studies because the chi-square test of association equals the sample size times r2, so it tracks how well one marker stands in for another.",
       "source": "VanLiere JM, Rosenberg NA, Mathematical properties of the r2 measure of linkage disequilibrium, Theor Popul Biol 2008 (PMC)"
      }
     ]
    }
   ]
  },
  {
   "title": "Mapping strategies",
   "sections": [
    {
     "id": "s337-ped",
     "title": "Mapping strategies: pedigree analysis and affected sib-pair analysis",
     "blocks": []
    },
    {
     "id": "s337-assoc",
     "title": "Association studies, statistical considerations and genome-wide significance",
     "blocks": [
      {
       "type": "update",
       "year": 2008,
       "title": "The genome-wide significance threshold used today",
       "text": "The chapter puts genome-wide significance at a p value below about **10 to the minus 7**. For genome-wide association studies of common variants, the threshold in general use is **p < 5 × 10 to the minus 8**. It was first proposed by **Risch and Merikangas (1996)** after many false-positive candidate-gene reports, and near-identical values were then estimated by the International HapMap Consortium (2005), Dudbridge and Gusnanto (2008) and Pe'er and colleagues (2008); it equals a Bonferroni correction for about **1 million** independent common variants. A looser **5 × 10 to the minus 7**, first suggested by the Wellcome Trust Case Control Consortium (2007), finds more true signals in very large studies at the cost of more false positives. Some authors argue for **population-specific** thresholds because linkage disequilibrium differs by ancestry; studies of rare variants use stricter cut-offs.",
       "source": "Chen Z, Boehnke M, Wen X, Mukherjee B, Revisiting the genome-wide significance threshold for common variant GWAS, G3 2021 (PMC); Dudbridge F, Gusnanto A, Estimation of significance thresholds for genomewide association scans, Genet Epidemiol 2008 (PMC)"
      }
     ]
    }
   ]
  },
  {
   "title": "Defining phenotypes",
   "sections": [
    {
     "id": "s337-pheno",
     "title": "Defining phenotypes for mapping studies; categorical phenotypes",
     "blocks": []
    },
    {
     "id": "s337-endo",
     "title": "Continuous phenotypes and endophenotypes; animal models",
     "blocks": []
    }
   ]
  }
 ]
});
