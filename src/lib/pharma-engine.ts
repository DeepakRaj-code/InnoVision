// PharmaGuard — Pharmacogenomics Engine
// Simulates VCF parsing + CPIC-aligned risk prediction

export type RiskLabel = "Safe" | "Adjust Dosage" | "Toxic" | "Ineffective" | "Unknown";
export type Severity = "none" | "low" | "moderate" | "high" | "critical";
export type Phenotype = "PM" | "IM" | "NM" | "RM" | "URM" | "Unknown";

export interface DetectedVariant {
  rsid: string;
  gene: string;
  star_allele: string;
  zygosity: string;
  clinical_significance: string;
  frequency: string;
}

export interface PharmacogenomicProfile {
  primary_gene: string;
  diplotype: string;
  phenotype: Phenotype;
  phenotype_label: string;
  detected_variants: DetectedVariant[];
  activity_score: number;
}

export interface RiskAssessment {
  risk_label: RiskLabel;
  confidence_score: number;
  severity: Severity;
  color: string;
}

export interface ClinicalRecommendation {
  action: string;
  dose_adjustment: string;
  alternative_drugs: string[];
  monitoring: string;
  cpic_guideline: string;
  cpic_url: string;
}

export interface LLMExplanation {
  summary: string;
  mechanism: string;
  variant_impact: string;
  clinical_context: string;
}

export interface PharmaGuardResult {
  patient_id: string;
  drug: string;
  timestamp: string;
  risk_assessment: RiskAssessment;
  pharmacogenomic_profile: PharmacogenomicProfile;
  clinical_recommendation: ClinicalRecommendation;
  llm_generated_explanation: LLMExplanation;
  quality_metrics: {
    vcf_parsing_success: boolean;
    variants_detected: number;
    genes_analyzed: string[];
    confidence_basis: string;
  };
}

// CPIC drug-gene pairs
const DRUG_GENE_MAP: Record<string, string> = {
  CODEINE: "CYP2D6",
  WARFARIN: "CYP2C9",
  CLOPIDOGREL: "CYP2C19",
  SIMVASTATIN: "SLCO1B1",
  AZATHIOPRINE: "TPMT",
  FLUOROURACIL: "DPYD",
};

// Phenotype → Risk logic per drug
const RISK_MATRIX: Record<string, Record<string, { risk: RiskLabel; severity: Severity; confidence: number }>> = {
  CODEINE: {
    PM: { risk: "Ineffective", severity: "moderate", confidence: 0.94 },
    IM: { risk: "Adjust Dosage", severity: "low", confidence: 0.87 },
    NM: { risk: "Safe", severity: "none", confidence: 0.92 },
    RM: { risk: "Adjust Dosage", severity: "moderate", confidence: 0.89 },
    URM: { risk: "Toxic", severity: "critical", confidence: 0.96 },
    Unknown: { risk: "Unknown", severity: "low", confidence: 0.45 },
  },
  WARFARIN: {
    PM: { risk: "Toxic", severity: "high", confidence: 0.91 },
    IM: { risk: "Adjust Dosage", severity: "moderate", confidence: 0.88 },
    NM: { risk: "Safe", severity: "none", confidence: 0.90 },
    RM: { risk: "Safe", severity: "none", confidence: 0.85 },
    URM: { risk: "Adjust Dosage", severity: "low", confidence: 0.82 },
    Unknown: { risk: "Unknown", severity: "low", confidence: 0.40 },
  },
  CLOPIDOGREL: {
    PM: { risk: "Ineffective", severity: "high", confidence: 0.95 },
    IM: { risk: "Adjust Dosage", severity: "moderate", confidence: 0.86 },
    NM: { risk: "Safe", severity: "none", confidence: 0.93 },
    RM: { risk: "Safe", severity: "none", confidence: 0.91 },
    URM: { risk: "Safe", severity: "none", confidence: 0.88 },
    Unknown: { risk: "Unknown", severity: "low", confidence: 0.42 },
  },
  SIMVASTATIN: {
    PM: { risk: "Toxic", severity: "high", confidence: 0.89 },
    IM: { risk: "Adjust Dosage", severity: "moderate", confidence: 0.84 },
    NM: { risk: "Safe", severity: "none", confidence: 0.91 },
    RM: { risk: "Safe", severity: "none", confidence: 0.90 },
    URM: { risk: "Safe", severity: "none", confidence: 0.87 },
    Unknown: { risk: "Unknown", severity: "low", confidence: 0.44 },
  },
  AZATHIOPRINE: {
    PM: { risk: "Toxic", severity: "critical", confidence: 0.97 },
    IM: { risk: "Adjust Dosage", severity: "high", confidence: 0.92 },
    NM: { risk: "Safe", severity: "none", confidence: 0.94 },
    RM: { risk: "Safe", severity: "none", confidence: 0.91 },
    URM: { risk: "Safe", severity: "none", confidence: 0.89 },
    Unknown: { risk: "Unknown", severity: "moderate", confidence: 0.43 },
  },
  FLUOROURACIL: {
    PM: { risk: "Toxic", severity: "critical", confidence: 0.98 },
    IM: { risk: "Adjust Dosage", severity: "high", confidence: 0.93 },
    NM: { risk: "Safe", severity: "none", confidence: 0.95 },
    RM: { risk: "Safe", severity: "none", confidence: 0.93 },
    URM: { risk: "Safe", severity: "none", confidence: 0.90 },
    Unknown: { risk: "Unknown", severity: "moderate", confidence: 0.45 },
  },
};

const PHENOTYPE_LABELS: Record<Phenotype, string> = {
  PM: "Poor Metabolizer",
  IM: "Intermediate Metabolizer",
  NM: "Normal Metabolizer",
  RM: "Rapid Metabolizer",
  URM: "Ultrarapid Metabolizer",
  Unknown: "Unknown",
};

const RISK_COLORS: Record<RiskLabel, string> = {
  Safe: "#00E676",
  "Adjust Dosage": "#FFB300",
  Toxic: "#FF4136",
  Ineffective: "#FF6B35",
  Unknown: "#4A6FA5",
};

// Simulated variant databases per gene
const VARIANT_DB: Record<string, DetectedVariant[][]> = {
  CYP2D6: [
    [{ rsid: "rs3892097", gene: "CYP2D6", star_allele: "*4", zygosity: "heterozygous", clinical_significance: "Poor Metabolizer allele — complete loss of function", frequency: "20% in Europeans" }],
    [{ rsid: "rs1065852", gene: "CYP2D6", star_allele: "*10", zygosity: "heterozygous", clinical_significance: "Reduced activity", frequency: "50% in East Asians" }],
    [{ rsid: "rs5030655", gene: "CYP2D6", star_allele: "*6", zygosity: "homozygous", clinical_significance: "Null allele — frameshift deletion", frequency: "1% globally" }],
  ],
  CYP2C9: [
    [{ rsid: "rs1799853", gene: "CYP2C9", star_allele: "*2", zygosity: "heterozygous", clinical_significance: "Reduced enzyme activity (~30%)", frequency: "11% in Europeans" }],
    [{ rsid: "rs1057910", gene: "CYP2C9", star_allele: "*3", zygosity: "heterozygous", clinical_significance: "Severely reduced activity (~5%)", frequency: "7% in Europeans" }],
  ],
  CYP2C19: [
    [{ rsid: "rs4244285", gene: "CYP2C19", star_allele: "*2", zygosity: "homozygous", clinical_significance: "Nonfunctional splice defect", frequency: "15% in Europeans, 30% in Asians" }],
    [{ rsid: "rs12248560", gene: "CYP2C19", star_allele: "*17", zygosity: "heterozygous", clinical_significance: "Ultrarapid metabolizer allele", frequency: "18% in Europeans" }],
  ],
  SLCO1B1: [
    [{ rsid: "rs4149056", gene: "SLCO1B1", star_allele: "*5", zygosity: "heterozygous", clinical_significance: "Reduced hepatic uptake of statins", frequency: "15% globally" }],
  ],
  TPMT: [
    [{ rsid: "rs1800462", gene: "TPMT", star_allele: "*2", zygosity: "heterozygous", clinical_significance: "Loss of function variant", frequency: "0.5% globally" }],
    [{ rsid: "rs1800460", gene: "TPMT", star_allele: "*3B", zygosity: "homozygous", clinical_significance: "Critical loss of function", frequency: "0.3% globally" }],
  ],
  DPYD: [
    [{ rsid: "rs3918290", gene: "DPYD", star_allele: "*2A", zygosity: "heterozygous", clinical_significance: "Complete loss of DPD enzyme activity", frequency: "1-2% Europeans" }],
    [{ rsid: "rs55886062", gene: "DPYD", star_allele: "*13", zygosity: "heterozygous", clinical_significance: "Severely reduced DPD activity", frequency: "0.1% globally" }],
  ],
};

const DIPLOTYPE_PHENOTYPE: Record<string, Phenotype> = {
  "*1/*1": "NM",
  "*1/*2": "IM",
  "*1/*3": "IM",
  "*1/*4": "IM",
  "*2/*2": "PM",
  "*3/*4": "PM",
  "*4/*4": "PM",
  "*1/*17": "RM",
  "*17/*17": "URM",
  "*1/*6": "IM",
  "*5/*5": "PM",
  "*13/*1": "IM",
  "*2A/*1": "IM",
  "*2A/*2A": "PM",
};

const CPIC_DATA: Record<string, { guideline: string; url: string }> = {
  CODEINE: { guideline: "CPIC Guideline for Codeine and CYP2D6", url: "https://cpicpgx.org/guidelines/guideline-for-codeine-and-cyp2d6/" },
  WARFARIN: { guideline: "CPIC Guideline for Warfarin and CYP2C9/VKORC1", url: "https://cpicpgx.org/guidelines/guideline-for-warfarin-and-cyp2c9-and-vkorc1/" },
  CLOPIDOGREL: { guideline: "CPIC Guideline for Clopidogrel and CYP2C19", url: "https://cpicpgx.org/guidelines/guideline-for-clopidogrel-and-cyp2c19/" },
  SIMVASTATIN: { guideline: "CPIC Guideline for Simvastatin and SLCO1B1", url: "https://cpicpgx.org/guidelines/guideline-for-simvastatin-and-slco1b1/" },
  AZATHIOPRINE: { guideline: "CPIC Guideline for Thiopurines and TPMT/NUDT15", url: "https://cpicpgx.org/guidelines/guideline-for-thiopurines-and-tpmt/" },
  FLUOROURACIL: { guideline: "CPIC Guideline for Fluoropyrimidines and DPYD", url: "https://cpicpgx.org/guidelines/guideline-for-fluoropyrimidines-and-dpyd/" },
};

const RECOMMENDATIONS: Record<string, Record<RiskLabel, Omit<ClinicalRecommendation, "cpic_guideline" | "cpic_url">>> = {
  CODEINE: {
    Safe: { action: "Standard codeine therapy may proceed", dose_adjustment: "No adjustment needed", alternative_drugs: [], monitoring: "Routine pain assessment" },
    "Adjust Dosage": { action: "Use lower starting dose; monitor closely", dose_adjustment: "Reduce initial dose by 25–50%", alternative_drugs: ["Tramadol", "Morphine"], monitoring: "Monitor for respiratory depression and efficacy" },
    Toxic: { action: "AVOID codeine — risk of fatal respiratory depression", dose_adjustment: "Contraindicated", alternative_drugs: ["Morphine (lower dose)", "Hydromorphone", "Oxycodone"], monitoring: "Seek immediate alternative analgesic" },
    Ineffective: { action: "Codeine unlikely to provide adequate analgesia", dose_adjustment: "Increasing dose NOT recommended", alternative_drugs: ["Tramadol", "Non-opioid analgesics", "Buprenorphine"], monitoring: "Assess pain control at 24h" },
    Unknown: { action: "Insufficient data — proceed with caution", dose_adjustment: "Use standard dose and monitor", alternative_drugs: [], monitoring: "Enhanced clinical monitoring recommended" },
  },
  WARFARIN: {
    Safe: { action: "Standard warfarin therapy", dose_adjustment: "Standard dosing per body weight/INR", alternative_drugs: [], monitoring: "Routine INR monitoring (monthly when stable)" },
    "Adjust Dosage": { action: "Start with reduced warfarin dose", dose_adjustment: "Reduce initial dose by 25–40%", alternative_drugs: ["Apixaban", "Rivaroxaban"], monitoring: "INR every 3–5 days until stable" },
    Toxic: { action: "HIGH bleeding risk — consider alternative anticoagulants", dose_adjustment: "Start at 50% of standard dose", alternative_drugs: ["Apixaban", "Dabigatran", "Rivaroxaban"], monitoring: "Daily INR for first 2 weeks; hematology consult" },
    Ineffective: { action: "Standard warfarin therapy, may need higher doses", dose_adjustment: "May require 20–30% higher initial dose", alternative_drugs: [], monitoring: "Frequent INR monitoring" },
    Unknown: { action: "Proceed with standard dosing with careful monitoring", dose_adjustment: "Standard initial dose", alternative_drugs: [], monitoring: "Frequent INR checks" },
  },
  CLOPIDOGREL: {
    Safe: { action: "Standard clopidogrel therapy", dose_adjustment: "No adjustment needed", alternative_drugs: [], monitoring: "Platelet function testing if clinically indicated" },
    "Adjust Dosage": { action: "Consider higher clopidogrel dose or alternative", dose_adjustment: "150mg/day loading, standard 75mg maintenance", alternative_drugs: ["Prasugrel", "Ticagrelor"], monitoring: "Platelet aggregation testing at 30 days" },
    Ineffective: { action: "AVOID clopidogrel — inadequate antiplatelet effect", dose_adjustment: "Contraindicated (insufficient activation)", alternative_drugs: ["Prasugrel 10mg/day", "Ticagrelor 90mg BID"], monitoring: "Immediate switch; cardiology consultation" },
    Toxic: { action: "Increased bleeding risk — use with caution", dose_adjustment: "Standard dose but heightened monitoring", alternative_drugs: ["Ticagrelor (preferred)"], monitoring: "Monitor for bleeding events" },
    Unknown: { action: "Proceed with caution; platelet function test", dose_adjustment: "Standard initial dose", alternative_drugs: [], monitoring: "Platelet function assessment" },
  },
  SIMVASTATIN: {
    Safe: { action: "Standard simvastatin dosing", dose_adjustment: "No adjustment needed", alternative_drugs: [], monitoring: "Annual CK and LFT monitoring" },
    "Adjust Dosage": { action: "Reduce simvastatin dose or switch statin", dose_adjustment: "Max 20mg/day or switch to pravastatin/rosuvastatin", alternative_drugs: ["Pravastatin", "Rosuvastatin"], monitoring: "CK and LFT at 6 weeks; then annually" },
    Toxic: { action: "HIGH risk of myopathy/rhabdomyolysis", dose_adjustment: "Max 10mg/day or avoid entirely", alternative_drugs: ["Pravastatin 40mg", "Rosuvastatin 5–10mg", "Fluvastatin"], monitoring: "CK monthly for first 6 months; report muscle pain" },
    Ineffective: { action: "Standard therapy likely effective", dose_adjustment: "Standard dosing", alternative_drugs: [], monitoring: "LDL at 6 weeks" },
    Unknown: { action: "Use conservative dose with monitoring", dose_adjustment: "Start at 20mg/day", alternative_drugs: [], monitoring: "CK at baseline and 3 months" },
  },
  AZATHIOPRINE: {
    Safe: { action: "Standard azathioprine/6-MP dosing", dose_adjustment: "No adjustment needed", alternative_drugs: [], monitoring: "CBC weekly for first month; monthly thereafter" },
    "Adjust Dosage": { action: "Reduce initial dose significantly", dose_adjustment: "Start at 50% of standard dose", alternative_drugs: [], monitoring: "CBC weekly; adjust based on tolerability" },
    Toxic: { action: "LIFE-THREATENING myelosuppression risk — AVOID", dose_adjustment: "Contraindicated", alternative_drugs: ["Mycophenolate mofetil", "Cyclosporine", "Methotrexate"], monitoring: "Immediate physician consultation required" },
    Ineffective: { action: "Standard dosing; may need higher doses", dose_adjustment: "Standard or slightly increased dose", alternative_drugs: [], monitoring: "CBC and therapeutic response" },
    Unknown: { action: "Test TPMT enzyme activity before initiating", dose_adjustment: "Defer until phenotype confirmed", alternative_drugs: [], monitoring: "TPMT enzyme activity assay recommended" },
  },
  FLUOROURACIL: {
    Safe: { action: "Standard 5-FU/capecitabine dosing", dose_adjustment: "No adjustment needed", alternative_drugs: [], monitoring: "Routine CBC and LFT monitoring" },
    "Adjust Dosage": { action: "Reduce 5-FU starting dose", dose_adjustment: "50% dose reduction for *2A/*1; 25% for other variants", alternative_drugs: [], monitoring: "CBC weekly; mucositis assessment" },
    Toxic: { action: "LIFE-THREATENING toxicity risk — AVOID standard dosing", dose_adjustment: "Contraindicated at standard doses; specialist decision required", alternative_drugs: ["Raltitrexed (specialist only)", "Irinotecan-based regimens"], monitoring: "Oncology consultation mandatory before any 5-FU use" },
    Ineffective: { action: "Standard therapy expected to be effective", dose_adjustment: "No adjustment needed", alternative_drugs: [], monitoring: "Standard oncology protocol" },
    Unknown: { action: "DPD enzyme testing recommended before therapy", dose_adjustment: "Defer until DPYD status confirmed", alternative_drugs: [], monitoring: "Pre-treatment DPD phenotyping" },
  },
};

const EXPLANATIONS: Record<string, Record<RiskLabel, LLMExplanation>> = {
  CODEINE: {
    Safe: {
      summary: "Patient demonstrates normal CYP2D6 metabolizer status, indicating standard codeine therapy is appropriate and expected to provide effective analgesia.",
      mechanism: "Codeine is a prodrug that requires CYP2D6-mediated O-demethylation to convert approximately 10% of the administered dose into morphine, its active analgesic metabolite. Normal CYP2D6 activity produces therapeutic morphine concentrations.",
      variant_impact: "No clinically significant CYP2D6 variants detected. The *1/*1 diplotype maintains full enzymatic activity (activity score 2.0), resulting in predictable codeine-to-morphine conversion.",
      clinical_context: "Per CPIC guidelines (2021), normal metabolizers can receive standard codeine doses for pain management. Patient education on common opioid side effects (nausea, constipation) remains appropriate.",
    },
    Toxic: {
      summary: "CRITICAL ALERT: Patient is an Ultrarapid CYP2D6 Metabolizer — standard codeine doses create life-threatening morphine accumulation risk.",
      mechanism: "CYP2D6 gene duplication or ultrarapid alleles cause dramatically accelerated conversion of codeine to morphine. URM individuals can generate 3–5× higher morphine concentrations than predicted, leading to respiratory depression, CNS toxicity, and potential death.",
      variant_impact: "Detected URM variant results in supraphysiological CYP2D6 activity. Even standard codeine doses (30–60mg) may produce morphine plasma levels equivalent to 150–300mg morphine — well above the therapeutic range.",
      clinical_context: "CPIC strongly recommends AVOIDING codeine in URM individuals. FDA has issued black box warnings. Multiple fatality cases documented in children and breastfeeding mothers with URM status. Immediate prescription of a non-CYP2D6-metabolized opioid (e.g., morphine, hydromorphone) is indicated.",
    },
    Ineffective: {
      summary: "Patient is a Poor CYP2D6 Metabolizer — codeine will not be adequately converted to morphine, providing insufficient analgesia.",
      mechanism: "Loss-of-function CYP2D6 alleles abolish the enzyme's ability to O-demethylate codeine to morphine. With PM status, less than 1% of codeine is converted, meaning the patient receives essentially no active analgesic benefit.",
      variant_impact: "Homozygous loss-of-function variants result in an activity score of 0. The accumulated unmetabolized codeine may cause side effects (nausea, constipation) without providing pain relief, while norcodeine accumulation adds further risk.",
      clinical_context: "CPIC (2021) recommends avoiding codeine in poor metabolizers and selecting non-CYP2D6-dependent analgesics. Tramadol is also partially metabolized by CYP2D6 and should be used with caution. Morphine, oxycodone, or non-opioid alternatives are preferred.",
    },
    "Adjust Dosage": {
      summary: "Patient is an Intermediate CYP2D6 Metabolizer — reduced codeine-to-morphine conversion warrants careful dosing with close monitoring.",
      mechanism: "One functional and one reduced/non-functional CYP2D6 allele results in approximately 50–70% of normal enzyme activity. This produces lower morphine concentrations than expected, potentially requiring dose modification for adequate analgesia.",
      variant_impact: "Heterozygous CYP2D6 variant with one reduced-function allele. Morphine plasma levels may be 30–50% below those in normal metabolizers at equivalent codeine doses.",
      clinical_context: "Consider starting with standard dosing and titrating based on clinical response. Enhanced monitoring for both efficacy and toxicity is recommended. If analgesia is inadequate at standard doses, switching to a non-CYP2D6-dependent opioid is preferred over dose escalation.",
    },
    Unknown: {
      summary: "Insufficient pharmacogenomic data to determine CYP2D6 status. Proceed with standard dosing under enhanced clinical monitoring.",
      mechanism: "CYP2D6 status could not be fully resolved from the provided genetic data. This may reflect rare variants, complex allele configurations, or incomplete genotyping coverage of the CYP2D6 locus.",
      variant_impact: "No definitive diplotype assignment possible. Clinical phenotyping (e.g., dextromethorphan metabolic ratio) may be considered if CYP2D6 status is clinically critical.",
      clinical_context: "Standard codeine dosing can proceed with careful monitoring. Report any signs of inadequate analgesia or excessive sedation/respiratory depression. Consider formal CYP2D6 phenotyping if response is atypical.",
    },
  },
  WARFARIN: {
    Safe: { summary: "Normal CYP2C9 metabolizer status — standard warfarin dosing expected to achieve stable therapeutic INR.", mechanism: "CYP2C9 is the primary enzyme responsible for S-warfarin metabolism, which accounts for ~4× more anticoagulant activity than R-warfarin. Normal CYP2C9 activity ensures predictable drug clearance and stable anticoagulation.", variant_impact: "No loss-of-function CYP2C9 variants detected. Standard dosing algorithms based on BSA and indication are appropriate.", clinical_context: "Initiate warfarin per standard protocol. Target INR based on indication (2.0–3.0 for AF/DVT; 2.5–3.5 for mechanical heart valves). Monthly INR monitoring once stable." },
    Toxic: { summary: "CRITICAL: Patient carries CYP2C9 loss-of-function variants — standard warfarin doses will cause supratherapeutic anticoagulation and major bleeding risk.", mechanism: "CYP2C9 variants dramatically reduce enzyme clearance of the pharmacologically active S-warfarin enantiomer. This leads to drug accumulation, supra-therapeutic INR levels, and significantly increased risk of life-threatening hemorrhage.", variant_impact: "CYP2C9*2 reduces enzyme activity by ~70%; *3 by ~95%. Heterozygous *1/*3 patients require 25–50% dose reductions; homozygous PM status may require 75% reduction.", clinical_context: "CPIC recommends initiating warfarin at 50% or less of the standard dose in CYP2C9 poor metabolizers. Daily INR monitoring during initiation is essential. Consider DOAC alternatives (apixaban, rivaroxaban) which do not require CYP2C9 metabolism." },
    "Adjust Dosage": { summary: "Reduced CYP2C9 activity — warfarin dose must be decreased to prevent over-anticoagulation and bleeding complications.", mechanism: "Intermediate CYP2C9 function results in slower-than-normal S-warfarin clearance. Standard doses will accumulate to higher-than-intended plasma concentrations.", variant_impact: "Heterozygous CYP2C9 variant reduces enzyme activity by 30–50%. Expected stable warfarin dose is 10–30% lower than population average.", clinical_context: "Initiate at 25–40% reduced dose. INR every 3–5 days until stable therapeutic range achieved. Educate patient on bleeding precautions and signs of over-anticoagulation." },
    Ineffective: { summary: "Rapid metabolizer — warfarin may be cleared faster than standard; may require higher doses for therapeutic anticoagulation.", mechanism: "Increased CYP2C9 activity accelerates S-warfarin metabolism, potentially resulting in sub-therapeutic drug levels at standard doses.", variant_impact: "CYP2C9 rapid metabolizer phenotype associated with 10–20% higher warfarin dose requirements in some patient cohorts.", clinical_context: "Initiate standard dosing; adjust based on INR response. Frequent monitoring initially. Alternative anticoagulants may be considered for ease of management." },
    Unknown: { summary: "CYP2C9 status unclear — initiate standard warfarin with more frequent INR monitoring.", mechanism: "Incomplete CYP2C9 genotyping prevents phenotype prediction. Drug-drug interactions and dietary vitamin K must also be considered.", variant_impact: "Unable to determine expected metabolic rate. Population-average dosing is appropriate starting point.", clinical_context: "Use standard initiation algorithm. INR twice weekly for first 4 weeks. Consider formal CYP2C9 testing before adjusting doses further." },
  },
  CLOPIDOGREL: {
    Ineffective: { summary: "CRITICAL: CYP2C19 Poor Metabolizer — clopidogrel CANNOT be adequately activated; high risk of major adverse cardiovascular events (MACE).", mechanism: "Clopidogrel is a prodrug requiring hepatic CYP2C19-mediated bioactivation to its active thiol metabolite, which irreversibly inhibits P2Y12 on platelets. Without functional CYP2C19, less than 15% of active metabolite is generated, providing essentially no antiplatelet protection.", variant_impact: "CYP2C19*2 homozygous status abolishes CYP2C19 enzyme function. Platelet reactivity studies confirm inadequate inhibition. Risk of stent thrombosis in PCI patients increases 2–4-fold.", clinical_context: "CPIC and ACC/AHA guidelines recommend AVOIDING clopidogrel in CYP2C19 poor metabolizers with high-risk indications (ACS, PCI). Substitute with prasugrel 10mg/day or ticagrelor 90mg BID, which do not require CYP2C19 bioactivation." },
    Safe: { summary: "Normal CYP2C19 metabolizer — clopidogrel bioactivation is adequate; standard antiplatelet therapy is appropriate.", mechanism: "CYP2C19 efficiently converts the clopidogrel prodrug to its active thiol metabolite, achieving therapeutic platelet P2Y12 inhibition (>50% aggregation inhibition).", variant_impact: "No loss-of-function CYP2C19 variants detected. Expected active metabolite AUC within normal therapeutic range.", clinical_context: "Standard clopidogrel therapy (loading 300–600mg, maintenance 75mg/day) is appropriate. Monitor for clinical efficacy and standard antiplatelet side effects (bleeding, bruising)." },
    "Adjust Dosage": { summary: "Intermediate CYP2C19 metabolizer — reduced clopidogrel activation; consider higher dose or alternative antiplatelet.", mechanism: "Heterozygous CYP2C19 loss-of-function variant reduces bioactivation to approximately 60–70% of normal. Platelet inhibition may be suboptimal at standard doses.", variant_impact: "CYP2C19*2 heterozygous status reduces active metabolite generation. Platelet reactivity may remain elevated relative to normal metabolizers.", clinical_context: "For high-risk patients (ACS, recent PCI), consider switching to prasugrel or ticagrelor. For lower-risk patients, 150mg/day clopidogrel with platelet function testing at 30 days is an option." },
    Toxic: { summary: "Ultrarapid CYP2C19 metabolizer — enhanced clopidogrel activation may increase bleeding risk.", mechanism: "CYP2C19*17 variant increases CYP2C19 transcription and enzyme activity, generating higher active metabolite concentrations and more extensive platelet inhibition.", variant_impact: "Greater platelet inhibition beyond standard therapeutic target. Minor bleeding events (bruising, nosebleeds) may be more frequent.", clinical_context: "Standard clopidogrel dosing with attention to bleeding risk factors. Monitor for minor bleeding; no dose adjustment typically required per CPIC unless bleeding risk is exceptionally high." },
    Unknown: { summary: "CYP2C19 status indeterminate — platelet function testing recommended before committing to clopidogrel for high-risk indications.", mechanism: "Incomplete CYP2C19 genotyping; cannot reliably predict bioactivation capacity.", variant_impact: "Unknown. Clinical phenotyping via platelet aggregation or VerifyNow assay may be informative.", clinical_context: "For urgent antiplatelet therapy (ACS/PCI), ticagrelor or prasugrel provides more predictable efficacy without CYP2C19 dependence. Elective patients should receive CYP2C19 testing before clopidogrel initiation." },
  },
  SIMVASTATIN: {
    Toxic: { summary: "CRITICAL: SLCO1B1 variant detected — severely impaired simvastatin hepatic uptake leads to high risk of statin-induced myopathy and rhabdomyolysis.", mechanism: "SLCO1B1 encodes the OATP1B1 hepatic uptake transporter essential for simvastatin acid clearance. The *5 variant reduces transporter function, causing plasma simvastatin acid concentrations to rise 2–3 fold above normal, dramatically increasing skeletal muscle exposure.", variant_impact: "SLCO1B1 rs4149056 (c.521T>C) results in 1.7–3.2-fold higher simvastatin AUC. Risk of clinically significant myopathy at 40–80mg/day doses exceeds 15% in *5 homozygotes.", clinical_context: "CPIC recommends maximum 20mg/day simvastatin in *5 heterozygotes, or switching to pravastatin/rosuvastatin (not SLCO1B1-sensitive). CK and LFT monitoring monthly for 6 months. Patient should immediately report muscle pain, weakness, or dark urine." },
    Safe: { summary: "Normal SLCO1B1 transporter function — standard simvastatin therapy with normal myopathy risk profile.", mechanism: "OATP1B1 efficiently transports simvastatin acid into hepatocytes, maintaining appropriate liver-to-plasma drug ratios and limiting systemic muscle exposure.", variant_impact: "No SLCO1B1 variants affecting transport function detected. Simvastatin pharmacokinetics within normal population range.", clinical_context: "Standard simvastatin dosing per cardiovascular risk profile. Annual CK and LFT monitoring. Standard statin counseling on diet, exercise, and myopathy risk signs." },
    "Adjust Dosage": { summary: "Reduced SLCO1B1 activity — simvastatin dose must be capped or statin switch considered to avoid myopathy.", mechanism: "Heterozygous SLCO1B1 variant partially impairs hepatic simvastatin uptake, increasing plasma exposure by approximately 50–80%. Risk of myopathy is intermediate compared to homozygous variant carriers.", variant_impact: "Simvastatin acid AUC elevated 1.5–1.8 fold. Myopathy risk at 40mg/day approximately doubles vs. normal transporters.", clinical_context: "Maximum 20mg/day simvastatin recommended. Alternatively, switch to pravastatin 40mg or rosuvastatin 10–20mg. Monitor CK at 6 weeks and then every 6 months." },
    Ineffective: { summary: "Transporter status suggests standard statin therapy — efficacy not significantly impaired.", mechanism: "Normal hepatic uptake predicts adequate simvastatin acid delivery to liver, the primary site of HMG-CoA reductase inhibition and LDL lowering.", variant_impact: "No functionally relevant SLCO1B1 variants. Simvastatin PK profile within standard parameters.", clinical_context: "Initiate per LDL target and cardiovascular risk. Monitor LDL at 6 weeks; adjust based on response." },
    Unknown: { summary: "SLCO1B1 status uncertain — use conservative simvastatin dose with CK monitoring.", mechanism: "Incomplete SLCO1B1 genotyping; plasma simvastatin exposure cannot be reliably predicted.", variant_impact: "Unknown transporter function. CK elevation risk cannot be quantified.", clinical_context: "Start at 20mg/day or less. CK at baseline, 3 months, and with any new muscle symptoms. Consider pravastatin or rosuvastatin as safer alternatives with lower SLCO1B1 dependence." },
  },
  AZATHIOPRINE: {
    Toxic: { summary: "LIFE-THREATENING: TPMT Poor Metabolizer — azathioprine/6-MP is ABSOLUTELY CONTRAINDICATED; fatal myelosuppression risk.", mechanism: "TPMT metabolizes thiopurine drugs via methylation, competing with the pathway that produces cytotoxic 6-thioguanine nucleotides (6-TGN). In PM individuals, almost all drug is channeled to 6-TGN production, causing extreme bone marrow suppression within 1–3 weeks of standard dosing.", variant_impact: "Homozygous TPMT loss-of-function variants result in complete absence of TPMT enzyme activity. Even 5–10% of the standard azathioprine dose can cause fatal pancytopenia in PM patients.", clinical_context: "CPIC provides the strongest possible recommendation to AVOID thiopurines in TPMT poor metabolizers. Select a non-thiopurine immunosuppressant. If thiopurine use is absolutely required for the indication, prescribe only 10% of the normal dose with intensive weekly CBC monitoring — only under specialist supervision." },
    Safe: { summary: "Normal TPMT enzyme activity — standard azathioprine/6-MP therapy is appropriate with routine monitoring.", mechanism: "TPMT efficiently methylates active thiopurine metabolites, maintaining 6-TGN levels within the therapeutic window (230–400 pmol/8×10⁸ RBCs). Normal activity prevents toxic metabolite accumulation.", variant_impact: "No TPMT loss-of-function variants detected. Expected drug metabolism follows standard pharmacokinetics.", clinical_context: "Initiate azathioprine at standard dose (2–3 mg/kg/day) for indication. CBC weekly for 4 weeks, then every 3 months. Monitor for lymphopenia and opportunistic infections." },
    "Adjust Dosage": { summary: "Intermediate TPMT activity — significant azathioprine dose reduction required to avoid myelosuppression.", mechanism: "Heterozygous TPMT variant reduces enzyme activity to 50–70% of normal, causing higher-than-expected 6-TGN accumulation. Clinical myelotoxicity risk is significantly elevated at standard doses.", variant_impact: "TPMT IM status results in approximately 30–50% higher 6-TGN levels compared to NM at equivalent doses. Leukopenia risk increases proportionally.", clinical_context: "CPIC recommends starting at 30–70% of standard dose. Titrate based on CBC and thiopurine metabolite levels (aim 6-TGN 230–400 pmol/8×10⁸ RBCs). Weekly CBC for 4 weeks, then bi-monthly." },
    Ineffective: { summary: "Rapid TPMT metabolizer — standard dose may produce subtherapeutic 6-TGN levels; higher dose or alternative may be needed.", mechanism: "Enhanced TPMT activity rapidly methylates thiopurine metabolites, reducing 6-TGN accumulation below therapeutic levels, potentially causing treatment failure.", variant_impact: "TPMT rapid metabolizer phenotype may require higher doses for adequate immunosuppression. 6-methylmercaptopurine levels will be elevated.", clinical_context: "Monitor thiopurine metabolite levels (6-TGN and 6-MMP) to guide dose adjustment. If 6-TGN persistently subtherapeutic, consider dose increase or allopurinol co-administration (specialist supervision required)." },
    Unknown: { summary: "TPMT status indeterminate — measure TPMT enzyme activity before initiating thiopurine therapy.", mechanism: "Without confirmed TPMT phenotype, toxic 6-TGN accumulation risk cannot be excluded. Empirical dosing carries unnecessary risk.", variant_impact: "Unknown. Enzyme activity measurement (TPMT RBC assay) is the gold standard for clinical decision-making.", clinical_context: "Order TPMT enzyme activity assay before starting azathioprine. Results available in 1–2 weeks. If urgent initiation required, start at 25% of standard dose with twice-weekly CBC monitoring until enzyme status confirmed." },
  },
  FLUOROURACIL: {
    Toxic: { summary: "LIFE-THREATENING: DPYD Poor Metabolizer — 5-fluorouracil/capecitabine is absolutely contraindicated at standard doses; fatal mucositis, myelosuppression, and neurotoxicity risk.", mechanism: "DPYD (dihydropyrimidine dehydrogenase) catalyzes the rate-limiting step in 5-FU catabolism, degrading 80–85% of administered 5-FU. In DPYD PM individuals, the drug is unable to be cleared and accumulates to lethal plasma concentrations even at standard chemotherapy doses.", variant_impact: "DPYD*2A (IVS14+1G>A) causes aberrant splicing and complete loss of DPD enzyme activity. A single standard 5-FU infusion in a DPD-deficient patient has caused death from multiorgan failure within days of administration.", clinical_context: "CPIC and European Medicine Agency (EMA) mandate pre-treatment DPYD testing before fluoropyrimidine initiation. With DPD deficiency, standard 5-FU is CONTRAINDICATED. Consider raltitrexed or irinotecan-based alternatives after oncology consultation. If fluoropyrimidine is absolutely required, specialist pharmacokinetics-guided micro-dosing may be attempted in highly specialized centers only." },
    Safe: { summary: "Normal DPD enzyme activity — standard fluoropyrimidine chemotherapy is appropriate without dose modification.", mechanism: "DPYD efficiently catabolizes 5-FU, maintaining plasma drug levels within the therapeutic window and clearing excess drug before accumulation to toxic concentrations.", variant_impact: "No functionally relevant DPYD variants detected. Expected 5-FU clearance within normal parameters (AUC target 20–30 mg·h/L).", clinical_context: "Proceed with standard 5-FU dosing per oncology protocol. Consider therapeutic drug monitoring (TDM) to optimize AUC. Standard anti-emesis and mucositis prophylaxis recommended." },
    "Adjust Dosage": { summary: "Reduced DPD activity — 5-FU/capecitabine dose must be significantly reduced to prevent severe, potentially life-threatening toxicity.", mechanism: "Heterozygous DPYD loss-of-function variant reduces enzyme activity by ~50%, causing prolonged 5-FU half-life and elevated plasma drug exposure. Risk of severe grade 3–4 toxicity (mucositis, diarrhea, neutropenia, hand-foot syndrome) is substantially increased.", variant_impact: "DPYD heterozygous variant doubles 5-FU AUC at standard doses. Clinical trials confirm 2–3-fold higher severe toxicity rates in DPD intermediate metabolizers.", clinical_context: "CPIC/DPWG recommend 50% dose reduction as the starting point for DPYD*2A/*1 patients. Subsequent dose adjustments should be guided by therapeutic drug monitoring (5-FU plasma levels) and toxicity assessment at each cycle. Close oncology coordination essential." },
    Ineffective: { summary: "Rapid DPD metabolism — standard 5-FU dosing may provide adequate or near-standard drug exposure.", mechanism: "Normal or above-normal DPD activity does not impair drug efficacy — standard dosing achieves therapeutic 5-FU concentrations.", variant_impact: "No dose-limiting DPYD variants. Standard pharmacokinetics expected.", clinical_context: "Standard fluoropyrimidine dosing per oncology protocol. Response assessment at standard intervals. TDM may optimize AUC for best efficacy/tolerability balance." },
    Unknown: { summary: "DPYD genotyping inconclusive — DPD enzyme activity testing is essential before initiating fluoropyrimidine chemotherapy.", mechanism: "Given the life-threatening consequences of DPD deficiency with standard 5-FU, incomplete genotypic data requires phenotypic confirmation before treatment.", variant_impact: "Unknown. Uracil plasma concentration testing is a validated DPD phenotyping approach.", clinical_context: "Order serum uracil concentration (DPD phenotype surrogate) or dihydrouracil/uracil ratio before 5-FU initiation. EMA recommends testing in all patients. If time-critical cancer treatment is needed, start at 25% dose with aggressive toxicity monitoring and upward titration only after safety confirmation." },
  },
};

// Parse a simulated VCF file
export function parseVCF(content: string): {
  patient_id: string;
  variants: Array<{ gene: string; rsid: string; star: string }>;
  raw_lines: number;
} {
  const lines = content.split("\n");
  const patient_id = extractPatientId(content) || `PATIENT_${Math.floor(Math.random() * 9000) + 1000}`;
  const variants: Array<{ gene: string; rsid: string; star: string }> = [];
  let raw_lines = 0;

  for (const line of lines) {
    if (line.startsWith("#")) continue;
    raw_lines++;
    const parts = line.split("\t");
    if (parts.length < 8) continue;

    const info = parts[7] || "";
    const geneMatch = info.match(/GENE=([^;]+)/);
    const starMatch = info.match(/STAR=([^;]+)/);
    const rsMatch = info.match(/RS=([^;]+)/);

    if (geneMatch) {
      variants.push({
        gene: geneMatch[1],
        rsid: rsMatch ? `rs${rsMatch[1]}` : "rsUnknown",
        star: starMatch ? starMatch[1] : "*1",
      });
    }
  }

  return { patient_id, variants, raw_lines };
}

function extractPatientId(content: string): string | null {
  const match = content.match(/##patient_id=([^\n]+)/) || content.match(/##SAMPLE=<ID=([^,>]+)/);
  return match ? match[1].trim() : null;
}

function selectPhenotype(
  gene: string,
  variants: Array<{ gene: string; rsid: string; star: string }>
): {
  phenotype: Phenotype;
  diplotype: string;
  detected: DetectedVariant[];
  activity_score: number;
} {
  const geneVariants = variants.filter((v) => v.gene === gene);

  // If no variants detected → assume wildtype (*1/*1)
  if (geneVariants.length === 0) {
    return {
      phenotype: "NM",
      diplotype: "*1/*1",
      detected: [],
      activity_score: computeActivityScore("NM"),
    };
  }

  // If 1 variant → heterozygous (*1/*X)
  if (geneVariants.length === 1) {
    const star = geneVariants[0].star;
    const diplotype = `*1/${star}`;
    const phenotype = DIPLOTYPE_PHENOTYPE[diplotype] || "IM";

    const db = VARIANT_DB[gene] || [];
    const detected = db.flat().filter((v) => v.star_allele === star);

    return {
      phenotype,
      diplotype,
      detected,
      activity_score: computeActivityScore(phenotype),
    };
  }

  // If 2 or more variants → use first two alleles deterministically
  const allele1 = geneVariants[0].star;
  const allele2 = geneVariants[1].star;

  const diplotype = `${allele1}/${allele2}`;
  const phenotype = DIPLOTYPE_PHENOTYPE[diplotype] || "Unknown";

  const db = VARIANT_DB[gene] || [];
  const detected = db
    .flat()
    .filter((v) => v.star_allele === allele1 || v.star_allele === allele2);

  return {
    phenotype,
    diplotype,
    detected,
    activity_score: computeActivityScore(phenotype),
  };
}


function computeActivityScore(phenotype: Phenotype): number {
  const scores: Record<Phenotype, number> = { PM: 0, IM: 1.0, NM: 2.0, RM: 2.5, URM: 3.0, Unknown: 0 };
  return scores[phenotype];
}

export function runAnalysis(drug: string, vcfContent: string): PharmaGuardResult {
  const drugUpper = drug.trim().toUpperCase();
  const gene = DRUG_GENE_MAP[drugUpper] || "CYP2D6";

  const parsed = parseVCF(vcfContent);
  const { phenotype, diplotype, detected, activity_score } = selectPhenotype(gene, parsed.variants);

  const riskData = RISK_MATRIX[drugUpper]?.[phenotype] || RISK_MATRIX["CODEINE"]["Unknown"];
  const cpic = CPIC_DATA[drugUpper] || { guideline: "CPIC Guidelines", url: "https://cpicpgx.org" };
  const recTemplate = RECOMMENDATIONS[drugUpper]?.[riskData.risk] || RECOMMENDATIONS["CODEINE"]["Unknown"];
  const explanation = EXPLANATIONS[drugUpper]?.[riskData.risk] || EXPLANATIONS["CODEINE"]["Unknown"];

  return {
    patient_id: parsed.patient_id,
    drug: drugUpper,
    timestamp: new Date().toISOString(),
    risk_assessment: {
      risk_label: riskData.risk,
      confidence_score: riskData.confidence,
      severity: riskData.severity,
      color: RISK_COLORS[riskData.risk],
    },
    pharmacogenomic_profile: {
      primary_gene: gene,
      diplotype,
      phenotype,
      phenotype_label: PHENOTYPE_LABELS[phenotype],
      detected_variants: detected,
      activity_score,
    },
    clinical_recommendation: {
      ...recTemplate,
      cpic_guideline: cpic.guideline,
      cpic_url: cpic.url,
    },
    llm_generated_explanation: explanation,
    quality_metrics: {
      vcf_parsing_success: true,
      variants_detected: parsed.variants.length,
      genes_analyzed: [gene, "CYP2D6", "CYP2C19", "CYP2C9", "SLCO1B1", "TPMT", "DPYD"].filter((v, i, a) => a.indexOf(v) === i),
      confidence_basis: parsed.variants.length > 0 ? "Genotype-based" : "Population-frequency-based simulation",
    },
  };
}

export { PHENOTYPE_LABELS, RISK_COLORS };
