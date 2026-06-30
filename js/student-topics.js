/* ══ STUDENT TOPICS — Surface 3 (V2 §7.1) ══
   Roadmap: specs/student-report-roadmap.md
   Two surfaces:
     3a — Mastery grid (renderStudentTopicsScreen)
          Tiles grouped by subject, each coloured by mastery tier.
     3b — Per-topic detail (renderStudentTopicDetail)
          All questions on a single topic across the student's attempts,
          with click-through to each source attempt (reuses the
          srOpenRevisionItem jump-to-question infrastructure).

   Cross-module deps (loaded earlier):
     - state.js : S, user, MASTERY_TIERS, MASTERY_TIER_ORDER,
                  topicMastery, studentTopicMastery, topicKey,
                  parseTopicKey, attemptKey
     - home.js  : escapeHtml, subjectShort
     - ui.js    : navTo, toast
*/

/* ── 3a — Mastery grid ─────────────────────────────────────── */

// Filter state — persisted module-locally across renders within a session.
let _topicsFilter = { subject: 'all', perf: 'all' };

function renderStudentTopicsScreen() {
  const root = document.getElementById('student-topics-root'); if (!root) return;
  const sid = (user && user.id) || 's1';
  const all = studentTopicMastery(sid);

  // R2 fix: if the previous session pinned the filter to a subject that no
  // longer matches any topic, reset to 'all' so the user isn't trapped on a
  // perpetually-empty grid. Mirrors the R14 fix in student-reports.js.
  const knownSubjects = new Set(all.map(t => t.subject));
  if (_topicsFilter.subject !== 'all' && !knownSubjects.has(_topicsFilter.subject)) {
    _topicsFilter.subject = 'all';
  }

  // Apply filters
  const filtered = all.filter(t => {
    if (_topicsFilter.subject !== 'all' && t.subject !== _topicsFilter.subject) return false;
    if (_topicsFilter.perf === 'needs-work' && !['attempted','familiar'].includes(t.mastery.tier)) return false;
    if (_topicsFilter.perf === 'strong'     && !['proficient','mastered'].includes(t.mastery.tier)) return false;
    return true;
  });

  // Group by subject, preserving subject-by-recency order (subjects with the
  // most-recently-attempted topics float to the top).
  const subjects = _subjectsByRecency(all);

  // Headline counts for the screen sub-line.
  const attemptedCount = all.filter(t => t.mastery.tier !== 'not-attempted').length;
  const sublineParts = [
    `${all.length} topic${all.length===1?'':'s'} in catalogue`,
    `${attemptedCount} attempted`,
  ];

  // Page header lives in app.html's .page-hdr — no duplicate title here.
  // Dynamic count line surfaces as a small status row above the legend.
  root.innerHTML = `
    <div class="topics-screen">
      <div class="topics-screen-status">${sublineParts.join(' · ')}</div>

      ${_renderMasteryLegend()}

      <div class="topics-filter-row" id="topics-filter-row">
        ${_renderTopicsFilterChips(subjects)}
      </div>

      <div class="topics-screen-body" id="topics-screen-body">
        ${_renderTopicsBody(filtered)}
      </div>
    </div>`;
}

function _subjectsByRecency(items) {
  const subjects = [...new Set(items.map(t => t.subject))];
  // Subjects with the highest aggregate "n" attempted-questions count rise first.
  return subjects.sort((a,b) => {
    const aN = items.filter(t => t.subject === a).reduce((s,t)=>s+(t.mastery.n||0), 0);
    const bN = items.filter(t => t.subject === b).reduce((s,t)=>s+(t.mastery.n||0), 0);
    return bN - aN;
  });
}

function _renderTopicsFilterChips(subjects) {
  const f = _topicsFilter;
  // Apostrophe-safe via data-* attributes + delegated handler (§7.18 pattern).
  const subjectChip = (id, label) =>
    `<button class="topics-filter-chip ${f.subject===id?'on':''}" data-axis="subject" data-value="${escapeHtml(id)}" onclick="srTopicsFilterFromChip(this)">${escapeHtml(label)}</button>`;
  const perfChip = (id, label, icon) =>
    `<button class="topics-filter-chip ${f.perf===id?'on':''}" data-axis="perf" data-value="${escapeHtml(id)}" onclick="srTopicsFilterFromChip(this)">${icon} ${escapeHtml(label)}</button>`;

  const subjectChips = [subjectChip('all','All')]
    .concat(subjects.map(s => subjectChip(s, subjectShort(s))))
    .join('');
  const perfChips = [
    perfChip('all','All performance',''),
    perfChip('needs-work','Needs work','⚠'),
    perfChip('strong','Strong','★'),
  ].join('');

  return `
    <div class="topics-filter-group">
      <span class="topics-filter-label">SUBJECT</span>
      ${subjectChips}
    </div>
    <div class="topics-filter-group">
      <span class="topics-filter-label">PERFORMANCE</span>
      ${perfChips}
    </div>`;
}

// Delegated handler — reads the axis + value from the chip's data-* attrs
// (apostrophe / quote-safe) and forwards to the canonical setter.
function srTopicsFilterFromChip(el) {
  if (!el || !el.dataset) return;
  setTopicsFilter(el.dataset.axis, el.dataset.value);
}

function setTopicsFilter(axis, value) {
  if (axis === 'subject') _topicsFilter.subject = value;
  if (axis === 'perf')    _topicsFilter.perf    = value;
  const sid = (user && user.id) || 's1';
  const all = studentTopicMastery(sid);
  const subjects = _subjectsByRecency(all);
  const filtered = all.filter(t => {
    if (_topicsFilter.subject !== 'all' && t.subject !== _topicsFilter.subject) return false;
    if (_topicsFilter.perf === 'needs-work' && !['attempted','familiar'].includes(t.mastery.tier)) return false;
    if (_topicsFilter.perf === 'strong'     && !['proficient','mastered'].includes(t.mastery.tier)) return false;
    return true;
  });
  const frow = document.getElementById('topics-filter-row');
  if (frow) frow.innerHTML = _renderTopicsFilterChips(subjects);
  const body = document.getElementById('topics-screen-body');
  if (body) body.innerHTML = _renderTopicsBody(filtered);
}

function _renderMasteryLegend() {
  const order = ['mastered','proficient','familiar','attempted','not-attempted'];
  return `
    <div class="topics-legend">
      ${order.map(tier => {
        const m = MASTERY_TIERS[tier];
        return `<span class="topics-legend-pill" title="${escapeHtml(m.short||m.label)}" style="background:${m.bg};color:${m.color};border-color:${m.border}"><span class="topics-legend-dot" style="background:${m.color};display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:9px;line-height:1;width:14px;height:14px;border-radius:50%" aria-label="${escapeHtml(m.short||m.label)}">${m.glyph||''}</span>${escapeHtml(m.label)}</span>`;
      }).join('')}
    </div>`;
}

function _renderTopicsBody(items) {
  if (!items.length) {
    return `<div class="callout info" style="margin-top:8px"><span>✨</span><span>No topics match these filters yet. Adjust the filter chips above.</span></div>`;
  }

  // Split: attempted topics (any of the 4 tiers above not-attempted) shown
  // grouped by subject; not-attempted topics aggregated into a single
  // "Not yet attempted" trailing section.
  const attempted   = items.filter(t => t.mastery.tier !== 'not-attempted');
  const notAttempted = items.filter(t => t.mastery.tier === 'not-attempted');

  // Zero-attempt hero — when the student hasn't touched any topic in this
  // catalogue yet, the grid would be all "not-attempted" tiles with no
  // context. Lead with an inviting block explaining what this page becomes
  // once they take a few tests.
  const zeroAttemptHero = attempted.length === 0 ? `
    <div style="background:linear-gradient(135deg,var(--coral-l),var(--blue-l));border:1.5px solid var(--border);border-radius:var(--r-lg);padding:18px 22px;margin-bottom:18px;display:flex;gap:14px;align-items:center">
      <div style="font-size:38px;flex-shrink:0">🗺️</div>
      <div style="flex:1">
        <div style="font-family:var(--head);font-size:15px;font-weight:800;margin-bottom:4px">Your mastery map is empty — for now.</div>
        <div style="font-size:12.5px;color:var(--text);line-height:1.5">Each tile below is a topic in your curriculum. As you take tests, the tiles light up — ★ Mastered, ◑ Proficient, ◐ Familiar, △ Started. Take your first test from the Live or Calendar panel on your home, and the colours will start filling in here.</div>
      </div>
    </div>` : '';

  const grouped = {};
  attempted.forEach(t => { (grouped[t.subject] = grouped[t.subject] || []).push(t); });
  const subjects = Object.keys(grouped).sort((a,b) => {
    const aN = grouped[a].reduce((s,t) => s + (t.mastery.n||0), 0);
    const bN = grouped[b].reduce((s,t) => s + (t.mastery.n||0), 0);
    return bN - aN;
  });

  const subjectSections = subjects.map(subj => {
    const topics = grouped[subj].slice().sort(_topicSortByTier);
    const totalQ  = topics.reduce((s,t) => s + (t.mastery.n||0), 0);
    const correct = topics.reduce((s,t) => s + (t.mastery.correct||0), 0);
    const avg = totalQ ? Math.round(correct/totalQ*100) : null;
    return `
      <div class="topics-subject-section">
        <div class="topics-subject-hdr">
          <span class="topics-subject-name">${escapeHtml(subj)}</span>
          <span class="topics-subject-meta">${topics.length} topic${topics.length===1?'':'s'}${avg!=null?` · ${avg}% avg`:''}</span>
        </div>
        <div class="topics-grid">
          ${topics.map(t => _renderTopicTile(t)).join('')}
        </div>
      </div>`;
  }).join('');

  const notYetSection = notAttempted.length ? `
    <div class="topics-subject-section topics-subject-pending">
      <div class="topics-subject-hdr">
        <span class="topics-subject-name">NOT YET ATTEMPTED</span>
        <span class="topics-subject-meta">${notAttempted.length} topic${notAttempted.length===1?'':'s'}</span>
      </div>
      <div class="topics-grid">
        ${notAttempted.slice().sort((a,b) => a.name.localeCompare(b.name)).map(t => _renderTopicTile(t)).join('')}
      </div>
    </div>` : '';

  return zeroAttemptHero + subjectSections + notYetSection;
}

// Sort within a subject: mastered first, then proficient, then familiar, then
// attempted. Within tier, alphabetical for stable rendering.
function _topicSortByTier(a, b) {
  const ai = MASTERY_TIER_ORDER.indexOf(a.mastery.tier);
  const bi = MASTERY_TIER_ORDER.indexOf(b.mastery.tier);
  if (ai !== bi) return ai - bi;
  return a.name.localeCompare(b.name);
}

function _renderTopicTile(t) {
  const m  = MASTERY_TIERS[t.mastery.tier] || MASTERY_TIERS['not-attempted'];
  const key = topicKey(t.subject, t.name);
  const smallSample = t.mastery.n > 0 && t.mastery.n < 3;
  const hasHistory = t.mastery.n > 0;  // any test questions to view?
  return `
    <div class="topic-tile tier-${t.mastery.tier}" style="border-color:${m.border};background:${m.bg}">
      <div class="topic-tile-body">
        <div class="topic-tile-name">${escapeHtml(t.name)}</div>
        <div class="topic-tile-tier" style="color:${m.color}">
          <span class="topic-tile-dot" style="background:${m.color};display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:10px;line-height:1;font-weight:700" aria-label="${escapeHtml(m.label)}">${m.glyph||''}</span>
          ${escapeHtml(m.label)}
        </div>
        <div class="topic-tile-count" style="color:${m.color}">
          ${t.mastery.n === 0
            ? '—'
            : `<strong>${t.mastery.correct}</strong>/${t.mastery.n}${smallSample ? ' <span class="topic-tile-flag">small sample</span>' : ''}`}
        </div>
      </div>
      <div class="topic-tile-actions">
        ${hasHistory
          ? `<button class="topic-tile-btn topic-tile-btn-view" data-topic-key="${escapeHtml(key)}" onclick="srOpenTopicFromTile(this)">View questions</button>`
          : ''}
        <button class="topic-tile-btn topic-tile-btn-practice" data-topic="${escapeHtml(t.name)}" data-subject="${escapeHtml(t.subject||'')}" onclick="srPracticeFromTile(this)">Practice →</button>
      </div>
    </div>`;
}

// Delegated handler for the Practice button on the topic tile.
// Routes to the shared practiceTopic() (today a stub toast; V2 will build the
// proper practice surface — see roadmap).
function srPracticeFromTile(el) {
  if (!el || !el.dataset) return;
  if (typeof practiceTopic === 'function') {
    practiceTopic(el.dataset.topic, el.dataset.subject || '');
  }
}

function srOpenTopicFromTile(el) {
  const key = el && el.dataset && el.dataset.topicKey;
  if (!key) return;
  window._currentTopicKey = key;
  navTo('student-topic-detail');
}

/* ── 3b — Per-topic detail ─────────────────────────────────── */

function renderStudentTopicDetail() {
  const root = document.getElementById('student-topic-detail-root'); if (!root) return;
  const key = window._currentTopicKey;
  if (!key) {
    root.innerHTML = `<div class="callout warning" style="margin-top:8px"><span>⚠️</span><span>No topic loaded. <a onclick="navTo('student-topics')" style="color:var(--coral);cursor:pointer;text-decoration:underline">Back to My Progress</a></span></div>`;
    return;
  }
  const { subject, name } = parseTopicKey(key);
  const sid = (user && user.id) || 's1';
  const mastery = topicMastery(sid, name, subject);
  const meta = MASTERY_TIERS[mastery.tier];

  // Collect all questions this student has taken on this topic, in reverse
  // chronological order of their attempts. Subject-scoped so 'Mixed' under
  // Math doesn't pull in 'Mixed' under English.
  const rows = [];
  ((S.studentAttempts || {})[sid] || [])
    .slice()
    .sort((a,b) => b.endedAt - a.endedAt)
    .forEach(a => {
      const aSubj = a.subject || ((S.tests || []).find(t => t.id === a.testId) || {}).subject || 'Mixed';
      if (subject && aSubj !== subject) return;
      (a.questions || []).forEach(q => {
        if (q.topic === name) {
          rows.push({ q, attempt: a });
        }
      });
    });

  // Count wrong/skipped on this topic across all of the student's attempts —
  // controls the prominent retry CTA below the mastery hero.
  const wrongCount = rows.filter(r => !r.q.correct || !r.q.attempted).length;

  root.innerHTML = `
    <div class="topic-detail">
      <div class="topic-detail-back">
        <button class="btn btn-ghost btn-sm" onclick="navTo('student-topics')">← Back to My Progress</button>
      </div>

      <div class="topic-detail-hdr">
        <div class="topic-detail-name">${escapeHtml(name)}</div>
        <div class="topic-detail-context">${escapeHtml(subject || 'Mixed')}</div>
      </div>

      <div class="topic-detail-hero" style="background:${meta.bg};border-color:${meta.border}">
        <div class="topic-detail-tier" style="color:${meta.color}">
          <span class="topic-detail-dot" style="background:${meta.color};display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700" aria-label="${escapeHtml(meta.label)}">${meta.glyph||''}</span>
          <span class="topic-detail-tier-label">${escapeHtml(meta.label)}</span>
        </div>
        <div class="topic-detail-score">
          ${mastery.n === 0
            ? `<span class="topic-detail-score-empty">No questions attempted on this topic yet.</span>`
            : `<strong>${mastery.correct}</strong> of ${mastery.n} correct · <strong>${mastery.pct}%</strong>${mastery.n < 3 ? ' <span class="topic-tile-flag">small sample</span>' : ''}`}
        </div>
      </div>

      ${wrongCount > 0 ? `
        <div class="topic-detail-retry">
          <button class="btn btn-coral" data-topic="${escapeHtml(name)}" data-subject="${escapeHtml(subject||'')}" onclick="srStartTopicRetryFromBtn(this)">🔄 Retry the ${wrongCount} you missed →</button>
          <span class="topic-detail-retry-note">Walks every wrong &amp; skipped question on this topic — with hints if you need them.</span>
        </div>` : ''}

      <div class="topic-detail-list">
        <div class="section-label">Questions you've taken on this topic</div>
        ${rows.length === 0
          ? `<div class="callout info" style="margin-top:8px"><span>✨</span><span>No questions yet on this topic. Take a test that includes ${escapeHtml(name)} to start building mastery.</span></div>`
          : rows.map(r => _renderTopicQuestionRow(sid, r.attempt, r.q)).join('')}
      </div>
    </div>`;
}

// Delegated handler — reads topic + subject from data-* attributes
// (apostrophe-safe) and forwards to the canonical retry session starter.
function srStartTopicRetryFromBtn(el) {
  if (!el || !el.dataset) return;
  const topic = el.dataset.topic;
  const subject = el.dataset.subject || '';
  if (typeof startTopicRetrySession === 'function') startTopicRetrySession(topic, subject);
}

function _renderTopicQuestionRow(sid, attempt, q) {
  const key = attemptKey(sid, attempt.testId);
  const test = (S.tests || []).find(t => t.id === attempt.testId);
  const testName = attempt.testName || (test && test.name) || 'Test';
  const tick = q.attempted ? (q.correct ? '✓' : '✗') : '—';
  const tickColor = q.attempted ? (q.correct ? 'var(--green-d)' : '#991B1B') : 'var(--muted)';
  const stemPreview = (q.stem || '').length > 90 ? q.stem.slice(0, 87) + '…' : q.stem;
  return `
    <div class="topic-q-row"
         data-key="${escapeHtml(key)}"
         data-qid="${escapeHtml(q.qId)}"
         onclick="srOpenRevisionItem(this)">
      <span class="topic-q-meta">
        <span class="topic-q-test">${escapeHtml(testName)}</span>
        <span class="topic-q-date">${escapeHtml(attempt.date || '')}</span>
      </span>
      <span class="topic-q-stem">
        <span class="topic-q-idx">Q${q.idx}</span>
        ${escapeHtml(stemPreview)}
      </span>
      <span class="topic-q-tick" style="color:${tickColor}">${tick}</span>
      <span class="topic-q-chev">→</span>
    </div>`;
}

/* ── Cross-screen entry point ──────────────────────────────────
   Called from the reports landing's subject summary cards to open
   the mastery grid pre-filtered to a specific subject. */
function openTopicsFilteredBySubject(subject) {
  _topicsFilter.subject = subject || 'all';
  _topicsFilter.perf = 'all';
  navTo('student-topics');
}
