export interface VCFVariant {
  chrom: string;
  pos: number;
  id: string;
  ref: string;
  alt: string;
  qual: string;
  filter: string;
  info: Record<string, string>;
  format?: string;
  sample?: string;
}

export function parseVCF(content: string): VCFVariant[] {
  const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('##'));
  const variants: VCFVariant[] = [];

  for (const line of lines) {
    if (line.startsWith('#CHROM')) continue;
    const cols = line.split('\t');
    if (cols.length < 8) continue;
    const infoStr = cols[7];
    const info: Record<string, string> = {};
    infoStr.split(';').forEach(part => {
      const [k, v] = part.split('=');
      if (k) info[k] = v || 'true';
    });
    variants.push({
      chrom: cols[0],
      pos: parseInt(cols[1]),
      id: cols[2],
      ref: cols[3],
      alt: cols[4],
      qual: cols[5],
      filter: cols[6],
      info,
      format: cols[8],
      sample: cols[9],
    });
  }
  return variants;
}
