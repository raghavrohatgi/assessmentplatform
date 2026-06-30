/* ══ TEST DETAIL — JOURNEY VIEW ══ */
let currentTestId = null;

function openTestDetail(id) {
  currentTestId = id;
  navTo('test-detail');
}

function renderTestDetail() {
  const t = S.tests.find(x => x.id === currentTestId) || S.tests[0];
  if (!t) return;

  const stages = [
    { id:'created',    label:'Created',          done:true,  ts:'May 6, 14:23 · by '+user.name },
    { id:'questions',  label:'Questions Added',   done:!!(t.qCount > 0 || getTestDraft(t.id).length > 0),  ts:`${getTestDraft(t.id).length || t.qCount || 0} questions · ${(t.topics||[]).join(', ')}` },
    { id:'scheduled',  label:'Scheduled',         done:['scheduled','live','evaluating','done'].includes(t.stage), ts:t.scheduledAt||'May 11, 09:00' },
    { id:'live',       label:'Live',              done:['live','evaluating','done'].includes(t.stage), now:t.stage==='live', ts:t.stage==='live'?'In progress now':t.stage==='done'||t.stage==='evaluating'?'Completed May 11':'—' },
    { id:'evaluating', label:'Evaluation',        done:['done'].includes(t.stage), now:t.stage==='evaluating', ts:t.stage==='evaluating'?`${t.pendingEval||0} responses pending`:t.stage==='done'?'Completed':'Waiting for test to close' },
    { id:'done',       label:'Report Ready',      done:t.stage==='done', now:false, ts:t.stage==='done'?`Class avg: ${t.classAvg}%`:'—' },
  ];

  const stageCurrent = stages.find(s=>s.now) || stages.find(s=>!s.done) || stages[stages.length-1];

  // Right panel content by stage
  let rightPanel = '';
  if (t.stage === 'live') {
    rightPanel = renderLiveMonitorPanel(t);
  } else if (t.stage === 'evaluating') {
    rightPanel = renderEvalPanel(t);
  } else if (t.stage === 'done') {
    rightPanel = renderDonePanel(t);
  } else if (t.stage === 'draft') {
    rightPanel = renderDraftPanel(t);
  } else if (t.stage === 'scheduled') {
    rightPanel = renderScheduledPanel(t);
  } else {
    rightPanel = renderReadyPanel(t);
  }

  // Prev/next within the same stage column — lets a teacher walk the
  // pipeline without bouncing back to My Tests between rows.
  const stageSiblings = S.tests.filter(x => x.stage === t.stage);
  const myIdx = stageSiblings.findIndex(x => x.id === t.id);
  const prevSib = myIdx > 0 ? stageSiblings[myIdx-1] : null;
  const nextSib = (myIdx >= 0 && myIdx < stageSiblings.length-1) ? stageSiblings[myIdx+1] : null;
  const stageLabel = ({draft:'Draft',ready:'Ready',scheduled:'Scheduled',live:'Live',evaluating:'Evaluating',done:'Done'})[t.stage] || t.stage;

  document.getElementById('test-detail-root').innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;font-size:11px;color:var(--text-2);font-weight:600">
      <a onclick="navTo('my-tests')" style="cursor:pointer;color:var(--coral);text-decoration:underline;text-underline-offset:3px;text-decoration-style:dotted">My Tests</a>
      <span style="color:var(--muted)">›</span>
      <a onclick="navTo('my-tests')" style="cursor:pointer;color:var(--coral);text-decoration:underline;text-underline-offset:3px;text-decoration-style:dotted">${stageLabel}</a>
      <span style="color:var(--muted)">›</span>
      <span style="color:var(--text)">${escapeHtml(t.name)}</span>
      ${stageSiblings.length>1 ? `<span style="color:var(--muted);margin-left:6px">· ${myIdx+1} of ${stageSiblings.length}</span>` : ''}
    </div>
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap">
      <button class="btn btn-ghost btn-sm" onclick="navTo('my-tests')">← My Tests</button>
      <button class="btn btn-ghost btn-sm" onclick="openTestDetail('${prevSib?prevSib.id:''}')" ${prevSib?'':'disabled style="opacity:.4;cursor:not-allowed"'} title="Previous ${stageLabel} test">◀ Prev</button>
      <button class="btn btn-ghost btn-sm" onclick="openTestDetail('${nextSib?nextSib.id:''}')" ${nextSib?'':'disabled style="opacity:.4;cursor:not-allowed"'} title="Next ${stageLabel} test">Next ▶</button>
      <div style="font-family:var(--head);font-size:20px;font-weight:800;flex:1">${t.name}</div>
      <span class="stage-badge ${t.stage}">${t.stage.toUpperCase()}</span>
    </div>

    <div class="detail-layout">
      <!-- Timeline -->
      <div class="timeline">
        <div class="timeline-hdr">
          <div class="timeline-hdr-name">Test Journey</div>
          <div style="font-size:11px;color:var(--muted)">${t.grade} · ${t.subject}</div>
        </div>
        <div class="timeline-stages">
          ${stages.map((s, i) => {
            const cls = s.now ? 'now' : s.done ? 'done' : 'pending';
            const isLast = i === stages.length - 1;
            return `
              <div class="tl-stage ${s.now?'current':''}" onclick="highlightStage('${s.id}')">
                <div class="tl-dot-wrap">
                  <div class="tl-dot ${cls}">${s.done && !s.now ? '✓' : s.now ? '●' : (i+1)}</div>
                  ${!isLast ? `<div class="tl-line ${s.done?'done':''}"></div>` : ''}
                </div>
                <div style="padding-top:1px">
                  <div class="tl-label ${cls}">${s.label}</div>
                  <div class="tl-sub">${s.ts}</div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>

      <!-- Right panel -->
      <div style="display:flex;flex-direction:column;gap:16px">
        ${rightPanel}
      </div>
    </div>
  `;
}

function renderLiveMonitorPanel(t) {
  const students = [
    {n:'Ananya S.',i:'AS',s:'submitted'},{n:'Rohan M.',i:'RM',s:'in-progress'},{n:'Priya P.',i:'PP',s:'submitted'},
    {n:'Arjun I.',i:'AI',s:'in-progress'},{n:'Fatima M.',i:'FM',s:'submitted'},{n:'Kavya N.',i:'KN',s:'not-started'},
    {n:'Dev S.',i:'DS',s:'not-started'},{n:'Riya G.',i:'RG',s:'in-progress'},{n:'Aarav K.',i:'AK',s:'submitted'},
    {n:'Meera T.',i:'MT',s:'submitted'},{n:'Sanjay P.',i:'SP',s:'extended'},{n:'Divya R.',i:'DR',s:'submitted'},
    {n:'Kiran J.',i:'KJ',s:'not-started'},{n:'Pooja M.',i:'PM',s:'in-progress'},{n:'Rahul S.',i:'RS',s:'submitted'},
    {n:'Sneha K.',i:'SK',s:'submitted'},{n:'Vikram A.',i:'VA',s:'submitted'},{n:'Nisha L.',i:'NL',s:'not-started'},
    {n:'Raj P.',i:'RP',s:'submitted'},{n:'Tara M.',i:'TM',s:'in-progress'},{n:'Om S.',i:'OS',s:'submitted'},
    {n:'Lila R.',i:'LR',s:'submitted'},{n:'Jay K.',i:'JK',s:'not-started'},{n:'Ria N.',i:'RN',s:'submitted'},
    {n:'Sam T.',i:'ST',s:'in-progress'},{n:'Asha D.',i:'AD',s:'submitted'},{n:'Kabir V.',i:'KV',s:'submitted'},{n:'Zara H.',i:'ZH',s:'not-started'},
  ];
  const submitted = students.filter(s=>s.s==='submitted').length;
  const inProg = students.filter(s=>s.s==='in-progress').length;
  const notStart = students.filter(s=>s.s==='not-started').length;
  const extended = students.filter(s=>s.s==='extended').length;
  const pct = Math.round(submitted/students.length*100);

  const colorMap = {submitted:'#065F46',  'in-progress':'#1D4ED8', 'not-started':'#6B7280', extended:'#92400E'};

  return `
    <div class="panel">
      <div class="panel-hdr">
        <div class="panel-title"><div class="live-dot"></div> Live Monitor — ${t.name}</div>
        <span style="font-family:var(--mono);font-size:16px;font-weight:700;color:var(--amber)" id="detail-timer">28:00</span>
      </div>
      <div style="padding:16px 18px">
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px">
          ${[['✅','Submitted',submitted,'green'],['✏️','In Progress',inProg,'blue'],['⏳','Not Started',notStart,'muted'],['⏰','Extended',extended,'amber']].map(([ic,lbl,n,c])=>`
            <div style="text-align:center;padding:10px;background:var(--bg);border-radius:var(--r-md)">
              <div style="font-size:16px">${ic}</div>
              <div style="font-family:var(--head);font-size:20px;font-weight:800;color:var(--${c})">${n}</div>
              <div style="font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase">${lbl}</div>
            </div>`).join('')}
        </div>
        <div class="progress-bar-wrap" style="margin-bottom:16px">
          <div class="progress-track" style="flex:1"><div class="progress-fill" style="width:${pct}%;background:var(--green)"></div></div>
          <span style="font-size:13px;font-weight:700;color:var(--green)">${pct}% submitted</span>
        </div>
        <div class="monitor-grid" style="margin-bottom:16px">
          ${students.map(s=>`
            <div class="monitor-tile ${s.s}" title="${s.n} — ${s.s}" onclick="toast('${s.n}: ${s.s}','info')">
              <div class="tile-initials" style="color:${colorMap[s.s]}">${s.i}</div>
              <div class="tile-status" style="color:${colorMap[s.s]}">${s.s==='submitted'?'Done':s.s==='in-progress'?'Live':s.s==='extended'?'Ext.':'—'}</div>
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" onclick="toast('Message sent to all 6 in-progress students: 5 minutes remaining','success')">📢 Send Reminder</button>
          <button class="btn btn-ghost btn-sm" onclick="toast('30-min extension granted for selected students','success')">⏰ Extend Time (+30 min)</button>
          <button class="btn btn-danger btn-sm" style="margin-left:auto" onclick="if(confirm('Close test now? Students mid-test may not submit.'))toast('Test closed. Moving to Evaluation.','success')">⬛ Close Test</button>
        </div>
      </div>
    </div>`;
}

function renderEvalPanel(t) {
  return `
    <div class="panel">
      <div class="panel-hdr">
        <div class="panel-title">🎯 Evaluation Queue</div>
        <span style="background:var(--coral-l);color:var(--coral-d);font-size:11px;font-weight:700;padding:3px 9px;border-radius:var(--r-pill)">${t.pendingEval||12} pending · ${t.aiDone||8} AI reviewed</span>
      </div>
      <div style="padding:14px 18px">
        <div class="callout info" style="margin-bottom:14px"><span>🤖</span><span>AI has pre-scored ${t.aiDone||8} responses with high confidence. Approve them in bulk, or review one by one below.</span></div>
        <div class="bulk-bar" style="margin-bottom:0">
          <div style="flex:1"><div style="font-size:13px;font-weight:700">8 high-confidence AI scores ready</div><div style="font-size:11px;color:var(--text-2)">All above 85% confidence — review and bulk approve</div></div>
          <button class="btn btn-green btn-sm" onclick="bulkApprove();navTo('eval-queue')">✓ Approve All High-Confidence</button>
        </div>
        <div style="margin-top:14px;display:flex;gap:8px">
          <button class="btn btn-coral btn-sm" onclick="navTo('eval-queue')">Review All Responses →</button>
          <button class="btn btn-ghost btn-sm" onclick="navTo('results')">View Results So Far</button>
        </div>
      </div>
    </div>`;
}

function renderDonePanel(t) {
  return `
    <div class="panel">
      <div class="panel-hdr">
        <div class="panel-title">📊 Test Complete</div>
        <button class="btn btn-coral btn-sm" onclick="navTo('results')">View Full Report →</button>
      </div>
      <div style="padding:14px 18px">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">
          ${[['Class Avg',t.classAvg+'%','green'],['Submitted',`${t.submitted}/${t.total}`,'blue'],['Pass Rate','88%','coral']].map(([l,v,c])=>`
            <div style="text-align:center;padding:12px;background:var(--bg);border-radius:var(--r-md)">
              <div style="font-family:var(--head);font-size:22px;font-weight:800;color:var(--${c})">${v}</div>
              <div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase;margin-top:2px">${l}</div>
            </div>`).join('')}
        </div>
        <div class="callout success" style="margin-bottom:14px"><span>✅</span><span>Results released to students. Parents notified.</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-coral btn-sm" onclick="navTo('results')">📊 Full Class Report</button>
          <button class="btn btn-ghost btn-sm" onclick="navTo('students')">👩‍🎓 Student View</button>
          <button class="btn btn-ghost btn-sm" onclick="toast('PDF report downloaded','success')">⬇ Export PDF</button>
        </div>
      </div>
    </div>`;
}

/* ══ INLINE QUESTION BUILDER (shared by Draft + Ready panels) ══ */

let _qbFilter = {search:'', type:'', diff:''};

function getTestDraft(testId) {
  if (!S.testDrafts) S.testDrafts = {};
  if (!S.testDrafts[testId]) S.testDrafts[testId] = [];
  return S.testDrafts[testId];
}

function addQToTest(testId, q) {
  const draft = getTestDraft(testId);
  if (!draft.find(x => x.id === q.id)) {
    draft.push({...q});
    saveState(S);
    refreshQBuilder(testId);
    toast('Question added to test', 'success');
  }
}

function removeQFromTest(testId, idx) {
  getTestDraft(testId).splice(idx, 1);
  saveState(S);
  refreshQBuilder(testId);
}

function moveQInTest(testId, from, to) {
  const draft = getTestDraft(testId);
  if (to < 0 || to >= draft.length) return;
  const [item] = draft.splice(from, 1);
  draft.splice(to, 0, item);
  saveState(S);
  refreshQBuilder(testId);
}

function refreshQBuilder(testId) {
  const t = S.tests.find(x => x.id === testId);
  if (!t) return;
  const compEl = document.getElementById('qb-comp-'+testId);
  const progressEl = document.getElementById('qb-progress-'+testId);
  const bankEl = document.getElementById('qb-bank-list-'+testId);
  if (compEl) compEl.innerHTML = renderQBComposition(testId, t);
  if (progressEl) progressEl.outerHTML = renderQBProgress(testId, t);
  if (bankEl) bankEl.innerHTML = renderQBBankCards(testId);
  enableQBDrag(testId);
}

function filterQBBank(testId) {
  const s = document.getElementById('qb-search-'+testId)?.value.toLowerCase()||'';
  const tp = document.getElementById('qb-type-'+testId)?.value||'';
  const df = document.getElementById('qb-diff-'+testId)?.value||'';
  _qbFilter = {search:s, type:tp, diff:df};
  const bankEl = document.getElementById('qb-bank-list-'+testId);
  if (bankEl) bankEl.innerHTML = renderQBBankCards(testId);
}

function renderQBBankCards(testId) {
  const draft = getTestDraft(testId);
  const addedIds = new Set(draft.map(q=>q.id));
  const f = _qbFilter;

  // Extend S.questions with extra seeded questions for a richer bank
  const extraQs = [
    {id:'xq1',type:'MCQ',stem:'What is 7 × 8?',diff:'Easy',topic:'Multiplication',subject:'Mathematics',grade:'Grade 5',scope:'school'},
    {id:'xq2',type:'Fill in Blank',stem:'The perimeter of a rectangle = 2 × ([blank] + width)',diff:'Medium',topic:'Area & Perimeter',subject:'Mathematics',grade:'Grade 5',scope:'school'},
    {id:'xq3',type:'MCQ',stem:'Which of these shapes has all sides equal?',diff:'Easy',topic:'Shapes',subject:'Mathematics',grade:'Grade 5',scope:'school'},
    {id:'xq4',type:'Short Answer',stem:'Name two properties of a square.',diff:'Medium',topic:'Shapes',subject:'Mathematics',grade:'Grade 5',scope:'private'},
    {id:'xq5',type:'True/False',stem:'A triangle always has 3 angles that sum to 180°.',diff:'Easy',topic:'Triangles',subject:'Mathematics',grade:'Grade 5',scope:'school'},
    {id:'xq6',type:'MCQ',stem:'What is the area of a square with side 6cm?',diff:'Medium',topic:'Area & Perimeter',subject:'Mathematics',grade:'Grade 5',scope:'private'},
    {id:'xq7',type:'Fill in Blank',stem:'In a fraction, the top number is called the [blank] and the bottom is the [blank].',diff:'Easy',topic:'Fractions',subject:'Mathematics',grade:'Grade 5',scope:'school'},
    {id:'xq8',type:'MTF',stem:'Match each shape with its number of sides.',diff:'Medium',topic:'Shapes',subject:'Mathematics',grade:'Grade 5',scope:'private'},
    {id:'xq9',type:'MCQ',stem:'Which fraction is greater: 2/3 or 3/4?',diff:'Medium',topic:'Fractions',subject:'Mathematics',grade:'Grade 5',scope:'school'},
    {id:'xq10',type:'Short Answer',stem:'Explain what the denominator of a fraction represents.',diff:'Hard',topic:'Fractions',subject:'Mathematics',grade:'Grade 5',scope:'private'},
  ];
  const HIDDEN_TYPES = new Set(['Fill in Blank','Fill in the Blank','Match the Following','MTF','Short Answer']);
  const allQs = [...S.questions, ...extraQs.filter(q=>!S.questions.find(sq=>sq.id===q.id))]
    .filter(q => !HIDDEN_TYPES.has(q.type));

  const filtered = allQs.filter(q => {
    const txt = (q.stem||'').toLowerCase();
    return (!f.search || txt.includes(f.search) || (q.topic||'').toLowerCase().includes(f.search))
      && (!f.type || (q.type||'').toLowerCase().includes(f.type.toLowerCase()))
      && (!f.diff || q.diff===f.diff);
  });

  if (!filtered.length) return `<div style="padding:20px;text-align:center;font-size:12px;color:var(--muted)">No questions match your filters.<br><button class="btn btn-ghost btn-xs" style="margin-top:8px" onclick="document.getElementById('qb-search-${testId}').value='';document.getElementById('qb-type-${testId}').value='';document.getElementById('qb-diff-${testId}').value='';filterQBBank('${testId}')">Clear filters</button></div>`;

  return filtered.map(q => {
    const isAdded = addedIds.has(q.id);
    return `
      <div class="qb-bank-card ${isAdded?'added':''}">
        <div style="flex:1">
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px">
            <span style="font-size:10px;font-weight:700;padding:1px 7px;border-radius:var(--r-pill);background:var(--coral-l);color:var(--coral-d)">${q.type||'MCQ'}</span>
            <span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:var(--r-pill);background:var(--bg);border:1px solid var(--border);color:var(--text-2)">${q.diff||'Medium'}</span>
            ${q.topic?`<span style="font-size:10px;color:var(--muted)">${q.topic}</span>`:''}
          </div>
          <div class="qb-stem ${isAdded?'added':''}">${(q.stem||'').length>80?(q.stem||'').slice(0,80)+'…':(q.stem||'')}</div>
        </div>
        <button class="qb-add-btn ${isAdded?'done':'available'}" ${isAdded?'disabled':''} onclick="addQToTest('${testId}',${JSON.stringify(q).replace(/"/g,'&quot;')})" title="${isAdded?'Already added':'Add to test'}">${isAdded?'✓':'+'}</button>
      </div>`;
  }).join('');
}

function renderQBComposition(testId, t) {
  const HIDDEN_TYPES = new Set(['Fill in Blank','Fill in the Blank','Match the Following','MTF','Short Answer']);
  const draft = getTestDraft(testId).filter(q => !HIDDEN_TYPES.has(q.type));
  if (!draft.length) return `
    <div class="qb-empty">
      <div style="font-size:32px;margin-bottom:10px">📋</div>
      <div style="font-family:var(--head);font-size:14px;font-weight:700;margin-bottom:6px">No questions added yet</div>
      <div style="font-size:13px;color:var(--text-2)">Click <strong>+</strong> on any question from the bank on the left</div>
    </div>`;

  return draft.map((q,i) => `
    <div class="qb-comp-item" id="qbci-${testId}-${i}" draggable="true"
      ondragstart="event.dataTransfer.setData('text/plain','${i}');this.classList.add('dragging')"
      ondragend="this.classList.remove('dragging')"
      ondragover="event.preventDefault();this.classList.add('drag-over')"
      ondragleave="this.classList.remove('drag-over')"
      ondrop="event.preventDefault();this.classList.remove('drag-over');const from=+event.dataTransfer.getData('text/plain');moveQInTest('${testId}',from,${i})">
      <span class="qb-drag">⠿</span>
      <span class="qb-q-num">${i+1}</span>
      <div style="flex:1">
        <div style="display:flex;gap:5px;margin-bottom:3px">
          <span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:var(--r-pill);background:var(--coral-l);color:var(--coral-d)">${q.type||'MCQ'}</span>
          <span style="font-size:10px;padding:1px 6px;border-radius:var(--r-pill);background:var(--bg);border:1px solid var(--border);color:var(--text-2)">${q.diff||'Medium'}</span>
        </div>
        <div class="qb-comp-stem">${(q.stem||'').length>90?(q.stem||'').slice(0,90)+'…':(q.stem||'')}</div>
      </div>
      <button class="qb-remove" onclick="removeQFromTest('${testId}',${i})">✕</button>
    </div>`).join('');
}

function renderQBProgress(testId, t) {
  const draft = getTestDraft(testId);
  const added = draft.length;
  const target = t.totalNeeded || t.qCount || 15;
  const pct = Math.min(100, Math.round(added/target*100));
  const done = added >= target;
  return `
    <div class="qb-progress-wrap" id="qb-progress-${testId}">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <div style="font-family:var(--head);font-size:14px;font-weight:700">Questions in test</div>
        <span style="font-size:13px;font-weight:700;color:${done?'var(--green)':added>0?'var(--amber)':'var(--muted)'}">${added} / ${target} ${done?'✓':added===0?'— none yet':''}</span>
      </div>
      <div class="progress-bar-wrap">
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${done?'var(--green)':pct>60?'var(--amber)':'var(--coral)'}"></div></div>
        <span style="font-size:12px;font-weight:700;color:${done?'var(--green)':'var(--muted)'}">${pct}%</span>
      </div>
      ${done?`<div class="callout success" style="margin-top:10px;padding:8px 12px;font-size:12px"><span>✅</span><span>All ${target} questions added. Ready to finalise.</span></div>`:`<div style="font-size:11px;color:var(--muted);margin-top:6px">${target-added} more question${target-added===1?'':' s'} needed</div>`}
    </div>`;
}

function enableQBDrag(testId) {
  // Drag handles already wired inline via ondragstart/ondrop attributes
}

function finaliseTest(testId) {
  const t = S.tests.find(x=>x.id===testId);
  if (!t) return;
  const draft = getTestDraft(testId);
  if (!draft.length) { toast('Add at least one question before finalising','error'); return; }
  t.qCount = draft.length;
  t.stage = 'ready';
  t.missingQ = 0;
  saveState(S);
  toast(`Test finalised with ${draft.length} questions — ready to schedule!`, 'success');
  openTestDetail(testId);
}

function scheduleTest(testId) {
  const dateEl = document.getElementById('qb-sched-date');
  const timeEl = document.getElementById('qb-sched-time');
  const t = S.tests.find(x=>x.id===testId);
  if (!t) return;
  const date = dateEl?.value || '2026-05-14';
  const time = timeEl?.value || '09:00';
  t.scheduledAt = `${date}, ${time}`;
  t.stage = 'scheduled';
  saveState(S);
  toast(`Test scheduled for ${date} at ${time}. ${t.grade} will be notified 24 hours before.`, 'success');
  navTo('my-tests');
}

function renderInlineQBuilder(t, showSchedule) {
  return `
    ${renderQBProgress(t.id, t)}

    <div class="qb-layout">
      <!-- Left: bank -->
      <div class="qb-bank">
        <div class="qb-bank-hdr">
          <div style="font-family:var(--head);font-size:13px;font-weight:700;margin-bottom:8px">Question Bank</div>
          <div class="qb-bank-filters">
            <div class="qb-bank-search">
              <span style="color:var(--muted);font-size:13px">🔍</span>
              <input type="text" id="qb-search-${t.id}" placeholder="Search questions…" oninput="filterQBBank('${t.id}')">
            </div>
            <div style="display:flex;gap:6px">
              <select class="filter-select" id="qb-type-${t.id}" style="flex:1;font-size:11px;padding:5px 10px" onchange="filterQBBank('${t.id}')">
                <option value="">All Types</option>
                <option>MCQ</option><option>True/False</option>
              </select>
              <select class="filter-select" id="qb-diff-${t.id}" style="flex:1;font-size:11px;padding:5px 10px" onchange="filterQBBank('${t.id}')">
                <option value="">All Difficulty</option>
                <option>Easy</option><option>Medium</option><option>Hard</option>
              </select>
            </div>
          </div>
        </div>
        <div class="qb-bank-list" id="qb-bank-list-${t.id}">
          ${renderQBBankCards(t.id)}
        </div>
        <div style="padding:8px 12px;border-top:1px solid var(--border);background:var(--bg)">
          <button class="btn btn-ghost btn-xs" style="width:100%" onclick="navTo('create-question')">✏️ Write a new question</button>
        </div>
      </div>

      <!-- Right: composition + actions -->
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="font-family:var(--head);font-size:13px;font-weight:700;color:var(--text-2);display:flex;align-items:center;gap:6px">
          <span>Test Composition</span>
          <span style="font-size:11px;color:var(--muted);font-weight:400">drag ⠿ to reorder</span>
        </div>
        <div class="qb-composition" id="qb-comp-${t.id}">
          ${renderQBComposition(t.id, t)}
        </div>

        ${showSchedule ? `
        <div class="panel" style="margin-top:6px">
          <div class="panel-hdr"><div class="panel-title">📅 Schedule</div></div>
          <div style="padding:14px 16px">
            <div class="form-row-2" style="margin-bottom:12px">
              <div class="form-group"><label class="form-label">Date</label><input class="form-input" type="date" id="qb-sched-date" value="${t.scheduledAt?.split(',')[0]?.trim()||'2026-05-14'}"></div>
              <div class="form-group"><label class="form-label">Start Time</label><input class="form-input" type="time" id="qb-sched-time" value="${t.scheduledAt?.split(',')[1]?.trim()||'09:00'}"></div>
            </div>
            <div class="form-row-2">
              <div class="form-group"><label class="form-label">Duration</label><input class="form-input" type="number" value="${t.duration||40}"> min</div>
              <div class="form-group"><label class="form-label">Students</label><input class="form-input" value="${t.grade}" readonly style="background:var(--bg)"></div>
            </div>
          </div>
        </div>` : ''}

        <div style="display:flex;gap:10px;margin-top:4px">
          ${showSchedule
            ? `<button class="btn btn-coral" style="flex:1" onclick="scheduleTest('${t.id}')">🚀 Schedule Test →</button>`
            : `<button class="btn btn-coral" style="flex:1" onclick="finaliseTest('${t.id}')">✅ Finalise Test →</button>`}
          <button class="btn btn-ghost btn-sm" onclick="saveState(S);toast('Draft saved','success')">💾 Save Draft</button>
        </div>
      </div>
    </div>`;
}

function renderDraftPanel(t) {
  const draft = getTestDraft(t.id);
  return `
    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
        <div>
          <div style="font-family:var(--head);font-size:15px;font-weight:700">📝 Build Your Test</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">${t.name} · ${t.grade} · ${t.subject}</div>
        </div>
        ${draft.length>0?`<span style="font-size:12px;font-weight:700;padding:4px 12px;border-radius:var(--r-pill);background:var(--amber-l);color:#92400E">${draft.length} question${draft.length===1?'':'s'} added</span>`:''}
      </div>
      ${renderInlineQBuilder(t, false)}
    </div>`;
}

function renderReadyPanel(t) {
  return `
    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
        <div>
          <div style="font-family:var(--head);font-size:15px;font-weight:700">✅ Test Ready — Schedule It</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">${t.name} · ${getTestDraft(t.id).length} questions assembled</div>
        </div>
        <span style="font-size:12px;font-weight:700;padding:4px 12px;border-radius:var(--r-pill);background:var(--green-l);color:#065F46">Ready to schedule ✓</span>
      </div>
      ${renderInlineQBuilder(t, true)}
    </div>`;
}

function renderScheduledPanel(t) {
  return `
    <div class="panel">
      <div class="panel-hdr"><div class="panel-title">📅 Scheduled</div><button class="btn btn-ghost btn-sm" onclick="editSchedule('${t.id}')">✏️ Edit Schedule</button></div>
      <div style="padding:16px 18px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
          ${[['Date',t.scheduledAt?.split(',')[0]||'May 12'],['Time',t.scheduledAt?.split(',')[1]||' 09:00'],['Duration',t.duration+' min'],['Students',t.grade]].map(([k,v])=>`
            <div style="background:var(--bg);border-radius:var(--r-md);padding:12px"><div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase;margin-bottom:4px">${k}</div><div style="font-size:14px;font-weight:700">${v}</div></div>`).join('')}
        </div>
        <div class="callout info"><span>📱</span><span>Students will be notified 24 hours before the test opens.</span></div>
        <div style="margin-top:12px;display:flex;gap:8px">
          <button class="btn btn-ghost btn-sm" onclick="openTestDetail('${t.id}');setTimeout(()=>{const t=S.tests.find(x=>x.id==='${t.id}');if(t){t.stage='ready';saveState(S);openTestDetail('${t.id}')}},50)">← Edit Questions</button>
        </div>
      </div>
    </div>`;
}

function editSchedule(testId) {
  const t = S.tests.find(x => x.id === testId);
  if (!t) return;
  t.stage = 'ready';
  saveState(S);
  openTestDetail(testId);
}

function highlightStage(id) { /* future: scroll right panel to that stage */ }

// Start detail timer for live tests
function startDetailTimer() {
  let secs = 1680;
  if (window._dtimer) clearInterval(window._dtimer);
  window._dtimer = setInterval(() => {
    secs = Math.max(0, secs - 1);
    const el = document.getElementById('detail-timer');
    if (!el) { clearInterval(window._dtimer); return; }
    const m = Math.floor(secs/60), s = secs%60;
    el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    el.style.color = secs < 300 ? 'var(--red)' : 'var(--amber)';
  }, 1000);
}

/* ══ EVALUATION QUEUE ══ */
const EVAL_DATA = [
  {id:'e1',student:'Ananya Sharma',initials:'AS',color:'#F47C57',q:'Explain the process of photosynthesis in 2–3 sentences.',response:'Photosynthesis is when plants make food using sunlight. They take in carbon dioxide from air and water from the soil. Sunlight gives the energy to turn these into glucose, and oxygen is released as a byproduct.',aiScore:4,maxScore:5,aiConf:'high',rubric:['Mentions sunlight ✓','Mentions CO₂ and water ✓','Mentions glucose production ✓','Mentions oxygen release ✓','Clear and accurate language — minor grammar issue'],status:'pending'},
  {id:'e2',student:'Rohan Mehta',initials:'RM',color:'#4A8FE7',q:'Explain the process of photosynthesis in 2–3 sentences.',response:'Plants use sun to make food. They need water and air. Oxygen comes out.',aiScore:2,maxScore:5,aiConf:'medium',rubric:['Mentions sunlight ✓','Mentions water ✓','Missing CO₂ / carbon dioxide ✗','Missing glucose ✗','Very brief, lacks scientific language'],status:'pending'},
  {id:'e3',student:'Priya Patel',initials:'PP',color:'#7C3AED',q:'Explain the process of photosynthesis in 2–3 sentences.',response:'Photosynthesis happens in the chloroplasts of leaves. The chlorophyll absorbs sunlight energy, which is used to convert carbon dioxide and water into glucose (C₆H₁₂O₆) and oxygen. This process is essential for all life on Earth as it produces oxygen and forms the base of the food chain.',aiScore:5,maxScore:5,aiConf:'high',rubric:['Mentions sunlight ✓','Mentions CO₂ and water ✓','Mentions glucose production ✓','Mentions oxygen release ✓','Excellent detail — mentions chloroplasts and chlorophyll'],status:'pending'},
  {id:'e4',student:'Arjun Iyer',initials:'AI',color:'#10B981',q:'Explain the process of photosynthesis in 2–3 sentences.',response:'Photosynthesis is a process done by plants using sunlight. Water from roots and CO2 from air combine to form sugar. Oxygen is produced as waste.',aiScore:4,maxScore:5,aiConf:'high',rubric:['Mentions sunlight ✓','Mentions CO₂ and water ✓','Mentions sugar/glucose ✓','Mentions oxygen ✓','Good but could mention chlorophyll'],status:'pending'},
  {id:'e5',student:'Kavya Nair',initials:'KN',color:'#EF4444',q:'Explain the process of photosynthesis in 2–3 sentences.',response:'Plants eat sunlight for food. They breathe in air and drink water. This makes them grow.',aiScore:1,maxScore:5,aiConf:'medium',rubric:['Vaguely references sunlight ✓','References air and water ✓','No mention of CO₂, glucose, or oxygen ✗','Scientific language missing ✗','Very limited understanding shown'],status:'pending'},
];

let evalFilter = 'all';
let evalScores = {};

function renderEvalQueue() {
  const highConf = EVAL_DATA.filter(e=>e.aiConf==='high' && e.status==='pending');
  const root = document.getElementById('eval-root');
  if (!root) return;

  root.innerHTML = `
    <div class="bulk-bar">
      <div style="flex:1">
        <div style="font-size:14px;font-weight:700">${highConf.length} high-confidence AI scores ready to approve</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:2px">AI confidence above 85% for these students — you can bulk approve or review individually</div>
      </div>
      <button class="btn btn-green" onclick="bulkApprove()">✓ Approve All High-Confidence (${highConf.length})</button>
    </div>

    <div class="eval-filter-bar">
      ${[['all','All Responses'],['high','AI: High Confidence'],['medium','Needs Review'],['approved','Approved']].map(([v,l])=>`
        <button class="eval-filter-btn ${evalFilter===v?'active':''}" onclick="setEvalFilter('${v}')">${l}</button>`).join('')}
    </div>

    <div id="eval-cards-wrap">
      ${EVAL_DATA.map(e => renderEvalCard(e)).join('')}
    </div>
  `;
}

function renderEvalCard(e) {
  const visible = evalFilter==='all' || (evalFilter==='high'&&e.aiConf==='high') || (evalFilter==='medium'&&e.aiConf==='medium') || (evalFilter==='approved'&&e.status==='approved');
  const score = evalScores[e.id] !== undefined ? evalScores[e.id] : e.aiScore;
  return `
    <div class="eval-card ${e.status==='approved'?'eval-approved':''}" id="eval-card-${e.id}" style="display:${visible?'block':'none'}">
      <div class="eval-card-hdr">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:34px;height:34px;border-radius:50%;background:${e.color};display:flex;align-items:center;justify-content:center;font-family:var(--head);font-weight:700;font-size:12px;color:#fff;flex-shrink:0">${e.initials}</div>
          <div class="eval-student">${e.student}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="ai-badge ${e.aiConf}">🤖 AI: ${e.aiConf==='high'?'High Confidence':e.aiConf==='medium'?'Needs Review':'Low Confidence'}</span>
          ${e.status==='approved'?'<span style="color:var(--green);font-size:12px;font-weight:700">✓ Approved</span>':''}
        </div>
      </div>
      <div class="eval-card-body">
        <div class="eval-q-stem">${e.q}</div>
        <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;margin-bottom:6px">Student's Response</div>
        <div class="eval-response">${e.response}</div>
        <div class="eval-ai-row">
          <div style="font-size:18px;flex-shrink:0">🤖</div>
          <div style="flex:1">
            <div style="font-size:12px;font-weight:700;color:#1D4ED8;margin-bottom:6px">AI Evaluation — ${e.aiConf==='high'?'High':'Medium'} Confidence</div>
            <div style="display:flex;flex-direction:column;gap:3px">
              ${e.rubric.map(r=>`<div style="font-size:12px;color:var(--text-2)">${r.includes('✓')?'<span style="color:var(--green)">✓</span>':'<span style="color:var(--red)">✗</span>'} ${r.replace('✓','').replace('✗','')}</div>`).join('')}
            </div>
          </div>
          <div style="text-align:center;flex-shrink:0">
            <div style="font-size:10px;font-weight:700;color:#1D4ED8;margin-bottom:4px">AI Score</div>
            <div style="font-family:var(--head);font-size:24px;font-weight:800;color:var(--blue)">${e.aiScore}<span style="font-size:14px;color:var(--muted)">/${e.maxScore}</span></div>
          </div>
        </div>
        ${e.status!=='approved'?`
        <div class="eval-actions">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:13px;font-weight:700">Your score:</span>
            <input type="number" class="score-input" id="score-${e.id}" value="${score}" min="0" max="${e.maxScore}" onchange="evalScores['${e.id}']=+this.value">
            <span style="font-size:13px;color:var(--muted)">/ ${e.maxScore}</span>
          </div>
          <button class="btn btn-coral btn-sm" onclick="approveEval('${e.id}')">✓ Approve</button>
          <button class="btn btn-ghost btn-sm" onclick="toast('Score saved as draft for ${e.student}','info')">Save Draft</button>
          <button class="btn btn-ghost btn-sm" style="margin-left:auto" onclick="toast('Flag added — you can revisit this later','warning')">⚑ Flag for Later</button>
        </div>`:''}
      </div>
    </div>`;
}

function setEvalFilter(f) {
  evalFilter = f;
  renderEvalQueue();
}

function approveEval(id) {
  const e = EVAL_DATA.find(x=>x.id===id); if(!e) return;
  e.status = 'approved';
  const score = evalScores[id] !== undefined ? evalScores[id] : e.aiScore;
  toast(`✅ ${e.student} — ${score}/${e.maxScore} approved and released`,'success');
  const card = document.getElementById('eval-card-'+id);
  if (card) card.outerHTML = renderEvalCard(e);
  updateEvalBadge();
}

function bulkApprove() {
  EVAL_DATA.filter(e=>e.aiConf==='high'&&e.status==='pending').forEach(e=>{ e.status='approved'; });
  toast('✅ 3 high-confidence scores approved and released to students','success');
  renderEvalQueue();
  updateEvalBadge();
}

function updateEvalBadge() {
  const pending = EVAL_DATA.filter(e=>e.status==='pending').length;
  const badge = document.getElementById('eval-pending-badge');
  if (badge) badge.textContent = pending+' pending';
}

