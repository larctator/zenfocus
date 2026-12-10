/**
 * Parse the Functional Requirements out of spec.md so the in-app help can be
 * GENERATED from the specification rather than hand-written (Constitution III).
 * Pure string→data; unit-tested. The caller imports `spec.md?raw` and passes it
 * in, so this module stays free of build-tool concerns.
 */
export interface SpecItem {
  id: string;
  text: string;
}
export interface SpecSection {
  title: string;
  items: SpecItem[];
}

function cleanTitle(raw: string): string {
  return raw.replace(/^3\.\d+\s+/, '').trim();
}

function cleanText(raw: string): string {
  let t = raw.split('**RESOLVED')[0]; // drop resolution addenda
  t = t.split(' *(')[0]; // drop trailing italic parenthetical notes
  t = t.replace(/\*\*/g, '').replace(/`/g, ''); // strip bold + code ticks
  t = t.replace(/\s*\(([^)]*Constitution[^)]*)\)/g, ''); // drop "(Constitution …)" refs
  t = t.replace(/\s+([.,;:])/g, '$1'); // no space before punctuation
  t = t.replace(/\s+/g, ' ').trim();
  if (t.endsWith(':')) t = t.slice(0, -1) + '.';
  else if (t && !/[.!?]$/.test(t)) t += '.';
  return t;
}

/**
 * Returns the `### 3.x` subsections of the "Functional Requirements" section,
 * each with its `FR-n` bullet items (first sentence, cleaned of markdown).
 */
export function parseFunctionalRequirements(markdown: string): SpecSection[] {
  const lines = markdown.split('\n');
  const sections: SpecSection[] = [];
  let inFR = false;
  let current: SpecSection | null = null;
  let pending: { id: string; raw: string } | null = null;

  const flush = () => {
    if (pending && current) current.items.push({ id: pending.id, text: cleanText(pending.raw) });
    pending = null;
  };

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)/);
    if (h2) {
      flush();
      if (/Functional Requirements/i.test(h2[1])) inFR = true;
      else if (inFR) break; // reached the section after Functional Requirements
      continue;
    }
    if (!inFR) continue;

    const h3 = line.match(/^###\s+(.+)/);
    if (h3) {
      flush();
      current = { title: cleanTitle(h3[1]), items: [] };
      sections.push(current);
      continue;
    }

    const fr = line.match(/^-\s+\*\*(FR-\d+)\.\*\*\s+(.+)/);
    if (fr && current) {
      flush();
      pending = { id: fr[1], raw: fr[2] };
      continue;
    }

    if (line.trim() === '') {
      flush(); // blank line ends a requirement
      continue;
    }
    if (/^\s*-\s/.test(line)) continue; // indented sub-bullet (e.g. FR-1's mode list) — skip
    if (pending && /^\s/.test(line)) pending.raw += ' ' + line.trim(); // wrapped continuation
  }

  flush();
  return sections.filter((s) => s.items.length > 0);
}
