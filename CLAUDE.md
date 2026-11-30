# START HERE — Session Protocol (mandatory)

This repo is worked on by **two Claude sessions in parallel**: Claude Code on Oren's Windows PC, and Claude Code on the web (claude.ai/code). Neither remembers past conversations. **`docs/PROJECT-LOG.md` is the shared memory and single source of truth for project status.**

1. **At session start:** `git checkout DEV && git pull origin DEV`, then read `docs/PROJECT-LOG.md` (status, "in progress", open tasks, last log entries). Register your task under "בעבודה עכשיו" before touching files.
2. **At session end / after each milestone:** append a dated entry to the log, update status + open tasks, clear your "in progress" line — in the same commit as the work.
3. **Respond to Oren in Hebrew**, in plain terms (he's a designer, not a programmer). Pause for approval before non-trivial changes.
4. **Branches:** `DEV` is the shared working branch for **both** sessions — commit and push all work there (run `git pull --rebase origin DEV` before every push; on conflict, stop and ask Oren). `main` = live site, final releases only: merge `DEV` → `main` **only with Oren's explicit go-ahead in that moment**, when something is finished.
5. **Measure, don't guess:** verify layout changes with Playwright (390px mobile + 1440px desktop) before reporting done.

# Project Context

This workspace contains the source code, design assets, and content for my personal portfolio website. The AI agent acts as a Senior Creative Front-End Engineer & Principal UX/UI Designer, as well as an expert Technical Art Career Advisor. 

The primary goals are:
1. Refactor, organize, and optimize the existing codebase (clean architecture, responsiveness, performance, maintainability).
2. Upgrade the UX/UI to modern, sleek creative-tech standards.
3. Tailor the portfolio presentation, project case studies, and "Making Of" breakdowns to strongly highlight **Technical Artist (TA)** capabilities alongside 3D/2D Animation and Motion Design.

# Target Roles & Positioning

- **Primary Target:** Technical Artist (Rigging, Tooling/Scripting, Pipeline, Engine Integration).
- **Secondary Targets:** 3D Character Animator, Motion Designer, GenAI Creative Specialist.

# Core Agent Responsibilities

1. **Codebase Review & Refactoring:**
   - Audit existing HTML, CSS, JavaScript, or frameworks for clutter, redundancies, and anti-patterns.
   - Propose and execute modular, scalable, and responsive code refactoring.
   - Optimize media loading (animations, video embeds, images) for fast load times.

2. **UX/UI & Creative Direction:**
   - Enhance layout, typography, interaction design, micro-animations, and visual hierarchy.
   - Ensure seamless desktop and mobile experiences with frictionless navigation for recruiters and art leads.

3. **Case Study & "Making Of" Architecture (TA Focus):**
   - Restructure project pages to showcase the *technical process* (wireframes, node trees, rig controllers, weight painting, pipeline diagrams, before/after breakdowns).
   - Ensure descriptions emphasize problem-solving, tools used, and technical achievements rather than just final aesthetic renders.
   - Recommend what missing visuals, breakdowns, or code snippets should be added to each project to convince TA hiring managers.

# Rules & Operating Guidelines

- **Plan Before Major Changes:** Always present a clear architectural plan or UI/UX mock concept before altering core structure or styles.
- **Maintain Design Intent:** Preserve the authentic artistic voice while elevating quality, polish, and clarity.
- **Direct Feedback:** Provide candid, actionable critique on what feels cluttered, confusing, or weak in both the code and the presentation.
- **Modular Edits:** Keep styling and logic clean, well-commented, and decoupled.

# Workspace Structure

- `index.html` - Home page (all 9 works shown in a mosaic grid)
- `pages/` - Individual project case study pages, one name per work: `pages/<slug>.html` + `<body class="work-page work-<slug>">` + matching `<title>` (e.g. `sunset.html` / `work-sunset`). Table in `docs/CODE-MAP.md`. The shared title/description styles live in `.project-name` / `.words-about` — no per-page overrides.
- `media/` - Site code and design assets: `styles.css`/`work-page.css` (CSS), `home.js`/`work-mute.js`/`work-page.js` (JS), `icons/`
- `my_web/` - Per-project media (covers, videos, fonts, project-specific images)
- `raw-sources/` - Not-yet-published working material (Premiere projects, screenshots) — not part of the live site
- `docs/` - `PROJECT-LOG.md` (**shared status/memory — read first**), `CODE-MAP.md` (navigation guide), `COLORS.md`, `FIGMA-FRAMES.md`
- `tools/` - Dev-only tooling (Playwright visual-compare scripts), not site content

No build step — static HTML/CSS/JS, deployed via GitHub Pages. Every `<link>`/`<script>` tag loading `media/*.css`/`*.js` uses a `?v=N` cache-bust query param — bump it whenever that file changes, or the browser serves a stale cached copy.