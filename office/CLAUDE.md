# Pixel Agents — Metaverse Office

This is the context file for the Pixel Agents metaverse office system.
It describes the virtual headquarters layout and the squad routing intelligence.

## What This Is

Pixel Agents is a VS Code extension that renders a top-down pixel-art office
populated by AI agents (Claude-powered). Each squad occupies a department room
in a 64x64 tile grid. Agents can be launched individually or as a full squad
from the CLI scripts at the project root.

## Office Layout

```
Rows  0-10   C-Level Suite       (gold floor, full width)
Rows 11-12   H-Corridor
Rows 13-24   Floor 1
               traffic-masters  (cols  0-19)
               design-squad     (cols 22-41)
               brand-squad      (cols 44-63)
Rows 25-26   H-Corridor
Rows 27-38   Floor 2
               copy-squad       (cols  0-19)
               cybersecurity    (cols 22-41)
               data-squad       (cols 44-63)
Rows 39-40   H-Corridor
Rows 41-52   Floor 3
               advisory-board   (cols  0-19)
               claude-code-mastery (cols 22-41)
               hormozi-squad    (cols 44-63)
Rows 53-54   H-Corridor
Rows 55-63   Floor 4
               movement         (cols  0-19)
               break-room       (cols 22-41)
               storytelling     (cols 44-63)
```

Vertical corridors occupy cols 20-21 and 42-43 within each floor band.

## Squad Routing Matrix

When a task arrives, match keywords to the correct squad:

| Keywords / Topics                               | Squad                  |
|-------------------------------------------------|------------------------|
| traffic, ads, paid media, facebook ads, google ads, media buy, funnel, conversion, CPC, CPM, ROAS | traffic-masters |
| branding, identity, logo, brand voice, brand strategy, positioning | brand-squad |
| copy, copywriting, text, email, headline, script, sales letter, VSL, hook | copy-squad |
| security, cybersecurity, hacking, vulnerability, OPSEC, firewall, audit | cybersecurity |
| data, analytics, dashboard, metrics, KPI, report, SQL, spreadsheet, tracking | data-squad |
| design, visual, UI, UX, graphic, illustration, Figma, layout, mockup | design-squad |
| viral, movement, community, grassroots, social proof, ambassador, culture | movement |
| narrative, story, storytelling, content, documentary, plot, structure | storytelling |
| growth, offer, hormozi, $100M, acquisition, value equation, lead magnet | hormozi-squad |
| advisory, board, mentor, feedback, strategy review, consultation | advisory-board |
| mastery, learning, Claude, AI, prompt engineering, automation, workflow | claude-code-mastery |
| CEO, CMO, CTO, COO, vision, roadmap, OKR, company-wide decision | c-level-squad |

## Routing Logic

The `office/orchestrate.js` script implements this routing.
It reads the task text, scores each squad by keyword frequency, picks the
highest-scoring squad, finds the squad's chief agent system prompt, and opens
a PowerShell terminal pre-loaded with that agent's context.

## File Locations

```
squads/<squad>/agents/          — agent system prompt .md files
office/tasks/backlog.md         — tasks waiting to be picked up
office/tasks/in-progress.md     — tasks currently being worked on
office/tasks/done.md            — completed tasks
office/SQUADS.md                — squad reference sheet
```

## Running Agents

```bash
# Launch a specific squad (all agents)
node launch-squad.js traffic-masters

# Launch a single agent
node launch-squad.js traffic-masters traffic-chief

# Show interactive menu
node launch-squad.js

# List all squads
node launch-squad.js --list

# Route a task automatically
node office/orchestrate.js "create a Facebook ads campaign for a fitness brand"
```
