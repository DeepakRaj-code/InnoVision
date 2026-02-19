# PharmaGuard — Pharmacogenomic Risk Prediction System

> AI-powered web application that analyzes patient genetic data (VCF files) and drug names to predict personalized pharmacogenomic risks with clinically actionable, CPIC-aligned recommendations.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + custom CSS
- **Icons**: Lucide React
- **Deployment**: Vercel / Render / Any Node.js host

## Supported Genes

CYP2D6, CYP2C19, CYP2C9, SLCO1B1, TPMT, DPYD

## Supported Drugs

CODEINE, WARFARIN, CLOPIDOGREL, SIMVASTATIN, AZATHIOPRINE, FLUOROURACIL

## Installation

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`

## API

**POST /api/analyze**

Form Data:
- `vcf` — VCF file (required)
- `drugs` — comma-separated drug names (required)
- `patientId` — optional patient ID string

Returns JSON array of analysis results per drug.

## Output Schema

```json
{
  "patient_id": "PATIENT_XXX",
  "drug": "CODEINE",
  "timestamp": "2026-01-01T00:00:00.000Z",
  "risk_assessment": {
    "risk_label": "Safe|Adjust Dosage|Toxic|Ineffective|Unknown",
    "confidence_score": 0.88,
    "severity": "none|low|moderate|high|critical"
  },
  "pharmacogenomic_profile": {
    "primary_gene": "CYP2D6",
    "diplotype": "*1/*4",
    "phenotype": "IM",
    "detected_variants": [...]
  },
  "clinical_recommendation": {...},
  "llm_generated_explanation": {...},
  "quality_metrics": {...}
}
```

## Usage

1. Upload a `.vcf` file (download sample from the UI)
2. Select one or more drugs
3. Optionally enter a patient ID
4. Click **Run Pharmacogenomic Analysis**
5. View color-coded risk results, download JSON

## Team

RIFT 2026 · PharmaGuard Team
