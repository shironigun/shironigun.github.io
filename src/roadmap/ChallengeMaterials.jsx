import { useEffect, useState } from 'react';
import d from './ProjectDetail.module.css';
import c from './ChallengeDetail.module.css';

// The materials a challenge is worked from (Plan A, Task 12). They are not secret, so they are plain lazy chunks, separate
// from the references: this file never imports a reference file, and no materials file holds a reference marker or finding
// (tests M12-1 to M12-5 and the CH-V4 build check).
//
// The file contract, one file per challenge, named by the challenge's `materials` field in practice.json:
//   src/content/roadmap/challenges/<materials>      e.g. ch1.materials.json
//   { "id": "CH1", "intro": "...", "documents"?: [{ "title", "text" }],
//     "items": [{ "n": 1, "label": "...", "parts": [{ "title": "...", "text": "..." }] }], "notes"?: ["..."] }
// `items` is non-empty and numbered 1..n. Text keeps its line breaks. A file that does not match (wrong id, no items) is
// treated as missing.
const loaders = import.meta.glob('../content/roadmap/challenges/*.materials.json', { eager: false });

const isText = (x) => typeof x === 'string';
const validPart = (p) => p && isText(p.title) && isText(p.text);
const valid = (m, id) => m && m.id === id && isText(m.intro)
  && Array.isArray(m.items) && m.items.length > 0
  && m.items.every((it, i) => it && it.n === i + 1 && isText(it.label) && Array.isArray(it.parts) && it.parts.length > 0 && it.parts.every(validPart))
  && (m.documents === undefined || (Array.isArray(m.documents) && m.documents.every(validPart)))
  && (m.notes === undefined || (Array.isArray(m.notes) && m.notes.every(isText)));

// Returns the usable materials or null (missing, malformed, or for another challenge).
export async function loadMaterials(ch) {
  const load = loaders[`../content/roadmap/challenges/${ch.materials}`];
  if (!load) return null;
  const mod = await load();
  const m = mod.default || mod;
  return valid(m, ch.id) ? m : null;
}

export default function ChallengeMaterials({ ch }) {
  const [m, setM] = useState(undefined); // undefined: loading, null: not available
  useEffect(() => {
    let live = true;
    setM(undefined);
    loadMaterials(ch).then((x) => { if (live) setM(x); }, () => { if (live) setM(null); });
    return () => { live = false; };
  }, [ch]);

  return (
    <section className={d.section} aria-labelledby="ch-materials">
      <h3 id="ch-materials" className={d.h}>Materials</h3>
      {m === undefined && <p className={d.hint}>Loading the materials…</p>}
      {m === null && <p className={d.hint} role="status">The materials for this challenge aren't available yet.</p>}
      {m && (
        <>
          <p className={c.matIntro}>{m.intro}</p>
          {(m.documents || []).map((doc, i) => (
            <details className={c.matDoc} key={i}>
              <summary>{doc.title}</summary>
              <p className={c.matText}>{doc.text}</p>
            </details>
          ))}
          <ol className={c.matItems}>
            {m.items.map((it) => (
              <li className={c.matItem} key={it.n}>
                <p className={c.matItemHead}><span className={c.matN}>{it.n}.</span>{it.label}</p>
                <div className={c.matParts}>
                  {it.parts.map((p, i) => (
                    <div className={c.matPart} key={i}>
                      <p className={c.matPartTitle}>{p.title}</p>
                      <p className={c.matText}>{p.text}</p>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          {(m.notes || []).length > 0 && <ul className={d.bullets}>{m.notes.map((n, i) => <li key={i} className={d.hint}>{n}</li>)}</ul>}
        </>
      )}
    </section>
  );
}
