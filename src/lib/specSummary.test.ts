import { describe, it, expect } from 'vitest';
import { parseFunctionalRequirements } from './specSummary';
import specMarkdown from '../../specs/spec.md?raw';

const fixture = `
## 2. Users
- **FR-0.** should be ignored (outside FR section)
## 3. Functional Requirements
### 3.1 Timer modes
- **FR-1.** The app provides four modes with these defaults:
  - Deep Work — 25:00
  - Quick Rest — 5:00
- **FR-2.** Custom accepts \`0-99\` minutes. **RESOLVED (Q9):** ignore this addendum.
### 3.2 Running a session
- **FR-4.** Play/Pause is the primary control (Constitution IV).
- **FR-6.** Remaining time is derived from timestamps and stays accurate across tab
  backgrounding and re-renders (Constitution Article IV). *(New requirement.)*
## 4. Acceptance Criteria
- **FR-99.** must not appear
`;

describe('parseFunctionalRequirements (deterministic fixture)', () => {
  const sections = parseFunctionalRequirements(fixture);

  it('captures only the 3.x subsections and their FR items', () => {
    expect(sections.map((s) => s.title)).toEqual(['Timer modes', 'Running a session']);
    expect(sections[0].items.map((i) => i.id)).toEqual(['FR-1', 'FR-2']);
    expect(sections[1].items.map((i) => i.id)).toEqual(['FR-4', 'FR-6']);
  });

  it('joins wrapped continuation lines but excludes indented sub-bullets', () => {
    const fr1 = sections[0].items[0].text;
    expect(fr1).toBe('The app provides four modes with these defaults.'); // sub-bullets dropped, ":" → "."
    const fr6 = sections[1].items.find((i) => i.id === 'FR-6')!.text;
    expect(fr6).toBe(
      'Remaining time is derived from timestamps and stays accurate across tab backgrounding and re-renders.',
    );
  });

  it('excludes FR items outside the Functional Requirements section', () => {
    const ids = sections.flatMap((s) => s.items.map((i) => i.id));
    expect(ids).not.toContain('FR-0');
    expect(ids).not.toContain('FR-99');
  });

  it('cleans markdown, resolution addenda, and constitution refs from text', () => {
    const fr2 = sections[0].items[1].text;
    expect(fr2).toBe('Custom accepts 0-99 minutes.'); // RESOLVED addendum + backticks stripped
    const fr4 = sections[1].items[0].text;
    expect(fr4).not.toContain('Constitution');
    expect(fr4).not.toContain('`');
  });
});

describe('parseFunctionalRequirements (real spec.md — proves it is wired to the source of truth)', () => {
  it('finds the real functional requirements including FR-1', () => {
    const sections = parseFunctionalRequirements(specMarkdown);
    const items = sections.flatMap((s) => s.items);
    expect(sections.length).toBeGreaterThanOrEqual(4);
    expect(items.some((i) => i.id === 'FR-1')).toBe(true);
    expect(items.every((i) => /^FR-\d+$/.test(i.id))).toBe(true);
    expect(items.every((i) => !i.text.includes('**') && !i.text.includes('RESOLVED'))).toBe(true);
  });
});
