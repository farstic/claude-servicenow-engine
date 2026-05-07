# claude-servicenow

A two-tier ServiceNow expertise system for Claude.

- **Tier 1 — Claude.ai Projects**: master + per-client satellites for daily work.
- **Tier 2 — Claude Code**: local CLI with sub-agents and direct access to the official `ServiceNow/ServiceNowDocs` (Australia) repo.

Both tiers share the same `.claude/skills/` directory, so expertise is authored once.

---

## Quick start

1. Read `SETUP.md` end to end.
2. Add `ServiceNowDocs` as a submodule:
   ```bash
   git submodule add -b australia https://github.com/ServiceNow/ServiceNowDocs.git ServiceNowDocs
   git submodule update --init --recursive
   ```
3. **Tier 2:** open Claude Code in this folder (`claude`). Smoke test: *"Who are you and what specialists are available?"*
4. **Tier 1:** create the Master Project in claude.ai using `claude-ai-projects/master-project-instructions.md`. Create satellite Projects per active client using `claude-ai-projects/satellite-project-template.md`.

---

## Layout

```
.
├── README.md
├── SETUP.md                              ← step-by-step setup and daily workflow
├── CLAUDE.md                             ← Claude Code orchestrator config
├── .claude/
│   ├── skills/                           ← portable expertise (Tier 1 + Tier 2)
│   │   ├── gherkin-stories/SKILL.md
│   │   ├── hld-lld-documents/SKILL.md
│   │   ├── servicenow-technical-design/SKILL.md
│   │   ├── now-assist-genai/SKILL.md
│   │   ├── itsm-specialist/SKILL.md
│   │   ├── csm-specialist/SKILL.md
│   │   ├── hrsd-specialist/SKILL.md
│   │   └── itom-discovery-specialist/SKILL.md
│   └── agents/                           ← sub-agents (Tier 2 only)
│       ├── story-writer.md
│       ├── hld-lld-writer.md
│       ├── technical-designer.md
│       └── now-assist-specialist.md
├── claude-ai-projects/
│   ├── master-project-instructions.md    ← paste into Claude.ai Master Project
│   └── satellite-project-template.md     ← paste into each client Project
├── templates/
│   ├── gherkin-feature-template.md
│   └── hld-template.md
└── ServiceNowDocs/                       ← submodule, added by you in Quick start
```

---

## Versioning

This repo follows semver-ish: `vMAJOR.MINOR.PATCH`.
- **MAJOR**: structural change (new tier, new role taxonomy).
- **MINOR**: new sub-agent or new skill.
- **PATCH**: edits to existing skills/agents/templates.

Tag after every meaningful change: `git tag v1.0.0 && git push --tags`.

---

## Roadmap

**v1.0** (current): Story Writer, HLD/LLD Writer, Technical Designer, Now Assist Specialist as full sub-agents. ITSM, CSM, HRSD, ITOM/Discovery as outline skills.

**v1.1** (next): expand outline skills to full sub-agents as the user accumulates engagement-specific patterns.

**v2.0** (later):
- Integration Specialist, Security & GRC Specialist, CMDB & CSDM Specialist, ATF Author, Code Reviewer, Release/DevOps, BPC, Requirements Analyst, PDD Author
- Optional: ServiceNow MCP server integration so Claude can read directly from a dev instance
- Evaluation harness: golden prompts per role with expected-output checks
