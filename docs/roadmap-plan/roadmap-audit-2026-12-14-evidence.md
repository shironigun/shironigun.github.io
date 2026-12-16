# "Show your working": every decision visible, with its evidence (14 Dec 2026)

**Your requirement:** "everything should be factual based and user can see why each resource, sequence was decided, what backs it up."

ChatGPT's design is from chat "Career Direction Audit (16)". **Nothing has been implemented.** It follows `roadmap-audit-2026-12-14-sequence.md`.

**ChatGPT's verdict:** worth doing, with one warning. Citations and numeric scores everywhere create a *look* of scientific certainty without better decisions. So it proposes an **evidence and decision record system**, where every visible decision traces **claim → evidence → reasoning → decision**, and judgement is labelled as judgement.

## What a learner can open, and what it shows
| Question | What they see |
|---|---|
| **Why is this resource included?** | The four inclusion tests (credible, current, relevant to this competency, teaches a durable skill), each pass, uncertain or fail, with the evidence. Wording is honest: "teaches API integration, a foundational skill", never "guaranteed in demand for 10 years" |
| **Why is it in this position?** (Start here, Practise, Deepen or Reference) | Six ratings (prerequisite fit, teaching fit, coverage, evidence it teaches well, freshness, access), each **Strong, Adequate, Limited or Unknown** with a one-line reason. **No 100-point total yet:** the weights aren't calibrated, so a "92" would be fake precision. "Unknown" is shown, never averaged away |
| **Why must I learn this first?** | The prerequisite type (**knowledge, capability or artifact**), the exact thing needed, and a mandatory **"what becomes impossible without it"**. Recommended links instead show the benefit, and look visibly different from "Required first" |
| **Why is it in this phase?** | Phase objective, entry knowledge, exit capability, why each competency is placed here, labelled **evidence-supported, judgement or mixed** |
| **Why is the roadmap in this order?** | One page, **"How this roadmap is ordered"**: the layer order, which sources support what (learning science, programmes such as Stanford, Google MLCC, FSDL and CMU, and standards such as NIST AI RMF and ISO/IEC 5338), what each source does *not* prove, and which parts are curriculum judgement |

## Evidence scale (attached to each claim, not to a whole resource)
| Level | What it is | Example |
|---|---|---|
| **E1** Primary / authoritative | Standards, specs, first-party docs, official course requirements | NIST AI RMF; Google MLCC's stated prerequisites |
| **E2** Published research | Peer-reviewed studies, meta-analyses | Retrieval-practice and spacing research |
| **E3** Credible programme or industry practice | University curricula, recognised frameworks | Stanford MS&E 203's structure |
| **E4** Expert judgement | A reasoned decision where evidence doesn't settle it, **labelled as judgement** | Putting a competency in phase 3 rather than 4 |

**Confidence is shown separately:** High, Medium or Low.

**Every public factual claim records:** the claim, the source, the evidence level, the date checked, the confidence, its scope or limits, and **what would change the decision**. That last field makes each decision checkable and correctable. "Review annually" doesn't count as an answer.

**Example of honest scoping:** "The official course requires Python (E1, high)." That fact does **not** prove Python is needed for every PM competency.

## How it looks (progressive disclosure)
- **Every resource card** gets a small **"Why here?"** link that opens a drawer: why included, why in this position, evidence, confidence.
- **Every prerequisite** shows "Required first", "Recommended before" or "Related", with **"Why?"**.
- **Every phase** gets **"Why this phase?"**
- **One "How this roadmap is ordered" page:** the method, the evidence standards, the limitations.
- **A public decision log:** one entry per meaningful change (for example "DEC-014: EV-03 → PM-08 kept as required, because…, confidence high, would change if…"). Typo and URL fixes don't go in it.

## Data model (minimal)
- **Shared source registry:** each source stored once (title, URL, publisher, type, evidence level, published, checked, scope note) and referenced by ID.
- **Resources:** keep `why`, `source`, `verified`, `status`, `note`. Add the four inclusion results and the evidence references.
- **`learn` entries:** the position and teaching purpose belong to the placement, since one resource can do different jobs in different competencies. Each placement records position, order, the six ratings with reasons, evidence references, confidence and a decision note. **Exactly one "Start here" per competency**, checked automatically.
- **Prerequisites** become records instead of bare IDs: from, to, type, hard or recommended, rationale, **what_breaks** (required when hard) or **benefit** (when recommended), evidence, confidence, reviewed date.
- **Phases:** objective, entry, why here, exit capabilities, evidence, decision type, confidence.
- **Layers:** sequence group, parallel group (Product ∥ Technical, Evaluation ∥ Governance), why here, evidence.
- **Decision records:** subject, decision, date, rationale, evidence, confidence, change trigger.

## Staying honest over time
- **Re-checking based on how fast things change:**
  - APIs, product docs, prices and access: every 3–6 months;
  - tools and courses: every 6 months;
  - standards and research: yearly, plus update alerts;
  - prerequisites and phases: yearly, or whenever either competency changes.
- **Re-order triggers:** prerequisites change, content no longer covers the competency, it's superseded, it becomes paywalled, a clearer resource appears, or learners keep getting stuck.
- **No fake precision:**
  - never present ratings as measured learner outcomes;
  - never "objectively the best";
  - never count citations as strength;
  - never stretch a narrow source into a broad rule;
  - write "not established" rather than inventing an answer.
- **Later:** test the order with real learner data (first-attempt results, recurring gaps, retention, drop-off), and claim cause only when a proper comparison shows it.

## Rollout, in review-sized batches (data before the interface)
1. **Evidence schema:** E1–E4, confidence, source registry, decision records, prerequisite types. Test it on 10 sample records.
2. **Prerequisite explanations:** every hard link gets a type and "what breaks". Start with the 37 cross-layer links already audited.
3. **Resource inclusion evidence:** start-here resources first.
4. **Placement evidence:** the six ratings on every `learn` entry; check a sample first.
5. **Phase and layer explanations,** plus the "How this roadmap is ordered" page.
6. **The public interface:** Why here? drawers, prerequisite drawers, the decision log, accessibility and mobile checks.

**Why the data comes first:** building the interface first tempts people to fill empty fields with weak explanations just to make it look complete.

## Things ChatGPT says not to build
- A citation on every sentence.
- A numeric "scientific" score per resource.
- Citations on a prerequisite without an explanation.
- A research paper per phase.
- Public voting on order (popularity isn't learning effectiveness).
- Constant re-verification.
- Making learner progress public.

## The honest minimum, if the full system is too much
| Item | Minimum evidence shown |
|---|---|
| Resource | Why included, source, date verified, access |
| Placement | Position, why here, what it assumes, what it covers, its limits |
| Required prerequisite | Type, what becomes impossible without it, rationale |
| Recommended link | The benefit, and why it doesn't block |
| Phase | Objective, entry knowledge, exit capability, why these competencies |
| Layer | Why it exists, why it sits here, sources and judgement |
| Any material change | Old decision, new decision, reason, evidence, date |
