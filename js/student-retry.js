/* ══ STUDENT RETRY — V2 §7.6 + §7.2 (Option C) ══
   Roadmap: specs/student-report-roadmap.md
   One integrated feature: "Retry with hints."
     - Walks the student through their missed + skipped questions one at a time
     - On a wrong retry attempt, reveals one Socratic hint at a time (per topic)
     - "Show solution" cascade for genuinely stuck students
     - Summary screen at the end with improved-from-original count
     - Persists session log to S.retrySessions[] for future trend analytics

   Cross-module deps:
     - state.js : S, user, getAttemptById, topicHints, attemptKey,
                  TOPIC_HINTS, GENERIC_HINTS, countRetrySessionsFor
     - student-reports.js : openPassageModal, openStudentReportAtQuestion (via srOpenRevisionItem)
     - home.js  : escapeHtml
     - ui.js    : navTo, toast
*/

/* ── Session state ─────────────────────────────────────────────── */
// Module-local. window-scoped functions read it. Cleared on summary exit.
let _retrySession = null;

// Build a queue entry from an attempt + question. Queue entries carry
// attemptKey so a session can span multiple source attempts (topic-scoped retry).
function _entryFor(attemptKey, qId) { return { attemptKey, qId }; }

// Look up the currently-pointed entry's attempt + question. Returns null on
// either missing piece — callers should handle gracefully.
// Practice mode entries carry q + attempt inline (synthesised from S.questions),
// so we don't go through getAttemptById for those.
function _currentEntry(sess) {
  if (!sess || !sess.queue || !sess.queue.length) return null;
  const entry = sess.queue[sess.idx]; if (!entry) return null;
  if (entry.inlineQ && entry.inlineAttempt) {
    return { entry, attempt: entry.inlineAttempt, q: entry.inlineQ };
  }
  const a = getAttemptById(entry.attemptKey); if (!a) return null;
  const q = (a.questions || []).find(x => x.qId === entry.qId); if (!q) return null;
  return { entry, attempt: a, q };
}

// Called from the attempt detail screen's "Retry N wrong" button.
function startRetrySession() {
  const key = window._currentStudentReportKey;
  if (!key) { toast('No attempt loaded', 'warning'); return; }
  const a = getAttemptById(key);
  if (!a) { toast('Attempt not found', 'warning'); return; }
  const queue = (a.questions || [])
    .filter(q => !q.correct || !q.attempted)
    .map(q => _entryFor(key, q.qId));
  if (!queue.length) { toast('Nothing to retry — you got them all right!', 'success'); return; }
  _initRetrySession({
    queue,
    returnTo: 'student-report-detail',
    contextLabel: a.testName || ((S.tests||[]).find(t => t.id === a.testId)||{}).name || 'Test',
    primaryAttemptKey: key,
  });
  navTo('student-retry');
}

// ── Topic-scoped PRACTICE session ───────────────────────────────────
// Distinct from Retry (which walks the student's own wrong answers).
// Practice pulls FRESH questions from the bank that the student hasn't
// already seen in their attempts — that's the spec's definition of
// Practice. Reuses the retry render infrastructure (single source of truth
// for the question-by-question UI) but with mode='practice' so user-facing
// strings and the persistence target diverge.
//
// Memory note: keep entry points distinct from Retry. Same UI, different
// intent, different queue source, different summary copy.
function startTopicPracticeSession(topicName, subject) {
  const sid = (user && user.id) || 's1';
  // Collect every question already seen by this student on this topic — we
  // exclude these so practice is genuinely fresh.
  const seenStems = new Set();
  ((S.studentAttempts || {})[sid] || []).forEach(a => {
    (a.questions || []).forEach(q => {
      if (q.topic === topicName) seenStems.add((q.stem || '').trim());
    });
  });
  // Bank candidates: MCQs on the same topic + subject, school+System scope
  // (private questions aren't available to the student, and we don't have
  // an enrolment-based filter in the prototype — keep scope generous so the
  // happy path actually finds candidates).
  const bank = (S.questions || []).filter(q => {
    if ((q.type || '').toUpperCase() !== 'MCQ') return false;
    if (q.topic !== topicName) return false;
    if (subject && q.subject && q.subject !== subject) return false;
    if (q.scope !== 'school' && q.scope !== 'system' && q.scope !== 'group') return false;
    if (seenStems.has((q.stem || '').trim())) return false;
    return true;
  });

  if (!bank.length) {
    toast(`Practice library for ${topicName} is being curated — try Retry on this topic from your reports for now.`, 'info');
    return;
  }

  // Take up to 5; shuffle for variety across sessions.
  const pool = bank.slice().sort(() => Math.random() - 0.5).slice(0, Math.min(5, bank.length));

  // Wrap each bank question into the {q, attempt} shape the retry UI expects.
  // The attempt is synthetic — we don't pretend the student took it; it
  // just carries the metadata the render path reads.
  const synthAttemptId = 'practice-' + topicName.replace(/\W+/g,'-').toLowerCase() + '-' + Date.now();
  const queue = pool.map((bq, i) => {
    const options = (bq.psychometrics && bq.psychometrics.distractors && bq.psychometrics.distractors.length)
      ? bq.psychometrics.distractors.map(d => ({ label: d.label, isCorrect: !!d.isCorrect }))
      : [
          { label: 'A. (option not authored)', isCorrect: true },
          { label: 'B. (option not authored)', isCorrect: false },
        ];
    const inlineQ = {
      qId:      bq.id + '-prac-' + i,
      idx:      i + 1,
      stem:     bq.stem || '',
      topic:    bq.topic || topicName,
      subject:  bq.subject || subject || '',
      difficulty: bq.diff || '',
      options,
      explanation: (bq.psychometrics && bq.psychometrics.verdictReason) || '',
      attempted: false, correct: false,
      idealSec: 60, actualSec: null,
      passageId: null,
    };
    const inlineAttempt = {
      testId: synthAttemptId,
      testName: `Practice · ${topicName}`,
      subject: bq.subject || subject || '',
      date: new Date().toLocaleDateString('en-IN', {day:'numeric', month:'short'}),
      questions: [inlineQ],
    };
    return { attemptKey: synthAttemptId, qId: inlineQ.qId, inlineQ, inlineAttempt };
  });

  _initRetrySession({
    queue,
    returnTo: 'student-reports',
    contextLabel: topicName,
    primaryAttemptKey: synthAttemptId,
    mode: 'practice',
    subject: subject || '',
  });
  navTo('student-retry');
}

// Topic-scoped retry — collects wrong/skipped questions on a single topic
// across ALL of the student's attempts. Called from the per-topic detail
// screen.
function startTopicRetrySession(topicName, subject) {
  const sid = (user && user.id) || 's1';
  const queue = [];
  ((S.studentAttempts || {})[sid] || []).forEach(a => {
    const aSubj = a.subject || ((S.tests||[]).find(t => t.id === a.testId)||{}).subject || 'Mixed';
    if (subject && aSubj !== subject) return;
    (a.questions || []).forEach(q => {
      if (q.topic === topicName && (!q.correct || !q.attempted)) {
        queue.push(_entryFor(attemptKey(sid, a.testId), q.qId));
      }
    });
  });
  if (!queue.length) {
    toast(`No wrong answers on ${topicName} — nothing to retry!`, 'success');
    return;
  }
  _initRetrySession({
    queue,
    returnTo: 'student-topic-detail',
    contextLabel: topicName,
    primaryAttemptKey: queue[0].attemptKey,  // fallback for breadcrumb / scroll restore
  });
  navTo('student-retry');
}

// Shared initializer for both Retry and Practice entry points. `mode`
// branches the user-facing copy and the persistence target.
function _initRetrySession({ queue, returnTo, contextLabel, primaryAttemptKey, mode, subject }) {
  _retrySession = {
    mode: mode || 'retry',          // 'retry' | 'practice'
    subject: subject || '',
    attemptKey: primaryAttemptKey,  // primary attempt (back-nav fallback for attempt-scoped sessions)
    returnTo,                       // student-report-detail | student-topic-detail | student-reports
    contextLabel,                   // test name OR topic name — surfaced in the footer
    queue,                          // [{attemptKey, qId, inlineQ?, inlineAttempt?}, ...]
    idx: 0,
    phase: 'question',              // question | wrong | correct | solution
    selected: null,
    wrongTries: 0,
    hintsRevealed: 0,
    triedAnswers: {},               // qId → Set of wrong labels already tried (prevents double-charging hints)
    shuffledOpts: {},               // qId → shuffled options
    results: [],                    // {attemptKey, qId, originalCorrect, wrongTries, hintsRevealed, finalCorrect, usedSolution}
    startedAt: Date.now(),
  };
}

/* ── Phase 1: Question render ──────────────────────────────────── */
function renderStudentRetryScreen() {
  const root = document.getElementById('student-retry-root'); if (!root) return;
  const sess = _retrySession;
  if (!sess) {
    root.innerHTML = `<div class="callout warning" style="margin-top:8px"><span>⚠️</span><span>No retry session active. <a onclick="navTo('student-reports')" style="color:var(--coral);cursor:pointer;text-decoration:underline">Back to My Reports</a></span></div>`;
    return;
  }
  const cur = _currentEntry(sess);
  if (!cur) {
    // Skip vanished questions (defensive). If queue exhausted, finalize.
    if (sess.idx >= sess.queue.length - 1) return _finishRetrySession();
    sess.idx++;
    return renderStudentRetryScreen();
  }
  const { entry, attempt: a, q } = cur;
  const qId = entry.qId;

  // Lazy-shuffle the options the first time we see this question. Seed from
  // qId so two questions with the same total label length don't end up with
  // the same permutation (and so 'A' isn't predictably wrong across the demo).
  if (!sess.shuffledOpts[qId]) {
    sess.shuffledOpts[qId] = _shuffleOptions(q.options || [], qId);
  }
  const options = sess.shuffledOpts[qId];

  const total = sess.queue.length;
  // Discrete progress: bar advances ONLY when a question is finished
  // (correct/solution phase). No partial credit — students were confused
  // by the bar moving before they'd answered.
  const finishedCount = sess.idx + ((sess.phase === 'correct' || sess.phase === 'solution') ? 1 : 0);
  const pct = Math.round((finishedCount / total) * 100);
  const passage = q.passageId ? (S.passages || []).find(p => p.id === q.passageId) : null;
  // Footer line varies by session mode and entry point.
  //   practice              → "Fresh practice · Topic"
  //   retry (topic-scoped)  → "Topic · from Test name"
  //   retry (attempt-scoped) → "Test name · Original was wrong/skipped/correct"
  const testName = a.testName || ((S.tests||[]).find(t => t.id === a.testId)||{}).name || 'Test';
  let footer;
  if (sess.mode === 'practice') {
    footer = `Fresh practice · ${escapeHtml(sess.contextLabel || q.topic || '')}`;
  } else if (sess.returnTo === 'student-topic-detail') {
    footer = `${escapeHtml(sess.contextLabel || q.topic || '')} · from ${escapeHtml(testName)}`;
  } else {
    footer = `${escapeHtml(testName)} · Original attempt was ${q.attempted ? (q.correct ? 'correct' : 'wrong') : 'skipped'}`;
  }

  // Phase-specific content
  let phaseBlock = '';
  if (sess.phase === 'question') {
    phaseBlock = _renderQuestionPhase(q, options);
  } else if (sess.phase === 'wrong') {
    phaseBlock = _renderWrongPhase(q, options);
  } else if (sess.phase === 'correct') {
    phaseBlock = _renderCorrectPhase(q, options);
  } else if (sess.phase === 'solution') {
    phaseBlock = _renderSolutionPhase(q, options);
  }

  root.innerHTML = `
    <div class="retry-screen">
      <div class="retry-screen-hdr">
        <button class="btn btn-ghost btn-sm" onclick="retryConfirmExit()">← Exit retry</button>
        <div class="retry-screen-progress">
          <div class="retry-progress-label">Question ${sess.idx + 1} of ${total}</div>
          <div class="retry-progress-bar"><div class="retry-progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="retry-screen-meta">${escapeHtml(q.topic || '')}</div>
      </div>

      <div class="retry-card">
        <div class="retry-card-stem">${escapeHtml(q.stem)}</div>
        ${q.image ? `<div class="retry-card-figure" role="img">${q.image}</div>` : ''}
        ${passage ? `<button class="qrev-passage-btn" data-pid="${escapeHtml(passage.id)}" onclick="srOpenPassageFromEl(this)" title="Opens the reading passage"><span class="qrev-passage-btn-ic">📖</span><span>Read passage</span></button>` : ''}

        ${phaseBlock}
      </div>

      <div class="retry-card-footer">
        ${footer}
      </div>
    </div>`;
}

function _renderQuestionPhase(q, options) {
  const sess = _retrySession;
  const hintBudget = topicHints(q.topic).length;
  // First-question prelude: surface two non-obvious facts the student would
  // otherwise discover only by trial — options are shuffled vs the test,
  // and they have a finite hint budget per question.
  const isFirstAttemptOnThisQ = sess.wrongTries === 0 && sess.hintsRevealed === 0;
  const prelude = (isFirstAttemptOnThisQ && sess.idx === 0) ? `
    <div style="background:var(--bg);border:1px dashed var(--border);border-radius:var(--r-md);padding:8px 12px;margin-bottom:12px;font-size:11.5px;color:var(--text-2);line-height:1.5">
      <span style="font-weight:700;color:var(--text)">Heads-up:</span> the option order may differ from your test, so read each option carefully. ${hintBudget>0?`You have <strong>${hintBudget} hint${hintBudget===1?'':'s'}</strong> per question if you get stuck.`:''}
    </div>` : '';
  return `
    ${prelude}
    <div class="retry-options">
      ${options.map((o, i) => `
        <button class="retry-option ${sess.selected === o.label ? 'selected' : ''}"
                data-label="${escapeHtml(o.label)}"
                onclick="srRetryPickFromEl(this)">
          <span class="retry-option-marker">${'ABCD'[i]}</span>
          <span class="retry-option-label">${escapeHtml(_stripLetter(o.label))}</span>
        </button>`).join('')}
    </div>
    <div class="retry-card-actions">
      <button class="btn btn-coral" ${sess.selected ? '' : 'disabled'} onclick="srRetrySubmit()">Submit answer</button>
      ${hintBudget>0?`<span style="font-size:11px;color:var(--muted);font-style:italic">${hintBudget} hint${hintBudget===1?'':'s'} ready if needed</span>`:''}
    </div>`;
}

function _renderWrongPhase(q, options) {
  const sess = _retrySession;
  const hints = topicHints(q.topic);
  const hintCount = Math.min(sess.hintsRevealed, hints.length);
  const hintsLeft = Math.max(hints.length - sess.hintsRevealed, 0);
  const exhausted = sess.hintsRevealed >= hints.length;
  return `
    <div class="retry-options">
      ${options.map((o, i) => {
        const isChosen = sess.selected === o.label;
        const cls = isChosen ? 'wrong-chosen' : 'disabled';
        const tag = isChosen ? '<span class="retry-option-tag wrong">Not this one</span>' : '';
        return `
        <button class="retry-option ${cls}" disabled>
          <span class="retry-option-marker">${'ABCD'[i]}</span>
          <span class="retry-option-label">${escapeHtml(_stripLetter(o.label))}</span>
          ${tag}
        </button>`;
      }).join('')}
    </div>
    <div class="retry-feedback retry-feedback-wrong">
      <div class="retry-feedback-ic">✗</div>
      <div class="retry-feedback-msg">Not quite. Here's a nudge.</div>
    </div>
    <div class="retry-hints">
      ${Array.from({length: hintCount}).map((_, i) => `
        <div class="retry-hint">
          <span class="retry-hint-label">HINT ${i+1}</span>
          <span class="retry-hint-text">${escapeHtml(hints[i])}</span>
        </div>`).join('')}
    </div>
    <div class="retry-card-actions">
      <button class="btn btn-coral" onclick="srRetryTryAgain()">Try again</button>
      ${exhausted
        ? `<button class="btn btn-ghost" onclick="srRetryShowSolution()">Show solution →</button>`
        : `<button class="btn btn-ghost" onclick="srRetryReveal()">Still stuck? Reveal hint ${hintCount+1} →</button>`}
      ${hints.length>0?`<span style="font-size:11px;color:var(--muted);font-style:italic">${hintCount}/${hints.length} hint${hints.length===1?'':'s'} shown${hintsLeft>0?` · ${hintsLeft} more available`:exhausted?` · solution available`:''}</span>`:''}
    </div>`;
}

function _renderCorrectPhase(q, options) {
  const sess = _retrySession;
  const hintsUsed = sess.hintsRevealed;
  const isLast = sess.idx === sess.queue.length - 1;
  return `
    <div class="retry-options">
      ${options.map((o, i) => {
        const isCorrect = o.isCorrect;
        const isChosen = sess.selected === o.label;
        const cls = isCorrect ? 'correct' : 'disabled';
        const tag = isCorrect && isChosen ? '<span class="retry-option-tag good">Your answer ✓</span>'
                  : isCorrect ? '<span class="retry-option-tag correct">Correct</span>'
                  : '';
        return `
        <button class="retry-option ${cls}" disabled>
          <span class="retry-option-marker">${'ABCD'[i]}</span>
          <span class="retry-option-label">${escapeHtml(_stripLetter(o.label))}</span>
          ${tag}
        </button>`;
      }).join('')}
    </div>
    <div class="retry-feedback retry-feedback-correct">
      <div class="retry-feedback-ic">✓</div>
      <div class="retry-feedback-msg">${hintsUsed === 0 ? 'Got it first try!' : hintsUsed === 1 ? 'Got it with one hint.' : `Got it after ${hintsUsed} hints.`}</div>
    </div>
    <div class="retry-card-actions">
      <button class="btn btn-coral" onclick="srRetryNext()">${isLast ? 'Finish retry →' : 'Next question →'}</button>
    </div>`;
}

function _renderSolutionPhase(q, options) {
  const sess = _retrySession;
  const isLast = sess.idx === sess.queue.length - 1;
  return `
    <div class="retry-options">
      ${options.map((o, i) => {
        const cls = o.isCorrect ? 'correct' : 'disabled';
        const tag = o.isCorrect ? '<span class="retry-option-tag correct">Correct answer</span>' : '';
        return `
        <button class="retry-option ${cls}" disabled>
          <span class="retry-option-marker">${'ABCD'[i]}</span>
          <span class="retry-option-label">${escapeHtml(_stripLetter(o.label))}</span>
          ${tag}
        </button>`;
      }).join('')}
    </div>
    <div class="retry-feedback retry-feedback-solution">
      <div class="retry-feedback-ic">💡</div>
      <div class="retry-feedback-msg">${q.explanation ? '<strong>Solution:</strong> ' + escapeHtml(q.explanation) : 'The correct answer is highlighted above.'}</div>
    </div>
    <div class="retry-card-actions">
      <button class="btn btn-coral" onclick="srRetryNext()">${isLast ? 'Finish retry →' : 'Next question →'}</button>
    </div>`;
}

/* ── Phase transitions ─────────────────────────────────────────── */
function srRetryPickFromEl(el) {
  if (!_retrySession || _retrySession.phase !== 'question') return;
  _retrySession.selected = (el && el.dataset && el.dataset.label) || null;
  renderStudentRetryScreen();
}

function srRetrySubmit() {
  const sess = _retrySession; if (!sess || !sess.selected) return;
  const cur = _currentEntry(sess); if (!cur) return;
  const { q } = cur;
  const qId = q.qId;
  const opt = (sess.shuffledOpts[qId] || []).find(o => o.label === sess.selected);
  const isCorrect = !!(opt && opt.isCorrect);
  if (isCorrect) {
    sess.phase = 'correct';
  } else {
    sess.wrongTries++;
    // Only advance the hint counter for a NEW wrong answer — resubmitting the
    // same wrong choice shouldn't double-charge the cascade.
    sess.triedAnswers[qId] = sess.triedAnswers[qId] || new Set();
    if (!sess.triedAnswers[qId].has(sess.selected)) {
      sess.triedAnswers[qId].add(sess.selected);
      sess.hintsRevealed = Math.min(sess.hintsRevealed + 1, topicHints(q.topic).length);
    }
    sess.phase = 'wrong';
  }
  renderStudentRetryScreen();
}

function srRetryTryAgain() {
  if (!_retrySession) return;
  _retrySession.phase = 'question';
  _retrySession.selected = null;
  renderStudentRetryScreen();
}

function srRetryReveal() {
  const sess = _retrySession; if (!sess) return;
  const cur = _currentEntry(sess); if (!cur) return;
  const hints = topicHints(cur.q.topic);
  sess.hintsRevealed = Math.min(sess.hintsRevealed + 1, hints.length);
  renderStudentRetryScreen();
}

function srRetryShowSolution() {
  if (!_retrySession) return;
  _retrySession.phase = 'solution';
  _retrySession.hintsRevealed = 99;  // sentinel: max
  renderStudentRetryScreen();
}

function srRetryNext() {
  const sess = _retrySession; if (!sess) return;
  const cur = _currentEntry(sess); if (!cur) return;
  const { entry, q } = cur;

  // Capture result for the summary — carry attemptKey so multi-source retries
  // can route each row back to its own source attempt. For practice mode the
  // attempt is synthetic, so we also snapshot the q + stem so the summary
  // row can render without going through getAttemptById.
  sess.results.push({
    attemptKey: entry.attemptKey,
    qId: entry.qId,
    qIdx: q && q.idx,
    qStem: q && q.stem,
    originalCorrect: q && q.correct === true && q.attempted === true,
    wrongTries: sess.wrongTries,
    hintsRevealed: Math.min(sess.hintsRevealed, topicHints(q && q.topic).length),
    finalCorrect: sess.phase === 'correct',
    usedSolution: sess.phase === 'solution',
    isPractice: sess.mode === 'practice',
  });

  sess.idx++;
  if (sess.idx >= sess.queue.length) {
    _finishRetrySession();
    return;
  }
  // Reset per-question state for the next one
  sess.phase = 'question';
  sess.selected = null;
  sess.wrongTries = 0;
  sess.hintsRevealed = 0;
  renderStudentRetryScreen();
}

function _finishRetrySession() {
  const sess = _retrySession; if (!sess) return;
  sess.finishedAt = Date.now();
  // Persist append-only into the appropriate log so trend analytics on
  // retry-success vs practice-success can stay distinct.
  const record = {
    attemptKey: sess.attemptKey,
    contextLabel: sess.contextLabel,
    subject: sess.subject || '',
    startedAt: sess.startedAt,
    finishedAt: sess.finishedAt,
    results: sess.results.slice(),
  };
  if (sess.mode === 'practice') {
    if (!S.practiceSessions) S.practiceSessions = [];
    S.practiceSessions.push(record);
  } else {
    if (!S.retrySessions) S.retrySessions = [];
    S.retrySessions.push(record);
  }
  saveState(S);
  navTo('student-retry-summary');
}

function retryConfirmExit() {
  if (!_retrySession) { navTo('student-reports'); return; }
  // Both silent and confirmed exits restore the attempt key (used by the
  // report-detail return path) and route to whichever surface the session
  // was started from.
  const restoreKey = _retrySession.attemptKey;
  const returnTo = _retrySession.returnTo || 'student-report-detail';
  const doExit = () => {
    if (returnTo === 'student-report-detail') window._currentStudentReportKey = restoreKey;
    _retrySession = null;
    navTo(returnTo);
  };
  if (_retrySession.results.length === 0 && _retrySession.phase === 'question' && _retrySession.wrongTries === 0) {
    doExit(); return;
  }
  if (confirm('Exit this retry session? Your progress on the current questions will be lost.')) doExit();
}

/* ── Summary screen ────────────────────────────────────────────── */
function renderStudentRetrySummary() {
  const root = document.getElementById('student-retry-summary-root'); if (!root) return;
  const sess = _retrySession;
  if (!sess || !sess.results.length) {
    root.innerHTML = `<div class="callout warning"><span>⚠️</span><span>No retry session to summarise.</span></div>`;
    return;
  }
  const total = sess.results.length;
  const correct = sess.results.filter(r => r.finalCorrect).length;
  const improved = sess.results.filter(r => r.finalCorrect && !r.originalCorrect).length;
  const stillWrong = sess.results.filter(r => !r.finalCorrect).length;
  const stillWrongQIds = sess.results.filter(r => !r.finalCorrect).map(r => r.qId);
  const isPractice = sess.mode === 'practice';

  // Sub-line + back-button + title all depend on mode + entry point.
  const sourceAttempts = new Set(sess.results.map(r => r.attemptKey));
  const title = isPractice ? 'Practice complete' : 'Retry complete';
  const subline = isPractice
    ? `${escapeHtml(sess.contextLabel || 'Topic')} · ${total} fresh question${total===1?'':'s'} from the bank`
    : sess.returnTo === 'student-topic-detail'
      ? `${escapeHtml(sess.contextLabel || 'Topic')} · ${total} question${total===1?'':'s'} retried across ${sourceAttempts.size} attempt${sourceAttempts.size===1?'':'s'}`
      : `${escapeHtml(sess.contextLabel || 'Test')} · ${total} question${total===1?'':'s'} retried`;
  const backLabel = isPractice
    ? '← Back to My Reports'
    : sess.returnTo === 'student-topic-detail' ? '← Back to topic' : '← Back to report';

  // Hero metric:
  //   Retry → "Newly correct on retry" (the improvement story)
  //   Practice → "Correct on first attempt" (the mastery story)
  const heroNum = isPractice ? correct : improved;
  const heroPct = total > 0 ? Math.round((heroNum / total) * 100) : 0;
  const band = heroPct >= 60 ? 'success' : heroPct >= 30 ? 'info' : 'attention';
  const heroBg    = band==='success' ? 'var(--green-l)' : band==='info' ? '#EFF6FF' : '#FFF5F5';
  const heroColor = band==='success' ? 'var(--green-d)' : band==='info' ? '#1D4ED8' : '#B91C1C';
  const heroLabel = isPractice ? 'Got right on first try' : 'Newly correct on retry';
  const heroSub = isPractice
    ? (stillWrong > 0
        ? `${stillWrong} still tricky — mark them for revision below.`
        : 'Perfect run on fresh questions — this topic is solidifying.')
    : (stillWrong > 0 ? `${stillWrong} still tricky` : 'You got every retried question right this time!');

  root.innerHTML = `
    <div class="retry-summary">
      <div class="retry-summary-hdr">
        <div class="retry-summary-title">${title}</div>
        <div class="retry-summary-sub">${subline}</div>
      </div>

      <div class="retry-summary-hero" style="background:${heroBg};border-color:${heroColor}">
        <div class="retry-summary-hero-num" style="color:${heroColor}">${heroNum}<span class="retry-summary-hero-of">/ ${total}</span></div>
        <div class="retry-summary-hero-meta">
          <div class="retry-summary-hero-label" style="color:${heroColor}">${heroLabel}</div>
          <div class="retry-summary-hero-sub">${heroSub}</div>
        </div>
      </div>

      <div class="retry-summary-list">
        <div class="section-label">Question by question</div>
        ${sess.results.map(r => _renderSummaryRow(r)).join('')}
      </div>

      <div class="retry-summary-actions">
        <button class="btn btn-ghost" onclick="exitRetryToReport()">${backLabel}</button>
        ${(!isPractice && stillWrongQIds.length >= 1) ? `<button class="btn btn-coral" data-qids="${escapeHtml(JSON.stringify(stillWrongQIds))}" onclick="srMarkStillWrongFromBtn(this)">⭐ Mark ${stillWrongQIds.length} still-tricky for revision</button>` : ''}
        ${(isPractice && stillWrong >= 1) ? `<span style="font-size:12px;color:var(--text-2);align-self:center">Tip: open My Reports to mark items from your tests for revision.</span>` : ''}
      </div>
    </div>`;
}

// Delegated handler — reads qIds from a data attribute (apostrophe-safe via
// HTML attribute decoding) and forwards to the canonical bulk-mark function.
function srMarkStillWrongFromBtn(el) {
  if (!el || !el.dataset || !el.dataset.qids) return;
  try {
    const qIds = JSON.parse(el.dataset.qids);
    if (Array.isArray(qIds)) markStillWrongForRevision(qIds);
  } catch (_) { /* malformed — ignore silently */ }
}

function _renderSummaryRow(r) {
  // Practice rows render from the snapshot we took at srRetryNext time —
  // the synthetic attempt isn't in studentAttempts. Retry rows still resolve
  // through getAttemptById so the click-through can jump into the source
  // report.
  let qIdx, qStem, isPractice = !!r.isPractice;
  if (isPractice) {
    qIdx = r.qIdx;
    qStem = r.qStem || '';
  } else {
    const attempt = getAttemptById(r.attemptKey);
    if (!attempt) return '';
    const q = (attempt.questions || []).find(x => x.qId === r.qId);
    if (!q) return '';
    qIdx = q.idx;
    qStem = q.stem || '';
  }
  const stemPreview = qStem.length > 80 ? qStem.slice(0,77) + '…' : qStem;
  let outcomeLabel, outcomeCls;
  if (r.finalCorrect && r.hintsRevealed === 0) {
    outcomeLabel = '✓ Correct, first try';
    outcomeCls = 'good';
  } else if (r.finalCorrect) {
    outcomeLabel = `✓ Correct with ${r.hintsRevealed} hint${r.hintsRevealed===1?'':'s'}`;
    outcomeCls = 'ok';
  } else if (r.usedSolution) {
    outcomeLabel = '💡 Showed solution';
    outcomeCls = 'attention';
  } else {
    outcomeLabel = '✗ Still wrong';
    outcomeCls = 'bad';
  }
  // Practice rows aren't clickable — there's no source report to jump back to.
  const clickable = !isPractice;
  return `
    <div class="retry-summary-row${clickable?'':' not-clickable'}"
         data-key="${escapeHtml(r.attemptKey)}"
         data-qid="${escapeHtml(r.qId)}"
         ${clickable ? 'onclick="srOpenRevisionItem(this)"' : 'style="cursor:default"'}>
      <span class="retry-summary-row-q">
        <span class="retry-summary-row-idx">Q${qIdx}</span>
        <span class="retry-summary-row-stem">${escapeHtml(stemPreview)}</span>
      </span>
      <span class="retry-summary-row-outcome outcome-${outcomeCls}">${outcomeLabel}</span>
      ${clickable ? '<span class="retry-summary-row-chev">→</span>' : ''}
    </div>`;
}

// Exit the summary screen back to wherever the session was started from.
// For attempt-scoped sessions, restore the report-detail context. Topic
// retry / practice sessions navigate to the topic detail or reports landing
// (both of which read their own routing state).
function exitRetryToReport() {
  if (!_retrySession) { navTo('student-reports'); return; }
  const returnTo = _retrySession.returnTo || 'student-report-detail';
  if (returnTo === 'student-report-detail') {
    window._currentStudentReportKey = _retrySession.attemptKey;
  }
  _retrySession = null;
  navTo(returnTo);
}

function markStillWrongForRevision(qIds) {
  const sid = (user && user.id) || 's1';
  S.studentRevisionList = S.studentRevisionList || {};
  S.studentRevisionList[sid] = S.studentRevisionList[sid] || [];
  const list = S.studentRevisionList[sid];
  let added = 0;
  qIds.forEach(qId => {
    if (!list.includes(qId)) { list.push(qId); added++; }
  });
  saveState(S);
  toast(`★ Marked ${added} question${added===1?'':'s'} for revision`, 'success');
  exitRetryToReport();
}

/* ── Helpers ───────────────────────────────────────────────────── */
// Deterministic Fisher-Yates shuffle keyed on the qId so the same question
// always shuffles the same way within a session, but different questions get
// different orderings. Letters are re-numbered A-D after the shuffle.
//
// Earlier version used a length-based seed which collided across questions
// with same total label length AND tended to leave the correct option in the
// same final slot — students would notice "B is always the wrong one." The
// qId-derived seed below produces uniformly different orderings per question.
function _shuffleOptions(opts, qId) {
  const arr = opts.map(o => ({ label: _stripLetter(o.label), isCorrect: !!o.isCorrect }));
  let seed = 2654435761;  // Knuth multiplicative-hash constant
  const key = String(qId || '') + '|' + arr.map(o => o.label).join('|');
  for (let i = 0; i < key.length; i++) {
    seed = ((seed ^ key.charCodeAt(i)) * 16777619) >>> 0;  // FNV-1a step
  }
  // Linear-congruential Fisher-Yates from the qId-derived seed
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 9301 + 49297) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.map((o, i) => ({ label: 'ABCD'[i] + '. ' + o.label, isCorrect: o.isCorrect }));
}

// Strip the "A. " / "B. " prefix from option labels so the marker renders
// independently in the option pill.
function _stripLetter(label) {
  return String(label || '').replace(/^[A-Z]\.\s*/, '');
}
