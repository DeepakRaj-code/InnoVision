"use client";

import { useEffect, useState } from "react";

const GENES = ["CYP2D6", "CYP2C19", "CYP2C9", "SLCO1B1", "TPMT", "DPYD"];

export default function HeroSection() {
  const [activeGene, setActiveGene] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveGene((prev) => (prev + 1) % GENES.length);
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="py-20 lg:py-28">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div>
          {/* Tag */}
          <div className="inline-flex items-center gap-2 mb-6 font-mono text-xs text-accent border border-accent/30 px-3 py-1.5 bg-accent/5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            PHARMACOGENOMIC RISK PREDICTION · AI-POWERED
          </div>

          <h1 className="font-display text-5xl lg:text-6xl font-bold leading-none mb-6">
            <span className="text-white">Precision</span>
            <br />
            <span className="text-white">Medicine</span>
            <br />
            <span className="text-accent">Engine</span>
          </h1>

          <p className="font-body text-text text-lg leading-relaxed mb-8 max-w-lg">
            Analyze patient genetic data (VCF files) and predict personalized 
            pharmacogenomic risks with LLM-generated clinical explanations aligned 
            to CPIC guidelines.
          </p>

          {/* Stats row */}
          <div className="flex gap-8 border-t border-border pt-6">
            <div>
              <div className="font-mono text-accent text-2xl font-bold">100K+</div>
              <div className="font-mono text-muted text-xs mt-1">Annual ADR Deaths</div>
            </div>
            <div>
              <div className="font-mono text-accent text-2xl font-bold">~7%</div>
              <div className="font-mono text-muted text-xs mt-1">Are Preventable</div>
            </div>
            <div>
              <div className="font-mono text-accent text-2xl font-bold">6</div>
              <div className="font-mono text-muted text-xs mt-1">Critical Gene Loci</div>
            </div>
          </div>
        </div>

        {/* Right — animated gene display */}
        <div className="relative">
          <div className="border border-border p-6 bg-surface space-y-1 font-mono text-xs">
            {/* Header */}
            <div className="text-muted mb-4 pb-3 border-b border-border flex items-center justify-between">
              <span>## PharmaGuard VCF Analyzer v4.2</span>
              <span className="text-accent animate-pulse">◉ REC</span>
            </div>

            {/* VCF-like output */}
            {GENES.map((gene, i) => (
              <div
                key={gene}
                className={`flex gap-4 py-0.5 transition-all duration-300 ${
                  activeGene === i ? "text-accent" : "text-muted/50"
                }`}
              >
                <span className="w-8 text-right">{`chr${i + 1}`}</span>
                <span className="w-16">
                  {(94942254 + i * 1000200).toLocaleString()}
                </span>
                <span className="text-accent/50">.</span>
                <span className="w-4">{["G", "A", "C", "T", "G", "A"][i]}</span>
                <span className="w-4">{["A", "G", "T", "C", "A", "T"][i]}</span>
                <span className="w-8">.</span>
                <span>PASS</span>
                <span className={`ml-auto font-semibold ${activeGene === i ? "text-accent" : ""}`}>
                  GENE={gene}
                </span>
              </div>
            ))}

            <div className="pt-4 border-t border-border text-muted/30 flex items-center gap-2">
              <span className="text-accent cursor-blink">▋</span>
              <span>Awaiting patient data...</span>
            </div>
          </div>

          {/* Glow orbs */}
          <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-accent/5 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full bg-accent2/5 blur-3xl pointer-events-none" />
        </div>
      </div>
    </section>
  );
}
