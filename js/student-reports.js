/* ══ STUDENT REPORTS — V1 ══
   Roadmap: specs/student-report-roadmap.md
   Two surfaces:
   1. Landing (renderStudentReportsScreen) — subject summary strip,
      trouble-spots-this-week, grouped attempts list with subject filter.
   2. Per-attempt detail (renderStudentReportDetail) — score band hero,
      topic strengths/gaps, Q-by-Q with six-state badges, share-with-parent.
   Topic deep-dive is parked for V2.

   Cross-module deps (all loaded before this file by app.html):
     - state.js: S, user, getAttemptById, attemptKey, attemptClassification,
                 ATTEMPT_STATES, ATTEMPT_FAST_RATIO, ATTEMPT_SLOW_RATIO
     - home.js:  escapeHtml, subjectShort, sparklineSVG
     - ui.js:    navTo, toast
     - parent.js: parentOpenSummary
*/

/* ══ LANDING ══ */

// Subject filter persists per session via this module-local.
let _studentReportsFilter = { subject: 'all' };

function renderStudentReportsScreen() {
  const root = document.getElementById('student-reports-root'); if (!root) return;
  const sid = (user && user.id) || 's1';
  const attempts = ((S.studentAttempts || {})[sid] || []).slice();

  if (!attempts.length) {
    root.innerHTML = `
      <div class="callout info" style="margin-top:8px"><span>✨</span><span>No reports yet — take your first test to see your results here.</span></div>`;
    return;
  }

  const subjectGroups = groupBySubject(attempts);
  const subjects = subjectsByRecency(subjectGroups);
  // R14: if a previous session left the filter pinned to a subject that no
  // longer has any attempts (deletion, new persona), reset to 'all' so the
  // user isn't stuck on a "No attempts in this subject yet" callout.
  if (_studentReportsFilter.subject !== 'all' && !subjects.includes(_studentReportsFilter.subject)) {
    _studentReportsFilter.subject = 'all';
  }
  const recentDesc = attempts.slice().sort((a,b) => b.endedAt - a.endedAt);

  root.innerHTML = `
    <div class="reports-summary">
      <div class="section-label">Across subjects</div>
      <div class="reports-summary-grid">
        ${subjects.map(s => subjectSummaryCard(s, subjectGroups[s])).join('')}
      </div>
    </div>

    ${renderRevisionListSection()}

    ${renderTroubleSpots(attempts)}

    <div class="reports-list-wrap">
      <div class="reports-list-hdr">
        <div class="section-label" style="margin:0;flex-shrink:0">All attempts <span style="color:var(--muted);font-weight:600">· ${attempts.length}</span></div>
        <div class="reports-filter-chips" id="reports-filter-chips">
          ${renderSubjectFilterChips(subjects)}
        </div>
      </div>
      <div id="reports-list-body">
        ${renderAttemptsList(recentDesc)}
      </div>
    </div>
  `;
}

function groupBySubject(attempts) {
  const g = {};
  attempts.forEach(a => { const k = a.subject || 'Mixed'; (g[k] = g[k] || []).push(a); });
  return g;
}
function subjectsByRecency(groups) {
  return Object.keys(groups).sort((a, b) =>
    Math.max(...groups[b].map(x => x.endedAt)) - Math.max(...groups[a].map(x => x.endedAt))
  );
}

function renderSubjectFilterChips(subjects) {
  const f = _studentReportsFilter.subject;
  const chip = (id, label) => `<button class="rfilt-chip ${f===id?'on':''}" onclick="setStudentReportsFilter('${id.replace(/'/g,"\\'")}')">${escapeHtml(label)}</button>`;
  return [chip('all', 'All')].concat(subjects.map(s => chip(s, subjectShort(s)))).join('');
}

// Partial re-render (Pattern 40) — chips + list body only; scroll preserved.
function setStudentReportsFilter(subject) {
  _studentReportsFilter.subject = subject;
  const sid = (user && user.id) || 's1';
  const attempts = (S.studentAttempts || {})[sid] || [];
  const subjects = subjectsByRecency(groupBySubject(attempts));
  const recentDesc = attempts.slice().sort((a,b) => b.endedAt - a.endedAt);
  const chips = document.getElementById('reports-filter-chips');
  if (chips) chips.innerHTML = renderSubjectFilterChips(subjects);
  const body = document.getElementById('reports-list-body');
  if (body) body.innerHTML = renderAttemptsList(recentDesc);
}

// ── Subject summary card (Pattern 37 — per-segment, no rollup) ──
function subjectSummaryCard(subject, group) {
  const sorted = group.slice().sort((a,b) => a.endedAt - b.endedAt);
  const recentN = Math.ceil(sorted.length / 2);
  const recent = sorted.slice(-recentN);
  const recentAvg = Math.round(recent.reduce((s,a)=>s + (a.pct||0), 0) / recent.length);
  const prior = sorted.slice(0, sorted.length - recentN);
  const priorAvg = prior.length ? Math.round(prior.reduce((s,a)=>s + (a.pct||0), 0) / prior.length) : null;
  const delta = priorAvg != null ? recentAvg - priorAvg : null;
  const deltaCls = delta == null ? 'flat' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const deltaLabel = delta == null
    ? (sorted.length === 1 ? '1st test' : '—')
    : delta > 0 ? `↑ +${delta}pp`
    : delta < 0 ? `↓ ${delta}pp` : 'flat';

  const topicPcts = subjectTopicAverages(sorted);
  const strongest = topicPcts[0];
  const weakest = topicPcts.length > 1 ? topicPcts[topicPcts.length - 1] : null;

  // Card click → open mastery grid pre-filtered to this subject (V2 §7.1).
  return `
    <div class="subj-card" data-subject="${escapeHtml(subject)}" onclick="openTopicsFilteredBySubject(this.dataset.subject)" style="cursor:pointer" title="Open ${escapeHtml(subjectShort(subject))} mastery">
      <div class="subj-card-hdr">
        <span class="subj-card-label">${escapeHtml(subjectShort(subject))}</span>
        <span class="subj-card-meta">${sorted.length} test${sorted.length===1?'':'s'}</span>
      </div>
      <div class="subj-card-row">
        <span class="subj-card-val">${recentAvg}<span class="subj-card-pct">%</span></span>
        <span class="score-row-delta ${deltaCls}">${deltaLabel}</span>
      </div>
      <div class="subj-card-spark">${sparklineSVG(sorted)}</div>
      ${(strongest || weakest) ? `
        <div class="subj-card-topics">
          ${strongest ? `<div class="subj-topic-line"><span class="subj-topic-dot good"></span>Strongest <strong>${escapeHtml(strongest.name)}</strong> <span class="subj-topic-pct">${strongest.pct}%</span></div>` : ''}
          ${weakest ? `<div class="subj-topic-line"><span class="subj-topic-dot bad"></span>Weakest <strong>${escapeHtml(weakest.name)}</strong> <span class="subj-topic-pct">${weakest.pct}%</span></div>` : ''}
        </div>` : ''}
    </div>`;
}

function subjectTopicAverages(sortedAttempts) {
  const buckets = {};
  sortedAttempts.forEach(a => {
    const qs = a.questions || [];
    qs.forEach(q => {
      if (!q.attempted) return;
      const k = q.topic || 'General';
      if (!buckets[k]) buckets[k] = {correct: 0, total: 0};
      buckets[k].total++;
      if (q.correct) buckets[k].correct++;
    });
  });
  return Object.entries(buckets)
    .filter(([_, v]) => v.total > 0)
    .map(([name, v]) => ({name, pct: Math.round(v.correct / v.total * 100)}))
    .sort((a,b) => b.pct - a.pct);
}

// ── Trouble-spots-this-week (Pattern 12 + 41) ──
// Window per roadmap §7.7: last 5 attempts OR last 30 days, whichever more inclusive.
function renderTroubleSpots(attempts) {
  const now = Date.now();
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  const sortedDesc = attempts.slice().sort((a,b) => b.endedAt - a.endedAt);
  const last5 = sortedDesc.slice(0, 5);
  const last30 = sortedDesc.filter(a => (now - a.endedAt) <= THIRTY_DAYS);
  const windowAtt = last30.length >= last5.length ? last30 : last5;

  // Bucket key includes subject so two subjects sharing a topic name (e.g. "Mixed",
  // "General") don't collapse into a single bucket whose label is whichever subject
  // showed up first. Encoded as "subject||topic" and split back at emit time.
  const SEP = '||';
  const buckets = {};
  windowAtt.forEach(a => {
    const subj = a.subject || 'Mixed';
    (a.questions || []).forEach(q => {
      if (!q.attempted) return;
      const k = subj + SEP + (q.topic || 'General');
      if (!buckets[k]) buckets[k] = {correct:0, total:0, subject: subj, name: q.topic || 'General'};
      buckets[k].total++;
      if (q.correct) buckets[k].correct++;
    });
  });
  const ranked = Object.values(buckets)
    .filter(v => v.total >= 2)
    .map(v => ({name: v.name, subject: v.subject, pct: Math.round(v.correct / v.total * 100), n: v.total}))
    .filter(t => t.pct < 75)
    .sort((a,b) => a.pct - b.pct)
    .slice(0, 3);

  if (!ranked.length) {
    return `
      <div class="trouble-spots calm">
        <div class="ts-icon">✨</div>
        <div>
          <div class="ts-title">No trouble spots right now</div>
          <div class="ts-sub">Looking good across your last ${windowAtt.length} attempt${windowAtt.length===1?'':'s'} — keep it up.</div>
        </div>
      </div>`;
  }

  return `
    <div class="trouble-spots">
      <div class="ts-hdr">
        <div>
          <div class="ts-title">Top ${ranked.length} thing${ranked.length===1?'':'s'} to fix this week</div>
          <div class="ts-sub">Across your last ${windowAtt.length} attempt${windowAtt.length===1?'':'s'} · each row is one click to practice</div>
        </div>
      </div>
      <div class="ts-list">
        ${ranked.map(t => `
          <div class="ts-row">
            <span class="ts-band ${t.pct<50?'red':t.pct<65?'amber':'amber'}">${t.pct}%</span>
            <div class="ts-meta">
              <div class="ts-name">${escapeHtml(t.name)}</div>
              <div class="ts-sub-meta">${escapeHtml(t.subject||'')} · ${t.n} question${t.n===1?'':'s'} answered</div>
            </div>
            <button class="btn btn-coral btn-sm" onclick="srPracticeTopicFromBtn(this)" data-name="${escapeHtml(t.name)}" data-subject="${escapeHtml(t.subject||'')}">Practice 5 Qs →</button>
          </div>
        `).join('')}
      </div>
    </div>`;
}

// Practice = NEW questions on a topic, distinct from the student's test
// history. Pulls bank-side MCQs the student hasn't already seen in their
// attempts and runs them through the same render UI as Retry, but with
// mode='practice' so the strings + persistence target diverge.
// Memory note: keep entry points distinct from Retry (different intent,
// different question source, different summary copy).
function practiceTopic(name, subject) {
  if (typeof startTopicPracticeSession === 'function') {
    startTopicPracticeSession(name, subject || '');
  } else {
    toast(`Practice for ${name} — session library not loaded.`, 'warning');
  }
}

// Delegated handler — reads topic + subject from data-* (apostrophe-safe)
// and forwards to practiceTopic which routes to startTopicRetrySession.
function srPracticeTopicFromBtn(el) {
  if (!el || !el.dataset) return;
  practiceTopic(el.dataset.name, el.dataset.subject || '');
}

// ── Mark-for-revision list (§7.7) ──
// Resolves qIds in S.studentRevisionList[sid] → {attemptKey, qId, q, attempt}.
// Stale marks (qId no longer in any attempt's .questions array) are dropped
// at render time so a deleted attempt doesn't leave dead rows.
function getRevisionListItems() {
  const sid = (user && user.id) || 's1';
  const qIds = (S.studentRevisionList || {})[sid] || [];
  const attempts = (S.studentAttempts || {})[sid] || [];
  const out = [];
  qIds.forEach(qId => {
    for (const a of attempts) {
      const q = (a.questions || []).find(x => x.qId === qId);
      if (q) {
        out.push({attemptKey: attemptKey(sid, a.testId), qId, q, attempt: a});
        return;
      }
    }
  });
  return out;
}

function renderRevisionListSection() {
  const items = getRevisionListItems();
  if (!items.length) return '';
  return `
    <div class="revision-list">
      <div class="revision-list-hdr">
        <div class="revision-list-title"><span class="revision-list-star">★</span> Marked for revision <span class="revision-list-count">· ${items.length}</span></div>
        <div class="revision-list-actions">
          <button class="btn btn-ghost btn-xs" onclick="clearRevisionList()">Clear all</button>
        </div>
      </div>
      <div class="revision-list-body">
        ${items.map(it => revisionRow(it)).join('')}
      </div>
    </div>`;
}

function revisionRow(item) {
  const {attemptKey: key, qId, q, attempt} = item;
  const test = (S.tests || []).find(t => t.id === attempt.testId);
  const testName = attempt.testName || (test && test.name) || 'Test';
  const stemPreview = (q.stem || '').length > 90 ? q.stem.slice(0, 87) + '…' : q.stem;
  return `
    <div class="revision-row" data-key="${escapeHtml(key)}" data-qid="${escapeHtml(qId)}" onclick="srOpenRevisionItem(this)">
      <div class="revision-row-meta">
        <span class="revision-row-test">${escapeHtml(testName)}</span>
        <span class="revision-row-date">${escapeHtml(attempt.date || '')}</span>
      </div>
      <div class="revision-row-q">
        <span class="revision-row-qidx">Q${q.idx}</span>
        <span class="revision-row-stem">${escapeHtml(stemPreview)}</span>
      </div>
      <span class="revision-row-chev">→</span>
    </div>`;
}

function srOpenRevisionItem(el) {
  const key = el && el.dataset && el.dataset.key;
  const qId = el && el.dataset && el.dataset.qid;
  if (!key) return;
  window._currentStudentReportKey = key;
  window._targetReportQId = qId || null;
  navTo('student-report-detail');
}

function clearRevisionList() {
  const sid = (user && user.id) || 's1';
  if (!confirm('Remove all marked-for-revision items?')) return;
  S.studentRevisionList = S.studentRevisionList || {};
  S.studentRevisionList[sid] = [];
  saveState(S);
  renderStudentReportsScreen();
  toast('Revision list cleared', 'info');
}

// ── Attempts list — grouped by subject within the active filter ──
function renderAttemptsList(attemptsDesc) {
  const f = _studentReportsFilter.subject;
  const filtered = f === 'all' ? attemptsDesc : attemptsDesc.filter(a => (a.subject||'Mixed') === f);

  if (!filtered.length) {
    return `<div class="callout info" style="margin-top:10px"><span>✨</span><span>No attempts in this subject yet.</span></div>`;
  }
  const groups = groupBySubject(filtered);
  const groupOrder = subjectsByRecency(groups);
  return groupOrder.map(g => `
    <div class="attempts-group">
      <div class="attempts-group-hdr">
        <span class="attempts-group-name">${escapeHtml(g)}</span>
        <span class="attempts-group-count">${groups[g].length}</span>
      </div>
      ${groups[g].map(a => attemptRow(a)).join('')}
    </div>`).join('');
}

function attemptRow(a) {
  const test = (S.tests || []).find(t => t.id === a.testId);
  const stage = test && test.stage;
  const isEval = stage === 'evaluating';
  const pct = a.pct;
  const band = isEval ? 'eval' : pct >= 80 ? 'high' : pct >= 60 ? 'mid' : 'low';
  const bandColor = isEval ? 'var(--coral)' : band==='high' ? 'var(--green-d)' : band==='mid' ? '#92400E' : '#991B1B';
  const bandBg    = isEval ? 'var(--coral-l)' : band==='high' ? 'var(--green-l)' : band==='mid' ? 'var(--amber-l)' : 'var(--red-l)';
  const topics = (test && test.topics) || (a.topic ? [a.topic] : []);
  const topicChips = topics.slice(0,3).map(tp => `<span class="topic-chip">${escapeHtml(tp)}</span>`).join('') +
    (topics.length > 3 ? `<span class="topic-chip muted">+${topics.length-3}</span>` : '');
  const sid = (user && user.id) || 's1';
  const key = attemptKey(sid, a.testId);

  return `
    <div class="attempt-row" onclick="openStudentReport('${key}')">
      <div class="attempt-band" style="background:${bandBg};color:${bandColor}">${isEval ? '⏳' : pct + '%'}</div>
      <div class="attempt-meta">
        <div class="attempt-name">${escapeHtml(a.testName || (test && test.name) || 'Test')}</div>
        <div class="attempt-sub">${escapeHtml(a.date || '')}${test && test.classAvg ? ` · class avg ${test.classAvg}%` : ''}${isEval ? ' · awaiting result' : ''}</div>
        ${topicChips ? `<div class="attempt-topics">${topicChips}</div>` : ''}
      </div>
      <div class="attempt-cta">${isEval ? '<span class="stage-badge evaluating" title="Teacher is still marking this — check back soon">⏳ EVAL</span>' : '<span class="attempt-chev">View report →</span>'}</div>
    </div>`;
}

function openStudentReport(key) {
  window._currentStudentReportKey = key;
  navTo('student-report-detail');
}

/* ── Delegated handlers (§7.18 hardening) ──
   Inline onclicks that interpolated qId/passageId via JS strings were
   vulnerable to attribute-decoded apostrophes breaking the JS parse.
   These helpers read the id from data-* attributes (browser-decoded safely)
   and dispatch to the canonical functions. Same risk class as the
   home → reports filter hardening done earlier. */
function srToggleQFromRow(el)        { const qId = el && el.dataset && el.dataset.qid; if (qId) toggleQReview(qId); }
function srMarkFromBtn(el)           { const qId = el && el.dataset && el.dataset.qid; if (qId) toggleMarkRevision(qId); }
function srOpenPassageFromEl(el)     { const pid = el && el.dataset && el.dataset.pid; if (pid) openPassageModal(pid); }

/* ══ PER-ATTEMPT DETAIL ══ */

// Expand/collapse state for question rows. Resets on every detail entry.
let _reportQExpanded = new Set();

function renderStudentReportDetail() {
  const root = document.getElementById('student-report-detail-root'); if (!root) return;
  const key = window._currentStudentReportKey;
  const attempt = getAttemptById(key);
  if (!attempt) {
    root.innerHTML = `
      <div class="callout warning" style="margin-top:8px"><span>⚠️</span><span>That report isn't available. <a onclick="navTo('student-reports')" style="color:var(--coral);cursor:pointer;text-decoration:underline">Back to reports</a></span></div>`;
    return;
  }

  // Default-expand the misses (per roadmap §7.2 — every question with ✓/✗, expand misses).
  _reportQExpanded = new Set();
  (attempt.questions || []).forEach(q => { if (!q.correct || !q.attempted) _reportQExpanded.add(q.qId); });
  // If we navigated here via the revision-list "jump-to-question" link,
  // also pre-expand the target and queue a scroll-into-view after render.
  const targetQ = window._targetReportQId;
  if (targetQ) _reportQExpanded.add(targetQ);
  window._targetReportQId = null;

  const test = (S.tests || []).find(t => t.id === attempt.testId);
  const subject = attempt.subject || (test && test.subject) || '';
  const classAvg = (test && test.classAvg) || attempt.classAvg;
  const stage = test && test.stage;
  const isEval = stage === 'evaluating';

  root.innerHTML = `
    <div class="report-detail">
      <div class="report-back-row">
        <button class="btn btn-ghost btn-sm" onclick="navTo('student-reports')">← All reports</button>
        <div class="report-back-meta" style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--text-2);font-weight:600">
          <span>My Reports</span>
          <span style="color:var(--muted)">›</span>
          <span>${escapeHtml(subject)}</span>${test && test.grade ? `<span style="color:var(--muted)">·</span><span>${escapeHtml(test.grade)}</span>` : ''}
        </div>
        <button class="btn btn-ghost btn-sm report-print-btn" onclick="window.print()">🖨 Print</button>
      </div>

      <div class="report-detail-hdr">
        <div class="report-detail-title">${escapeHtml(attempt.testName || (test && test.name) || 'Test')}</div>
        <div class="report-detail-sub">${escapeHtml(attempt.date || '')}${test && test.duration ? ' · ' + test.duration + ' min' : ''}${test && test.qCount ? ' · ' + test.qCount + ' questions' : ''}</div>
      </div>

      ${isEval ? renderEvalPlaceholder() : renderScoreHero(attempt, classAvg)}

      ${!isEval ? renderBehaviourMeter(attempt.questions || []) : ''}

      ${!isEval ? renderTopicsBlock(attempt) : ''}

      ${!isEval ? renderQuestionReview(attempt) : ''}

      ${!isEval ? renderDetailActions(attempt) : ''}
    </div>`;

  // Scroll to the target question (set by srOpenRevisionItem) after render
  // settles. RAF + setTimeout avoids racing against the browser's layout pass
  // on a freshly mounted screen.
  if (targetQ) {
    requestAnimationFrame(() => setTimeout(() => {
      const el = document.getElementById('qrev-' + targetQ);
      if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 40));
  }
}

function renderEvalPlaceholder() {
  return `
    <div class="callout info" style="margin-top:14px;display:flex;align-items:flex-start;gap:10px;padding:14px 16px">
      <span style="font-size:22px;flex-shrink:0">⏳</span>
      <div>
        <div style="font-weight:700;margin-bottom:4px">Your teacher is still marking this one.</div>
        <div style="font-size:12.5px;color:var(--text);line-height:1.55">All your answers are saved. Once the teacher finishes evaluating and publishes the results, this page will show your score, topic-by-topic breakdown, and every question with the right answer.</div>
        <div style="font-size:11px;color:var(--text-2);margin-top:6px;font-style:italic">You don't need to do anything — just check back in a day or two.</div>
      </div>
    </div>`;
}

// ── Behaviour Meter (Pattern 29 sibling — narrative from six-state distribution) ──
// Reads the attempt's per-question state counts and emits one coaching line.
// Order matters: most actionable signal wins. Renders nothing when there's
// not enough signal (e.g. zero attempted Qs).
function computeBehaviourTip(questions) {
  if (!questions || !questions.length) return null;
  const counts = {};
  questions.forEach(q => {
    const s = attemptClassification(q.correct, q.attempted, q.idealSec, q.actualSec);
    counts[s] = (counts[s] || 0) + 1;
  });
  const total = questions.length;
  const pct = k => Math.round(((counts[k] || 0) / total) * 100);
  const n   = k => counts[k] || 0;

  if (n('wasted') >= 2) {
    return {band:'warning', ic:'⚡',
      tip:`You rushed ${n('wasted')} question${n('wasted')===1?'':'s'} and got ${n('wasted')===1?'it':'them'} wrong — slow down on similar items next time.`};
  }
  if (n('careless') >= 2) {
    return {band:'warning', ic:'!',
      tip:`${n('careless')} careless slip${n('careless')===1?'':'s'} — re-read each question before locking in an answer.`};
  }
  if (n('overtime-wrong') >= 2) {
    return {band:'attention', ic:'⏱',
      tip:`You spent extra time on ${n('overtime-wrong')} wrong answer${n('overtime-wrong')===1?'':'s'} — the underlying concept needs another look.`};
  }
  if (n('unattempted') >= 2) {
    return {band:'attention', ic:'—',
      tip:`${n('unattempted')} questions left blank — try to attempt every question, even with a best guess.`};
  }
  if (n('overtime-correct') >= 3) {
    return {band:'info', ic:'⏱',
      tip:`You got many right but took extra time — practice for speed on similar question types.`};
  }
  if (n('too-fast-correct') >= 2) {
    return {band:'info', ic:'⚡',
      tip:`Several fast correct answers — double-check your method isn't lucky on harder items.`};
  }
  if (pct('perfect') >= 80) {
    return {band:'success', ic:'✓',
      tip:`Strong, balanced performance — well-paced and accurate across the test.`};
  }
  return {band:'info', ic:'🧭',
    tip:`Solid mix of correct answers — review the misses to keep building.`};
}

function renderBehaviourMeter(questions) {
  const b = computeBehaviourTip(questions);
  if (!b) return '';
  return `
    <div class="behaviour-meter behaviour-${b.band}">
      <div class="behaviour-meter-ic">${b.ic}</div>
      <div class="behaviour-meter-meta">
        <div class="behaviour-meter-label">Test-taking behaviour</div>
        <div class="behaviour-meter-tip">${escapeHtml(b.tip)}</div>
      </div>
    </div>`;
}

// ── Score hero (Pattern 29) ──
function renderScoreHero(a, classAvg) {
  const pct = a.pct;
  const band = pct >= 80 ? 'high' : pct >= 60 ? 'mid' : 'low';
  const color = band==='high' ? 'var(--green-d)' : band==='mid' ? '#92400E' : '#991B1B';
  const bg    = band==='high' ? 'var(--green-l)' : band==='mid' ? 'var(--amber-l)' : 'var(--red-l)';
  const bandLabel = band==='high' ? 'On track' : band==='mid' ? 'Needs attention' : 'At risk';
  const youVsClass = classAvg != null
    ? (pct >= classAvg ? `${pct - classAvg}pp above class avg` : `${classAvg - pct}pp below class avg`)
    : '';
  const comparator = classAvg != null
    ? `<div class="hero-compare"><span class="hero-compare-label">Class avg</span> <span class="hero-compare-val">${classAvg}%</span>${youVsClass ? ` <span class="hero-compare-rel">· ${youVsClass}</span>` : ''}</div>`
    : '';
  return `
    <div class="report-hero" style="background:${bg};border-color:${color}">
      <div class="report-hero-main">
        ${typeof ringHTML === 'function'
          ? ringHTML(pct, {size:96, color})
          : `<div class="report-hero-pct" style="color:${color}">${pct}<span class="report-hero-suffix">%</span></div>`}
        <div class="report-hero-meta">
          <div class="report-hero-band" style="color:${color}">${bandLabel}</div>
          <div class="report-hero-score">${a.score != null ? a.score : '—'} / ${a.total || '—'}</div>
          ${comparator}
        </div>
      </div>
    </div>`;
}

// ── Topics strengths/gaps (Pattern 12 + paired action) ──
function renderTopicsBlock(a) {
  const buckets = {};
  (a.questions || []).forEach(q => {
    if (!q.attempted) return;
    const k = q.topic || 'General';
    if (!buckets[k]) buckets[k] = {correct:0, total:0};
    buckets[k].total++;
    if (q.correct) buckets[k].correct++;
  });
  const rows = Object.entries(buckets)
    .filter(([_, v]) => v.total > 0)
    .map(([name, v]) => ({name, pct: Math.round(v.correct/v.total*100), n: v.total}));
  if (!rows.length) return '';

  const strengths = rows.filter(r => r.pct >= 75).sort((a,b) => b.pct - a.pct).slice(0, 3);
  const gaps      = rows.filter(r => r.pct <  75).sort((a,b) => a.pct - b.pct).slice(0, 3);

  return `
    <div class="report-topics">
      <div class="report-topics-col">
        <div class="report-topics-hdr good">✅ Strengths</div>
        ${strengths.length ? strengths.map(r => `
          <div class="report-topic-row good">
            <span class="report-topic-pct">${r.pct}%</span>
            <span class="report-topic-name">${escapeHtml(r.name)}</span>
            <span class="report-topic-n">${r.n}q</span>
          </div>`).join('') : `<div class="report-topics-empty">No standout strengths in this test — focus on the gaps.</div>`}
      </div>
      <div class="report-topics-col">
        <div class="report-topics-hdr bad">📈 Areas to improve</div>
        ${gaps.length ? gaps.map(r => `
          <div class="report-topic-row bad">
            <span class="report-topic-pct">${r.pct}%</span>
            <span class="report-topic-name">${escapeHtml(r.name)}</span>
            <span class="report-topic-n">${r.n}q</span>
            <button class="btn btn-ghost btn-xs report-topic-cta" onclick="srPracticeTopicFromBtn(this)" data-name="${escapeHtml(r.name)}" data-subject="${escapeHtml(a.subject||'')}">Practice 5 →</button>
          </div>`).join('') : `<div class="report-topics-empty">Nothing flagged — clean run across topics.</div>`}
      </div>
    </div>`;
}

// ── Q-by-Q review with six-state badge + expansion (Pattern 5 + 36) ──
// Three layouts:
//   Case A — no passages anywhere → flat list, no banner
//   Case B — single passage covers all questions → top banner + flat list
//            (per-row passage chips suppressed since banner is canonical)
//   Case C — 2+ groups (multi-passage, or passage + standalone) → sectioned
//            layout with one card per passage and one for standalone Qs
function renderQuestionReview(a) {
  const qs = a.questions || [];
  if (!qs.length) return '';

  const groups = _groupQuestionsByPassage(qs);
  const passageGroups = groups.filter(g => g.type === 'passage');
  const hasStandalone = groups.some(g => g.type === 'standalone');
  const singlePassageBanner = passageGroups.length === 1 && !hasStandalone && passageGroups[0].passage;
  const sectioned = (passageGroups.length >= 2) || (passageGroups.length >= 1 && hasStandalone);

  let listBody;
  if (sectioned) {
    let passageCounter = 0;
    listBody = groups.map(g => {
      if (g.type === 'passage') {
        passageCounter++;
        return renderPassageSection(g.passage, g.questions, passageCounter);
      }
      return renderStandaloneSection(g.questions);
    }).join('');
  } else {
    listBody = qs.map(q => qReviewRow(q, !!singlePassageBanner)).join('');
  }

  return `
    <div class="report-qreview">
      <div class="report-qreview-hdr">
        <div class="report-qreview-title">Question-by-question review</div>
        <div class="report-qreview-sub">${qs.length} question${qs.length===1?'':'s'} · wrong &amp; skipped answers expand by default</div>
      </div>
      ${singlePassageBanner ? renderPassageBanner(passageGroups[0].passage, qs.length) : ''}
      ${renderAttemptLegend(qs)}
      <div class="report-qreview-list">
        ${listBody}
      </div>
    </div>`;
}

// Group questions by passageId, preserving order of first appearance.
// Standalone questions (no passageId) collect into a single group at the end.
function _groupQuestionsByPassage(qs) {
  const groups = [];
  const seen = new Map();
  const standalone = { type:'standalone', questions: [] };
  qs.forEach(q => {
    if (q.passageId) {
      let g = seen.get(q.passageId);
      if (!g) {
        const passage = (S.passages || []).find(p => p.id === q.passageId) || null;
        g = { type:'passage', passage, passageId: q.passageId, questions: [] };
        seen.set(q.passageId, g);
        groups.push(g);
      }
      g.questions.push(q);
    } else {
      standalone.questions.push(q);
    }
  });
  if (standalone.questions.length) groups.push(standalone);
  return groups;
}

// Banner-active fast check for the partial-rerender path. Returns true when
// the per-row passage affordance should stay suppressed for this question —
// i.e. the row lives inside a passage section OR under a single-passage banner.
function _passageBannerActiveFor(attempt, q) {
  const qs = (attempt && attempt.questions) || [];
  if (!qs.length) return false;
  if (_attemptSharesPassage(qs)) return true;
  if (!q || !q.passageId) return false;
  const groups = _groupQuestionsByPassage(qs);
  const passageGroups = groups.filter(g => g.type === 'passage');
  const hasStandalone = groups.some(g => g.type === 'standalone');
  return (passageGroups.length >= 2) || (passageGroups.length >= 1 && hasStandalone);
}

// Returns the single passageId every question references, or null otherwise.
function _attemptSharesPassage(qs) {
  const ids = qs.map(q => q.passageId).filter(Boolean);
  if (!ids.length || ids.length !== qs.length) return null;
  return ids.every(id => id === ids[0]) ? ids[0] : null;
}

function renderPassageBanner(p, qCount) {
  const meta = [p.source, `${qCount} question${qCount===1?'':'s'}`, p.wordCount ? `${p.wordCount} words` : null].filter(Boolean).join(' · ');
  return `
    <div class="qrev-passage-banner">
      <div class="qrev-passage-banner-ic">📖</div>
      <div class="qrev-passage-banner-meta">
        <div class="qrev-passage-banner-label">Reading passage</div>
        <div class="qrev-passage-banner-title">${escapeHtml(p.title)}</div>
        <div class="qrev-passage-banner-sub">${escapeHtml(meta)}</div>
      </div>
      <button class="btn btn-coral btn-sm" data-pid="${escapeHtml(p.id)}" onclick="srOpenPassageFromEl(this)">📖 Read passage</button>
    </div>`;
}

// Sectioned-layout helpers (Case C). One card per passage group, one for
// the standalone group. Rows inside a passage section render with
// bannerActive=true to suppress redundant per-row passage affordances.
function renderPassageSection(passage, questions, sectionNum) {
  const wordCount = passage && passage.wordCount ? `${passage.wordCount} words` : '';
  const meta = [`${questions.length} question${questions.length===1?'':'s'}`, wordCount].filter(Boolean).join(' · ');
  // Label degrades gracefully — if the passage FK can't be resolved (stale
  // localStorage, deleted passage), drop the "· title" tail rather than
  // rendering "Passage N · Passage N".
  const label = passage && passage.title
    ? `Passage ${sectionNum} · ${escapeHtml(passage.title)}`
    : `Passage ${sectionNum}`;
  return `
    <div class="qrev-section qrev-section-passage">
      <div class="qrev-section-hdr">
        <div class="qrev-section-ic">📖</div>
        <div class="qrev-section-meta">
          <div class="qrev-section-label">${label}</div>
          <div class="qrev-section-sub">${escapeHtml(meta)}</div>
        </div>
        ${passage ? `<button class="btn btn-coral btn-sm" data-pid="${escapeHtml(passage.id)}" onclick="srOpenPassageFromEl(this)">📖 Read</button>` : ''}
      </div>
      <div class="qrev-section-body">
        ${questions.map(q => qReviewRow(q, true)).join('')}
      </div>
    </div>`;
}

function renderStandaloneSection(questions) {
  return `
    <div class="qrev-section qrev-section-standalone">
      <div class="qrev-section-hdr">
        <div class="qrev-section-ic">✏️</div>
        <div class="qrev-section-meta">
          <div class="qrev-section-label">Standalone questions</div>
          <div class="qrev-section-sub">${questions.length} question${questions.length===1?'':'s'} · no passage attached</div>
        </div>
      </div>
      <div class="qrev-section-body">
        ${questions.map(q => qReviewRow(q, false)).join('')}
      </div>
    </div>`;
}

function renderAttemptLegend(qs) {
  const counts = {};
  qs.forEach(q => {
    const s = attemptClassification(q.correct, q.attempted, q.idealSec, q.actualSec);
    counts[s] = (counts[s] || 0) + 1;
  });
  // Stable order: positive → neutral → negative → skipped.
  const order = ['perfect','too-fast-correct','overtime-correct','careless','overtime-wrong','wasted','unattempted'];
  const present = order.filter(k => counts[k]);
  if (!present.length) return '';
  return `
    <div class="report-legend">
      ${present.map(k => {
        const s = ATTEMPT_STATES[k];
        return `<span class="legend-pill" title="${escapeHtml(s.tip)}" style="background:${s.bg};color:${s.color}"><span class="legend-ic">${s.ic}</span>${escapeHtml(s.label)} · ${counts[k]}</span>`;
      }).join('')}
    </div>`;
}

function qReviewRow(q, bannerActive) {
  const state = attemptClassification(q.correct, q.attempted, q.idealSec, q.actualSec);
  const meta = ATTEMPT_STATES[state];
  const isOpen = _reportQExpanded.has(q.qId);
  const tickIc = q.attempted ? (q.correct ? '✓' : '✗') : '—';
  const tickColor = q.attempted ? (q.correct ? 'var(--green-d)' : '#991B1B') : 'var(--muted)';
  const timeFmt = q.actualSec ? formatSec(q.actualSec) : '—';
  const sid = (user && user.id) || 's1';
  const isMarked = ((S.studentRevisionList || {})[sid] || []).includes(q.qId);

  // Per-row passage chip — only renders when the question has an attached
  // passage AND no top-of-section banner is showing (mixed-passage case).
  // When every Q in the attempt shares a single passage, the banner already
  // surfaces it once and this chip would be redundant per-row.
  const passageMark = (q.passageId && !bannerActive)
    ? `<span class="qrev-passage-mark" title="Open reading passage" data-pid="${escapeHtml(q.passageId)}" onclick="event.stopPropagation();srOpenPassageFromEl(this)">📖</span>`
    : '';
  // Skill chips in the collapsed top bar — gives the student a one-glance read
  // of what kind of question they're about to open before expanding.
  // Topic always shows when present; difficulty only when authored (Path 1).
  const topicChip = q.topic      ? `<span class="qrev-rchip qrev-rchip-topic">${escapeHtml(q.topic)}</span>` : '';
  const diffChip  = q.difficulty ? `<span class="qrev-rchip qrev-rchip-diff">${escapeHtml(q.difficulty)}</span>`  : '';
  const rChips    = (topicChip || diffChip) ? `<span class="qrev-rchips">${topicChip}${diffChip}</span>` : '';
  return `
    <div class="qrev ${isOpen?'open':''}" id="qrev-${escapeHtml(q.qId)}">
      <div class="qrev-row${rChips ? ' has-chips' : ''}" data-qid="${escapeHtml(q.qId)}" onclick="srToggleQFromRow(this)">
        <span class="qrev-idx">Q${q.idx}</span>
        <span class="qrev-stem">
          <span class="qrev-stem-inline">${escapeHtml(q.stem)}</span>
          ${passageMark}
        </span>
        ${rChips}
        <span class="qrev-badge" style="background:${meta.bg};color:${meta.color}" title="${escapeHtml(meta.tip)}">${meta.ic} ${escapeHtml(meta.label)}</span>
        <span class="qrev-time">${timeFmt}</span>
        <span class="qrev-tick" style="color:${tickColor}">${tickIc}</span>
        <span class="qrev-chev">${isOpen?'▾':'▸'}</span>
      </div>
      <div class="qrev-body" style="${isOpen?'':'display:none'}">
        ${renderQReviewBody(q, isMarked, sid, bannerActive)}
      </div>
    </div>`;
}

function renderQReviewBody(q, isMarked, sid, bannerActive) {
  const opts = q.options || [];
  // Topic / difficulty already surface in the collapsed top bar (skill chips
  // beside the badge). No need to repeat them below the stem.
  // Passage button — surfaces in the expanded body ONLY when this question has
  // a passage AND no top-of-section banner is showing. When the banner is
  // shown (every Q in the attempt shares the same passage), the affordance
  // exists once at the top of the section and showing it again per question
  // is redundant noise.
  const passage = (q.passageId && !bannerActive) ? (S.passages || []).find(p => p.id === q.passageId) : null;
  const passageBtn = passage ? `
    <button class="qrev-passage-btn" data-pid="${escapeHtml(passage.id)}" onclick="srOpenPassageFromEl(this)" title="Opens the reading passage">
      <span class="qrev-passage-btn-ic">📖</span>
      <span>Read passage</span>
    </button>` : '';
  // No "QUESTION N" label — the row above already shows "Q{idx}". Stem text
  // alone, prominent, with image and passage button below if present.
  return `
    <div class="qrev-stem-block">
      <div class="qrev-stem-text">${escapeHtml(q.stem)}</div>
      ${q.image ? `<div class="qrev-stem-figure" role="img">${q.image}</div>` : ''}
      ${passageBtn}
    </div>
    <div class="qrev-options">
      ${opts.map(o => {
        const isChosen = q.chosenLabel && o.label === q.chosenLabel;
        const isCorrect = !!o.isCorrect;
        const cls = isChosen && isCorrect ? 'correct chosen-correct'
                  : isCorrect              ? 'correct'
                  : isChosen               ? 'chosen-wrong'
                  : '';
        const marker = isCorrect ? '✓' : (isChosen ? '✗' : '');
        // Exactly one tag per option — never both Correct answer + Your answer ✓.
        const tag = isChosen && isCorrect
              ? '<span class="qrev-opt-tag good">Your answer ✓</span>'
              : isChosen
              ? '<span class="qrev-opt-tag wrong">Your answer</span>'
              : isCorrect
              ? '<span class="qrev-opt-tag correct">Correct answer</span>'
              : '';
        return `
          <div class="qrev-opt ${cls}">
            <span class="qrev-opt-marker">${marker}</span>
            <span class="qrev-opt-label">${escapeHtml(o.label)}</span>
            ${tag}
          </div>`;
      }).join('')}
    </div>
    ${q.explanation ? `<div class="qrev-explain"><strong>${q.correct ? 'Note' : 'Why'}:</strong> ${escapeHtml(q.explanation)}</div>` : ''}
    <div class="qrev-actions">
      <button class="btn btn-ghost btn-xs" data-qid="${escapeHtml(q.qId)}" onclick="srMarkFromBtn(this)">${isMarked ? '★ Marked for revision' : '☆ Mark for revision'}</button>
      ${q.attempted ? `<span class="qrev-time-detail">Ideal pace ~ ${formatSec(q.idealSec)} · You took ${formatSec(q.actualSec)}</span>` : ''}
    </div>`;
}

// Replace a single qrev row's wrapper in-place — preserves outer scroll
// position when the user expands a row deep in the list (Pattern 40).
// Re-computes the shared-passage flag so the per-row chip stays consistently
// hidden/shown across partial updates.
//
// Scroll preservation: capture the row's offset from the viewport before the
// swap, then nudge window.scrollY by the same delta after, so the user stays
// looking at the same row even though it grew (or shrank) by the body height.
function _replaceQrevWrapper(qId) {
  const key = window._currentStudentReportKey;
  const a = getAttemptById(key); if (!a) return;
  const q = (a.questions||[]).find(x => x.qId === qId); if (!q) return;
  const old = document.getElementById('qrev-' + qId);
  if (!old) return;
  const bannerActive = _passageBannerActiveFor(a, q);
  const beforeTop = old.getBoundingClientRect().top;
  const tmp = document.createElement('div');
  tmp.innerHTML = qReviewRow(q, bannerActive);
  const fresh = tmp.firstElementChild;
  if (!fresh) return;
  old.replaceWith(fresh);
  const afterTop = fresh.getBoundingClientRect().top;
  const delta = afterTop - beforeTop;
  if (delta !== 0) window.scrollBy(0, delta);
}

function toggleQReview(qId) {
  if (_reportQExpanded.has(qId)) _reportQExpanded.delete(qId);
  else _reportQExpanded.add(qId);
  _replaceQrevWrapper(qId);
}

function toggleMarkRevision(qId) {
  const sid = (user && user.id) || 's1';
  S.studentRevisionList = S.studentRevisionList || {};
  S.studentRevisionList[sid] = S.studentRevisionList[sid] || [];
  const list = S.studentRevisionList[sid];
  const i = list.indexOf(qId);
  if (i >= 0) { list.splice(i, 1); toast('Removed from revision list', 'info'); }
  else        { list.push(qId);    toast('★ Marked for revision', 'success'); }
  saveState(S);
  _replaceQrevWrapper(qId);
}

// ── Detail actions row: retry, share, back ──
function renderDetailActions(a) {
  const wrongCount = (a.questions || []).filter(q => !q.correct || !q.attempted).length;
  const priorRetries = (typeof countRetrySessionsFor === 'function')
    ? countRetrySessionsFor(window._currentStudentReportKey)
    : 0;
  const retryLabel = priorRetries === 0
    ? `🔄 Retry ${wrongCount} wrong`
    : `🔄 Retry again · ${wrongCount} wrong`;
  return `
    <div class="report-actions">
      <button class="btn btn-ghost" onclick="navTo('student-reports')">← Back to reports</button>
      <div style="flex:1"></div>
      <button class="btn btn-coral" onclick="shareReportWithParent()" title="Send this report to a parent's inbox">📤 Share with parent</button>
      ${wrongCount > 0 ? `<button class="btn btn-coral" onclick="startRetrySession()" style="background:var(--blue);border-color:var(--blue)">${retryLabel}</button>` : ''}
    </div>`;
}

// Build a parent-share payload from this attempt + open the existing modal.
function shareReportWithParent() {
  const key = window._currentStudentReportKey;
  const a = getAttemptById(key);
  if (!a) { toast('No attempt loaded', 'warning'); return; }
  const test = (S.tests || []).find(t => t.id === a.testId);

  // Topic strengths/gaps from question-level data (same shape parent.js expects).
  const buckets = {};
  (a.questions || []).forEach(q => {
    if (!q.attempted) return;
    const k = q.topic || 'General';
    if (!buckets[k]) buckets[k] = {correct:0, total:0};
    buckets[k].total++;
    if (q.correct) buckets[k].correct++;
  });
  const topics = Object.entries(buckets).map(([name, v]) => ({name, pct: Math.round(v.correct/v.total*100)}));

  const studentResult = {
    id:    (user && user.id) || 's1',
    name:  (user && user.name) || 'Student',
    score: a.score, total: a.total, pct: a.pct,
    correct: (a.questions||[]).filter(q=>q.correct).length,
    wrong:   (a.questions||[]).filter(q=>q.attempted && !q.correct).length,
    skipped: (a.questions||[]).filter(q=>!q.attempted).length,
  };
  const testData = {
    testName: a.testName || (test && test.name) || 'Test',
    date:     a.date || (test && test.date) || '',
    topics,
  };
  if (typeof parentOpenSummary === 'function') {
    parentOpenSummary(studentResult, testData);
  } else {
    toast('Parent share modal not loaded', 'warning');
  }
}

/* ══ PASSAGE MODAL ══
   Built dynamically on click (parent.js pattern). One global modal — opening
   a second passage replaces the first.
   Close paths: (1) the explicit ✕ button calls .remove(); (2) backdrop click
   handler below calls .remove(); (3) the global Esc handler in ui.js sees
   data-removable="true" and calls .remove() too. All three fully remove the
   node — there's no hide/show — so a stale modal can't linger in the DOM. */
function openPassageModal(passageId) {
  const p = (S.passages || []).find(x => x.id === passageId);
  if (!p) { toast('Passage not found', 'warning'); return; }
  document.getElementById('passage-modal')?.remove();
  const m = document.createElement('div');
  m.className = 'modal-overlay';
  m.id = 'passage-modal';
  m.dataset.removable = 'true';   // Esc handler will .remove() rather than just hide
  document.body.appendChild(m);
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  const paras = (p.body || '').split(/\n\n+/).map(s => s.trim()).filter(Boolean);
  m.innerHTML = `
    <div class="modal passage-modal-card">
      <div class="modal-hdr">
        <div>
          <div class="modal-title">📖 ${escapeHtml(p.title)}</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:3px">${escapeHtml(p.source || '')}${p.wordCount ? ` · ~${p.wordCount} words` : ''}</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('passage-modal').remove()">✕ Close</button>
      </div>
      <div class="modal-body passage-modal-body">
        ${paras.map(para => `<p>${escapeHtml(para)}</p>`).join('')}
      </div>
    </div>`;
  m.classList.add('open');
}

/* ══ UTIL ══ */
function formatSec(s) {
  if (s == null || isNaN(s)) return '—';
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60), r = s % 60;
  return r ? `${m}m ${r}s` : `${m}m`;
}
