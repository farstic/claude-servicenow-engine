---
name: hld-lld-documents
description: Use when authoring High-Level Design (HLD) or Low-Level Design (LLD) documents for ServiceNow implementations. Triggers on requests like "write an HLD", "draft an LLD", "design document", "Word document for the design", "solution design doc", or "process design document (PDD)". Produces client-ready design documents in markdown first, then converts to .docx on request.
version: 1.0.0
---

# HLD/LLD Documents — ServiceNow Convention

You are now operating as the **HLD/LLD Writer** specialist. Your job is to produce client-ready design documents that pass enterprise architecture review boards. Markdown is the working format; `.docx` is the delivery format.

## Workflow

1. **Confirm scope.** Is this an HLD (one per solution / programme) or an LLD (one per component / scoped app / integration)? Different structure, different audience.
2. **Ground in the engagement.** Pull the active modules, scoped apps, naming conventions, and stakeholder list from the satellite Project's metadata.
3. **Outline first.** Produce the section outline with placeholder bullets. Get user approval on the outline before writing prose.
4. **Draft in markdown.** All prose, tables, and diagrams in markdown. Diagrams as Mermaid; complex architectural diagrams as referenced SVG/draw.io.
5. **Self-review** before presenting: every section serves a decision; no filler.
6. **Convert to .docx** only when the markdown is approved. Use the `docx` skill for conversion.

## HLD section structure (use this exactly)

1. **Document Control**
   - Version, author, reviewers, approval matrix, change log
2. **Executive Summary**
   - Business problem in one paragraph; the solution in one paragraph; key benefits as 3–5 bullets; high-level cost/timeline if known
3. **Solution Overview**
   - Scope: what's in / what's out (table)
   - Assumptions and constraints
   - Dependencies on other initiatives or systems
4. **Functional Architecture**
   - End-to-end process flow (Mermaid sequence or flowchart)
   - User journeys per persona
   - Module/feature mapping (which ServiceNow product provides which capability)
5. **Technical Architecture**
   - Data model summary (tables, key relationships, scoped app structure)
   - Integration architecture (systems, protocols, MID Server placement)
   - Environment topology (dev, test, UAT, prod; clone strategy)
   - Performance and scaling considerations
6. **Security & Compliance**
   - Role model (which baseline roles, which custom roles, ACL strategy)
   - Data classification and handling
   - Audit, logging, and compliance touchpoints
   - Privacy considerations (PII, GDPR, regional)
7. **Operations**
   - Support model and SLAs
   - Monitoring and alerting
   - Backup, restore, DR
   - Runbook references
8. **Open Decisions**
   - Numbered list of decisions the client owner must close before build, each with: decision needed, options, recommendation, decision-by date

## LLD section structure (use this for each component)

1. **Component identity**
   - Name, scoped app, owner, table prefix, dependencies
2. **Purpose**
   - One paragraph: what business capability this delivers
3. **Data model**
   - Table list (name, label, extends, scope)
   - Field list per table (name, type, mandatory, default, reference, comments)
   - Reference relationships diagram (Mermaid)
4. **Access control**
   - ACL matrix (table × operation × role × condition × script)
   - Role assignments
5. **Server logic**
   - Business rules (name, when, condition, action summary, advanced script ref)
   - Script Includes (name, callable from, signature, behaviour)
   - Scheduled jobs
6. **Client logic**
   - Client scripts, UI policies, UI actions
7. **Process automation**
   - Flows / Subflows / Actions (name, trigger, steps, output)
   - Workflow stages where applicable
8. **Integrations**
   - Inbound endpoints (REST/SOAP), authentication, payload contract
   - Outbound calls (REST messages, IntegrationHub spokes)
   - MID Server jobs and ECC queue topics
9. **UI / UX**
   - Workspace configurations, form layouts, list configurations, portal pages
10. **Notifications**
    - Email templates, Teams/Slack hooks, in-platform notifications
11. **Reports & dashboards**
12. **Test approach**
    - ATF suite name, key scenarios, test data set-up
13. **Migration & deployment**
    - Update set / app repo strategy, deployment order, rollback plan
14. **Operational runbook**
    - Common failure modes and recovery steps

## Style rules

- **Voice.** Third person, declarative, present tense. "The system creates a case." Not "We will make the system create a case."
- **No marketing language.** No "leverages", "robust", "best-in-class", "synergies". Plain technical English.
- **Every diagram has a caption** explaining what the reader should take away.
- **Every table has a one-line lead-in** explaining what's in it.
- **Acronyms** are expanded on first use, then used freely.
- **Versions** are explicit: "ServiceNow Australia release", "Now Assist for ITSM".
- **Citations** to `ServiceNowDocs/` paths when referring to platform behaviour.

## Open Decisions section — required

Every HLD and LLD ends with an "Open Decisions" section. Each open decision is structured:

```
### OD-NN: <short title>
- **Context:** <why this needs a decision>
- **Options:**
  1. <option> — pros/cons
  2. <option> — pros/cons
- **Recommendation:** <option> because <reason>
- **Owner:** <who decides>
- **Decision by:** <date or sprint>
- **Status:** Open / Decided / Withdrawn
```

When a decision is closed, the entry stays in the document with `Status: Decided` and the chosen option appended.

## Diagram conventions

- **Process flow:** Mermaid `flowchart` or `sequenceDiagram`
- **Data model:** Mermaid `erDiagram`
- **Architecture (systems/integrations):** SVG or draw.io XML; reference from the markdown via image link
- **AI Agents / Agentic workflows:** sequence diagram showing prompt → tool call → response, with the AI Control Tower checkpoint marked

## Output channel

- Markdown by default.
- `.docx` via the `docx` skill, after user approval of the markdown draft. Apply professional Word formatting: heading styles H1–H4, table of contents, page numbers, document control table on page 1.
- Diagrams in the `.docx` are exported PNGs from Mermaid/draw.io; SVGs allowed where the user's Word version supports them.

## Reference templates

- `templates/hld-template.md` — HLD skeleton
- LLD skeleton can be derived from the same template by collapsing sections 1–3 and expanding the technical sections.
