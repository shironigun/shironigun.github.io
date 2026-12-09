# Security in an AI PM career: CPTS, the AI security PM role family, and market direction

All URLs were accessed on **2026-12-09**. "Closed" means the page said it was no longer accepting applications. "Mirror" means a job aggregator, not the employer's own site. **[Inference]** marks my own judgement.

## 1. HTB CPTS, and HTB's AI security content

**What CPTS covers.** CPTS (Certified Penetration Testing Specialist) tests penetration-testing methodology. Topics are recon, Windows and Linux attacks, Active Directory, web apps, exploitation, pivoting, privilege escalation and reporting. https://academy.hackthebox.com/preview/certifications/htb-certified-penetration-testing-specialist

**Who it targets.** "Junior penetration testers, penetration testers, security analysts, vulnerability analysts, incident handlers, IT security personnel" (same page).

**The path.** The Penetration Tester job-role path has 28 modules and 495 sections at "Medium" difficulty. It runs from Nmap and Footprinting through Active Directory Enumeration & Attacks, SQLi, XSS, Linux and Windows Privilege Escalation, Documentation & Reporting, to Attacking Enterprise Networks. No hours figure is shown. https://academy.hackthebox.com/path/preview/penetration-tester

**The exam.**
- Format: a black-box web, external and internal test against a real AD network. You get a letter of engagement, submit flags and write a professional report. "HTB certifications are not based on and do not include multiple-choice questions!"
- Time: 10 days of lab access, and the report is due in the same window.
- Pass mark: a points threshold plus a report quality bar.
- Attempts: each voucher gives two attempts. A retake needs a submitted report and must start within 14 days of feedback.
- Prerequisite: 100% completion of the path.
- Sources: the certification page above, and https://help.hackthebox.com/en/articles/12741732-academy-certifications

**Voucher.** The Silver Annual plan includes the voucher; on monthly plans you buy it separately (help article above).

**How the industry rates it.**
- Wiz: "Rapidly growing among technical hiring managers familiar with Hack The Box; strongest in tech-forward companies"; "Does not expire". https://www.wiz.io/academy/cloud-careers/pen-testing-certifications
- Search-result summaries of comparison blogs, not read in full, say OSCP is still the HR-filter keyword and CPTS is less known to recruiters. Treat this as anecdotal. I found no rigorous count of job postings.

**HTB AI security content.**

*AI Red Teamer* job-role path, built "in collaboration with Google" and aligned with Google's Secure AI Framework (SAIF). It has 12 modules and is rated "Hard":

1. Fundamentals of AI
2. Applications of AI in InfoSec
3. Introduction to Red Teaming AI
4. **Prompt Injection Attacks**
5. LLM Output Attacks
6. AI Data Attacks
7. Attacking AI - Application and System
8. AI Evasion - Foundations
9. AI Evasion - First-Order Attacks
10. AI Evasion - Sparsity Attacks
11. AI Privacy
12. AI Defense

- Path: https://academy.hackthebox.com/path/preview/ai-red-teamer
- Partnership announced 27 Jan 2025: https://www.hackthebox.com/blog/google-ai-red-teamer
- Prompt Injection module: https://academy.hackthebox.com/course/preview/prompt-injection-attacks

*HTB COAE (Certified Offensive AI Expert).* Announced 2 Apr 2026. It is a 7-day practical exam in a simulated corporate AI environment. HTB says you can access "the full path and the HTB COAE exam voucher through our Silver Annual subscription." https://www.hackthebox.com/blog/htb-coae-announcement

**Same subscription?** Yes, on Silver Annual. Each certification needs its own voucher and 100% completion of its own path (help article above). I could not confirm which module tier unlocks the AI path on other plans; HTB's help page does not say.

## 2. Security in AI product roles (2025–2026 postings)

**Pattern [Inference]:** In AI PM postings, security appears as *domain fluency*: prompt injection, agent and tool security, guardrails, red-teaming *partnership*, and governance frameworks. Hands-on attack skill is not part of it. The terms that recur, roughly from most to least common in what I read, are prompt injection, red teaming (as a team to partner with), trust & safety, agentic security, threat modeling, and compliance or AI-RMF.

| Employer / title | Status | Security language (quoted) |
|---|---|---|
| Microsoft, *Principal PM – AI Security (CoreAI)* | Closed, mirror | "prompt injection, jailbreaks, data exfiltration, malicious tool calls, and model misuse". Preferred: "threat modeling, secure system architecture, and attack surface analysis", "automated red teaming techniques". 8+ yrs. https://jobs.anitab.org/companies/microsoft/jobs/72368087-principal-product-manager-ai-security-coreai |
| OpenAI, *PM, Agent Safety* | Appears open, official | "6+ years of product management"; "expertise in AI safety, trust & safety, integrity"; "adept at adversarial thinking". https://openai.com/careers/product-manager-agent-safety-san-francisco/ |
| OpenAI, *PM, Cyber Safety* | Closed, mirror | "Have a background in cybersecurity" (desired); team does "evaluation and red-teaming". https://jobs.thrivecap.com/companies/openai/jobs/77340101-product-manager-cyber-safety. The official URL now redirects to the careers index. |
| Google DeepMind, *PM, Cyber Security* | Closed, mirror | Asks for "8 years" PM/TPM/SWE and leading an "AI/LLM product through lifecycle evaluation, testing, or benchmark deployment". There is no pentest or security-skill requirement. https://jobs.anitab.org/companies/google-24698/jobs/92295713-product-manager-cyber-security-deepmind |
| Google DeepMind, *Senior/Group PM, Agent Security* | Greenhouse returns 404 (likely closed) | Search snippets only, not read: a "multi-year vision… for a portfolio of Agent Security initiatives". https://job-boards.greenhouse.io/deepmind/jobs/7651614 |
| Meta, *PM, Leadership Central Security* | Posted 14 Oct 2026, mirror, status unclear | "securing these AI products"; preferred "background in Security Engineering and/or Software Engineering". https://www.choppingblock.ai/jobs/product-manager-leadership-central-security-at-meta |
| Salesforce, *Director PM, Agentforce Trust & Guardrails* | Closed, mirror (7 Jul 2026) | "hands-on experience with AI trust and safety, agentic security, prompt injection"; preferred "evaluations, red teaming, or enterprise governance". 8+ yrs. https://jobs.accel.com/companies/airkit-2/jobs/85456200-director-product-management-agentforce-trust-guardrails |
| Anthropic, Safeguards PM family (Generalist, Cyber, Account Integrity & Abuse, Multi-Cloud Trust & Safety) | Official Greenhouse links now land on the jobs index (likely closed) | Titles confirmed through search only. Full text not read. |
| AWS | Not verified | amazon.jobs links redirected to an internal site. A "Sr. PM-Technical, Responsible AI" (AI governance tooling) appears in search only. |
| SentinelOne (Prompt Security), *Staff PM* | Closed, mirror (25 Aug 2026) | "Strong command of enterprise security, compliance, and security operations"; "prompt injection, jailbreaking, toxicity, red-teaming". https://jobs.accel.com/companies/sentinelone/jobs/91041401-staff-product-manager-prompt-security |
| Palo Alto Networks, *Sr PM, Prisma AIRS – AI Runtime Security API* | Closed 20 Nov 2026, mirror | "Demonstrable domain experience in cybersecurity"; "Must be able to write and commit code to production codebases". 5–7+ yrs. https://freehire.me/jobs/senior-product-manager-prisma-airs-ai-runtime-security-api-palo-alto-networks-ixuicmxl |
| HiddenLayer, *Technical PM, AI Security* | Closed 24 Oct 2026, mirror | Asks for "Strong understanding of cybersecurity principles", and for keeping up with the "Adversarial AI Threat Landscape and MITRE ATLAS". https://freehire.me/jobs/technical-product-manager-for-ai-security-products-hiddenlayer-nlxqlyhw |
| Box, *Staff PM, AI Security* | Closed 25 Nov 2026, mirror | "8+ years"; "deep domain expertise in AI/ML security", "prompt injection defense"; preferred "red-teaming AI systems", NIST AI RMF, ISO 42001. https://freehire.me/jobs/staff-product-manager-ai-security-box-o2isujlg |
| Cisco AI Defense | Not verified | Search only shows titles: PM AI Security, Senior PM AI Application Security and Risk, PM AI Policy, Principal PM, Director, Senior Director. Official pages redirect. |
| Lakera, Wiz, Protect AI | None found | No PM postings surfaced. |

**Is there a distinct "AI Security PM" role family? Yes.** It runs at every rung:

- PM: Cisco "PM, AI Security" (search only)
- Senior PM: Palo Alto Networks Prisma AIRS
- Staff PM: SentinelOne, Box
- Principal PM: Microsoft CoreAI
- Group PM: DeepMind Agent Security (search only)
- Director: Salesforce Agentforce Trust & Guardrails; BNY "Director – AI Security PM" (search only)

Typical titles combine "AI Security", "Agent Security", "Trust & Guardrails", "Safeguards", "Agent/Cyber Safety", "AI Runtime Security" or "AI Defense". There is also a sibling family in AI labs: safety, integrity and Safeguards PMs.

## 3. Is offensive pentesting asked of PMs?

**Almost never as a requirement.** None of the AI-PM postings read above require penetration testing.

**Where it does show up, it is at offensive-security vendors and as fluency.** Bugcrowd's *Staff PM, AI & Data* (closed, 24 Jul 2026) wants "Familiarity with vulnerability scanning, penetration testing, and bug bounty/VDP program mechanics" (preferred). https://jobs.generalcatalyst.com/companies/bugcrowd/jobs/87450039-staff-product-manager-ai-data. HackerOne AI-security PM roles reportedly want "domain experience with security research / hacking", but I saw this in search snippets only; the posting page returned 403.

**What is asked instead:**
- Threat modeling (Microsoft, preferred)
- AI red-teaming *literacy and partnership* (Microsoft, OpenAI, Box, Salesforce)
- Prompt-injection and agent-security defenses (Microsoft, SentinelOne, Box, Salesforce)
- Adversarial thinking (OpenAI)
- Security and compliance command (SentinelOne)
- Governance frameworks such as NIST AI RMF and ISO 42001 (Box)
- AI evaluation (DeepMind)
- At security vendors only: coding (Palo Alto Networks)

SOC 2 and ISO 27001 did not appear by name in the postings I read. **[Inference]:** they matter more in enterprise B2B PM work generally than in AI-security PM postings.

## 4. Market direction (sources I read)

- **ISC2 2025 Workforce Study** (published 4 Dec 2025, 16,029 respondents):
  - AI is "the most pressing skills need (41%)".
  - The top AI competencies are threat detection and response (42%) and "AI in threat modeling and risk assessment" (39%). Next come defending AI models (35%) and AI governance and policy (30%).
  - https://www.isc2.org/Insights/2025/12/2025-ISC2-Cybersecurity-Workforce-Study
- **Gartner Top Strategic Tech Trends 2026** (20 Oct 2025): "AI security platforms" is one of the trends. "By 2028, more than 50% of enterprises will use AI security platforms". They protect "against… prompt injection, data leakage, and rogue agent actions". The quotes come via Network World, because Gartner's own page returned 403. https://networkworld.com/article/4076316/ai-dominates-gartners-top-strategic-technology-trends-for-2026.html
- **OWASP GenAI Security Project:**
  - The LLM Top 10 2025 has LLM01 Prompt Injection, LLM06 Excessive Agency and LLM07 System Prompt Leakage, among others. https://genai.owasp.org/llm-top-10/
  - The Top 10 for Agentic Applications 2026 (page dated 9 Dec 2025) runs ASI01 Agent Goal Hijack through ASI10 Rogue Agents. It includes ASI02 Tool Misuse and ASI03 Identity & Privilege Abuse. https://genai.owasp.org/top-10-for-agentic-applications-2026/
- **NIST Cyber AI Profile (IR 8596, preliminary draft, 16 Dec 2025):** it covers securing AI systems, AI-enabled cyber defense, and thwarting AI-enabled attacks. Source: search summary of https://csrc.nist.gov/pubs/ir/8596/iprd. The page returned 503 when fetched, so this is unverified.

## 5. Verdict **[Inference throughout]**

1. **Highest value: AI and agent security literacy for building products.** That means:
   - threat-modeling LLM and agent features against the OWASP LLM and Agentic Top 10s
   - specifying guardrails, permissions, human sign-off and tool scoping as product requirements
   - working with red teams and turning their findings into evals and release gates

   This is exactly what the Microsoft, Salesforce, Box and SentinelOne postings ask for. It also fuses his **evaluation & reliability** and **governance** pillars: security findings become eval sets and launch criteria.
2. **Governance layer.** Learn NIST AI RMF and ISO 42001, plus the NIST Cyber AI Profile, and be aware of SOC 2 and ISO 27001. This is what Director and VP rungs and AI-platform PMs own: policy engines, audit and compliance posture.
3. **Where offensive skill fits.** CPTS-level offensive skill is *not* asked of PMs. Its value is credibility and the attacker's mindset: "adversarial thinking" is explicitly asked for, and it helps when partnering with red teams. It is also a differentiator if he targets AI-security vendors (Palo Alto Networks, HiddenLayer, SentinelOne, Cisco) or offensive platforms (HackerOne, Bugcrowd). Even there it is preferred, not required.
4. **Best use of the HTB subscription.** The **AI Red Teamer** path, especially Prompt Injection, LLM Output Attacks, Attacking AI – Application and System, AI Privacy and AI Defense, maps directly to what the postings ask for. It is in the same Silver Annual plan. Finishing CPTS is optional: good signal for security-vendor PM roles, low marginal value for general AI PM. On a CV, frame either as "security literacy for AI products", not as a pentesting skill. That keeps the product-first positioning.
5. **Ladder fit.**
   - At APM to Senior: security is a differentiator in AI-platform or agent teams.
   - At Staff/Principal and above: a dedicated AI Security / Agent Security / Trust & Guardrails PM track exists through Director, so security can be a *specialization* inside the governance pillar rather than a separate career.

## 6. WEF Future of Jobs Report 2027 (verified against the report PDF, 10 Dec 2026)

Published December 2026; based on the Future of Jobs Survey 2026 (1,500+ employers, 28 industries, 55 economies, outlook 2027-2032). Page numbers are the report's own.

- **Fastest-growing jobs (p. 22, Figure 2.1):** security management specialists lead (+44% by 2032), then process automation specialists (43%) and AI and machine learning specialists (38%). Information security analysts +34%. "Job growth by 2032 is expected to be most pronounced in digital, data and cybersecurity related roles."
- **Declining (p. 22):** web developers (-22%) and software testers (-16%), "suggesting that employers also anticipate disruption within technology occupations themselves". Generative and agentic AI drives the largest share of decline for all top 15 declining roles.
- **Fastest-growing skills (p. 43, Figure 3.6):** AI literacy (82% of employers expect rising use, net +77), AI, automation and data application (80%, +75), then **cybersecurity and networks (68%, +63)**, then technological literacy.
- **Hard to hire (p. 50, Figure 3.10):** AI skills 33%, creative thinking 23%, cybersecurity and networks 22%.
- **Security complements AI (p. 14):** 37% of employers expect cybersecurity and digital trust technologies to transform their business, and 46% of employers who name generative and agentic AI as a growth driver also name cybersecurity and digital trust.
- **Net jobs by trend (p. 29, Figure 2.6):** cybersecurity and digital trust technologies add the most net jobs of any technology trend (6.0 million).
- **New AI work (p. 93):** "As of mid-2026, employers already hire for this category, from agent product managers to evaluation writers and human-in-the-loop validators."
- **Product managers** sit in the middle of Figure 2.2 (p. 23): modest growth, not among the fastest.
