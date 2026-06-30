/* ══ STUDENT TEST RUNTIME — ctp-04 §2.1 ══
   Pre-test → in-test runtime → submission review → submitted receipt.
   v1 scope: MCQ-SC + MCQ-MC, rich content blocks (text/math/image/code/
   table/audio), live timer with auto-submit, palette with answered/flagged/
   current colour coding, mark-for-review, autosave indicator, score reveal.
   Proctoring, offline, drawing/upload, large-class monitoring parked for v2
   (ctp-04 §2.3–§2.8).

   Source of truth for question content is the fixture at
   `specs/fixtures/mcq-examples.json` — see its `_meta.purpose` field. Each
   example is in the canonical Block[] shape from spec-mcq §2.1.2. The
   `blocksToHtml()` renderer below is how the prototype turns that shape
   into renderable HTML. Treat that file as the spec for the future DB. */

(function(){
  'use strict';

  /* ── Media lookup ──────────────────────────────────────────────────
     In production these are media-service assets fetched by `mediaId`.
     For the prototype we resolve mediaId → inline SVG locally so the
     fixture JSON stays compact and the runtime needs no extra HTTP. */
  function fractionBarSVG(numer, denom, fill){
    const w = 32;
    let cells = '';
    for (let i = 0; i < denom; i++) {
      cells += `<rect x="${i*w}" y="0" width="${w-2}" height="40" fill="${i<numer?fill:'#FFF'}" stroke="#374151" stroke-width="1.5"/>`;
    }
    return `<svg viewBox="0 0 ${denom*w} 40" width="${denom*w}" height="40">${cells}</svg>`;
  }
  const MEDIA = {
    'shape-triangle': `<svg viewBox="0 0 80 80" width="80" height="80"><polygon points="40,10 70,68 10,68" fill="#FEF3C7" stroke="#92400E" stroke-width="2"/></svg>`,
    'shape-square':   `<svg viewBox="0 0 80 80" width="80" height="80"><rect x="12" y="12" width="56" height="56" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/></svg>`,
    'shape-pentagon': `<svg viewBox="0 0 80 80" width="80" height="80"><polygon points="40,8 74,34 60,72 20,72 6,34" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/></svg>`,
    'shape-hexagon':  `<svg viewBox="0 0 80 80" width="80" height="80"><polygon points="40,8 70,24 70,56 40,72 10,56 10,24" fill="#FFE4E6" stroke="#BE185D" stroke-width="2"/></svg>`,
    'chart-bar-books-mon-thu': `<svg viewBox="0 0 240 140" width="240" height="140" style="background:#FAFAFA;border-radius:6px">
       <line x1="30" y1="120" x2="220" y2="120" stroke="#9CA3AF" stroke-width="1.5"/>
       <line x1="30" y1="20"  x2="30"  y2="120" stroke="#9CA3AF" stroke-width="1.5"/>
       <rect x="50"  y="80" width="28" height="40"  fill="#F47C57"/>
       <rect x="92"  y="40" width="28" height="80"  fill="#4A8FE7"/>
       <rect x="134" y="60" width="28" height="60"  fill="#10B981"/>
       <rect x="176" y="30" width="28" height="90"  fill="#F59E0B"/>
       <text x="64"  y="135" font-size="11" text-anchor="middle" fill="#374151">Mon</text>
       <text x="106" y="135" font-size="11" text-anchor="middle" fill="#374151">Tue</text>
       <text x="148" y="135" font-size="11" text-anchor="middle" fill="#374151">Wed</text>
       <text x="190" y="135" font-size="11" text-anchor="middle" fill="#374151">Thu</text>
       <text x="64"  y="75"  font-size="11" text-anchor="middle" fill="#fff" font-weight="700">4</text>
       <text x="106" y="55"  font-size="11" text-anchor="middle" fill="#fff" font-weight="700">8</text>
       <text x="148" y="75"  font-size="11" text-anchor="middle" fill="#fff" font-weight="700">6</text>
       <text x="190" y="45"  font-size="11" text-anchor="middle" fill="#fff" font-weight="700">9</text>
     </svg>`,
    'fraction-bar-3-of-8-coral': fractionBarSVG(3, 8, '#F47C57'),
    'fraction-bar-4-of-6-green': fractionBarSVG(4, 6, '#10B981'),
  };

  /* ── Fixture loading ───────────────────────────────────────────────
     Examples live in specs/fixtures/mcq-examples.json. We load once on
     module init, cache the Promise, and await on first launchTest(). */
  let POOL = [];
  let fixturePromise = null;

  function loadFixture(){
    if (fixturePromise) return fixturePromise;
    fixturePromise = fetch('../specs/fixtures/mcq-examples.json')
      .then(r => {
        if (!r.ok) throw new Error('fixture HTTP ' + r.status);
        return r.json();
      })
      .then(data => {
        POOL = Array.isArray(data.examples) ? data.examples : [];
        if (!POOL.length) console.warn('mcq-examples.json had no examples');
        return POOL;
      })
      .catch(err => {
        console.error('Failed to load MCQ fixtures from specs/fixtures/mcq-examples.json:', err);
        POOL = [];
        return POOL;
      });
    return fixturePromise;
  }
  // Eagerly preload as soon as the script is parsed.
  loadFixture();

  /* ── Block → HTML renderer ────────────────────────────────────────
     This is the inverse of the canonical Block[] shape. Keep it close
     to the fixture's `_meta.block` field — every type listed there must
     be handled here. Inline math inside text blocks is left as-is; the
     downstream typesetMath() call hands MathJax the $..$ delimiters. */
  function blocksToHtml(blocks, opts){
    opts = opts || {};
    if (!Array.isArray(blocks)) return '';
    return blocks.map(b => blockToHtml(b, opts)).join('');
  }

  function blockToHtml(b, opts){
    if (!b || !b.type) return '';
    switch (b.type) {
      case 'text':  return b.html || '';
      case 'math':  return b.display === 'block' ? `$$${b.latex}$$` : `\\(${b.latex}\\)`;
      case 'image': return imageHtml(b, opts);
      case 'audio': return audioHtml(b);
      case 'code':  return codeHtml(b);
      case 'table': return tableHtml(b);
      case 'video': return videoHtml(b);   // not used in v1 fixtures
      default:      return '';
    }
  }

  function imageHtml(b, opts){
    const inline = MEDIA[b.mediaId] || `<img alt="${escapeHtml(b.alt || '')}" data-media-id="${escapeHtml(b.mediaId || '')}">`;
    const alt = escapeHtml(b.alt || '');
    if (opts.optionFigure) {
      return `<div class="q-opt-figure" role="img" aria-label="${alt}">${inline}</div>`;
    }
    return `<div class="q-figure" role="img" aria-label="${alt}">${inline}</div>`;
  }

  function audioHtml(b){
    const dur = b.durationSec != null ? `${Math.floor(b.durationSec/60)}:${String(b.durationSec%60).padStart(2,'0')}` : '';
    return `
      <div class="q-audio">
        <button class="q-audio-btn" onclick="window.trPlayAudio(this)" type="button" aria-label="Play audio">
          <span class="q-audio-icon">▶</span>
          <span class="q-audio-label">Play audio</span>
          ${dur ? `<span class="q-audio-meta">${dur}</span>` : ''}
        </button>
        <span class="q-audio-hint">You can replay as many times as you like.</span>
      </div>`;
  }

  function codeHtml(b){
    return `<pre class="q-code" data-lang="${escapeHtml(b.language||'')}"><code>${escapeHtml(b.content || '')}</code></pre>`;
  }

  function tableHtml(b){
    const headers = (b.headers || []).map(h => `<th>${escapeHtml(String(h))}</th>`).join('');
    const rows = (b.rows || []).map(r => `<tr>${r.map(c => `<td>${escapeHtml(String(c))}</td>`).join('')}</tr>`).join('');
    return `<table class="q-table">
      ${headers ? `<thead><tr>${headers}</tr></thead>` : ''}
      <tbody>${rows}</tbody>
      ${b.caption ? `<caption>${escapeHtml(b.caption)}</caption>` : ''}
    </table>`;
  }

  function videoHtml(b){
    // Stub — not exercised by current fixtures but keeps the renderer complete.
    return `<div class="q-figure">[video: ${escapeHtml(b.mediaId || 'unnamed')}]</div>`;
  }

  /* ── Build a test attempt from the fixture pool ───────────────────
     We cycle through POOL in order; tests just slice off the first N.
     Each option keeps its canonical `correct` boolean — scoring works
     on the option object, not on an index, which mirrors the spec. */
  function buildQuestions(test){
    if (!POOL.length) return [];
    const n = Math.max(1, Math.min(test.qCount || 15, 20));
    return Array.from({length:n}, (_, i) => {
      const src = POOL[i % POOL.length];
      const hasImageOption = src.options.some(o => (o.blocks || []).some(b => b.type === 'image'));
      return {
        idx:i,
        srcId:src.id,
        type:src.type || 'mcq-sc',
        cardinality:src.cardinality || (src.type === 'mcq-mc' ? 'multiple' : 'single'),
        stemBlocks:(src.stem && src.stem.blocks) || [],
        options:src.options.map(o => ({
          id:o.id,
          blocks:o.blocks || [],
          correct:!!o.correct,
        })),
        explanationBlocks:(src.explanation && src.explanation.blocks) || null,
        metadata:src.metadata || {},
        marks:1,
        layout:hasImageOption ? 'figure' : 'standard',
      };
    });
  }

  /* ── Attempt state ─────────────────────────────────────────────────
     Per-question response.selected:
       SC: string | null     — the chosen option.id (e.g. "A")
       MC: string[]          — sorted option.id list */
  let A = null;
  let tickHandle = null;
  let saveHandle = null;

  function newAttempt(test){
    const qs = buildQuestions(test);
    return {
      testId:test.id,
      testName:test.name,
      qCount:qs.length,
      durationSec:(test.duration || 30) * 60,
      remainingSec:(test.duration || 30) * 60,
      questions:qs,
      responses:qs.map(q => ({
        selected: q.cardinality === 'multiple' ? [] : null,
        flagged:false,
      })),
      current:0,
      view:'pretest',
      startedAt:null,
      lastSavedAt:null,
      saving:false,
      result:null,
    };
  }

  function isAnswered(q, r){
    if (q.cardinality === 'multiple') return Array.isArray(r.selected) && r.selected.length > 0;
    return r.selected !== null && r.selected !== undefined;
  }

  function correctSetFor(q){
    return q.options.filter(o => o.correct).map(o => o.id).sort();
  }

  function isCorrect(q, r){
    const correctIds = correctSetFor(q);
    if (q.cardinality === 'multiple') {
      if (!Array.isArray(r.selected)) return false;
      if (r.selected.length !== correctIds.length) return false;
      const sel = r.selected.slice().sort();
      return sel.every((v,i) => v === correctIds[i]);
    }
    return r.selected === correctIds[0];
  }

  function isOptionSelected(q, r, optId){
    if (q.cardinality === 'multiple') return Array.isArray(r.selected) && r.selected.includes(optId);
    return r.selected === optId;
  }

  function markSaving(){
    if (!A) return;
    A.saving = true;
    renderSaveBadge();
    clearTimeout(saveHandle);
    saveHandle = setTimeout(()=>{
      if (!A) return;
      A.saving = false;
      A.lastSavedAt = Date.now();
      renderSaveBadge();
    }, 420);
  }

  function renderSaveBadge(){
    const el = document.getElementById('tr-save');
    if (!el || !A) return;
    if (A.saving) {
      el.className = 'tr-save saving';
      el.innerHTML = `<span class="tr-save-dot"></span><span>Saving…</span>`;
    } else if (A.lastSavedAt) {
      const t = new Date(A.lastSavedAt);
      const hh = String(t.getHours()).padStart(2,'0');
      const mm = String(t.getMinutes()).padStart(2,'0');
      el.className = 'tr-save';
      el.innerHTML = `<span class="tr-save-dot"></span><span>Saved at ${hh}:${mm}</span>`;
    } else {
      el.className = 'tr-save';
      el.innerHTML = `<span class="tr-save-dot"></span><span>Auto-save on</span>`;
    }
  }

  function typesetMath(){
    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
      try {
        window.MathJax.typesetPromise([document.getElementById('test-runtime-root')]).catch(()=>{});
      } catch(_) {}
    }
  }

  /* ── Entry: launch from student home ──────────────────────────────── */
  async function launchTest(testId){
    const test = (S.tests||[]).find(t => t.id === testId);
    if (!test) { toast('Test not found','error'); return; }
    if (test.stage !== 'live' && test.stage !== 'scheduled' && test.stage !== 'ready') {
      toast('This test is not available right now','info');
      return;
    }
    await loadFixture();
    if (!POOL.length) {
      toast('Could not load question content — check that the fixture file is reachable','error');
      return;
    }
    A = newAttempt(test);
    if (!A.questions.length) {
      toast('No questions available','error');
      return;
    }
    document.body.classList.add('taking-test');
    navTo('test-runtime');
  }
  window.launchTest = launchTest;

  /* ── Router entry point ──────────────────────────────────────────── */
  function renderTestRuntime(){
    const root = document.getElementById('test-runtime-root');
    if (!root) return;
    if (!A) {
      document.body.classList.remove('taking-test');
      navTo(isStudent() ? 'student-home' : 'home');
      return;
    }
    if      (A.view === 'pretest')   renderPretest(root);
    else if (A.view === 'runtime')   renderRuntime(root);
    else if (A.view === 'review')    renderReview(root);
    else if (A.view === 'submitted') renderSubmitted(root);
    typesetMath();
  }
  window.renderTestRuntime = renderTestRuntime;

  /* ── Pretest screen ──────────────────────────────────────────────── */
  function renderPretest(root){
    stopTimer();
    const t = (S.tests||[]).find(x => x.id === A.testId) || {};
    const hasMC = A.questions.some(q => q.cardinality === 'multiple');
    root.innerHTML = `
      ${headerHTML({showTimer:false, showSubmit:false, showExit:true})}
      <div class="tr-stage">
        <div class="tr-pretest">
          <h1>${escapeHtml(t.name || 'Test')}</h1>
          <div class="tr-sub">${escapeHtml(t.subject || '')} · ${escapeHtml(t.grade || '')}</div>

          <div class="tr-pretest-stats">
            <div class="tr-pretest-stat">
              <div class="tr-pretest-stat-val">${A.qCount}</div>
              <div class="tr-pretest-stat-lbl">Questions</div>
            </div>
            <div class="tr-pretest-stat">
              <div class="tr-pretest-stat-val">${Math.round(A.durationSec/60)}</div>
              <div class="tr-pretest-stat-lbl">Minutes</div>
            </div>
            <div class="tr-pretest-stat">
              <div class="tr-pretest-stat-val">${A.qCount}</div>
              <div class="tr-pretest-stat-lbl">Total marks</div>
            </div>
            <div class="tr-pretest-stat">
              <div class="tr-pretest-stat-val">MCQ</div>
              <div class="tr-pretest-stat-lbl">Question type</div>
            </div>
          </div>

          <div class="tr-instr-block">
            <h3>📌 Read before you start</h3>
            <ul>
              <li>You have <strong>${Math.round(A.durationSec/60)} minutes</strong> to finish <strong>${A.qCount} questions</strong>.</li>
              <li>Each question is worth <strong>1 point</strong>. You won't lose points for wrong answers — try every question.</li>
              ${hasMC ? `<li>Some questions ask you to <strong>pick all the right answers</strong> — you'll see checkboxes for those. You get the point only if you tick <em>every</em> right one and <em>none</em> of the wrong ones.</li>` : ''}
              <li>You can move between questions any time and change your answers before you submit.</li>
              <li>Tap <strong>⚐ Mark for review</strong> to come back to a question later.</li>
              <li>Your answers are <strong>saved as you go</strong> — even if your screen flickers, nothing is lost.</li>
              <li>When the timer hits 0, the test submits on its own. Unanswered questions count as 0.</li>
              <li><strong>Keyboard shortcuts:</strong> <kbd>A</kbd>–<kbd>D</kbd> to pick, <kbd>←</kbd> / <kbd>→</kbd> to move between questions, <kbd>F</kbd> to flag.</li>
            </ul>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:24px;gap:10px;flex-wrap:wrap">
            <button class="btn btn-ghost btn-sm" onclick="window.exitTest()">← Back to home</button>
            <button class="btn btn-coral" style="font-size:14px;padding:11px 26px" onclick="window.startTest()">Start Test →</button>
          </div>
        </div>
      </div>
      ${confirmDialogHTML()}
    `;
  }

  function startTest(){
    if (!A) return;
    A.view = 'runtime';
    A.startedAt = Date.now();
    A.lastSavedAt = Date.now();
    A.current = 0;
    renderTestRuntime();
    startTimer();
  }
  window.startTest = startTest;

  /* ── Timer ───────────────────────────────────────────────────────── */
  function startTimer(){
    stopTimer();
    tickHandle = setInterval(()=>{
      if (!A) return stopTimer();
      A.remainingSec -= 1;
      if (A.remainingSec <= 0) {
        A.remainingSec = 0;
        renderTimer();
        stopTimer();
        finalizeAttempt(/*auto*/true);
        return;
      }
      renderTimer();
    }, 1000);
  }
  function stopTimer(){ if (tickHandle) { clearInterval(tickHandle); tickHandle = null; } }
  function fmtTimer(s){
    const m = Math.floor(s/60), ss = s%60;
    return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
  }
  function renderTimer(){
    const el = document.getElementById('tr-timer');
    if (!el || !A) return;
    const danger = A.remainingSec <= 60;
    const warn = !danger && A.remainingSec <= 300;
    el.className = 'tr-timer' + (danger ? ' danger' : warn ? ' warn' : '');
    el.innerHTML = `<span>⏱</span><span>${fmtTimer(A.remainingSec)}</span>`;
  }

  /* ── Runtime (in-test) ───────────────────────────────────────────── */
  function renderRuntime(root){
    const q = A.questions[A.current];
    const r = A.responses[A.current];
    const isMC = q.cardinality === 'multiple';
    const cardinalityBadge = isMC
      ? `<span class="tr-q-meta-badge mc">Pick all the right answers</span>`
      : `<span class="tr-q-meta-badge sc">Pick one</span>`;
    const topic = (q.metadata && q.metadata.topic) || '';

    root.innerHTML = `
      ${headerHTML({showTimer:true, showSubmit:true, showExit:false})}
      <div class="tr-runtime">
        <div class="tr-question-pane">
          <div class="tr-question-card">
            <div class="tr-q-meta">
              <span>Question ${A.current + 1} of ${A.qCount}</span>
              <span class="tr-q-meta-badge">${q.marks} pt${q.marks===1?'':'s'}</span>
              ${topic ? `<span class="tr-q-meta-badge">${escapeHtml(topic)}</span>` : ''}
              ${cardinalityBadge}
            </div>
            <div class="tr-q-stem">${blocksToHtml(q.stemBlocks)}</div>
            <div class="tr-options ${q.layout==='figure'?'tr-options-grid':''}" data-cardinality="${q.cardinality}">
              ${q.options.map((opt) => {
                const selected = isOptionSelected(q, r, opt.id);
                const optHtml = blocksToHtml(opt.blocks, { optionFigure: q.layout === 'figure' });
                return `
                  <div class="tr-option ${selected?'selected':''}"
                       data-opt-id="${opt.id}"
                       role="${isMC?'checkbox':'radio'}"
                       aria-checked="${selected?'true':'false'}"
                       tabindex="0"
                       onclick="window.trSelect('${opt.id}')"
                       onkeydown="window.trOptionKey(event, '${opt.id}')">
                    <div class="tr-option-letter ${isMC?'mc':'sc'}">${isMC ? (selected ? '✓' : '') : escapeHtml(opt.id)}</div>
                    <div class="tr-option-text">${optHtml}</div>
                  </div>`;
              }).join('')}
            </div>
            <button class="tr-flag-btn ${r.flagged?'on':''}" onclick="window.trToggleFlag()">
              ${r.flagged ? '⚐ Marked for review' : '⚐ Mark for review'}
            </button>
          </div>
        </div>

        <div class="tr-palette">
          <h4>Question palette</h4>
          <div class="tr-palette-grid">
            ${paletteHTML()}
          </div>

          <div class="tr-legend">
            <div class="tr-legend-row"><div class="tr-legend-swatch answered"></div><span>Answered</span></div>
            <div class="tr-legend-row"><div class="tr-legend-swatch"></div><span>Not answered</span></div>
            <div class="tr-legend-row"><div class="tr-legend-swatch flagged"></div><span>Flagged for review</span></div>
            <div class="tr-legend-row"><div class="tr-legend-swatch current"></div><span>Current question</span></div>
          </div>

          ${renderProgressHTML()}
        </div>

        <div class="tr-nav-footer">
          <button class="btn btn-ghost" onclick="window.trPrev()" ${A.current===0?'disabled':''}>← Previous</button>
          ${A.current === A.qCount - 1
            ? `<button class="btn btn-coral" onclick="window.trReview()">Review & Submit →</button>`
            : `<button class="btn btn-coral" onclick="window.trNext()">Save & Next →</button>`}
        </div>
      </div>
      ${confirmDialogHTML()}
    `;
    renderTimer();
    renderSaveBadge();
  }

  function paletteHTML(){
    return A.questions.map((q, i) => {
      const rr = A.responses[i];
      const cls = ['tr-dot'];
      if (isAnswered(q, rr)) cls.push('answered');
      if (rr.flagged)        cls.push('flagged');
      if (i === A.current)   cls.push('current');
      return `<div class="${cls.join(' ')}" onclick="window.trGoTo(${i})">${i+1}</div>`;
    }).join('');
  }

  function renderProgressHTML(){
    const ans = A.questions.filter((q,i) => isAnswered(q, A.responses[i])).length;
    const flagged = A.responses.filter(r => r.flagged).length;
    return `
      <div class="tr-progress">
        <div class="tr-progress-row"><span>Answered</span><strong>${ans} / ${A.qCount}</strong></div>
        <div class="tr-progress-row"><span>Flagged</span><strong>${flagged}</strong></div>
        <div class="tr-progress-row"><span>Not answered</span><strong>${A.qCount - ans}</strong></div>
      </div>`;
  }

  // Surgical re-render after a selection/flag toggle.
  function patchRuntime(){
    const q = A.questions[A.current];
    const r = A.responses[A.current];
    const isMC = q.cardinality === 'multiple';

    const palette = document.querySelector('.tr-palette .tr-palette-grid');
    if (palette) palette.innerHTML = paletteHTML();
    const progressEl = document.querySelector('.tr-palette .tr-progress');
    if (progressEl) progressEl.outerHTML = renderProgressHTML();

    document.querySelectorAll('.tr-options .tr-option').forEach((node) => {
      const optId = node.dataset.optId;
      const selected = isOptionSelected(q, r, optId);
      node.classList.toggle('selected', selected);
      node.setAttribute('aria-checked', selected ? 'true' : 'false');
      const letter = node.querySelector('.tr-option-letter');
      if (letter && isMC) letter.textContent = selected ? '✓' : '';
    });
    const flagBtn = document.querySelector('.tr-flag-btn');
    if (flagBtn) {
      flagBtn.classList.toggle('on', r.flagged);
      flagBtn.textContent = r.flagged ? '⚐ Marked for review' : '⚐ Mark for review';
    }
  }

  /* ── Keyboard handlers (accessibility — Grade 5 motor + SR support) ───
     Per-option Space/Enter selects (radio/checkbox semantics).
     Global ←/→ navigate between questions, A–D / 1–4 select by letter,
     F toggles flag-for-review. The runtime view is the only place these
     fire — pretest/review/submitted ignore the keys.
     Suppressed when the user is typing in a form field. */
  window.trOptionKey = function(ev, optId){
    if (!A || A.view !== 'runtime') return;
    if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      window.trSelect(optId);
    }
  };

  function isTextInput(t){
    if (!t) return false;
    const tag = (t.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
  }

  document.addEventListener('keydown', function(ev){
    if (!A || A.view !== 'runtime') return;
    if (isTextInput(ev.target)) return;
    // Don't hijack keys when a confirm dialog is open.
    const dlg = document.getElementById('tr-confirm');
    if (dlg && dlg.classList.contains('open')) return;

    const key = ev.key;
    // Navigation
    if (key === 'ArrowLeft') {
      ev.preventDefault();
      if (A.current > 0) window.trPrev();
      return;
    }
    if (key === 'ArrowRight') {
      ev.preventDefault();
      if (A.current < A.qCount - 1) window.trNext();
      else window.trReview();
      return;
    }
    // Flag toggle
    if (key === 'f' || key === 'F') {
      ev.preventDefault();
      window.trToggleFlag();
      return;
    }
    // Letter-based or number-based option pick
    const q = A.questions[A.current];
    if (!q || !q.options) return;
    let idx = -1;
    if (/^[A-Da-d]$/.test(key)) {
      idx = key.toUpperCase().charCodeAt(0) - 'A'.charCodeAt(0);
    } else if (/^[1-9]$/.test(key)) {
      idx = parseInt(key, 10) - 1;
    }
    if (idx >= 0 && idx < q.options.length) {
      ev.preventDefault();
      window.trSelect(q.options[idx].id);
    }
  });

  /* ── Runtime handlers (exposed via window.tr*) ───────────────────── */
  window.trSelect = function(optId){
    if (!A) return;
    const q = A.questions[A.current];
    const r = A.responses[A.current];
    if (q.cardinality === 'multiple') {
      const idx = r.selected.indexOf(optId);
      if (idx >= 0) r.selected.splice(idx, 1);
      else          r.selected.push(optId);
      r.selected.sort();
    } else {
      r.selected = optId;
    }
    markSaving();
    patchRuntime();
  };
  window.trToggleFlag = function(){
    if (!A) return;
    A.responses[A.current].flagged = !A.responses[A.current].flagged;
    markSaving();
    patchRuntime();
  };
  window.trGoTo = function(i){
    if (!A) return;
    A.current = i;
    markSaving();
    renderTestRuntime();
  };
  window.trPrev = function(){ if (A && A.current > 0) { A.current--; markSaving(); renderTestRuntime(); } };
  window.trNext = function(){ if (A && A.current < A.qCount - 1) { A.current++; markSaving(); renderTestRuntime(); } };
  window.trReview = function(){ if (!A) return; A.view = 'review'; renderTestRuntime(); };
  window.trPlayAudio = function(btn){
    btn.classList.toggle('playing');
    if (btn.classList.contains('playing')) {
      btn.querySelector('.q-audio-icon').textContent = '❚❚';
      btn.querySelector('.q-audio-label').textContent = 'Playing…';
      setTimeout(()=>{
        btn.classList.remove('playing');
        btn.querySelector('.q-audio-icon').textContent = '▶';
        btn.querySelector('.q-audio-label').textContent = 'Replay audio';
      }, 1800);
    }
  };

  /* ── Submission review ──────────────────────────────────────────── */
  function renderReview(root){
    const ans     = A.questions.filter((q,i) => isAnswered(q, A.responses[i])).length;
    const unans   = A.qCount - ans;
    const flagged = A.responses.filter(r => r.flagged).length;
    root.innerHTML = `
      ${headerHTML({showTimer:true, showSubmit:false, showExit:false})}
      <div class="tr-stage">
        <div class="tr-pretest">
          <h1>Ready to submit?</h1>
          <div class="tr-sub">Review your attempt before finalising. You can still go back to change any answer.</div>

          <div class="tr-review-counts">
            <div class="tr-review-count answered">
              <div class="tr-review-count-val">${ans}</div>
              <div class="tr-review-count-lbl">Answered</div>
            </div>
            <div class="tr-review-count unanswered">
              <div class="tr-review-count-val">${unans}</div>
              <div class="tr-review-count-lbl">Not answered</div>
            </div>
            <div class="tr-review-count flagged">
              <div class="tr-review-count-val">${flagged}</div>
              <div class="tr-review-count-lbl">Flagged</div>
            </div>
          </div>

          <h4 style="font-family:var(--head);font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text-2);margin:0 0 10px">All questions</h4>
          <div class="tr-review-grid">
            ${A.questions.map((q, i) => {
              const rr = A.responses[i];
              const cls = ['tr-dot'];
              if (isAnswered(q, rr)) cls.push('answered');
              if (rr.flagged)        cls.push('flagged');
              return `<div class="${cls.join(' ')}" onclick="window.trBackToQ(${i})" title="Jump to Q${i+1}">${i+1}</div>`;
            }).join('')}
          </div>

          ${unans > 0 ? `
            <div class="callout warning" style="margin:8px 0 20px">
              <span>⚠️</span>
              <span><strong>${unans} question${unans===1?'':'s'} not answered.</strong> You can still submit, but unanswered questions count as 0.</span>
            </div>` : ''}
          ${flagged > 0 ? `
            <div class="callout info" style="margin:8px 0 20px">
              <span>⚐</span>
              <span>${flagged} question${flagged===1?'':'s'} flagged for review. Click any number above to revisit.</span>
            </div>` : ''}

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:24px;gap:10px;flex-wrap:wrap">
            <button class="btn btn-ghost" onclick="window.trBackToTest()">← Back to test</button>
            <button class="btn btn-coral" style="font-size:14px;padding:11px 26px" onclick="window.trConfirmSubmit()">Confirm submit</button>
          </div>
        </div>
      </div>
    `;
    renderTimer();
    renderSaveBadge();
  }

  window.trBackToQ = function(i){ if (!A) return; A.view = 'runtime'; A.current = i; renderTestRuntime(); };
  window.trBackToTest = function(){ if (!A) return; A.view = 'runtime'; renderTestRuntime(); };
  window.trConfirmSubmit = function(){ finalizeAttempt(false); };

  function finalizeAttempt(auto){
    if (!A) return;
    stopTimer();
    let correct = 0;
    A.questions.forEach((q, i) => {
      if (isCorrect(q, A.responses[i])) correct++;
    });
    const answered = A.questions.filter((q,i) => isAnswered(q, A.responses[i])).length;
    A.result = {
      correct,
      wrong:answered - correct,
      skipped:A.qCount - answered,
      score:correct,
      total:A.qCount,
      pct:Math.round((correct / A.qCount) * 100),
      auto,
      timeTaken:A.durationSec - A.remainingSec,
    };
    A.view = 'submitted';
    renderTestRuntime();
  }

  /* ── Submitted receipt ──────────────────────────────────────────── */
  function renderSubmitted(root){
    const r = A.result;
    const mins = Math.floor(r.timeTaken / 60);
    const secs = r.timeTaken % 60;
    const cheer = bandedCheer(r.pct);
    root.innerHTML = `
      ${headerHTML({showTimer:false, showSubmit:false, showExit:false})}
      <div class="tr-stage">
        <div class="tr-submitted-card">
          <div class="tr-submitted-tick">${cheer.ic}</div>
          <h1 style="font-family:var(--head);font-size:22px;font-weight:800;margin:0 0 4px">${cheer.title}</h1>
          ${r.auto ? `
            <div style="background:var(--amber-l);border:1.5px solid #FCD34D;border-radius:var(--r-md);padding:8px 14px;font-size:12.5px;color:#92400E;margin:0 0 10px;display:inline-flex;align-items:center;gap:8px">
              <span>⏱</span><span><strong>Time ran out</strong> — we saved every answer you had locked in. Unanswered questions count as 0.</span>
            </div>
          ` : `
            <div style="font-size:13px;color:var(--text-2);margin-bottom:8px">Your answers are in. The full report will open in a moment.</div>
          `}

          <div class="tr-submitted-score">${r.score} / ${r.total}</div>
          <div class="tr-submitted-score-sub">${r.pct}% · ${labelGrade(r.pct)}</div>

          <div class="tr-submitted-breakdown">
            <div class="tr-submitted-stat">
              <div class="tr-submitted-stat-val" style="color:var(--green-d)">${r.correct}</div>
              <div class="tr-submitted-stat-lbl">Correct</div>
            </div>
            <div class="tr-submitted-stat">
              <div class="tr-submitted-stat-val" style="color:#DC2626">${r.wrong}</div>
              <div class="tr-submitted-stat-lbl">Wrong</div>
            </div>
            <div class="tr-submitted-stat">
              <div class="tr-submitted-stat-val" style="color:var(--text-2)">${r.skipped}</div>
              <div class="tr-submitted-stat-lbl">Skipped</div>
            </div>
          </div>

          <div style="font-size:12px;color:var(--text-2);margin-bottom:14px">
            Time taken: ${mins}m ${String(secs).padStart(2,'0')}s
          </div>

          <div style="font-size:13px;color:var(--text);background:var(--coral-l);border:1.5px solid var(--coral);border-radius:var(--r-md);padding:10px 14px;margin-bottom:16px">
            ${cheer.message}
          </div>

          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
            <button class="btn btn-ghost" onclick="window.exitTest()">Back to home</button>
            <button class="btn btn-coral" onclick="window.exitTest('student-reports')">See my reports →</button>
          </div>
        </div>
      </div>
    `;
    // Celebration moment: the score counts up from 0 and confetti falls,
    // scaled to the result band. Skipped on auto-submit (time-out is not a
    // moment to celebrate) and under prefers-reduced-motion.
    if (!r.auto && typeof confettiBurst === 'function') {
      if (r.pct >= 75) confettiBurst(110);
      else if (r.pct >= 50) confettiBurst(40);
    }
    const scoreEl = root.querySelector('.tr-submitted-score');
    if (scoreEl && !(typeof REDUCED_MOTION !== 'undefined' && REDUCED_MOTION)) {
      const t0 = performance.now(), dur = 800;
      const step = t => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        scoreEl.textContent = `${Math.round(r.score * e)} / ${r.total}`;
        if (k < 1 && A && A.view === 'submitted') requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    // ST1: nudge into reports automatically after a short pause so the
    // success moment lands but the student isn't stranded on the receipt.
    // Manual exit cancels the timer by stopping the runtime entirely.
    if (window._postSubmitTimer) clearTimeout(window._postSubmitTimer);
    window._postSubmitTimer = setTimeout(() => {
      // Only fire if the student is still on the submitted view — they
      // may have already clicked a CTA, in which case A is null.
      if (A && A.view === 'submitted') {
        window.exitTest('student-reports');
      }
    }, 4200);
  }

  function labelGrade(pct){
    if (pct >= 90) return 'Excellent';
    if (pct >= 75) return 'Great work';
    if (pct >= 60) return 'Good effort';
    if (pct >= 40) return 'Keep practising';
    return 'Review the topics and try again';
  }

  // Band-aware micro-copy. Grade 5 audience — keep it short, warm, specific.
  function bandedCheer(pct){
    if (pct >= 90) return {ic:'🎉', title:'Brilliant work!', message:'You nailed this one. Open your report to see the few you can still polish.'};
    if (pct >= 75) return {ic:'⭐', title:'Strong attempt!', message:'Great pace and accuracy. A few small things to tune up — they\'re waiting in your report.'};
    if (pct >= 60) return {ic:'👍', title:'Good effort.',   message:'Solid base. Your report will show two or three topics that need another pass — easy wins next time.'};
    if (pct >= 40) return {ic:'💪', title:'Keep going.',    message:'Every test makes you sharper. Open the report — there\'s a clear list of what to practice next.'};
    return                {ic:'🌱', title:'Tough one — that\'s okay.', message:'Now we know exactly what to work on. The report tells you topic by topic — start there.'};
  }

  /* ── Exit handling ───────────────────────────────────────────────── */
  window.exitTest = function(target){
    if (A && A.view === 'runtime') {
      openConfirm({
        title:'Leave the test?',
        body:'If you leave now, your progress will be lost and you may not be able to come back. Are you sure?',
        confirmLabel:'Leave test',
        onConfirm:() => doExit(target),
      });
      return;
    }
    doExit(target);
  };

  function doExit(target){
    stopTimer();
    A = null;
    document.body.classList.remove('taking-test');
    navTo(target || (isStudent() ? 'student-home' : 'home'));
  }

  /* ── Lightweight confirm dialog ──────────────────────────────────── */
  function confirmDialogHTML(){
    return `<div class="tr-confirm" id="tr-confirm">
      <div class="tr-confirm-card">
        <h3 id="tr-confirm-title">Are you sure?</h3>
        <p id="tr-confirm-body"></p>
        <div class="tr-confirm-actions">
          <button class="btn btn-ghost btn-sm" onclick="window.closeConfirm()">Cancel</button>
          <button class="btn btn-danger btn-sm" id="tr-confirm-ok">Confirm</button>
        </div>
      </div>
    </div>`;
  }
  function openConfirm({title, body, confirmLabel, onConfirm}){
    const dlg = document.getElementById('tr-confirm');
    if (!dlg) { onConfirm(); return; }
    document.getElementById('tr-confirm-title').textContent = title;
    document.getElementById('tr-confirm-body').textContent = body;
    const ok = document.getElementById('tr-confirm-ok');
    ok.textContent = confirmLabel;
    ok.onclick = () => { closeConfirm(); onConfirm(); };
    dlg.classList.add('open');
  }
  window.closeConfirm = function(){
    const dlg = document.getElementById('tr-confirm');
    if (dlg) dlg.classList.remove('open');
  };

  /* ── Header (shared across views) ────────────────────────────────── */
  function headerHTML({showTimer, showSubmit, showExit}){
    return `
      <div class="tr-header">
        <div class="tr-header-logo">M</div>
        <div class="tr-header-meta">
          <div class="tr-header-title">${escapeHtml(A.testName)}</div>
          <div class="tr-header-sub">${escapeHtml((user && user.school) || '')}${user && user.sections && user.sections[0] ? ' · ' + escapeHtml(user.sections[0]) : ''}</div>
        </div>
        ${showTimer ? `<div class="tr-timer" id="tr-timer"><span>⏱</span><span>${fmtTimer(A.remainingSec)}</span></div>` : ''}
        ${showTimer ? `<span class="tr-save" id="tr-save"><span class="tr-save-dot"></span><span>Auto-save on</span></span>` : ''}
        ${showSubmit ? `<button class="btn btn-coral btn-sm" onclick="window.trReview()">Submit →</button>` : ''}
        ${showExit   ? `<button class="btn btn-ghost btn-sm" onclick="window.exitTest()">✕ Exit</button>` : ''}
      </div>
    `;
  }

  /* ── Utility ─────────────────────────────────────────────────────── */
  function escapeHtml(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
})();
