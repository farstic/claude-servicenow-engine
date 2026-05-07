# Rolls-Royce — Agentic Workflow Catalogue

> Detailed reference for the ten ITSM Agentic Workflows in the 2026 plan. The Chief Architect and Now Assist Specialist personas read this when engaging on any specific workflow. This file is reference content, not operational state — update only when the contractual scope changes.

---

## Workflow priority waves (Rolls-Royce-specific)

| Wave | Priority | Workflows |
|---|---|---|
| Wave 1 | Critical | Triage & Categorise; Investigate & Resolve; Auto-link to MIs and Problems; Proactive Detection of Recurring Issues |
| Wave 2 | High | KB / Similar Incident Recommendation; PIR Generation; Change Request Plan Generation; Conflict Detection; Change Quality Assessment; Pattern & Trend Analysis; Problem RCA Support |
| Wave 3 | Medium / Medium-High | Wrap-Up & Resolution Notes; SLA Explanation; Schedule a Change; Email-to-Task; Image-to-Task; Personalised Daily Plan; Task Prioritisation; Resolution Plan Generation; Service Improvement Recommendations |

Default routing for all workflows: Azure OpenAI (Germany region), governed by AI Control Tower.

---

## 1. Triage and Categorise ITSM Incidents — Wave 1

**Capability:** Autonomously assigns category, subcategory, service, service offering, and CI based on incident context. Identifies and links Major Incidents and Problems.

**Business problems addressed:** slow / inconsistent manual classification; incorrect service or CI selection; missing relationships to Major Incidents and Problems; SLA degradation due to inconsistent data.

**Example invocation:** *"Categorise and triage INC001234."*

**Design considerations specific to Rolls-Royce:**
- Output writes to `incident.category`, `incident.subcategory`, `incident.business_service`, `incident.service_offering`, `incident.cmdb_ci`, plus `incident.problem_id` and `incident.parent_incident` where Major Incident or Problem matches detected.
- Confidence threshold required: high-confidence auto-apply; low-confidence write to a holding field for GSC review.
- Override mandatory: P1/P2 priority cannot be auto-assigned without human-in-the-loop confirmation.

---

## 2. Investigate and Resolve ITSM Incidents — Wave 1

**Capability:** Analyses the incident and provides recommended resolution paths leveraging catalogue items, KB articles, and similar incidents.

**Business problems addressed:** time wasted searching for relevant information; lack of visibility into historical resolutions; inefficient troubleshooting.

**Example invocations:** *"Help me resolve INC001245."* / *"Find similar incidents or KB articles."*

**Design considerations:** retrieval over `kb_knowledge` and `incident` history (last 12–24 months window); ranking model output presented in a side panel of the Service Operations Workspace; agent does not write the resolution — it suggests.

---

## 3. Wrap-Up and Resolve Incident — Wave 3 (delivered earlier in Rolls-Royce sequencing)

**Capability:** Generates resolution notes, selects the correct resolution code, updates duplicates, attaches relevant KB / KE articles, and can draft new KB contributions.

**Business problems addressed:** poor or incomplete resolution notes; wrong or missing resolution codes; low Knowledge contribution rate; manual effort to link KE / KAs.

**Example invocations:** *"Wrap up and resolve INC000333."* / *"Generate resolution notes."*

**Design considerations:** resolution notes go through an editorial validation step before write; resolution code selection has explicit safety against closing incidents that should be problems; KB drafting goes to a knowledge author for review, not auto-published.

---

## 4. Generate Post-Incident Reviews (Major Incidents) — Wave 2

**Capability:** Generates full PIR documents — Executive Summary, Technical Analysis, Impact Assessment, Preventative Actions.

**Business problems addressed:** PIRs time-consuming and inconsistent; manual data consolidation; late or incomplete reports.

**Example invocation:** *"Generate a PIR for MI00077."*

**Design considerations:** input sources are the MI record, all linked incidents, the change(s) involved, the chat log from the Major Incident bridge if available; output reviewed by the Major Incident Manager before circulation.

---

## 5. Generate Change Request Plans — Wave 2

**Capability:** Creates Implementation Plan, Backout Plan, Test Plan, plus risk and impact analysis. Uses a sequence of specialist AI agents.

**Business problems addressed:** plan preparation takes hours; inconsistent quality across engineers; risk assessments skipped; poor documentation increases outage risk.

**Example invocations:** *"Generate a full plan for CHG003244."* / *"Create backout and test plans."*

**Design considerations:** multi-agent pattern — sub-agents for Implementation, Backout, Test, Risk, each producing a section reviewed by an orchestrator agent before write. Output goes to the change request work plan field; never auto-approves.

---

## 6. Assess Conflicts for a Change Request — Wave 2

**Capability:** Analyses CI relationships, overlapping changes, blackout windows, and maintenance periods to produce a conflict summary.

**Business problems addressed:** manual conflict detection slow and unreliable; risk of scheduling conflicting changes; difficult cross-service impact analysis.

**Example invocation:** *"Check conflicts for CHG00999."*

**Design considerations:** input sources are CMDB CI relationships, change calendar, blackout calendar, maintenance windows; output is a structured conflict report attached to the change record.

---

## 7. Assess Quality of a Change Request — Wave 2

**Capability:** Compares change to similar successful changes; provides structured rating and improvement suggestions.

**Business problems addressed:** poor change descriptions; missing risk / impact details; no consistent quality benchmark before approval.

**Example invocation:** *"Evaluate the quality of CHG002211."*

**Design considerations:** acts as advisory gate before CAB; never blocks the change but its rating is visible to CAB members.

---

## 8. Explain SLA — Wave 3

**Capability:** Explains SLA selection, elapsed time, pause / resume events, assignment handoffs, breach risk.

**Business problems addressed:** SLAs complex and poorly understood; lack of visibility into delays and pauses; hard to explain breaches to stakeholders.

**Example invocation:** *"Explain the SLA for INC001211."*

**Design considerations:** purely read-only; output text shown in side panel; never modifies SLA records.

---

## 9. Schedule a Change — Wave 3

**Capability:** Identifies optimal schedule windows based on conflicts, blackout periods, maintenance windows, duration.

**Business problems addressed:** manual scheduling inefficient; risk of collision with blackout / maintenance; difficult to coordinate across dependencies.

**Example invocation:** *"Find the earliest available schedule for CHG00543."*

**Design considerations:** suggests, does not commit; CAB or change owner approves the suggested window.

---

## 10. Auto-Link to Major Incidents and Problems — Wave 1

**Capability:** Real-time correlation between incidents and existing Major Incidents or Problems.

**Business problems addressed:** clearer visibility; faster coordination; improved Problem Management linking for prevention.

**Design considerations:** runs on incident insert and on subsequent updates; threshold for auto-link must avoid false positives; manual override always available.

---

## Additional capabilities in scope (beyond the core 10)

- **Pattern & Trend Analysis Across Large Volumes** — Wave 2. Multi-dimensional analysis to surface systemic issues.
- **Proactive Detection of Recurring Issues** — Wave 1 critical. Automated pattern detection feeding Problem Management.
- **Automated Task Classification & Field Population** — Wave 3. Real-time auto-fill across task records.
- **Email Processing into Structured Tasks** — Wave 3. Converts unstructured email intake into tasks.
- **Image Processing (Screenshots → Tasks)** — Wave 3. OCR-based extraction.
- **Personalised Daily Work Plan Generation** — Wave 3. Dynamic prioritisation per agent.
- **Effort, Impact & SLA-Based Task Prioritisation** — Wave 3. Objective prioritisation across an agent's queue.
- **Structured Resolution Plan Generation** — Wave 3. Tailored troubleshooting workflows.
- **Problem Investigation & RCA Support** — Wave 2. Cross-domain correlation.
- **Service Improvement Recommendations** — Wave 3. Behaviour and operational insights from surveys + metrics.
- **"Vibe Assistance for Support Engineers"** — new capability under definition. Neil's vision: enable domain experts without technical skills to diagnose and resolve issues through AI guidance.
