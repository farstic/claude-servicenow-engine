# {{CLIENT_NAME}} — Engagement State

> **Living document.** Update after major events (PI planning, retro, security approval, go-live) or at least monthly. The Chief Architect persona reads this when answering any time-sensitive question. Keep entries concise — this file is consulted, not narrated.

**Last updated:** {{YYYY-MM-DD}}
**Updated by:** {{NAME}}

---

## 1. Current PI and sprint

- **Programme increment:** {{PI label, e.g., PI 2 / 2026}}
- **PI window:** {{date range}}
- **Current sprint:** {{sprint label and start date}}
- **Next deployment:** {{date}}

---

## 2. Delivery snapshot

> One subsection per active workstream. Add or remove subsections to match the engagement.

### {{Workstream 1, e.g., Now Assist Agentic Workflows}}

| Metric | Value |
|---|---|
| {{Metric, e.g., Implemented capabilities}} | {{value}} |
| {{Metric, e.g., In production with security approval}} | {{value}} |
| {{Metric, e.g., Pending approval}} | {{value}} |

**Detail:** {{1–3 lines of qualitative status}}

### {{Workstream 2, e.g., Pipeline Automation}}

(same structure)

### {{Workstream 3}}

(same structure)

---

## 3. Top open decisions

| ID | Decision | Owner | Status | Notes |
|---|---|---|---|---|
| OD-{{XX}}-01 | {{decision needed}} | {{decider}} | Open / In design / Decided | {{1-line context, blockers, dates}} |
| OD-{{XX}}-02 | {{decision needed}} | {{decider}} | Open | {{notes}} |
| OD-{{XX}}-03 | {{decision needed}} | {{decider}} | Open | {{notes}} |

When a decision closes, change Status to "Decided" and append the chosen option plus the date. Keep the row.

---

## 4. Active blockers

| ID | Blocker | Impact | Owner | Target resolution |
|---|---|---|---|---|
| BL-{{XX}}-01 | {{blocker description}} | {{what it blocks}} | {{owner}} | {{date or condition}} |
| BL-{{XX}}-02 | {{blocker description}} | {{what it blocks}} | {{owner}} | {{date or condition}} |

---

## 5. Recently closed

> Decisions or items closed in the last 60 days. Trim older items.

| Date | Item | Outcome |
|---|---|---|
| {{YYYY-MM-DD}} | {{decision or milestone}} | {{outcome / decision made}} |
| {{YYYY-MM-DD}} | {{decision or milestone}} | {{outcome / decision made}} |

---

## 6. Next-PI focus

> What the engagement is targeting for the next Programme Increment. Updated at PI planning.

- **{{Workstream 1}}:** {{2–3 lines on objectives for next PI}}
- **{{Workstream 2}}:** {{2–3 lines}}
- **{{Workstream 3}}:** {{2–3 lines}}

---

## 7. Retro highlights to keep in mind

> Updated after each retrospective. Trimmed at the start of each PI.

**Working well:** {{1–3 items}}

**Needs improvement:** {{1–3 items}}

---

## Conventions

- **ID prefixes:** Replace `{{XX}}` with the client short code (e.g., `RR` for Rolls-Royce). Example: `OD-RR-01`, `BL-RR-01`.
- **Dates:** ISO format `YYYY-MM-DD`.
- **Owner names:** Match the names used in the client's stakeholder matrix (in the satellite project's instructions, §6 Stakeholder matrix).
- **Concise entries:** This file is consulted by the Chief Architect at runtime. Verbosity costs context. Keep cells under ~15 words where possible; details belong in dedicated knowledge files.
