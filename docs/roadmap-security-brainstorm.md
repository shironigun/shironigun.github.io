# /roadmap: security brainstorm (built, 10 Dec 2026)

Hand-off note. Built on 10 Dec as below; see `docs/decisions.md`. His question: should governance focus on security too, where Hack The Box Academy paths (CPTS) fit, and is security useful for his future? He asked for research and direction before any implementation. Research: [roadmap-security.md](research/roadmap-security.md).

## What the evidence says
1. **Security is growing, and alongside AI.** WEF 2027, verified in the report: security management specialists are the fastest-growing role (+44% by 2032, p. 22); cybersecurity and networks is the third fastest-growing skill (68% of employers, p. 43); 46% of employers who expect AI to drive growth also expect cybersecurity and digital trust to (p. 14). Employers already hire agent product managers and evaluation writers (p. 93). ISC2 2025: AI is the most pressing skills need in security teams.
2. **Product roles ask for security fluency, not attack skill.** AI-security, agent-security and trust-and-guardrails PM roles exist from PM to Director (Palo Alto Networks, SentinelOne, Box, Microsoft CoreAI, Salesforce Agentforce, OpenAI). They ask for prompt injection, agent and tool security, threat modelling, partnering with red teams and governance frameworks. No AI PM posting read requires penetration testing; only offensive-security vendors (Bugcrowd, HackerOne) list it, as a preference.
3. **CPTS is a pentester's path.** 28 modules, Active Directory heavy, aimed at junior pentesters. Hack The Box's **AI Red Teamer** path (with Google, aligned to SAIF; prompt injection, LLM output attacks, AI privacy, AI defence) and its COAE exam come with the same Silver Annual plan and match the product asks far better.
4. **The roadmap already holds about 200 h of security**: SF-03, GV-09, EV-11, GV-15, AI-26, AI-27, PM-16.
5. **Software testers are in WEF's declining list (-16%, p. 22).** The move from quality into AI product work points the right way; security belongs on the AI side of it, not as a return to testing.

## Direction (built)
Security as a **specialism thread** across the pillars, not a new pillar and not a pentesting track:
- **Ladder:** an "AI security / trust and guardrails" title variant on each rung from PM to Director, like evaluation and responsible AI.
- **Roadmap:** HTB AI Red Teamer modules as hands-on practice in EV-11 and GV-09 (recommended tier, with the free OWASP and Google sources as the alternative); a few CPTS web modules as optional practice in SF-03; consider GV-09 at L4 for the Staff and Principal rungs, where AI-security PM postings ask for threat-modelling leadership.
- **CPTS in full:** optional, for credibility and an attacker's mindset, or for PM roles at security vendors. Not on the critical path.

## Revised the same day
His correction: he wants to know what a vulnerability such as an IDOR is and specify against it, not test systems. GV-09 went back to Evaluate with no red-teaming course; SF-03 gained common web vulnerabilities at recognition level; Hack The Box is optional only (AI Red Teamer in EV-11, the IDOR sections of CPTS Web Attacks in SF-03). See [the depth audit](research/roadmap-depth-audit.md). The settlement below is superseded where it differs.

## How the open questions were settled
- AI security is a title variant on each rung, a strength inside AI PM rather than a separate lane. He can still target it.
- AI Red Teamer first (recommended in GV-09, optional in EV-11); CPTS web modules optional in SF-03; the full CPTS path stays off the critical path.
- GV-09 now targets L4: Senior needs L3, every rung above needs L4.
