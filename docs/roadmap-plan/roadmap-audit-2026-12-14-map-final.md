# Map section: closed (14 Dec 2026)

ChatGPT's final recommendations (chat "Career Direction Audit (16)"), built on a draft sequence I computed from the data. **Decisions for your approval; nothing has been implemented.**

## How the order is decided
1. **Hard prerequisites always come first,** and the display shows any exception.
2. Then the layer: **Foundations → Product ∥ Technical → Applied → Evaluation ∥ Governance.**
3. Then the phase.
4. Then a **reviewed teaching order with written ranks and reasons,** never the file's array order.
5. Real parallels stay parallel.

**The layer is a classification, not a guarantee of order.** Where a real prerequisite crosses layers, the card shows **"Needs X first"**.

### Three exceptions, kept on purpose
| Exception | Decision | Why |
|---|---|---|
| SF-03 Security needs AI-06 HTTP and APIs | Stays in Foundations, shown after AI-06 | Understanding HTTP and APIs is genuinely needed for the security outcomes |
| SF-01 Statistics needs AI-01 Python | Stays in Foundations, shown after AI-01 (owner decision 2, spec README.md:40) | It requires computing tests in Python |
| PM-08 Requirements needs EV-03 Evaluation design | Stays in Product, shown after EV-03 | An AI requirements document needs evaluation thresholds and test cases |

**No competency moves to another layer or phase for these, and no link is weakened** just to make the picture tidy.

### Final order within each phase
| Phase | Order |
|---|---|
| **1 Foundations** | *Foundations:* SF-04 → SF-08 → SF-05 · *Product ∥ Technical:* PM-01 → PM-05 → PM-10 → AI-01 → AI-03 → AI-06 · *Foundations (needs AI-06):* SF-03 · *Technical:* AI-08 · *Evaluation ∥ Governance:* EV-01 → GV-01 |
| **2 Data, ML literacy, first LLM apps** | *Foundations:* SF-02 · *Product ∥ Technical:* PM-06 → PM-07 → PM-18 → AI-02 → AI-04 → AI-07 → AI-10 · *Foundations (needs AI-01):* SF-01 · *Product ∥ Technical:* PM-12 → AI-12 → AI-13 → AI-17 → AI-31 → PM-22 · *Applied:* AI-19 → AI-20 → SF-07 · *Evaluation ∥ Governance:* EV-14 → EV-07 → GV-03 → GV-05 |
| **3 Deep learning, retrieval, RAG** | *Product ∥ Technical:* PM-02 → PM-09 → PM-13 → PM-14 → AI-09 → AI-11 → AI-14 → AI-16 · *Applied:* AI-21 → AI-22 → AI-18 · *Evaluation:* EV-03 · *Product (needs EV-03):* PM-08 · *Evaluation ∥ Governance:* EV-04 → EV-02 → EV-05 → EV-09 → GV-02 → GV-07 → GV-09 → GV-10 |
| **4 Agents and evaluation depth** | *Product:* PM-11 → PM-21 · *Applied:* AI-24 → AI-23 → AI-25 → AI-26 · *Evaluation ∥ Governance:* EV-08 → EV-10 → EV-11 → EV-17 → GV-06 → GV-11 → GV-12 → GV-15 |
| **5 Production and governance** | *Product:* PM-16 → PM-17 · *Applied:* AI-27 → AI-28 → AI-29 · *Evaluation ∥ Governance:* **GV-08** → EV-13 → EV-15 → EV-16 → GV-13 → GV-14 |
| **6 Strategy, leadership, capstone** | *Product:* PM-04 → **PM-20 → PM-19** · *Applied:* AI-30 · *Evaluation:* EV-12 |

**Where the reasons aren't obvious:**
- **Phase 1:** lifecycle, then the technology, then how humans work with it.
- **Phase 2:** failure analysis (EV-14) comes before graders (EV-07), because the failure list decides what gets graded.
- **Phase 5:** lifecycle controls (GV-08) come before automating evaluation gates (EV-13).
- **Phase 6:** business models, then provider strategy, then organisation-wide transformation.

**These ranks are teaching choices, not hidden prerequisites.**

**Phase moves (decided earlier):** SF-03 3 → 1 · PM-13 4 → 3 · EV-13 4 → 5. SF-07 moves into the Applied layer.

### Prerequisite link verdicts
| Link | Final |
|---|---|
| EV-13 → PM-17, EV-13 → GV-08, EV-03 → PM-13 | Downgraded to recommended (decided earlier) |
| **AI-08 → PM-12** | **Stays required.** I checked: PM-12's outcome is "Pull a metric with SQL and check it yourself against the raw rows", and its criteria say "the SQL runs and matches a hand count" |
| AI-10 → PM-13 | Helpful only |
| **AI-18 → PM-17** | **Removed** |
| AI-18 → PM-20 | Helpful only |
| PM-14 → AI-18 | Helpful only |

## SF-03 and CS50 Cybersecurity: keep it, but only selected lectures
**The facts:** five lectures, plus quizzes, assignments, an exam and a final project. Harvard estimates 10–30 hours; the lectures alone are about 7 h 44 m. That's too much to assign whole to an 18-hour competency.

**What to assign:**
- **Lecture 0** (securing accounts): in full.
- **Lecture 1** (securing data): only encryption in transit, encryption at rest and deletion.
- **Lecture 3** (securing software): only injection, SQL injection, prepared statements, validation, CSRF and the OWASP introduction.
- **Skip** the assignments, quizzes, exam and project.

**The final SF-03 order:**
1. Start here: CS50 Cybersecurity, the selected lectures above.
2. Practise: OWASP Threat Modeling Cheat Sheet (supplies the method CS50 doesn't teach).
3. Practise: Hacksplaining.
4. Practise: OAuth 2.0 Playground.
5. Practise: GitHub secure-repo quickstart.
6. Deepen: OWASP Top 10:2025.
7. Deepen: OWASP API Security Top 10 2023.
8. Reference: OWASP Authorization Cheat Sheet.

**A content fix:** SF-03 should clearly separate authentication, authorisation and access-control policy.

## Marking a resource done: one rule, reflected in every tab
**How it works today:** one tick per resource, shown in every competency's Learn list, the Resources table and map, and topic pages. It counts toward Learn only where the resource is "core".

**The new rule: completion is tracked per "learning unit".**
- A normal resource is one unit.
- A resource with section-level placements has one unit per section. Hamel's FAQ has 8, and finishing one section doesn't complete the others; the resource shows "3 of 8 sections done".
- When two competencies use exactly the same unit for the same purpose, they share the tick.

**What counts toward a competency's Learn step:** **Start here and Practise** only. Deepen and Reference are optional. There's no blanket manual "Learn done" switch any more.

| Tab | When you mark something done (for example ISTQB CT-AI) |
|---|---|
| Map card | Learn progress such as "Learn 2/4"; Demonstrated stays separate |
| Competency, Learn tab | A tick on each required unit; optional items marked optional; a shared unit shows the same tick everywhere |
| Competency, Prove it tab | **No change.** Exercise, criteria and evidence are never auto-ticked |
| Resources map and table | The tick, or a section count, wherever that same unit appears |
| Topic panel | Shows the unit done; does **not** auto-mark the topic learnt |
| Today, "Next up" | The next unfinished required unit, then the Prove it exercise |
| Projects line and board | Preparation progress only; never unlocks or completes a project |
| Ladder | Learning progress shown separately; never completes a rung |

**The rule that can't be broken:** finishing a resource means "used the material". All required units done means Learn is complete. **Only the proof model gives Demonstrated.** So finishing resources leads to "Prove it" as the next step, never straight to Demonstrated.

## Checklist to close the Map section
- [ ] The three exceptions stay required and are visibly explained.
- [ ] The prerequisite link verdicts above are recorded.
- [ ] All six phases use the reviewed order above (no array order).
- [ ] SF-03 assigns only the selected CS50 lectures.
- [ ] Completion is tracked per learning unit, with section-level ticks.
- [ ] Start here and Practise define Learn; Deepen and Reference don't.
- [ ] No resource tick can ever mark a competency Demonstrated.

**Next:** the other tabs (Resources, Today, competency detail, Projects, Ladder) use this same sequence and progress model.
