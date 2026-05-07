# claude-servicenow — Setup Guide (v1)

This repo is your two-tier ServiceNow expertise system for Claude.

- **Tier 1 — Claude.ai Projects** (web/mobile/desktop): daily driver for stories, HLDs, design discussions, transcript extraction, client review prep.
- **Tier 2 — Claude Code** (local CLI): heavy lifting with sub-agents, code review, ATF generation, integration scaffolding, batch story production.

Both tiers share the same `.claude/skills/` directory, so expertise is authored once.

---

## Prerequisites

| Tool | Why | Verify with |
|---|---|---|
| Git ≥ 2.30 | Manage repo + ServiceNowDocs submodule | `git --version` |
| Node.js ≥ 18 | Required by Claude Code | `node --version` |
| Claude Code CLI | Tier 2 runtime | `claude --version` |
| A Claude Pro subscription | Skills enabled in claude.ai + Claude Code | Settings → Features → Skills (must be ON) |

Install Claude Code if not already installed:
```bash
npm install -g @anthropic-ai/claude-code
```

---

## Step 1 — Clone the working repo

This is the local repo that contains *your* skills, agents, templates, and project instructions.

```bash
# Pick a parent location; I suggest ~/work or similar
cd ~/work
git clone <your-private-remote> claude-servicenow
# OR if starting fresh and you'll push later:
mkdir claude-servicenow && cd claude-servicenow && git init
```

Drop the v1 pack contents into this folder. The structure should look like:

```
claude-servicenow/
├── README.md
├── SETUP.md                              ← you are here
├── CLAUDE.md                             ← Claude Code orchestrator config
├── .claude/
│   ├── skills/                           ← portable expertise (works in Tier 1 + Tier 2)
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
├── claude-ai-projects/                   ← paste-ready instructions for Tier 1
│   ├── master-project-instructions.md
│   └── satellite-project-template.md
├── templates/                            ← reusable artefact skeletons
│   ├── gherkin-feature-template.md
│   └── hld-template.md
└── ServiceNowDocs/                       ← git submodule, added in Step 2
```

---

## Step 2 — Add ServiceNowDocs as a submodule

The submodule means you reference the official repo without copying it. Updates are a one-line `git submodule update --remote`.

```bash
cd ~/work/claude-servicenow
git submodule add -b australia https://github.com/ServiceNow/ServiceNowDocs.git ServiceNowDocs
git submodule update --init --recursive
```

To pull the latest ServiceNow docs (do this monthly):
```bash
git submodule update --remote ServiceNowDocs
git add ServiceNowDocs
git commit -m "Bump ServiceNowDocs to latest australia"
```

To switch release families later (e.g., when the next family ships):
```bash
cd ServiceNowDocs
git fetch origin
git checkout <new-branch-name>     # e.g., bangalore, when it exists
cd ..
git add ServiceNowDocs
git commit -m "Switch ServiceNowDocs to <new-branch-name>"
```

---

## Step 3 — Set up Tier 2 (Claude Code)

From inside the repo:

```bash
cd ~/work/claude-servicenow
claude
```

Claude Code will read `CLAUDE.md` automatically and pick up everything in `.claude/skills/` and `.claude/agents/`.

Smoke test:
```
> Who are you and what specialists are available?
```

Expected: Claude introduces itself as the Chief ServiceNow Architect and lists the available sub-agents and skills.

Second smoke test:
```
> I have a transcript snippet. Draft 3 Gherkin stories for restricting incident creation to GSC agents only.
```

Expected: the orchestrator routes you to `story-writer`, asks for your approval to proceed, then produces stories using the `gherkin-stories` skill.

---

## Step 4 — Set up Tier 1 (Claude.ai Projects)

### 4a — Enable Skills in Claude.ai
Settings → Features → toggle **Skills** ON.

### 4b — Create the Master Project
1. Go to **claude.ai/projects** → **New Project**
2. Name: `ServiceNow Architect — Master`
3. Description: `Master orchestrator for all ServiceNow expertise. No client-confidential data here.`
4. **Custom instructions**: paste the entire content of `claude-ai-projects/master-project-instructions.md`
5. **Project knowledge** (optional anchors — small, generic, non-confidential):
   - `templates/gherkin-feature-template.md`
   - `templates/hld-template.md`
6. **Skills**: upload the four core skills as `.zip` files (one per skill folder), or attach them via the Skills panel:
   - `gherkin-stories`
   - `hld-lld-documents`
   - `servicenow-technical-design`
   - `now-assist-genai`

### 4c — Create the Satellite Projects
For each active client, repeat:
1. **New Project** → name `<Client> — Active Engagement` (e.g., `Richemont — Active Engagement`)
2. **Custom instructions**: paste `claude-ai-projects/satellite-project-template.md` and fill in the `{{CLIENT_NAME}}` and other placeholders
3. **Project knowledge**: client-specific docs only — transcripts, scoped app exports, current-state diagrams, naming conventions
4. **Skills**: same four core skills (skills are domain-portable)

### 4d — Confidentiality firewall
- The Master Project never receives client transcripts, scoped app names, internal client IDs, or Richemont/Rossmann-specific business logic.
- Client-specific data lives only inside the matching satellite Project.
- When you copy a finding from a satellite back to the master, **anonymise it first**.

---

## Step 5 — Daily workflow

### Tier 1 (Claude.ai)
- Casual brainstorming, single-document tasks, transcript extraction → use the matching satellite Project.
- Cross-client reusable methodology, template improvements → master Project.

### Tier 2 (Claude Code)
- Run from `~/work/claude-servicenow`.
- Anything that would benefit from reading 5+ ServiceNow doc pages, generating multiple linked artefacts, or operating on local code → use Claude Code so you get true sub-agents and direct access to `ServiceNowDocs/`.
- Use `@story-writer`, `@hld-lld-writer`, etc. to invoke sub-agents explicitly when you want to bypass the orchestrator's routing-approval step.

---

## Step 6 — Maintenance ritual (monthly, ~30 min)

1. `git submodule update --remote ServiceNowDocs && git commit -am "Bump ServiceNowDocs"`
2. Skim ServiceNow's release notes (`ServiceNowDocs/markdown/release-notes/` or equivalent path) for breaking changes that affect any skill.
3. Update the affected `SKILL.md` files. Bump the `version:` in their frontmatter.
4. Re-upload the changed skills to your Claude.ai Projects.
5. Tag the repo: `git tag v1.x.0 && git push --tags`.

---

## Step 7 — Extending the system

Add a new sub-agent:
1. Create `.claude/agents/<role>.md` with YAML frontmatter (`name`, `description`, `tools`, `model`) and a body with the persona and protocols.
2. Add a corresponding `.claude/skills/<domain>/SKILL.md` if the role needs domain knowledge that other agents could also use.
3. Register the role in `CLAUDE.md` under "Specialist roster".
4. Test with `@<role>` in a Claude Code session.

Add new domain knowledge:
1. New `SKILL.md` under `.claude/skills/<domain>/`.
2. Reference it in any sub-agent that should auto-load it.
3. Upload to relevant Claude.ai Projects.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Claude Code doesn't pick up skills | Confirm you're in `~/work/claude-servicenow`. Run `claude /agents` and `claude /skills` to list. |
| `ServiceNowDocs/` is empty | `git submodule update --init --recursive` |
| Sub-agent not invoked automatically | Tighten the `description` field — that's what the router matches against. Add explicit trigger phrases. |
| Skills not auto-loading in claude.ai | Settings → Features → Skills must be ON; skills must be uploaded to the specific Project. |
| Output drifts from professional English | The master instruction enforces this; if drift persists, add a `LANGUAGE: English (corporate, professional)` line to the satellite Project's instructions. |
