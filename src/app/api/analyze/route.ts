import { NextRequest, NextResponse } from 'next/server';
import { runAnalysis } from '@/lib/pharma-engine';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('vcf') as File | null;
    const drugs = formData.get('drugs') as string;

    if (!file) {
      return NextResponse.json({ error: 'No VCF file provided' }, { status: 400 });
    }

    if (!drugs) {
      return NextResponse.json({ error: 'No drug specified' }, { status: 400 });
    }

    const vcfContent = await file.text();

    if (!vcfContent.includes('##fileformat=VCF') && !vcfContent.includes('#CHROM')) {
      return NextResponse.json({ error: 'Invalid VCF file format' }, { status: 400 });
    }

    const drugList = drugs
      .split(',')
      .map(d => d.trim())
      .filter(Boolean);

    const results = drugList.map(drug =>
      runAnalysis(drug, vcfContent) // ⚠ order changed here
    );

    return NextResponse.json({ success: true, results });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
