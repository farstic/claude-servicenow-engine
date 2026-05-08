# Rolls-Royce — Engagement State

> **Living document.** Update after major events (PI planning, retro, security approval, go-live) or at least monthly. The Chief Architect persona reads this when answering any time-sensitive question. Keep entries concise — this file is consulted, not narrated.

**Last updated:** 2026-05-08
**Updated by:** Tsvetomir

---

## Current PI and sprint

- **Programme increment:** PI 2 / 2026
- **PI window:** April – June 2026
- **Current sprint:** [Pending sprint planning at the end of the week]
- **Next deployment:** [Pending sprint planning]

---

## Delivery snapshot

### Now Assist Agentic Workflows
- **Implemented:** 8 of 10 planned + additional GSE requirements (All 8 are in production with security approval).
- **Half-complete (resource pending):** Problem creation from similar incidents (Update expected at the end of the week).
- **In requirements / undefined:** "Vibe assistance" (Workshops starting at the end of the week. Currently a general topic, but will evolve into multiple topics/agents).

### Pipeline Automation (ServiceNow ↔ Azure DevOps)
- **Catalogue items on dev:** 18
- **In production:** 13 (target: 18 imminently - pending updates).
- **Cumulative automated fulfilments since October:** ~1,000

### AiRR Assist (Discord ↔ Now Assist Virtual Agent)
- **AiRR onboarding automation:** Live in production.
- **Country whitelisting handover to GSE:** Complete (KBA delivered).
- **Bot-to-bot integration design:** Custom Discord chat bot is integrated with Now Assist Virtual Agent. Base integration works, but functional/behavioral issues exist. Currently on the back burner.

---

## Top open decisions

| ID | Decision | Owner | Status | Notes |
|---|---|---|---|---|
| OD-RR-02 | "Vibe assistance" definition and scope | Neil + Ken Heidegger + support community | Open | Workshops starting end of week to define sub-topics and agents. |

*(Note: ITOM stream and other non-relevant decisions have been removed from tracking to maintain strict focus on active streams).*

---

## Active blockers

| ID | Blocker | Impact | Owner | Target resolution |
|---|---|---|---|---|
| BL-RR-02 | Now Assist functionality missing for some ITSM modules (e.g., Problem Management) | Limits agentic workflow coverage | Georgi + Ivan | Client is aware. Workshops planned to implement Problem Summarization skill and propose other OOTB ITSM skills. |

---

## Recently closed

| Date | Item | Outcome |
|---|---|---|
| 2026-05 | Azure DevOps Pipeline rerun security approval (Mark) | Approved. Deployed to Dev/Stage. Pending Prod deployment next week after Stage validation. |
| 2026-05 | Scoped app prefix for Azure DevOps | Resolved / No issues |
| 2026-05 | LLM model selection | Resolved (Azure OpenAI Germany locked) |
| 2026-05 | Country whitelisting | KBA delivered to GSE |
| PI 1 2026 | AiRR onboarding automation | Live in production |
| PI 1 2026 | Service Operations Workspace migration | Complete; positive GSC feedback |

---

## Retro highlights to keep in mind

**Working well:** Excellent Inetum ↔ Rolls-Royce collaboration. Quick bug resolution. High-quality production releases. Successful CSM → Service Operations Workspace migration with better Now Assist support.

**Needs improvement:** Earlier requirements from product teams and architects. Better timely HLD/UAT documentation. Better handover documentation for project-to-BAU transitions. Clearer success metrics for senior stakeholders. Now Assist coverage gaps across ITSM modules. Some operations workspace functionality gaps.