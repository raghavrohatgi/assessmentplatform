# `system/` prototype — design comments

A pattern-by-pattern review of `index.html`, `app.html`, `app.css`, and `js/*` against `prototype-patterns/` (62 patterns across `01-foundation` → `06-visual-design`).

Scope: structural conformance, anti-pattern presence, file-size discipline, and concrete line-level fixes. Findings are categorised ✓ (clean), ⚠ (partial / drift), ✗ (anti-pattern present or required helper missing).

---

## Top-of-page summary

**What's strong** — the data-and-state layer (`state.js`) is reference-quality: `S._migrations` flag-map (P34) is used at scale (12 migrations), the `visibleTo` engine + `readBy[]` receipts (P26/P27) are textbook, persona IDs (P25) are stable, the multi-role helper suite (P15) covers every role from CLAUDE.md including GCA. Authoring helpers — the AI mock with confidence tiers (P3), feedback-aware regenerate (P4), translations side-by-side (P5 in legacy `questions.js`), the curriculum LO picker (P11), the block-array MCQ shape (P36), and the topic Socratic cascade in `student-retry.js` (P43) — are canonical implementations worth holding up as reference examples in `prototype-patterns/`.

**What needs work** — three categories of issue dominate:

1. **Visual-design floor missed.** `app.css` carries ~172 raw hex codes outside the `:root` token block (P59), six `.stat-card` colour variants live in parallel (P48), tabs use a thin coloured underline rather than a filled pill (P58), primary buttons lack the P60 hover + spring easing layer, and functional icons are emoji throughout (P49). No semantic-token layer (`--brand`, `--success`) exists.
2. **File-size discipline lapsed.** Eight JS files breach the 600-line floor (`state.js` 1486, `questions.js` 1214, `templates.js` 1112, `student-reports.js` 995, `tests.js` 922, `student-test.js` 874, `home.js` 847, `ai.js` 825, `translate.js` 755, `questions-mcq.js` 773, `results.js` 743, `student-retry.js` 717, `test-detail.js` 635). Most carry their own `══ SECTION ══` markers — the split lines are pre-drawn. `app.html` is 745 lines (Section A floor: <300), with 74 inline `style=` attributes, 23 hand-coded `.page-hdr` blocks (no `pageHeader()` helper, P57), and an inline `<script>` for MathJax config.
3. **Two hard anti-patterns shipped.** `translate.js:156-165` injects bracketed `[यह AI-अनुवादित नमूना है]` banners on demo translations — the exact P7 kill-target. `mcq-validation.js` + the publish paths in `questions-mcq.js`/`questions.js` don't run `findUnparliamentaryWords()` before promoting a question to school/System scope (P22 gap for shared-bank content).

The recommended order of work is in §6 at the bottom.

---

## 1. Foundation (`patterns/01-foundation.md`)

| Pattern | Status | Notes |
|---|---|---|
| **P1 Wizard** | ⚠ | Create-Test wizard (`tests.js:464+`) has honest step labels, horizontal type-card grid, parent intro framing on multi-concern steps. ✗ Step 2 ("For Whom") hardcodes `28 students / 30 students / 58 students` (`tests.js:634,834,877`) instead of `S.students.filter(s=>s.section===key).length` — "hardcoded denominators" anti-pattern. |
| **P2 Modal** | ⚠ | `closeModal(id)` exists (`ui.js:243`) with Esc + `data-removable="true"` support. ✗ No generic `openModal()`; each modal opens ad-hoc. ⚠ Backdrop-click handled per-modal — recommend a delegated `.modal-overlay.open` click handler. |
| **P3 AI assist (mocked)** | ✓ | `ai.js:1-60` keyed canned content, `:257` confidence tier, `:518` traffic-light dot, `:307-428` reusable generate modal with source/count/difficulty/types/keep-skip checkboxes. Loading microcopy stages at `:444-457`. |
| **P4 Feedback-aware regenerate** | ✓ | `ai.js:540-560` free-text + 6 quick-pick chips. `:232-245` regex steering. `:503-507` refined banner. `:517` per-card `✨ Refined` badge. |
| **P5 Side-by-side comparison** | ⚠ | `questions.js:186-254 qTranslationsPanelHTML()` is exemplary (auto-fit grid, ORIGINAL badge, live form-reads). ⚠ The newer block-based MCQ flow (`questions-mcq.js:121`) is single-language English — translations split into a separate `translate.js` workflow, losing the in-flow split-pane. Decide intentionally whether to retain inline-translate when the block flow becomes default. |
| **P6 Accessibility pack** | ✓ | TTS + dyslexia + contrast + "preview as student" modal all present (`accessibility.js`). `accApplyUserPrefs()` called from `init.js:5`. |
| **P7 Translation / i18n lookup** | ✗ | **Hard fail.** `translate.js:156-165 _txSimulatedTranslation` injects `[यह AI-अनुवादित नमूना है — कृपया संशोधित करें]` brackets + a `🌐 AI draft` `<span>` banner at `:133`. Replace with the silent fallback shape `ai.js:200-206` already uses (`_aiLookupTranslation`). |
| **P8 S.userPrefs** | ✓ | `accessibility.js:58` lazy init; `state.js:566` parallel guard. Persists via `saveState(S)`. |
| **P9 Toast + loading microcopy** | ✓ | `ui.js:232-240 toast(msg, type='info')` with class-driven variants. Loading stages live in AI/wizard modules. |
| **P10 "Preview as X"** | ✓ | Accessibility "Preview as student" modal (`accessibility.js:123-195`) is the canonical implementation. |

---

## 2. Data and state (`patterns/02-data-and-state.md`)

`state.js` is 1486 lines, `STATE_VERSION=23`, with 7 clean `/* ══ SECTION ══ */` markers (L1, 61, 90, 192, 584, 604, 654).

| Pattern | Status | Notes |
|---|---|---|
| **P13 Default with override** | ✓ | Test conditions/instructions inherit from blueprint then teacher overrides (`templates.js` blueprint metadata → `tests.js` step 5). |
| **P15 Multi-role user model** | ✓ | `state.js:14-49` — `user.roles[]` array from day one; legacy `role`→`roles[]` migration `:21-22`. Full helper suite incl. `primaryRole` with explicit override `:41`, precedence chain matches CLAUDE.md (`system_admin > group_admin > gca > school_admin > teacher > student > parent`). Principal persona (`teacher + school_admin`) supported end-to-end in `admin-school.js`. |
| **P15 Status helper** | ⚠ | Students have a 3-state `status` enum (`on-track / needs-att / at-risk`) at `:496-505` — no `studentStatusLabel(s)` helper. Sections only have `archived:bool` today — adding a third state would touch every `s.archived===false` site. Pre-emptive helpers cheap to add. |
| **P16 logActivity** | ✓ | `state.js:65-79` writes to `S.activityLog` (`{id, ts, actor, actorRoles, action, summary, meta}`), 500-row cap, used widely. ⚠ Four activity types logged but missing icon/group registration in `admin-activity-log.js:11-24`: `question.scope-approve`, `question.scope-reject`, `student.bulkTransfer`, `school.promote` — render with fallback dot. |
| **P17 First-class entity** | ✓ | Sections (`:568-574`) and Topics (`:1258-1273` via migration `topic-catalogue-2026-05-20`) both promoted. |
| **P17 Cascade-rename** | ⚠ | `admin-sections.js:227-235` cascades section rename to `S.students[].section` + `S.tests[].grade`. Good. ✗ No equivalent for topic rename, no `renameSection()` helper that walks announcements (`audience.sections[]`) or blueprints. If topics ever rename, FK strings will orphan silently. |
| **P18 Bulk import + +Add one** | ✓ | `admin-students.js:109-112` side-by-side `📋 Bulk Import` + `+ Add Student`. Bulk-import summary modal at `:406` surfaces successes + skipped rows with reasons. |
| **P19 Filter context propagation** | ✓✗ | ✓ `admin-students.js:227-228` pre-fills section + mismatch confirm at `:271-274` — exemplary. ✗ Same pattern absent from create-test wizard: My Tests filters don't pre-fill the wizard's "For Whom" step. |
| **P20 Preview-then-commit** | ✓ | `admin-year-ops.js:110 updatePromotePreview` and `:200` school-promote preview disable execute until plan valid. ⚠ Blueprint Builder (`templates.js`) saves directly; the live coverage heatmap (`:735`) is the preview surface, marginal pass. |
| **P25 Stable persona IDs** | ✓ | `tch1`, `s1-s10`, `sec1-sec5`, `admin-nita`, `admin-priya` — `userAnnouncementId(u)` at `:599-602` prefers `u.id` with legacy fallback. |
| **P34 `S._migrations` flag map** | ✓ | 12 migrations, all idempotent + ID-deduped, all dated. Reference-quality implementation. |
| **P42 Demo seeds paint all states** | ✓ | `S.tests` covers live/draft/scheduled/ready/evaluating/done; `S.questions` covers all 4 verdicts (promote/keep/revise/retire); `S.announcements` cover all audience types + urgent; students span the full status spectrum; blueprints span all 3 sharing models. Migrations seed specifically to fill demo gaps. |

---

## 3. Render and layout (`patterns/03-render-and-layout.md`)

| Pattern | Status | Notes |
|---|---|---|
| **P29 Hero for one, list for many** | ⚠ | ✓ Teacher attention block (`home.js:739-774`) length-branches drafts/scheduled correctly. ✓ Status pills (`home.js:669-685`). ✗ My Tests **inbox tiles** (`tests.js:139-145`) always render all 5 categories regardless of count — no hero/list/empty branching. ✗ **Recent results** (`tests.js:167-209`) uses `.slice(0,5)` unconditionally — N=1 renders as a small card not a hero. |
| **P30 Smart-default editable text** | ✓ | `tests.js:478-498` instruction templates per test-type + `xEdited` sentinel at `:578-583` + Reset button at `:802-809` with status caption "Default for [type]" / "Custom — edited by you". Canonical implementation. |
| **P31 Peer-card composition** | ✓ | Create-Test step 5 ("Setup", `tests.js:752-830`) has parent intro + 4 bounded peer cards (Schedule / Test Conditions / Instructions / Accessibility). Step label "Setup" honestly covers all four. Blueprint sharing-model radios (`templates.js:445-459`) also use this pattern with GCA gating + disabled state + tooltip reason. |
| **P32 Status pill row** | ✓ | `home.js:669-686` count-adaptive, hides when empty, rendered above attention block (teacher) and dash-grid (student). |
| **P33 Identity-focused greeting** | ⚠ | ✓ Teacher greet card (`home.js:22-35`) is fully P33: monogram + "Hi, ${first}." + subject/section + school + role pill + CTA. No clock. ✗ **Student `renderCompactGreeting` (`home.js:127-140`) uses `timeOfDayGreeting()`** at `:129` — exact anti-pattern. Remove the time-of-day call. |
| **P35 Separate inbound-signal surfaces** | ✓ | `toggleNotif`/`toggleAnn` are distinct topbar buttons; independent unread badges (`updateNotifBadge`/`updateAnnBadge`); cross-close handled. |
| **P40 Match re-render scope** | ✓ | Exemplary. `home.js:365-373 rerenderCalendarPanel` uses `node.replaceWith()` with stable id `cal-panel` for data-only changes; `:384-395 studentCalSetView` does a full `renderStudentHome()` for topology change, with explanatory comment. Reference implementation. |
| **P44 Adaptive content sectioning** | ✓ | `student-topics.js:148-209` — zero-attempt hero, grouped-by-subject for attempted, trailing "Not yet attempted" section. Decision tree pure. `student-reports.js:34,70 groupBySubject` + recency sort drives subject summary cards. |
| **P51 Action-first content order** | ✓ | My Tests (`tests.js`): scope tabs → inbox strip → group-by → pipeline → recent results → archive. Results (`results.js`): stats row → Action Plan as default tab → other lenses. Test detail (`test-detail.js`): breadcrumb → header → timeline + stage-dispatched right panel. ⚠ Student home dilutes by mixing hero "Live tests" panel with calendar/scores in a 2×2 grid; works because grid is small. |
| **P52 Tabs for same-shape, different-lens** | ✓ | `results.js:37-44` 6-lens tabs (Action Plan / Overview / Students / Questions / Topics / Coverage). `tests.js` Kanban vs List view toggle (`:9-15`). Persisted preference for Students cards-vs-table (`results.js:574-577`). |
| **P53 Card-collapse with inline drawer** | ✗ | My Tests pipeline cards (`tests.js:96-123`) render full content always; no collapse-by-default. Archive month sections (`tests.js:394-419`) likewise. Acceptable while card density is low; will degrade. |
| **P57 Page header per tab** | ⚠ | ✓ Structurally — `app.html` puts `.page-hdr` inside each `.screen` (23 occurrences). ✗ No `pageHeader(title, sub, rightContent)` helper — every header is inline HTML, so right-slot controls and freshness stamps can't be uniformly composed. Promote to a render-helper before more screens land. |

---

## 4. Content modalities (`patterns/04-content-modalities.md`)

| Pattern | Status | Notes |
|---|---|---|
| **P11 Hierarchical tree picker** | ✓ | `curriculum.js:227+` framework tabs (NCERT/CBSE) + breadcrumb (`:274-279`) + accordion (`:231-262`) + sticky selection summary (`:281-286`) + `+ Add defaults` per chapter (`:242`) + confirm CTA with count (`:290`). Reference-quality. |
| **P21 Contextual list header** | ✓ | `tests.js:125-165 renderInbox` — clicking a tile sets `testsInboxFilter` and pipeline collapses to the column with an `inbox-filter-note` strip showing `Showing draft only · clear filter` (`:163`). Strong compliance. |
| **P22 Content moderation** | ⚠ | ✓ `findUnparliamentaryWords()` (`state.js:617`) wired in `admin-announcements.js:235-242` with red-pill flagged word warning. ✗ **Missing on shared-bank publish path.** `questions-mcq.js:512 mcqPublish()` and `questions.js:1174 qSaveQuestion()` don't gate on profanity when scope ≠ private. Easy add: extend `mcq-validation.js:46 validateMCQ()` with a `PUBLISH_BLOCKED_PROFANITY` rule fired when `item.scope !== 'private'`. |
| **P23 Dual-purpose new/edit modal** | ✓ | `admin-school.js:130-170 openTeacherModal(id)`, `admin-students.js:224-257 openStudentModal(id)`, `admin-sections.js:176-205 openSectionModal(id)`, `admin-announcements.js:98-177 openComposeAnnouncementModal(editId)` all switch title/subline/save-button text on `isNew`. ⚠ Question/MCQ flow uses `mcqNewDraft()` only — no `openMcqModal(existingId)` entry. `psyRevise` stubs the open-for-revision path. Memory pref `Stub, don't omit` applies: route through `renderMCQBlockAuthor` with an `existingId` arg. |
| **P24 Edit history marker** | ⚠ | ✓ Announcements (`admin-announcements.js:77` rendering, `:258-260` writing, `:373` recipient mirror). ✗ Zero hits for `editedAt`/`editedBy`/`editCount` on questions, teachers, students, sections. Bank rows (`bank.js:57`) show version + scope + verdict but no `✏️ edited Xm ago` badge. |
| **P26 Audience targeting** | ✓ | `state.js:579-581` `{type:'all'\|'role'\|'sections', roles?, sections?}`. `announcementVisibleTo(a, u)` at `:585-597` handles all three with school_admin/system_admin bypass for management. Reference shape. |
| **P27 Per-user read receipts** | ✓ | `record.readBy: string[]` seeded `:579-581`. `unreadAnnouncementsFor(u)` at `:624-627`. Author-side `showAnnouncementReaders` modal in `admin-announcements.js:320-342` resolves UIDs to names. Rebroadcast nulls `readBy` correctly. |
| **P28 Role-adaptive profile + topbar** | ✓ | `profile.js:23-31` — one screen with conditional blocks per role; dual-role Principal renders both. `ui.js:261-298 toggleUserMenu` has a "Working as" switcher for multi-role users (goes beyond P28 minimum). ⚠ Sign-out lives in sidebar (`ui.js:227`) rather than the dropdown footer — minor P28 deviation. |
| **P36 Block-array shape** | ✓ | `mcq-blocks.js:30-32 newTextBlock`/`newImageBlock`/`newMathBlock` with stable `id` + `type` discriminator. `questions-mcq.js:39-40` stems/explanations as `{blocks:[...]}`; options carry stable string ids `'A','B','C','D'` with per-option `correct:boolean`. Slot constraints honoured (`mcq-blocks.js:18-25`). Images carry required `alt` validated at `mcq-validation.js:89`. Legacy `questions.js` MCQ path still uses flat-string options — acceptable while behind the `USE_BLOCK_MCQ` flag. |
| **P43 Socratic reveal cascade** | ✓ | `student-retry.js:282-344 topicHints(q.topic)` provides 3 hints per topic. `:342-343` "Show solution →" appears only when `exhausted`; otherwise "Still stuck? Reveal hint N+1 →". `:417-426` only advances hint counter on *new* wrong answer — no double-charge for same-wrong-answer resubmission. Reference implementation. |
| **P55 Voice input** | ✗ | Not implemented. Question authoring (heavy text-input surface, especially on tablet) is the highest-impact slot if you want to add it. |
| **P56 Drag-and-drop** | ✗ | Student moves between sections use the bulk-transfer mode (`admin-students.js:152-222`) — checkboxes + dropdown + Move button. Functional but doesn't ship the drag-and-drop path with modal fallback. Acceptable for v1. |

---

## 5. Dashboards and metrics (`patterns/05-dashboards-and-metrics.md`)

| Pattern | Status | Notes |
|---|---|---|
| **P12 Coverage / audit dashboard** | ⚠ | `student-reports.js:548 renderTopicsBlock` + Retry CTA in `student-topics.js:323` ships paired coverage + action. ✗ `admin-activity-log.js` is a flat event feed; not sticky-left identifier × scrollable middle × sticky-right summary. Out of pattern for activity log, which is acceptable, but flag if it scales to wider audit grids. |
| **P37 Per-segment metrics** | ✓ | `results.js:155-162` topic bars (per-topic pct + at-risk count); `:68-74` at-risk students per row; `:349-394` Performance Trend per-topic rows. Class Average at `:30` is a single-test number, not a blended cross-category rollup — acceptable. |
| **P38 Axes from data columns** | ⚠ | `results.js:362-393` Performance Trend uses array-index alignment for per-cell scores against an ordered `tests` label array — works visually but not time-aware. `:396-401 trendArrow` is last-two-points delta vs P38's "trailing-half vs prior-half". Tighten if charts gain x-axis interpretation. |
| **P39 Calendar Week/Month** | ✓ | Implemented in `home.js:172-183` (`S.studentCalendar = {view, anchorYMD}`) + `rerenderCalendarPanel` at `:365` with prev/next + jump-to-today + persisted state. Year-ops uses 3 action cards instead — appropriate for that surface. |
| **P41 Single-purpose action panels** | ⚠ | ✓ `test-detail.js:536-559 renderEvalQueue` is single-purpose with filter chips. ⚠ `admin-school.js:74-78` "Needs attention" panel hardcodes the second row text ("3 live tests across school — Grade 5A, 5B, 6A · 80–90 students") instead of deriving from `liveAcrossSchool` (computed at `:15`). Tighten to `liveAcrossSchool.map(...)`. |
| **P42 Behavioural attempt classification** | ✓ | `results.js:288-314` Top-5-hardest-questions 4-state taxonomy (Most students got this / Needs attention / Conceptually hard / Students likely guessed) with colour + label. `student-reports.js:466-520` per-student `computeBehaviourTip` + `renderBehaviourMeter` reading the 7-state `ATTEMPT_STATES` taxonomy at `state.js:943` (perfect / too-fast-correct / overtime-correct / careless / overtime-wrong / wasted / unattempted). |
| **P46 Unified-flag gate** | ⚠ | Not heavily exercised in current screens. Worth keeping in mind when feature-flag surfaces (`flags-root`) starts gating affordances across multiple components. |
| **P54 AI trust ladder** | ⚠ | ✗ `questions.js:318 aiCreateQuestionHeroHTML()` (defined in `ai.js:744`) is rendered at the *top* of Step 1 as a gradient banner — "AI as the hero" anti-pattern. Soft "You always review before saving" (`ai.js:751`) is present but the mandated `AI-generated · verify before acting` disclaimer is not. ✗ `psychometrics.js:284` "AI Verdict" banner also lacks the disclaimer. Add the disclaimer to both AI surfaces; consider demoting the Step 1 banner below the deterministic blank-question entry point. |

---

## 6. Visual design (`patterns/06-visual-design.md`)

This is the weakest area and the highest-ROI fix surface.

| Pattern | Status | Notes |
|---|---|---|
| **P14 Consistent colour coding** | ⚠ | `psychometrics.js:24-29 PSY_VERDICT_META` defined once + reused (`bank.js:50`) — good. `curriculum.js:5-8` framework palette likewise. ✗ The stage/status colour map is duplicated three times in `app.css` (inbox-tile L194-203, pipeline-col-hdr L237-242, stage-badge L249-254) instead of a single token. |
| **P45 Skill chips as scan anchors** | ⚠ | `bank.js:57-61` chips include type/difficulty/verdict/promo + colour-coded. ✗ Not right-aligned in their own grid column (sit at top of card body); no `@media (max-width:720px) { .row-chips { display:none } }` rule; chips repeat data inside the card body at `:65`. |
| **P47 Two-button tile disambiguation** | ✗ | `tests.js:96-123 stageCard` — card click and inline action button mostly land on the same destination, but for `done` and `evaluating` the card opens `openTestDetail` while the action navigates to `'results'`. Two intents under one tile without two explicit verb buttons. Add ghost-secondary + coral-primary pair on those two stages. |
| **P48 Colour restraint** | ✗ | Token block declares 9 distinct hues (coral, navy, blue, green, purple, amber, red + greys). `.stat-card` has 6 colour variants (`app.css:105-110`) — exact "5+ background variants" anti-pattern. A My Tests render shows coral CTA + 4-colour pipeline + red notif badge + red urgent strip = 6+ hues at once, above P48's 4-hue audit floor. Collapse `.stat-card` to one card + 3px left-edge stripe; consolidate pipeline tints into a single palette referenced by token. |
| **P49 Inline-SVG icon helper** | ✗ | No `icon(name, size, cls)` helper anywhere. Functional emoji throughout `app.html`: ♿ 📣 🔔 🔍 ＋ ✕ ⬇ ☰ ✦ 👤 🚪 🚨 🗑 ⬆️ ✓ ✎ ⏳ 📝 ▾. Ship a Lucide subset (~20 paths) and migrate. Keep 🎨 on proto-badge; drop the leading glyphs from `<select>` options (`app.html:133-134`) where they add nothing for colour-blind users. |
| **P50 Draggable FAB** | ✗ | Not present. Acceptable for current desktop-first admin/teacher product since global tools live in sidebar/topbar — flag if you add chat/AI as global affordances. |
| **P58 Filled-pill active tab** | ✗ | `app.css:389-392 .tab.active{color:var(--coral); border-bottom-color:var(--coral)}` — thin coloured underline, exact P58 anti-pattern. Rewrite to `border-radius:999px` + `.tab.active{background:var(--ink-1); color:#fff}` and re-declare `color` on the active-hover combo. |
| **P59 Token-first discipline** | ✗ | **~172 raw hex codes** in component CSS (out of ~202 total, ~30 inside `:root`). Examples: `app.css:89 box-shadow:0 4px 0 #B91C1C`; L168-254 status/badge clusters in raw hex duplicating values already in tokens (`#10B981` vs `--green`, `#F59E0B` vs `--amber`); L260 + L412 gradients with raw hex. **No semantic-token layer** — components use primitives (`var(--coral)` 100+ times) directly, no `var(--brand)`/`var(--success)`/`var(--text-muted)` indirection. ~1480 raw px values, no `--space-N` ladder. |
| **P60 Tactile primary buttons** | ✗ | `app.css:82-83 .btn-coral` has the floor-shadow primitive but: ✗ no `:hover` rule at all (grep confirms zero `.btn-coral:hover` rules) — pattern requires `translateY(-2px)` + taller floor shadow; ✗ no second ambient-halo shadow layer (`var(--btn-coral)` is single `0 4px 0 #C85E3A`); ✗ no spring easing (`cubic-bezier` count in CSS: zero); ⚠ active uses `translateY(3px)` vs pattern's `translateY(2px) scale(0.99)`; ✗ three parallel primary variants (`.btn-coral`/`.btn-blue`/`.btn-green`, L82-85) — P60 requires one primary per view. |
| **P61 Concrete spacing rhythm** | ⚠ | ✓ `.content` 24px, `.card` 20px. ✗ `.modal-body` 22px (pattern: ≥24px); `.screen` gap 20px (pattern: ≥32px). ✗ No page-bottom floor — `.content` has no `padding-bottom:64px`. ✗ Spacing not coded as tokens (no `--space-card-pad`, `--space-section-gap`, `--space-page-bottom`). |
| **P62 Grey test + emotional register** | ⚠ | Admin screens currently fail the grey test: removing colour leaves layout intact (stat-card stripes, pipeline tints, 3-colour nav badges are decorative). Admin/teacher register should be calmer than this. No surface-level intent annotation distinguishes admin (calm) from student celebration (warm). |

---

## 7. Section A — file structure & cross-cutting

- ✗ **`app.html` is 745 lines** vs the <300 floor. Two driving causes: (1) every screen has hand-coded `.page-hdr` markup (23 occurrences); (2) 74 inline `style="…"` attributes including full pill components (`app.html:347`), dropdown headers (L372-396), grid headers (L463-467). Move to CSS classes + a `pageHeader()` helper.
- ✗ **Inline `<script>` block at `app.html:19-32`** — MathJax config. Move to `js/mathjax-config.js` and `<script src=>` it.
- ⚠ **Eight JS files over the 600-line floor.** All carry their own section markers — the splits are pre-drawn:

| File | Lines | Suggested split |
|---|---:|---|
| `state.js` | 1486 | Acceptable as the single state hub if section banners stay clean. Consider lifting demo-only migration blocks (L1258+) to `state-migrations.js` if it grows further. |
| `questions.js` | 1214 | Keep wizard shell + Step 1/3/4; lift legacy MCQ/FIB/MTF/Short/TF/Passage rendering (L343-930) into per-qtype files. |
| `templates.js` | 1112 | Pre-marked at L280, L732, L1000: split into `templates.js` (library + picker, 1-279) / `templates-builder.js` (280-732) / `templates-coverage.js` (733-end). |
| `student-reports.js` | 995 | Pre-marked `LANDING` / `PER-ATTEMPT DETAIL` / `PASSAGE MODAL` / `UTIL` — split landing vs detail. |
| `tests.js` | 922 | Pre-marked at L464: `tests-mytest.js` + `tests-wizard.js`. |
| `student-test.js` | 874 | Single themed file, IIFE-scoped, sectioned — justifiable to leave but watch the line count. |
| `home.js` | 847 | Split `student-home.js` (panels + calendar + scoring + sparkline) out from teacher home. |
| `ai.js` | 825 | Pre-marked into 5 sections: `ai-mock-data.js` / `ai-generate-modal.js` / `ai-assist-toolbar.js` / `ai-hero.js`. |
| `translate.js` | 755 | Pre-marked into 4 sections — split into `translate-state.js` / `translate-list.js` / `translate-editor.js` / `translate-handlers.js`. |
| `questions-mcq.js` | 773 | Pre-marked into 5 sections at L279, 586, 658, 740 — splits are predrawn. |
| `student-retry.js` | 717 | 6-phase sectioned (session/render/transitions/summary/helpers) — splittable along those. |
| `results.js` | 743 | Pre-marked at L566: `results.js` (analysis) + `students.js`. |
| `test-detail.js` | 635 | Pre-marked at L200 + L524: `test-detail.js` + `test-detail-qbuilder.js` + `eval-queue.js`. |

- ✗ **Inline seed data leaks** out of `state.js`: `test-detail.js:100-110` 28 fake student records, `:262-272` `extraQs`, `:526-531` `EVAL_DATA`. Move to `state.js` per Section A.
- ✗ **`results.js:549-558 openResponseModal` uses `Math.random()>0.3`** for right/wrong simulation on every render — student answer sheet flips between renders. Make deterministic per (student, question) pair.

---

## 8. Priority order — recommended sequence

The list collapses the section findings into a do-this-first / do-this-soon / do-this-when-it-grows pile.

### A. Hard anti-patterns to fix now (small, high-impact)

1. **`translate.js:156-165`** — remove the `[यह AI-अनुवादित नमूना है]` bracketed banner + `🌐 AI draft` `<span>` injection. Route through `_aiLookupTranslation` shape (silent English fallback). [P7]
2. **`mcq-validation.js:46` + `questions-mcq.js:512` + `questions.js:1174`** — gate publish on `findUnparliamentaryWords()` when `scope !== 'private'`. [P22]
3. **`home.js:129`** — drop `timeOfDayGreeting()` from `renderCompactGreeting`. [P33]
4. **`results.js:549-558`** — replace `Math.random()` with deterministic seed (`hash(studentId+qId) % 100 < threshold`). [Section D anti-pattern]
5. **`admin-school.js:74-78`** — derive from `liveAcrossSchool` instead of hardcoded text. [P41]
6. **`admin-activity-log.js:11-24`** — register icon/group for `question.scope-approve`, `question.scope-reject`, `student.bulkTransfer`, `school.promote`. [P16]
7. **`tests.js:634,834,877`** — derive section student counts from `S.students.filter(s=>s.section===key).length`. [Section D anti-pattern]

### B. Structural cleanups to unblock everything visual (medium effort)

8. **Build `pageHeader(title, sub, rightContent)` helper** in `ui.js`; rip the 23 inline `.page-hdr` blocks from `app.html`. [P57]
9. **Build `icon(name, size, cls)` helper** in `ui.js` with a Lucide-style SVG path map; migrate the 11 functional emoji classes in `app.html` + sidebar nav. [P49]
10. **Move 74 inline `style="…"` attributes** in `app.html` into named CSS classes (`.eval-pending-pill`, `.dropdown-hdr`, `.assignment-grid-hdr`, etc.). Move MathJax config to `js/mathjax-config.js`. [Section A]
11. **Split the 8 over-600 files** along existing section markers (see table in §7).
12. **Move `extraQs` / `EVAL_DATA` / monitor students** out of `test-detail.js` into `state.js`.

### C. Visual-design floor (medium effort, high signal lift)

13. **Add semantic-token layer** in `app.css :root`: `--brand`, `--brand-mid`, `--brand-glow`, `--success`, `--danger`, `--warn`, `--text-muted`, `--surface-card`, `--shadow-card`, `--space-card-pad`, `--space-section-gap`, `--space-page-bottom`. [P59, P61]
14. **Sweep ~172 raw hex codes** out of component CSS into tokens. [P59]
15. **Add `.btn-coral:hover` rule** with `translateY(-2px)` lift, taller floor shadow + ambient-halo second layer, spring `cubic-bezier(.34, 1.56, .64, 1)` easing. Demote `.btn-blue`/`.btn-green` from primary. [P60]
16. **Convert `.tab.active` from underline to filled pill**; verify hover-on-active re-declares `color`. [P58]
17. **Collapse 6 `.stat-card` colour variants** to one card + 3px left-edge stripe. Consolidate pipeline tints. [P48, P14]
18. **Add page-bottom floor** `padding-bottom:64px` to `.content` and bump `.screen` gap to 32px, `.modal-body` to 24px. [P61]

### D. Pattern-shape misses to revisit when card density grows

19. **Card-collapse with inline drawer** on My Tests pipeline + archive cards (P53) — defer until counts justify.
20. **Two-button disambiguation** on `done`/`evaluating` stage cards (`tests.js:96-123`) — small refactor when you next touch the stage map (P47).
21. **Edit history fields** (`editedAt`/`editedBy`/`editCount`) on questions / teachers / students / sections; render `✏️ edited Xm ago` badge in bank rows + roster tables (P24).
22. **Filter-context propagation** from My Tests filters into the create-test wizard "For Whom" step (P19).
23. **`isSectionActive(id)` + `studentStatusLabel(s)` helpers** (pre-emptive — sections are 2-state today, students already 3-state) (P15).
24. **`renameSection()` cascade helper** that walks `S.students[].section`, `S.tests[].grade`, `S.announcements[].audience.sections[]`, blueprint coverage strings (P17).
25. **AI trust ladder disclaimer** ("AI-generated · verify before acting") added to `ai.js:744` hero + `psychometrics.js:284` verdict banner. Consider demoting the Step-1 banner below the deterministic blank-question entry point (P54).
26. **Voice input on question authoring** if tablet use is a real surface — Web Speech API, locale-aware `lang`, interim results, graceful error toasts (P55).

---

## 9. What to hold up as reference

When updating `prototype-patterns/`, the following implementations are canonical and worth citing as example anchors in the pattern bodies:

- **P34 `_migrations` flag map** — `state.js:198+` with 12 dated, idempotent, ID-deduped migrations.
- **P26 audience + `visibleTo` engine** — `state.js:585-597` is the cleanest shape across the codebase.
- **P27 `readBy[]` receipts** — `state.js:624-638` + author-side readers modal at `admin-announcements.js:320-342`.
- **P30 smart-default editable text** — `tests.js:478-498` + Reset affordance at `:802-809` with status caption.
- **P31 peer-card composition** — Create-Test step 5 (`tests.js:752-830`).
- **P36 block-array shape** — `mcq-blocks.js` + `questions-mcq.js:39-40` (stable option IDs `A`/`B`/`C` + per-option `correct:bool`).
- **P40 match re-render scope** — `home.js:365-373` partial vs `:384-395` full, with explanatory comment.
- **P42 behavioural attempt classification** — `state.js:943 ATTEMPT_STATES` (7-state taxonomy) + `student-reports.js:466-520`.
- **P43 Socratic reveal cascade** — `student-retry.js:282-344` + `:417-426` no-double-charge guard.
- **P11 hierarchical tree picker** — `curriculum.js:227-290`.

Per the standing memory `Update prototype-patterns when building` ([[feedback_update_prototype_patterns_when_building]]): once the §8 fixes ship, evaluate whether any new pattern (semantic-token layer, `pageHeader()` helper, `icon()` helper, `findUnparliamentaryWordsInQuestion()`) should land in `prototype-patterns/` itself.
