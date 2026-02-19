"use client";

import { useState } from "react";
import type { PharmaGuardResult } from "@/lib/pharma-engine";

interface Props {
  results: PharmaGuardResult[];
  onReset: () => void;
}

const SEVERITY_BG: Record<string, string> = {
  none: "bg-safe/10 border-safe/30 text-safe",
  low: "bg-warn/10 border-warn/30 text-warn",
  moderate: "bg-warn/15 border-warn/40 text-warn",
  high: "bg-danger/10 border-danger/30 text-danger",
  critical: "bg-danger/20 border-danger/50 text-danger",
};

const RISK_GLOW: Record<string, string> = {
  Safe: "glow-safe",
  "Adjust Dosage": "glow-warn",
  Toxic: "glow-danger",
  Ineffective: "glow-danger",
  Unknown: "",
};

export default function ResultsPanel({ results, onReset }: Props) {
  const [activeTab, setActiveTab] = useState(0);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const copyJSON = () => {
    const clean = results.map(r => ({
      patient_id: r.patient_id,
      drug: r.drug,
      timestamp: r.timestamp,
      risk_assessment: {
        risk_label: r.risk_assessment.risk_label,
        confidence_score: r.risk_assessment.confidence_score,
        severity: r.risk_assessment.severity,
      },
      pharmacogenomic_profile: {
        primary_gene: r.pharmacogenomic_profile.primary_gene,
        diplotype: r.pharmacogenomic_profile.diplotype,
        phenotype: r.pharmacogenomic_profile.phenotype,
        detected_variants: r.pharmacogenomic_profile.detected_variants,
      },
      clinical_recommendation: r.clinical_recommendation,
      llm_generated_explanation: r.llm_generated_explanation,
      quality_metrics: r.quality_metrics,
    }));
    navigator.clipboard.writeText(JSON.stringify(clean, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadJSON = () => {
    const clean = results.map(r => ({
      patient_id: r.patient_id,
      drug: r.drug,
      timestamp: r.timestamp,
      risk_assessment: { risk_label: r.risk_assessment.risk_label, confidence_score: r.risk_assessment.confidence_score, severity: r.risk_assessment.severity },
      pharmacogenomic_profile: { primary_gene: r.pharmacogenomic_profile.primary_gene, diplotype: r.pharmacogenomic_profile.diplotype, phenotype: r.pharmacogenomic_profile.phenotype, detected_variants: r.pharmacogenomic_profile.detected_variants },
      clinical_recommendation: r.clinical_recommendation,
      llm_generated_explanation: r.llm_generated_explanation,
      quality_metrics: r.quality_metrics,
    }));
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pharma-guard-${results[0]?.patient_id || "results"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const result = results[activeTab];
  if (!result) return null;

  const riskColor = result.risk_assessment.color;

  return (
    <section className="pb-16 animate-fade-in-up">
      {/* Results header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="font-mono text-muted text-xs uppercase tracking-widest mb-1">
            Analysis Complete
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Patient: <span className="text-accent">{result.patient_id}</span>
          </h2>
          <div className="font-mono text-muted text-xs mt-1">
            {result.timestamp} · {result.quality_metrics.variants_detected} variants detected
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={copyJSON}
            className="font-mono text-xs border border-border text-muted px-4 py-2 hover:border-accent hover:text-accent transition-all"
          >
            {copied ? "✓ COPIED" : "COPY JSON"}
          </button>
          <button
            onClick={downloadJSON}
            className="font-mono text-xs border border-accent text-accent px-4 py-2 hover:bg-accent hover:text-bg transition-all"
          >
            ↓ DOWNLOAD
          </button>
          <button
            onClick={onReset}
            className="font-mono text-xs border border-border text-muted px-4 py-2 hover:border-danger hover:text-danger transition-all"
          >
            RESET
          </button>
        </div>
      </div>

      {/* Drug tabs */}
      {results.length > 1 && (
        <div className="flex gap-1 mb-6 border-b border-border pb-0">
          {results.map((r, i) => (
            <button
              key={r.drug}
              onClick={() => setActiveTab(i)}
              className={`font-mono text-xs px-4 py-2 border-b-2 transition-all -mb-[1px] ${
                activeTab === i
                  ? "border-accent text-accent"
                  : "border-transparent text-muted hover:text-text"
              }`}
            >
              {r.drug}
            </button>
          ))}
        </div>
      )}

      {/* Main risk card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Risk label */}
        <div
          className={`border p-6 flex flex-col items-center justify-center text-center ${RISK_GLOW[result.risk_assessment.risk_label]}`}
          style={{ borderColor: riskColor + "50", background: riskColor + "10" }}
        >
          <div className="font-mono text-xs text-muted mb-3 uppercase tracking-widest">Risk Assessment</div>
          <div className="font-display text-3xl font-bold mb-2" style={{ color: riskColor }}>
            {result.risk_assessment.risk_label}
          </div>
          <div className={`font-mono text-xs px-3 py-1 border ${SEVERITY_BG[result.risk_assessment.severity]}`}>
            {result.risk_assessment.severity.toUpperCase()} SEVERITY
          </div>
          <div className="mt-4 font-mono text-muted text-xs">
            Confidence: {(result.risk_assessment.confidence_score * 100).toFixed(0)}%
          </div>
          {/* Confidence bar */}
          <div className="w-full mt-2 h-1 bg-border rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${result.risk_assessment.confidence_score * 100}%`, background: riskColor }}
            />
          </div>
        </div>

        {/* Genomic profile */}
        <div className="border border-border p-6 bg-surface">
          <div className="font-mono text-xs text-muted mb-4 uppercase tracking-widest">Genomic Profile</div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="font-mono text-muted text-xs">Gene</span>
              <span className="font-mono text-accent text-xs font-bold">
                {result.pharmacogenomic_profile.primary_gene}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-mono text-muted text-xs">Diplotype</span>
              <span className="font-mono text-text text-xs">{result.pharmacogenomic_profile.diplotype}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-mono text-muted text-xs">Phenotype</span>
              <span className="font-mono text-text text-xs">{result.pharmacogenomic_profile.phenotype}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-mono text-muted text-xs">Status</span>
              <span className="font-mono text-accent2 text-xs">{result.pharmacogenomic_profile.phenotype_label}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-mono text-muted text-xs">Activity Score</span>
              <span className="font-mono text-text text-xs">{result.pharmacogenomic_profile.activity_score.toFixed(1)}</span>
            </div>
          </div>
        </div>

        {/* Quick recommendation */}
        <div className="border border-border p-6 bg-surface">
          <div className="font-mono text-xs text-muted mb-4 uppercase tracking-widest">Clinical Action</div>
          <div className="space-y-3">
            <p className="font-body text-text text-sm leading-relaxed">
              {result.clinical_recommendation.action}
            </p>
            <div className="border-t border-border pt-3">
              <div className="font-mono text-muted text-xs mb-1">Dose Adjustment:</div>
              <div className="font-mono text-warn text-xs">{result.clinical_recommendation.dose_adjustment}</div>
            </div>
            {result.clinical_recommendation.alternative_drugs.length > 0 && (
              <div>
                <div className="font-mono text-muted text-xs mb-1">Alternatives:</div>
                <div className="flex flex-wrap gap-1">
                  {result.clinical_recommendation.alternative_drugs.map((d) => (
                    <span key={d} className="font-mono text-xs border border-border px-2 py-0.5 text-muted">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable sections */}
      {[
        {
          key: "explanation",
          title: "AI Clinical Explanation",
          content: (
            <div className="space-y-4 font-body text-sm text-text leading-relaxed">
              <div>
                <div className="font-mono text-accent text-xs mb-2">SUMMARY</div>
                <p>{result.llm_generated_explanation.summary}</p>
              </div>
              <div>
                <div className="font-mono text-accent text-xs mb-2">PHARMACOLOGICAL MECHANISM</div>
                <p>{result.llm_generated_explanation.mechanism}</p>
              </div>
              <div>
                <div className="font-mono text-accent text-xs mb-2">VARIANT IMPACT</div>
                <p>{result.llm_generated_explanation.variant_impact}</p>
              </div>
              <div>
                <div className="font-mono text-accent text-xs mb-2">CLINICAL CONTEXT</div>
                <p>{result.llm_generated_explanation.clinical_context}</p>
              </div>
            </div>
          ),
        },
        {
          key: "variants",
          title: `Detected Variants (${result.pharmacogenomic_profile.detected_variants.length})`,
          content: result.pharmacogenomic_profile.detected_variants.length > 0 ? (
            <div className="space-y-3">
              {result.pharmacogenomic_profile.detected_variants.map((v) => (
                <div key={v.rsid} className="border border-border p-4 bg-bg grid grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <div className="font-mono text-muted text-xs mb-1">Variant ID</div>
                    <div className="font-mono text-accent text-sm font-bold">{v.rsid}</div>
                  </div>
                  <div>
                    <div className="font-mono text-muted text-xs mb-1">Star Allele</div>
                    <div className="font-mono text-text text-sm">{v.star_allele}</div>
                  </div>
                  <div>
                    <div className="font-mono text-muted text-xs mb-1">Zygosity</div>
                    <div className="font-mono text-text text-sm capitalize">{v.zygosity}</div>
                  </div>
                  <div className="col-span-2 lg:col-span-2">
                    <div className="font-mono text-muted text-xs mb-1">Clinical Significance</div>
                    <div className="font-body text-text text-xs">{v.clinical_significance}</div>
                  </div>
                  <div>
                    <div className="font-mono text-muted text-xs mb-1">Population Frequency</div>
                    <div className="font-body text-text text-xs">{v.frequency}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="font-mono text-muted text-xs text-center py-4">
              No pathogenic variants detected in {result.pharmacogenomic_profile.primary_gene} locus
            </div>
          ),
        },
        {
          key: "monitoring",
          title: "Monitoring & CPIC Guidelines",
          content: (
            <div className="space-y-4">
              <div>
                <div className="font-mono text-muted text-xs mb-2">MONITORING PLAN</div>
                <p className="font-body text-text text-sm">{result.clinical_recommendation.monitoring}</p>
              </div>
              <div className="border border-border p-4 bg-bg">
                <div className="font-mono text-muted text-xs mb-2">CPIC GUIDELINE</div>
                <p className="font-mono text-accent text-xs">{result.clinical_recommendation.cpic_guideline}</p>
                <a
                  href={result.clinical_recommendation.cpic_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-2 font-mono text-xs text-muted hover:text-accent transition-colors"
                >
                  View Full Guideline ↗
                </a>
              </div>
            </div>
          ),
        },
        {
          key: "quality",
          title: "Quality Metrics",
          content: (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
              <div>
                <div className="text-muted mb-1">VCF Parsing</div>
                <div className={result.quality_metrics.vcf_parsing_success ? "text-safe" : "text-danger"}>
                  {result.quality_metrics.vcf_parsing_success ? "✓ SUCCESS" : "✗ FAILED"}
                </div>
              </div>
              <div>
                <div className="text-muted mb-1">Variants Detected</div>
                <div className="text-text">{result.quality_metrics.variants_detected}</div>
              </div>
              <div>
                <div className="text-muted mb-1">Confidence Basis</div>
                <div className="text-text">{result.quality_metrics.confidence_basis}</div>
              </div>
              <div>
                <div className="text-muted mb-1">Genes Analyzed</div>
                <div className="text-text">{result.quality_metrics.genes_analyzed.length}</div>
              </div>
            </div>
          ),
        },
      ].map((section) => (
        <div key={section.key} className="border border-border mb-2 overflow-hidden">
          <button
            onClick={() => toggleSection(section.key)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-surface transition-colors"
          >
            <span className="font-mono text-sm text-text">{section.title}</span>
            <span className="font-mono text-muted text-lg">
              {expandedSections[section.key] ? "−" : "+"}
            </span>
          </button>
          {expandedSections[section.key] && (
            <div className="px-6 pb-6 bg-surface border-t border-border">
              <div className="pt-4">{section.content}</div>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
