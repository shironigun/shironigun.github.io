import { useEffect, useState } from 'react';
import { canRevealReference } from './logic';
import d from './ProjectDetail.module.css';

// The only file that may load a challenge's reference (test PV-10 scans for any other). Each reference is its own lazy
// chunk (`eager: false`), requested only when canRevealReference is true for THAT challenge, so the browser never
// downloads, and the app never holds, a reference before an attempt at it was submitted. This is not access control:
// the files are public in the site's source. It stops accidental exposure through the app (checks CH-V1 to CH-V5).
//
// The file contract for Task 12, one file per challenge, named by the challenge's `reference` field in practice.json:
//   src/content/roadmap/challenges/<reference>      e.g. ch1.reference.json
//   { "id": "CH1", "marker": "REF-MARKER-CH1", "findings": ["...", ...], "rubric": [{ "key": "findings", "guidance": "..." }] }
// `findings` is non-empty (for a qa10 challenge, findings[i] is the guidance for question i + 1). `rubric` is optional
// guidance per criterion key of the challenge's own rubric; the scoring keys and weights themselves come from practice.json.
const loaders = import.meta.glob('../content/roadmap/challenges/*.reference.json', { eager: false });

// Returns the usable reference or null (missing, malformed, or for another challenge).
export async function loadReference(ch) {
  const load = loaders[`../content/roadmap/challenges/${ch.reference}`];
  if (!load) return null;
  const mod = await load();
  const ref = mod.default || mod;
  if (!ref || ref.id !== ch.id || !Array.isArray(ref.findings) || !ref.findings.length || !ref.findings.every((x) => typeof x === 'string')) return null;
  return ref;
}

export default function ChallengeReference({ ch, progress }) {
  const open = canRevealReference(progress, ch.id);
  const [ref, setRef] = useState(undefined); // undefined: loading, null: not available
  useEffect(() => {
    if (!open) { setRef(undefined); return undefined; }
    let live = true;
    setRef(undefined);
    loadReference(ch).then((r) => { if (live) setRef(r); }, () => { if (live) setRef(null); });
    return () => { live = false; };
  }, [open, ch]);

  if (!open) return null;
  const qa = ch.format === 'qa10';
  const guidance = new Map((ref?.rubric || []).map((r) => [r.key, r.guidance]));
  return (
    <section className={d.section} aria-labelledby="ch-ref">
      <h3 id="ch-ref" className={d.h}>Reference</h3>
      {ref === undefined && <p className={d.hint}>Loading the reference…</p>}
      {ref === null && <p className={d.hint} role="status">The reference for this challenge isn't available yet.</p>}
      {ref && (
        <>
          <p className={d.hint}>{qa ? 'Guidance for each question, in order.' : 'What a strong answer finds.'}</p>
          <ol className={d.bullets}>
            {ref.findings.map((f, i) => <li key={i}>{qa && <strong>Question {i + 1}. </strong>}{f}</li>)}
          </ol>
          {ch.rubric.some((r) => guidance.has(r.key)) && (
            <>
              <h4 className={d.h}>What each score looks like</h4>
              <ul className={d.bullets}>
                {ch.rubric.filter((r) => guidance.has(r.key)).map((r) => <li key={r.key}><strong>{r.label}.</strong> {guidance.get(r.key)}</li>)}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
