'use client';
import { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, Dna, AlertTriangle, CheckCircle, XCircle, Info, ChevronDown, ChevronUp, Copy, Download, Loader2, FlaskConical, ShieldCheck, Pill } from 'lucide-react';

const SUPPORTED_DRUGS = ['CODEINE', 'WARFARIN', 'CLOPIDOGREL', 'SIMVASTATIN', 'AZATHIOPRINE', 'FLUOROURACIL'];

type RiskLabel = 'Safe' | 'Adjust Dosage' | 'Toxic' | 'Ineffective' | 'Unknown';

interface AnalysisResult {
  patient_id: string;
  drug: string;
  timestamp: string;
  risk_assessment: { risk_label: RiskLabel; confidence_score: number; severity: string };
  pharmacogenomic_profile: { primary_gene: string; diplotype: string; phenotype: string; detected_variants: { rsid: string; gene: string; star: string; effect: string; chromosome: string; position: number; ref: string; alt: string; genotype: string }[] };
  clinical_recommendation: { action: string; dose_adjustment: string; monitoring: string; alternatives: string; cpic_guideline: string };
  llm_generated_explanation: { summary: string; biological_mechanism: string; clinical_significance: string; variant_citations: string[] };
  quality_metrics: { vcf_parsing_success: boolean; variants_detected: number; genes_analyzed: string[]; confidence_basis: string };
}

function RiskBadge({ label }: { label: RiskLabel }) {
  const styles: Record<RiskLabel, { cls: string; icon: React.ReactNode }> = {
    Safe: { cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30', icon: <CheckCircle size={14} /> },
    'Adjust Dosage': { cls: 'text-amber-400 bg-amber-400/10 border-amber-400/30', icon: <AlertTriangle size={14} /> },
    Toxic: { cls: 'text-red-400 bg-red-400/10 border-red-400/30', icon: <XCircle size={14} /> },
    Ineffective: { cls: 'text-purple-400 bg-purple-400/10 border-purple-400/30', icon: <XCircle size={14} /> },
    Unknown: { cls: 'text-slate-400 bg-slate-400/10 border-slate-400/30', icon: <Info size={14} /> },
  };
  const s = styles[label] || styles.Unknown;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-sm font-medium font-mono ${s.cls}`}>
      {s.icon}{label}
    </span>
  );
}

function Collapsible({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-[#1e3048] rounded-lg overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/[0.02] transition-colors">
        <span className="text-sm font-medium text-[#6b8aad] uppercase tracking-wider font-mono">{title}</span>
        {open ? <ChevronUp size={16} className="text-[#6b8aad]" /> : <ChevronDown size={16} className="text-[#6b8aad]" />}
      </button>
      {open && <div className="px-4 pb-4 border-t border-[#1e3048]">{children}</div>}
    </div>
  );
}

function ResultCard({ result }: { result: AnalysisResult }) {
  const [copied, setCopied] = useState(false);
  const json = JSON.stringify(result, null, 2);
  const riskColors: Record<string, string> = {
    Safe: '#00e5a0', 'Adjust Dosage': '#ffb340', Toxic: '#ff4757', Ineffective: '#b57bee', Unknown: '#6b8aad',
  };
  const color = riskColors[result.risk_assessment.risk_label] || '#6b8aad';

  const copyJson = () => {
    navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadJson = () => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.patient_id}_${result.drug}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-[#1e3048] bg-[#0d1520] overflow-hidden animate-fade-up">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#1e3048] flex items-start justify-between gap-4" style={{ borderTopColor: color, borderTopWidth: 2 }}>
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="font-heading text-xl text-white">{result.drug}</h3>
            <RiskBadge label={result.risk_assessment.risk_label} />
          </div>
          <p className="text-sm text-[#6b8aad] font-mono mt-1">{result.patient_id} · {new Date(result.timestamp).toLocaleString()}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={copyJson} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111d2e] border border-[#1e3048] text-xs text-[#6b8aad] hover:text-white transition-colors font-mono">
            <Copy size={12} />{copied ? 'Copied!' : 'Copy JSON'}
          </button>
          <button onClick={downloadJson} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111d2e] border border-[#1e3048] text-xs text-[#6b8aad] hover:text-white transition-colors font-mono">
            <Download size={12} />Download
          </button>
        </div>
      </div>

      <div className="p-6 space-y-4">
        {/* Summary row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Gene', value: result.pharmacogenomic_profile.primary_gene },
            { label: 'Diplotype', value: result.pharmacogenomic_profile.diplotype, mono: true },
            { label: 'Phenotype', value: result.pharmacogenomic_profile.phenotype, mono: true },
            { label: 'Confidence', value: `${(result.risk_assessment.confidence_score * 100).toFixed(0)}%` },
          ].map(({ label, value, mono }) => (
            <div key={label} className="bg-[#111d2e] rounded-lg p-3 border border-[#1e3048]">
              <p className="text-xs text-[#6b8aad] font-mono uppercase tracking-wider mb-1">{label}</p>
              <p className={`text-sm text-white font-medium ${mono ? 'font-mono' : ''}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Explanation Summary */}
        <div className="bg-[#111d2e] rounded-lg p-4 border border-[#1e3048]">
          <p className="text-xs text-[#6b8aad] font-mono uppercase tracking-wider mb-2">AI Clinical Summary</p>
          <p className="text-sm text-[#e8f0fe] leading-relaxed">{result.llm_generated_explanation.summary}</p>
        </div>

        <Collapsible title="Clinical Recommendation" defaultOpen>
          <div className="mt-3 space-y-3">
            <div>
              <p className="text-xs font-mono text-[#6b8aad] uppercase mb-1">Recommended Action</p>
              <p className="text-sm text-[#e8f0fe]">{result.clinical_recommendation.action}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { label: 'Dose Adjustment', value: result.clinical_recommendation.dose_adjustment },
                { label: 'Monitoring', value: result.clinical_recommendation.monitoring },
                { label: 'Alternatives', value: result.clinical_recommendation.alternatives },
              ].map(({ label, value }) => (
                <div key={label} className="bg-[#0a1219] rounded-lg p-3">
                  <p className="text-xs text-[#6b8aad] font-mono uppercase mb-1">{label}</p>
                  <p className="text-xs text-[#e8f0fe]">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#6b8aad] font-mono">{result.clinical_recommendation.cpic_guideline}</p>
          </div>
        </Collapsible>

        <Collapsible title="Biological Mechanism">
          <div className="mt-3 space-y-3">
            <p className="text-sm text-[#e8f0fe] leading-relaxed">{result.llm_generated_explanation.biological_mechanism}</p>
          </div>
        </Collapsible>

        {result.pharmacogenomic_profile.detected_variants.length > 0 && (
          <Collapsible title={`Detected Variants (${result.pharmacogenomic_profile.detected_variants.length})`}>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="text-[#6b8aad] border-b border-[#1e3048]">
                    {['RSID', 'Gene', 'Star Allele', 'Effect', 'Position', 'Genotype'].map(h => (
                      <th key={h} className="text-left py-2 pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.pharmacogenomic_profile.detected_variants.map((v, i) => (
                    <tr key={i} className="border-b border-[#1e3048]/50 text-[#e8f0fe]">
                      <td className="py-2 pr-4 text-[#00e5a0]">{v.rsid}</td>
                      <td className="py-2 pr-4">{v.gene}</td>
                      <td className="py-2 pr-4">{v.star}</td>
                      <td className="py-2 pr-4 text-[#ffb340]">{v.effect}</td>
                      <td className="py-2 pr-4">chr{v.chromosome}:{v.position}</td>
                      <td className="py-2 pr-4">{v.genotype}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Collapsible>
        )}

        <Collapsible title="Quality Metrics">
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[
              { label: 'VCF Parsed', value: result.quality_metrics.vcf_parsing_success ? '✓ Success' : '✗ Failed', ok: result.quality_metrics.vcf_parsing_success },
              { label: 'Variants Scanned', value: result.quality_metrics.variants_detected.toString() },
              { label: 'Genes Covered', value: result.quality_metrics.genes_analyzed?.join(', ') || 'None' },
              { label: 'Confidence Basis', value: result.quality_metrics.confidence_basis },
            ].map(({ label, value, ok }) => (
              <div key={label} className="bg-[#0a1219] rounded-lg p-3">
                <p className="text-xs text-[#6b8aad] font-mono uppercase mb-1">{label}</p>
                <p className={`text-xs font-mono ${ok === false ? 'text-red-400' : ok === true ? 'text-emerald-400' : 'text-[#e8f0fe]'}`}>{value}</p>
              </div>
            ))}
          </div>
        </Collapsible>
      </div>
    </div>
  );
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [drugs, setDrugs] = useState<string[]>([]);
  const [customDrug, setCustomDrug] = useState('');
  const [patientId, setPatientId] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AnalysisResult[]>([]);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f && (f.name.endsWith('.vcf') || f.type === '')) setFile(f);
    else setError('Please upload a .vcf file');
  }, []);

  const toggleDrug = (drug: string) => {
    setDrugs(prev => prev.includes(drug) ? prev.filter(d => d !== drug) : [...prev, drug]);
  };

  const handleSubmit = async () => {
    if (!file) return setError('Please upload a VCF file');
    const allDrugs = [...drugs];
    if (customDrug.trim()) allDrugs.push(...customDrug.split(',').map(d => d.trim()).filter(Boolean));
    if (allDrugs.length === 0) return setError('Please select or enter at least one drug');

    setLoading(true);
    setError('');
    setResults([]);

    const formData = new FormData();
    formData.append('vcf', file);
    formData.append('drugs', allDrugs.join(','));
    if (patientId) formData.append('patientId', patientId);

    try {
      const res = await fetch('/api/analyze', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setResults(data.results);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  // Sample VCF download
  const downloadSample = () => {
    const vcf = `##fileformat=VCFv4.2
##source=PharmaGuard-Sample
##reference=GRCh38
#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tSAMPLE
chr22\t42522613\trs3892097\tG\tA\t99\tPASS\tGENE=CYP2D6;STAR=*4;RS=3892097\tGT:DP:GQ\t0/1:40:99
chr10\t94781859\trs4244285\tG\tA\t99\tPASS\tGENE=CYP2C19;STAR=*2;RS=4244285\tGT:DP:GQ\t1/1:35:99
chr12\t21331549\trs4149056\tT\tC\t99\tPASS\tGENE=SLCO1B1;STAR=*5;RS=4149056\tGT:DP:GQ\t0/1:42:99
chr6\t18128556\trs1142345\tA\tG\t99\tPASS\tGENE=TPMT;STAR=*3C;RS=1142345\tGT:DP:GQ\t0/1:38:99
`;
    const blob = new Blob([vcf], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_patient.vcf';
    a.click();
  };

  return (
    <main className="relative min-h-screen z-10">
      {/* Header */}
      <header className="border-b border-[#1e3048] bg-[#070c12]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00e5a0]/10 border border-[#00e5a0]/30 flex items-center justify-center">
              <Dna size={16} className="text-[#00e5a0]" />
            </div>
            <div>
              <span className="font-heading text-white text-lg">PharmaGuard</span>
              <span className="text-[#6b8aad] text-xs font-mono ml-2">v1.0</span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-[#6b8aad]">
            <span className="hidden sm:flex items-center gap-1.5"><ShieldCheck size={12} className="text-[#00e5a0]" />CPIC Aligned</span>
            <span className="hidden sm:flex items-center gap-1.5"><FlaskConical size={12} className="text-[#0091ff]" />6 Genes</span>
            <span className="hidden sm:flex items-center gap-1.5"><Pill size={12} className="text-[#b57bee]" />6 Drugs</span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-14 animate-fade-up">
          <p className="text-xs font-mono text-[#00e5a0] uppercase tracking-[0.3em] mb-4">Pharmacogenomic Risk Prediction</p>
          <h1 className="font-heading text-4xl md:text-5xl text-white mb-4 leading-tight">
            Precision Medicine<br />
            <span className="italic text-[#00e5a0]">Powered by Genetics</span>
          </h1>
          <p className="text-[#6b8aad] max-w-xl mx-auto leading-relaxed">
            Upload a VCF file and receive AI-generated pharmacogenomic risk assessments aligned with CPIC clinical guidelines across 6 critical genes.
          </p>
        </div>

        {/* Gene Pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-12 animate-fade-up-delay">
          {['CYP2D6', 'CYP2C19', 'CYP2C9', 'SLCO1B1', 'TPMT', 'DPYD'].map(gene => (
            <span key={gene} className="px-3 py-1 rounded-full bg-[#111d2e] border border-[#1e3048] text-xs font-mono text-[#6b8aad]">{gene}</span>
          ))}
        </div>

        {/* Input Panel */}
        <div className="grid md:grid-cols-2 gap-6 mb-8 animate-fade-up-delay2">
          {/* VCF Upload */}
          <div className="space-y-3">
            <label className="text-xs font-mono text-[#6b8aad] uppercase tracking-wider">VCF File</label>
            <div
              className={`drop-zone rounded-xl p-8 text-center cursor-pointer ${dragging ? 'active' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" accept=".vcf" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
              <Upload size={32} className={`mx-auto mb-3 ${file ? 'text-[#00e5a0]' : 'text-[#6b8aad]'}`} />
              {file ? (
                <div>
                  <p className="text-sm text-[#00e5a0] font-mono">{file.name}</p>
                  <p className="text-xs text-[#6b8aad] mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-[#e8f0fe]">Drop VCF file here or click to browse</p>
                  <p className="text-xs text-[#6b8aad] mt-1">Supports .vcf format · Max 5MB</p>
                </div>
              )}
            </div>
            <button onClick={downloadSample} className="text-xs font-mono text-[#6b8aad] hover:text-[#00e5a0] transition-colors flex items-center gap-1">
              <Download size={11} />Download sample VCF
            </button>
          </div>

          {/* Drug + Patient */}
          <div className="space-y-4">
            <div>
              <label className="text-xs font-mono text-[#6b8aad] uppercase tracking-wider block mb-3">Select Drugs</label>
              <div className="flex flex-wrap gap-2">
                {SUPPORTED_DRUGS.map(drug => (
                  <button
                    key={drug}
                    onClick={() => toggleDrug(drug)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-all ${drugs.includes(drug) ? 'bg-[#00e5a0]/10 border-[#00e5a0]/40 text-[#00e5a0]' : 'bg-[#111d2e] border-[#1e3048] text-[#6b8aad] hover:border-[#6b8aad]'}`}
                  >
                    {drug}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-mono text-[#6b8aad] uppercase tracking-wider block mb-2">Additional Drugs (optional)</label>
              <input
                type="text"
                value={customDrug}
                onChange={e => setCustomDrug(e.target.value)}
                placeholder="METFORMIN, ATORVASTATIN..."
                className="w-full bg-[#111d2e] border border-[#1e3048] rounded-lg px-4 py-2.5 text-sm font-mono text-white placeholder-[#6b8aad] focus:outline-none focus:border-[#00e5a0]/50 transition-colors"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-[#6b8aad] uppercase tracking-wider block mb-2">Patient ID (optional)</label>
              <input
                type="text"
                value={patientId}
                onChange={e => setPatientId(e.target.value)}
                placeholder="PATIENT_001"
                className="w-full bg-[#111d2e] border border-[#1e3048] rounded-lg px-4 py-2.5 text-sm font-mono text-white placeholder-[#6b8aad] focus:outline-none focus:border-[#00e5a0]/50 transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-lg bg-red-400/5 border border-red-400/20 text-red-400 text-sm font-mono">
            <AlertTriangle size={16} className="shrink-0" />{error}
          </div>
        )}

        {/* Analyze Button */}
        <div className="flex justify-center mb-12">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center gap-2 px-8 py-3 rounded-xl bg-[#00e5a0] text-[#070c12] font-medium text-sm hover:bg-[#00c98a] transition-all disabled:opacity-50 disabled:cursor-not-allowed glow-accent"
          >
            {loading ? (
              <><Loader2 size={16} className="animate-spin" />Analyzing variants...</>
            ) : (
              <><Dna size={16} />Run Pharmacogenomic Analysis</>
            )}
          </button>
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px flex-1 bg-[#1e3048]" />
              <p className="text-xs font-mono text-[#6b8aad] uppercase tracking-wider">Analysis Results</p>
              <div className="h-px flex-1 bg-[#1e3048]" />
            </div>

            {/* Risk Summary Row */}
            <div className="flex flex-wrap gap-3 mb-6">
              {results.map((r, i) => (
                <div key={i} className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-mono ${
                  r.risk_assessment.risk_label === 'Safe' ? 'border-emerald-400/30 bg-emerald-400/5 text-emerald-400' :
                  r.risk_assessment.risk_label === 'Adjust Dosage' ? 'border-amber-400/30 bg-amber-400/5 text-amber-400' :
                  r.risk_assessment.risk_label === 'Toxic' ? 'border-red-400/30 bg-red-400/5 text-red-400' :
                  r.risk_assessment.risk_label === 'Ineffective' ? 'border-purple-400/30 bg-purple-400/5 text-purple-400' :
                  'border-slate-400/30 bg-slate-400/5 text-slate-400'
                }`}>
                  <Pill size={12} />{r.drug}: {r.risk_assessment.risk_label}
                </div>
              ))}
            </div>

            <div className="space-y-6">
              {results.map((r, i) => <ResultCard key={i} result={r} />)}
            </div>

            {/* Disclaimer */}
            <div className="mt-8 p-4 rounded-lg bg-[#111d2e] border border-[#1e3048] flex gap-3">
              <Info size={16} className="text-[#6b8aad] shrink-0 mt-0.5" />
              <p className="text-xs text-[#6b8aad] leading-relaxed">
                <strong className="text-[#e8f0fe]">Clinical Disclaimer:</strong> PharmaGuard is an educational and research tool. Results should be interpreted by qualified healthcare professionals in conjunction with clinical history. Always consult CPIC guidelines and clinical pharmacists before making prescribing decisions. Not for direct clinical use without validation.
              </p>
            </div>
          </div>
        )}

        {/* Empty state / how it works */}
        {results.length === 0 && !loading && (
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { icon: <Upload size={20} className="text-[#0091ff]" />, title: 'Upload VCF', desc: 'Provide a standard VCF v4.2 file containing patient genomic variants with standard annotations.' },
              { icon: <FlaskConical size={20} className="text-[#b57bee]" />, title: 'Select Drug', desc: 'Choose one or more drugs to analyze. Supports codeine, warfarin, clopidogrel, simvastatin, azathioprine, and fluorouracil.' },
              { icon: <ShieldCheck size={20} className="text-[#00e5a0]" />, title: 'Get Report', desc: 'Receive CPIC-aligned risk predictions with clinical recommendations, variant citations, and downloadable JSON output.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="p-5 rounded-xl border border-[#1e3048] bg-[#0d1520]">
                <div className="w-9 h-9 rounded-lg bg-[#111d2e] border border-[#1e3048] flex items-center justify-center mb-3">{icon}</div>
                <h3 className="font-medium text-white mb-1">{title}</h3>
                <p className="text-xs text-[#6b8aad] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-[#1e3048] mt-20 py-8">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-xs text-[#6b8aad] font-mono">PharmaGuard · RIFT 2026 Hackathon · Pharmacogenomics / Explainable AI Track</p>
        </div>
      </footer>
    </main>
  );
}
