"use client";

import { useState, useCallback, useRef } from "react";

interface Props {
  onUpload: (content: string, filename: string) => void;
  filename: string;
  hasContent: boolean;
}

const SAMPLE_VCF = `##fileformat=VCFv4.2
##patient_id=PATIENT_DEMO
##reference=GRCh38
##INFO=<ID=GENE,Number=1,Type=String,Description="Gene symbol">
##INFO=<ID=STAR,Number=1,Type=String,Description="Star allele">
##INFO=<ID=RS,Number=1,Type=String,Description="rsID number">
#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO
chr22\t42526694\trs3892097\tA\tG\t.\tPASS\tGENE=CYP2D6;STAR=*4;RS=3892097
chr10\t94942254\trs1799853\tC\tT\t.\tPASS\tGENE=CYP2C9;STAR=*2;RS=1799853
chr10\t94981296\trs4244285\tG\tA\t.\tPASS\tGENE=CYP2C19;STAR=*2;RS=4244285
chr12\t21178615\trs4149056\tT\tC\t.\tPASS\tGENE=SLCO1B1;STAR=*5;RS=4149056
chr6\t18128554\trs1800462\tC\tG\t.\tPASS\tGENE=TPMT;STAR=*2;RS=1800462
chr1\t97915614\trs3918290\tC\tT\t.\tPASS\tGENE=DPYD;STAR=*2A;RS=3918290
`;

export default function UploadZone({ onUpload, filename, hasContent }: Props) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      setError("");
      if (!file.name.endsWith(".vcf")) {
        setError("Invalid file type. Please upload a .vcf file.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("File exceeds 5MB limit.");
        return;
      }
      const text = await file.text();
      if (!text.includes("##fileformat=VCF") || !text.includes("#CHROM")) {
        setError("Invalid VCF format.");
        return;
      }

      onUpload(text, file.name);
    },
    [onUpload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const loadSample = () => {
    const blob = new Blob([SAMPLE_VCF], { type: "text/plain" });
    const file = new File([blob], "sample_patient.vcf");
    processFile(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="font-mono text-xs text-muted uppercase tracking-widest">
          01 / VCF File Upload
        </label>
        <span className="font-mono text-xs text-muted/50">Max 5MB · v4.2</span>
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed p-8 cursor-pointer transition-all duration-300 min-h-[200px]
          flex flex-col items-center justify-center gap-4 group
          ${dragging
            ? "border-accent bg-accent/10"
            : hasContent
              ? "border-safe/50 bg-safe/5"
              : "border-border hover:border-accent/50 hover:bg-accent/5"
          }
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".vcf"
          className="hidden"
          onChange={handleChange}
        />

        {hasContent ? (
          <>
            <div className="w-12 h-12 border border-safe flex items-center justify-center text-safe text-xl">
              ✓
            </div>
            <div className="text-center">
              <div className="font-mono text-safe text-sm font-semibold">{filename}</div>
              <div className="font-mono text-muted text-xs mt-1">VCF file loaded successfully</div>
            </div>
            <div className="font-mono text-xs text-muted/50 text-center">
              Click to replace file
            </div>
          </>
        ) : (
          <>
            <div className={`
              w-12 h-12 border flex items-center justify-center text-xl transition-all
              ${dragging ? "border-accent text-accent" : "border-border text-muted group-hover:border-accent group-hover:text-accent"}
            `}>
              ↑
            </div>
            <div className="text-center">
              <div className="font-mono text-text text-sm">
                {dragging ? "Drop VCF file here" : "Drag & drop or click to upload"}
              </div>
              <div className="font-mono text-muted text-xs mt-1">
                Variant Call Format (.vcf) files
              </div>
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="font-mono text-danger text-xs border border-danger/30 px-3 py-2 bg-danger/5">
          ⚠ {error}
        </div>
      )}

      <button
        onClick={loadSample}
        className="w-full font-mono text-xs text-muted border border-border px-4 py-2 hover:border-accent/50 hover:text-accent transition-all"
      >
        Load sample VCF (demo data)
      </button>
    </div>
  );
}
