# Batch 7a: the 14 START RESOLUTION purposes (before and after)

Source of the before-text: `frozen.json` (SHA-256 of each text recorded). Method and rules: `design.md` sections 2 and 6. The 14 placements are 7 new STARTs and the 7 resources they displaced (PM-07, 08, 10, 16, 17, 18, 20). The three START purposes that read "Consult" (PM-08, PM-10, PM-20) are among the 14 and are rewritten once, with both reasons.

Rule applied: every identified fact is kept; no fact, entity or number is added; the only new words are the position verb (Learn, Practise, Use as a reference) and joiners listed per item in `frozen.json` as `addedWords`. Nothing was lengthened to reach a word count. The same data lives in `docs/roadmap-plan/spec/seq-PM.txt` (the PURPOSE column of the resource's own line), and `curriculum.json` was regenerated from it with `node scripts/roadmap-apply-spec.mjs --write`.

## Rewritten (10)

| Competency | Position | Resource | Before (words) | After (words) | Facts kept | Reason |
|---|---|---|---|---|---|---|
| PM-07 | PRACTISE | dlai-generative-ai-for-everyone | Builds the business-level understanding needed to assess where generative AI can create product value. (14) | Practise assessing where generative AI can create product value, drawing on business-level understanding. (13) | business-level understanding; assess; generative ai; product value | resolution |
| PM-08 | START | anthropic-success-criteria | Consult when translating evaluation thresholds into testable acceptance criteria. (9) | Learn to translate evaluation thresholds into testable acceptance criteria. (9) | evaluation thresholds; testable acceptance criteria | resolution + start-consult |
| PM-08 | REFERENCE | google-pair-guidebook | Connects AI product requirements to data, model behaviour, evaluation and ongoing change. (12) | Use as a reference connecting AI product requirements to data, model behaviour, evaluation and ongoing change. (16) | ai product requirements; data; model behaviour; evaluation; ongoing change | resolution |
| PM-10 | START | intercom-rice | Consult when using RICE as one prioritisation input rather than an automatic decision rule. (14) | Learn to use RICE as one prioritisation input rather than an automatic decision rule. (14) | rice; one prioritisation input; automatic decision rule | resolution + start-consult |
| PM-10 | REFERENCE | shape-up | Establishes a practical delivery method for shaping bounded work under uncertainty and fixed time constraints. (15) | Use as a reference: a practical delivery method for shaping bounded work under uncertainty and fixed time constraints. (18) | practical delivery method; shaping bounded work; uncertainty; fixed time constraints | resolution |
| PM-16 | PRACTISE | enterpriseready | Establishes the enterprise-readiness capabilities product teams must account for in enterprise requirements. (12) | Practise accounting for the enterprise-readiness capabilities that product teams must cover in enterprise requirements. (14) | enterprise-readiness capabilities; product teams; enterprise requirements; account | resolution |
| PM-17 | REFERENCE | anthropic-model-deprecations | Establishes model lifecycle management through a concrete provider's deprecation and migration policies. (12) | Use as a reference for model lifecycle management through a concrete provider's deprecation and migration policies. (16) | model lifecycle management; concrete provider's; deprecation and migration policies | resolution |
| PM-18 | PRACTISE | amazon-2017-shareholder-letter | Establishes narrative writing as a tool for communicating decisions, reasoning and standards. (12) | Practise narrative writing as a tool for communicating decisions, reasoning and standards. (12) | narrative writing; tool for communicating decisions, reasoning and standards | resolution |
| PM-20 | START | litellm-fallbacks | Consult for provider-resilience terminology while leaving configuration and implementation to engineering. (11) | Learn the provider-resilience terminology while leaving configuration and implementation to engineering. (11) | provider-resilience terminology; configuration and implementation; engineering; leaving | resolution + start-consult |
| PM-20 | REFERENCE | a16z-enterprise-ai-2026 | Provides current enterprise buying evidence for comparing model providers and commercial dependencies. (12) | Use as a reference for current enterprise buying evidence when comparing model providers and commercial dependencies. (16) | current enterprise buying evidence; comparing model providers; commercial dependencies | resolution |

PM-08 anthropic-success-criteria stays at 9 words. It was one of the 67 short purposes before, so it is in the pinned short list with its new hash; padding it to 10 would add text the record does not support.

## Left unchanged (4), and why

| Competency | Position | Resource | Purpose (unchanged) | Why |
|---|---|---|---|---|
| PM-07 | START | google-ml-problem-framing | Evaluate whether an AI approach is justified against simpler alternatives and the actual product objective. | Already reads as a START purpose; rewriting would add risk and no fact. |
| PM-16 | START | csa-ai-caiq | Work through a real AI security questionnaire and identify evidence an enterprise buyer may request. | Already reads as a START purpose; rewriting would add risk and no fact. |
| PM-17 | START | anthropic-academy-intro-evals | Reuse relevant EV-03 learning when deciding whether a model upgrade is actually necessary. | Already reads as a START purpose; rewriting would add risk and no fact. |
| PM-18 | START | working-backwards-prfaq | Practise writing a decision-oriented narrative that makes customer value and objections explicit. | Already reads as a START purpose; rewriting would add risk and no fact. |

These four new STARTs kept their own START-style purpose when the text travelled with the resource, so there is no mismatch to fix. Rewriting them would add risk and no fact. Listed for the owner in `pr-7a.md`.
