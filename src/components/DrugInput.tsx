"use client";

import { useState } from "react";

const SUPPORTED_DRUGS = [
  { name: "CODEINE", gene: "CYP2D6", use: "Pain Relief" },
  { name: "WARFARIN", gene: "CYP2C9", use: "Anticoagulant" },
  { name: "CLOPIDOGREL", gene: "CYP2C19", use: "Antiplatelet" },
  { name: "SIMVASTATIN", gene: "SLCO1B1", use: "Statin" },
  { name: "AZATHIOPRINE", gene: "TPMT", use: "Immunosuppressant" },
  { name: "FLUOROURACIL", gene: "DPYD", use: "Chemotherapy" },
];

interface Props {
  selectedDrugs: string[];
  onChange: (drugs: string[]) => void;
}

export default function DrugInput({ selectedDrugs, onChange }: Props) {
  const [customInput, setCustomInput] = useState("");

  const toggle = (drug: string) => {
    if (selectedDrugs.includes(drug)) {
      onChange(selectedDrugs.filter((d) => d !== drug));
    } else {
      onChange([...selectedDrugs, drug]);
    }
  };

  const handleCustom = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && customInput.trim()) {
      const drug = customInput.trim().toUpperCase();
      if (!selectedDrugs.includes(drug)) {
        onChange([...selectedDrugs, drug]);
      }
      setCustomInput("");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="font-mono text-xs text-muted uppercase tracking-widest">
          02 / Drug Selection
        </label>
        <span className="font-mono text-xs text-muted/50">
          {selectedDrugs.length} selected
        </span>
      </div>

      <div className="border border-border bg-surface p-4 space-y-2 min-h-[200px]">
        <div className="font-mono text-muted text-xs mb-3">
          Select drugs to analyze (CPIC-supported):
        </div>

        <div className="space-y-1.5">
          {SUPPORTED_DRUGS.map((drug) => {
            const isSelected = selectedDrugs.includes(drug.name);
            return (
              <button
                key={drug.name}
                onClick={() => toggle(drug.name)}
                className={`
                  w-full flex items-center justify-between px-3 py-2 border transition-all duration-200 text-left
                  ${isSelected
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border text-muted hover:border-accent/40 hover:text-text"
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 border flex items-center justify-center text-[8px] transition-all ${isSelected ? "border-accent bg-accent text-bg" : "border-muted/50"}`}>
                    {isSelected && "✓"}
                  </div>
                  <span className="font-mono text-xs font-semibold">{drug.name}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs">
                  <span className="text-muted/60">{drug.gene}</span>
                  <span className={`px-1.5 py-0.5 border text-[10px] ${isSelected ? "border-accent/30 text-accent/60" : "border-border text-muted/40"}`}>
                    {drug.use}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-border mt-3">
          <div className="font-mono text-muted/60 text-xs mb-1.5">Custom drug (press Enter):</div>
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value.toUpperCase())}
            onKeyDown={handleCustom}
            placeholder="e.g., TRAMADOL"
            className="w-full bg-transparent border border-border font-mono text-xs text-text px-3 py-2 focus:border-accent focus:outline-none placeholder:text-muted/30 transition-colors"
          />
        </div>
      </div>

      {/* Selected tags */}
      {selectedDrugs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedDrugs.map((drug) => (
            <span key={drug} className="inline-flex items-center gap-1.5 font-mono text-xs text-accent border border-accent/30 px-2 py-1 bg-accent/5">
              {drug}
              <button
                onClick={() => toggle(drug)}
                className="text-accent/50 hover:text-danger transition-colors"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
