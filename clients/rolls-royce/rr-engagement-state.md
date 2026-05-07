# Rolls-Royce — Engagement State

> **Living document.** Update after major events (PI planning, retro, security approval, go-live) or at least monthly. The Chief Architect persona reads this when answering any time-sensitive question. Keep entries concise — this file is consulted, not narrated.

**Last updated:** 2026-05-07
**Updated by:** Cvetomir

---

## Current PI and sprint

- **Programme increment:** PI 2 / 2026
- **PI window:** April – June 2026 (six sprints: two in April, two in May, two in June)
- **Current sprint:** [fill in: e.g., "PI 2 Sprint 3 (started 2026-05-06)"]
- **Next deployment:** [fill in date]

---

## Delivery snapshot

### Now Assist Agentic Workflows
- **Implemented:** 8 of 10 planned + additional GSE requirements
- **In production with security approval:** 5
- **Pending security approval:** 3
- **Half-complete (resource pending):** Problem creation from similar incidents
- **In requirements / undefined:** "Vibe assistance for support engineers"

### Pipeline Automation (ServiceNow → Azure DevOps)
- **Catalogue items on dev:** 18
- **In production:** 13 (target: 18 imminently)
- **Automation rate:** 16% (current); 22% projected at 18 items; year target >25%
- **Cumulative automated fulfilments since October:** ~1,000

### ITOM
- **Service Mapping:** Tag-based model implemented (replacing manually created services)
- **Event Management:** Preliminary assessment phase; normalization layer being architected by Dan Leslie
- **Certificate Management:** 18 certificates scanned, 2 in production; KeyFactor integration under evaluation; lifecycle/notification features pending; further work unlikely to proceed — documentation recommended

### AiRR Assist
- **AiRR onboarding automation:** Live in production
- **Bot-to-bot integration design:** In progress (Cvetomir authoring)
- **Country whitelisting handover to GSE:** Pending KBA

---

## Top open decisions

| ID | Decision | Owner | Status | Notes |
|---|---|---|---|---|
| OD-RR-01 | Scoped app prefix for Azure DevOps automation app | User (Cvetomir) to confirm | Open | Required before any artefact references the app |
| OD-RR-02 | "Vibe assistance" definition and scope | Neil + Ken Heidegger + support community | Open | Session held 2026-04-08; outcome to be captured here |
| OD-RR-03 | Event Management normalization layer architecture | Dan Leslie | In design | Architect-led design session to be scheduled |
| OD-RR-04 | Service instance location — Alphabet vs. architect alternative | Architect team | Open | Determines CI tagging path |
| OD-RR-05 | KeyFactor integration approach for Certificate Management | Inetum + GSE | Open | Existing KeyFactor implementation discovered in RR estate |
| OD-RR-06 | Databricks backlog item — requirements | RR product team | Blocked | Pending discussion post-Easter |
| OD-RR-07 | LLM model selection per agent | Inetum + Group IT | Open per agent | Configurable in Now Assist admin; default Azure OpenAI Germany |

When a decision closes, change Status to "Decided" and append the chosen option plus the date. Keep the row.

---

## Active blockers

| ID | Blocker | Impact | Owner | Target resolution |
|---|---|---|---|---|
| BL-RR-01 | Pipeline rerun functionality awaiting security approval | Cannot deploy to production | Mark | [date] |
| BL-RR-02 | Now Assist functionality missing for some ITSM modules (e.g., Problem Management) | Limits agentic workflow coverage | Georgi + Ivan reviewing | [date] |

---

## Recently closed

| Date | Item | Outcome |
|---|---|---|
| 2025-11-24 | LLM provider decision | Azure OpenAI (Germany) selected over ServiceNow LLMs |
| 2026-01 | German Works Council approval | Secured |
| Q1 2026 | All Q1 GSE enhancement backlog items | Delivered |
| PI 1 2026 | AiRR onboarding automation | Live in production |
| PI 1 2026 | Service Catalogue — 13 automated items | Live in production |
| PI 1 2026 | Service Operations Workspace migration (from CSM Workspace) | Complete; positive GSC feedback |

---

## Next-PI focus (PI 2 / 2026)

- Event Management: unified data ingestion normalization layer; metric intelligence for EHM and forecasting.
- Agentic AI: continue defined use cases; deliver "Vibe assistance" once defined.
- Automation: mature into GSE self-sufficiency; Inetum on complex scenarios only; exceed 25% automation rate.
- Continuous improvement: iterative enhancements; move from reactive to proactive issue identification.

---

## Retro highlights to keep in mind

**Working well:** Excellent Inetum ↔ Rolls-Royce collaboration. Quick bug resolution. High-quality production releases. Successful CSM → Service Operations Workspace migration with better Now Assist support.

**Needs improvement:** Earlier requirements from product teams and architects. Better timely HLD/UAT documentation. Better handover documentation for project-to-BAU transitions. Clearer success metrics for senior stakeholders. Now Assist coverage gaps across ITSM modules. Some operations workspace functionality gaps.
