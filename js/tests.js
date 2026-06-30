/* ══ MY TESTS — PIPELINE KANBAN ══ */
let testsListView = false;
let testsInboxFilter = ''; // '' | 'draft' | 'ready' | 'scheduled' | 'live' | 'evaluating'
let testsScope = 'active'; // 'active' | 'archive'
let testsGroupBy = 'auto'; // 'auto' | 'grade' | 'subject' | 'none' — Kanban column grouping
const GROUP_THRESHOLD = 8; // auto-group kicks in when a column has more than this many cards
let testsCollapsedGroups = {}; // { 'draft::Grade 5A': true, ... } — per-column collapse state

function toggleListView() {
  testsListView = !testsListView;
  document.getElementById('tests-board').style.display = testsListView ? 'none' : '';
  document.getElementById('tests-list').style.display = testsListView ? 'flex' : 'none';
  document.getElementById('tests-groupby').style.display = testsListView ? 'none' : '';
  document.getElementById('list-toggle-btn').textContent = testsListView ? '⊞ Kanban View' : '☰ List View';
}

function setTestsScope(scope) {
  if (testsScope === scope) return;
  testsScope = scope;
  testsInboxFilter = '';
  // Reset list-view toggle when entering archive (archive has its own layout)
  if (testsScope === 'archive' && testsListView) toggleListView();
  renderMyTests();
}

function setTestsGroupBy(g) {
  testsGroupBy = g;
  renderMyTests();
}

function toggleColumnGroup(stage, groupKey) {
  const k = stage + '::' + groupKey;
  testsCollapsedGroups[k] = !testsCollapsedGroups[k];
  renderMyTests();
}

function setInboxFilter(key) {
  testsInboxFilter = (testsInboxFilter === key) ? '' : key;
  renderMyTests();
  filterTests();
}

function clearInboxFilter() {
  testsInboxFilter = '';
  renderMyTests();
  filterTests();
}

function groupTestsBy(tests, groupBy) {
  // Returns ordered array of [key, items[]] preserving insertion order.
  const map = new Map();
  for (const t of tests) {
    let k;
    if (groupBy === 'grade') k = t.grade || '—';
    else if (groupBy === 'subject') k = t.subject || '—';
    else if (groupBy === 'week') k = weekBucketLabel(t);
    else k = 'All';
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(t);
  }
  return Array.from(map.entries());
}

function weekBucketLabel(t) {
  // Best-effort week bucket. Uses scheduledAt for scheduled, endedAt for done, else 'This week'.
  if (t.scheduledAt) {
    const m = String(t.scheduledAt).match(/^([A-Za-z]+)\s+(\d{1,2})/);
    if (m) return 'Wk of ' + m[1] + ' ' + m[2];
  }
  if (t.endedAt) {
    const d = new Date(t.endedAt);
    return 'Wk of ' + d.toLocaleString('en-US', { month: 'short' }) + ' ' + d.getDate();
  }
  return 'No date';
}

function monthBucketLabel(endedAt) {
  if (!endedAt) return 'Earlier';
  const d = new Date(endedAt);
  return d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

// Single source of truth for stage CTA — used by Kanban card + List row + (could be) Archive.
function stageActionFor(t) {
  switch (t.stage) {
    case 'draft':      return { label:'Continue Building →', tone:'btn-coral', handler:`openTestDetail('${t.id}')` };
    case 'ready':      return { label:'Schedule Now →',      tone:'btn-coral', handler:`openTestDetail('${t.id}')` };
    case 'scheduled':  return { label:'Edit Schedule',       tone:'btn-ghost', handler:`openTestDetail('${t.id}')` };
    case 'live':       return { label:'📡 Monitor →',        tone:'btn-green', handler:`openTestDetail('${t.id}')` };
    case 'evaluating': return { label:'Evaluate →',          tone:'btn-coral', handler:`navTo('results')` };
    case 'done':       return { label:'View Report →',       tone:'btn-ghost', handler:`navTo('results')` };
    default:           return { label:'Open',                tone:'btn-ghost', handler:`openTestDetail('${t.id}')` };
  }
}

function stageCard(t) {
  const action = stageActionFor(t);
  const stageInfo = {
    draft:      {icon:'📝', info:`${getTestDraft(t.id).length}/${t.totalNeeded||15} questions added`, warn:`<div class="callout warning" style="padding:8px 10px;font-size:11px;"><span>⚠ ${Math.max(0,(t.totalNeeded||15)-getTestDraft(t.id).length)} more questions needed</span></div>`},
    ready:      {icon:'✅', info:`${t.qCount} Qs · ${t.duration} min`, warn:''},
    scheduled:  {icon:'📅', info:`${t.scheduledAt}`, warn:''},
    live:       {icon:'🟢', info:`${t.submitted}/${t.total} submitted · ${t.inProgress} in progress`, warn:`<div class="progress-bar-wrap"><div class="progress-track"><div class="progress-fill" style="width:${Math.round((t.submitted||0)/(t.total||1)*100)}%;background:var(--green)"></div></div><span style="font-size:11px;font-weight:700;color:var(--green)">${Math.round((t.submitted||0)/(t.total||1)*100)}%</span></div>`},
    evaluating: {icon:'🎯', info:`${t.pendingEval} responses · AI reviewed ${t.aiDone||0}`, warn:''},
    done:       {icon:'📊', info:`Class avg: ${t.classAvg}% · ${t.submitted}/${t.total} submitted`, warn:''},
  };
  const si = stageInfo[t.stage]||{icon:'',info:'',warn:''};
  const cta = `<button class="btn ${action.tone} btn-sm" onclick="event.stopPropagation();${action.handler}">${action.label}</button>`;
  return `
    <div class="test-card" data-id="${t.id}" data-subject="${t.subject}" data-grade="${t.grade}" onclick="openTestDetail('${t.id}')" style="cursor:pointer">
      <div style="display:flex;align-items:center;gap:8px;justify-content:space-between">
        <div class="test-card-name">${t.name}</div>
        ${t.stage==='live'?'<div class="live-dot"></div>':''}
      </div>
      <div class="test-card-meta">
        <span class="tag">${t.grade}</span>
        <span class="tag">${t.subject}</span>
        ${(t.topics||[]).map(tp=>`<span class="tag">${tp}</span>`).join('')}
      </div>
      <div style="font-size:11px;color:var(--text-2)">${si.info}</div>
      ${si.warn}
      ${cta}
    </div>`;
}

function renderInbox() {
  const drafts      = S.tests.filter(t=>t.stage==='draft');
  const ready       = S.tests.filter(t=>t.stage==='ready');
  const scheduled   = S.tests.filter(t=>t.stage==='scheduled');
  const live        = S.tests.filter(t=>t.stage==='live');
  const evaluating  = S.tests.filter(t=>t.stage==='evaluating');

  const missingQ      = drafts.reduce((s,t)=> s + Math.max(0,(t.totalNeeded||t.qCount||0)-(t.qCount||0)), 0);
  const pendingResp   = evaluating.reduce((s,t)=> s + (t.pendingEval||0), 0);
  const inProgressNow = live.reduce((s,t)=> s + (t.inProgress||0), 0);
  const nextSched     = scheduled.length ? scheduled.slice().sort((a,b)=>String(a.scheduledAt).localeCompare(String(b.scheduledAt)))[0] : null;

  // Tile order: most urgent first. Live > Evaluating > Drafts > Scheduled > Ready.
  // A tile is "muted" if its count is 0 — still shown so layout doesn't jump, but greyed.
  const tiles = [
    { key:'live',       label:'Live now',           count:live.length,       sub:live.length ? `${inProgressNow} student${inProgressNow===1?'':'s'} writing` : 'No active tests',                tone:'live',       icon:'🟢' },
    { key:'evaluating', label:'Pending evaluation', count:evaluating.length, sub:evaluating.length ? `${pendingResp} response${pendingResp===1?'':'s'} to grade` : 'All caught up',               tone:'evaluating', icon:'🎯' },
    { key:'draft',      label:'Drafts to finish',   count:drafts.length,     sub:drafts.length ? `${missingQ} question${missingQ===1?'':'s'} still needed` : 'No half-finished tests',           tone:'draft',      icon:'📝' },
    { key:'scheduled',  label:'Coming up',          count:scheduled.length,  sub:nextSched ? `Next: ${nextSched.scheduledAt}` : 'None scheduled',                                                tone:'scheduled',  icon:'📅' },
    { key:'ready',      label:'Ready to schedule',  count:ready.length,      sub:ready.length ? 'Waiting to be assigned' : 'Nothing waiting',                                                    tone:'ready',      icon:'✅' },
  ];

  const host = document.getElementById('tests-inbox');
  if (!host) return;
  host.innerHTML = `
    <div class="inbox-strip">
      ${tiles.map(t => {
        const muted  = t.count === 0;
        const active = testsInboxFilter === t.key;
        return `
          <button class="inbox-tile ${t.tone} ${muted?'is-muted':''} ${active?'is-active':''}" onclick="setInboxFilter('${t.key}')" aria-pressed="${active}">
            <div class="inbox-tile-icon">${t.icon}${t.key==='live'&&t.count?'<span class="live-dot" style="margin-left:6px"></span>':''}</div>
            <div class="inbox-tile-count">${t.count}</div>
            <div class="inbox-tile-label">${t.label}</div>
            <div class="inbox-tile-sub">${t.sub}</div>
          </button>`;
      }).join('')}
    </div>
    ${testsInboxFilter ? `<div class="inbox-filter-note">Showing <b>${testsInboxFilter}</b> only · <a onclick="clearInboxFilter()">clear filter</a></div>` : ''}
  `;
}

function renderRecentResults() {
  const host = document.getElementById('tests-recent-results');
  if (!host) return;
  const done = S.tests.filter(t=>t.stage==='done')
    .slice().sort((a,b)=> (b.endedAt||0) - (a.endedAt||0));
  const total = done.length;
  if (!total) { host.innerHTML = ''; return; }
  const top = done.slice(0, 5);
  const moreCount = Math.max(0, total - top.length);

  const scoreTone = (s) => s >= 75 ? 'good' : s >= 60 ? 'mid' : 'low';

  host.innerHTML = `
    <div class="recent-results">
      <div class="recent-results-hdr">
        <div>
          <div class="recent-results-title">Recent results</div>
          <div class="recent-results-sub">Last 5 completed · deep analysis lives in Results &amp; Analysis</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="navTo('results')">Analyse →</button>
      </div>
      <div class="recent-results-row">
        ${top.map(t=>`
          <div class="recent-result-card" onclick="openTestDetail('${t.id}')">
            <div class="recent-result-band ${scoreTone(t.classAvg||0)}"></div>
            <div class="recent-result-body">
              <div class="recent-result-name">${t.name}</div>
              <div class="recent-result-meta">${t.grade} · ${t.subject} · ${t.date||''}</div>
              <div class="recent-result-stats">
                <span class="recent-result-avg ${scoreTone(t.classAvg||0)}">${t.classAvg||0}%</span>
                <span class="recent-result-subm">${t.submitted||0}/${t.total||0} submitted</span>
              </div>
            </div>
          </div>
        `).join('')}
        ${moreCount ? `<div class="recent-result-more" onclick="setTestsScope('archive')">
          <div style="font-size:22px;font-weight:800;font-family:var(--head);color:var(--text-2)">+${moreCount}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:2px">in archive</div>
          <div style="font-size:11px;color:var(--coral);font-weight:700;margin-top:8px">Open Archive →</div>
        </div>` : ''}
      </div>
    </div>`;
}

function renderMyTests() {
  renderScopeTabs();

  if (testsScope === 'archive') {
    renderArchive();
    // Hide active-only surfaces
    document.getElementById('tests-inbox').innerHTML = '';
    document.getElementById('tests-board').style.display = 'none';
    document.getElementById('tests-list').style.display = 'none';
    document.getElementById('list-toggle-btn').style.display = 'none';
    document.getElementById('tests-groupby').style.display = 'none';
    return;
  }

  // Active scope
  document.getElementById('tests-board').style.display = testsListView ? 'none' : '';
  document.getElementById('tests-list').style.display  = testsListView ? 'flex' : 'none';
  document.getElementById('list-toggle-btn').style.display = '';
  document.getElementById('tests-groupby').style.display = testsListView ? 'none' : '';
  document.getElementById('tests-archive').innerHTML = '';

  renderInbox();
  renderGroupByControl();

  // Workflow Kanban — 5 columns only (done lives in Archive scope + Recent results strip below)
  const stages = ['draft','ready','scheduled','live','evaluating'];
  const labels  = {draft:'Draft',ready:'Ready',scheduled:'Scheduled',live:'Live',evaluating:'Evaluating'};
  const pipeline = document.getElementById('tests-pipeline');
  const stagesToRender = testsInboxFilter ? stages.filter(s => s === testsInboxFilter) : stages;
  pipeline.style.gridTemplateColumns = `repeat(${stagesToRender.length}, minmax(220px, 1fr))`;
  pipeline.innerHTML = stagesToRender.map(stage => renderPipelineColumn(stage, labels[stage])).join('');

  renderRecentResults();

  // List view (Active only) — pipeline stages as flat table, sorted by stage urgency
  const activeTests = S.tests.filter(t => t.stage !== 'done');
  document.getElementById('tests-list').innerHTML = `
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr>${['Test Name','Grade','Subject','Stage','Questions','Action'].map(h=>`<th style="padding:10px 14px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
        <tbody>${activeTests.map(t => {
          const action = stageActionFor(t);
          return `<tr data-subject="${t.subject}" data-grade="${t.grade}" data-name="${(t.name||'').toLowerCase()}" style="cursor:pointer" onclick="openTestDetail('${t.id}')" onmouseover="this.querySelectorAll('td').forEach(td=>td.style.background='#FAFAFA')" onmouseout="this.querySelectorAll('td').forEach(td=>td.style.background='')">
          <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-weight:700">${t.name}</td>
          <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${t.grade}</td>
          <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${t.subject}</td>
          <td style="padding:10px 14px;border-bottom:1px solid var(--border)"><span class="stage-badge ${t.stage}">${t.stage.toUpperCase()}</span></td>
          <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${t.qCount||'-'}</td>
          <td style="padding:10px 14px;border-bottom:1px solid var(--border)"><button class="btn ${action.tone} btn-xs" onclick="event.stopPropagation();${action.handler}">${action.label}</button></td>
        </tr>`;
        }).join('')}</tbody>
      </table>
    </div>`;
}

function renderScopeTabs() {
  const host = document.getElementById('tests-scope');
  if (!host) return;
  const activeCount  = S.tests.filter(t => t.stage !== 'done').length;
  const archiveCount = S.tests.filter(t => t.stage === 'done').length;
  host.innerHTML = `
    <div class="scope-tabs" role="tablist">
      <button class="scope-tab ${testsScope==='active'?'is-active':''}" role="tab" aria-selected="${testsScope==='active'}" onclick="setTestsScope('active')">
        <span class="scope-tab-label">Active</span>
        <span class="scope-tab-count">${activeCount}</span>
      </button>
      <button class="scope-tab ${testsScope==='archive'?'is-active':''}" role="tab" aria-selected="${testsScope==='archive'}" onclick="setTestsScope('archive')">
        <span class="scope-tab-label">Archive</span>
        <span class="scope-tab-count">${archiveCount}</span>
      </button>
    </div>`;
}

function renderGroupByControl() {
  const host = document.getElementById('tests-groupby');
  if (!host) return;
  const subFilter   = (document.getElementById('tests-subject-filter')||{}).value || '';
  const gradeFilter = (document.getElementById('tests-grade-filter')||{}).value   || '';
  const dimmedFor = { grade: !!gradeFilter, subject: !!subFilter };
  const dimReason = {
    grade:   gradeFilter ? `Filtered to ${gradeFilter} — grouping by Grade would leave a single group`     : '',
    subject: subFilter   ? `Filtered to ${subFilter} — grouping by Subject would leave a single group` : '',
  };
  const opts = [
    {k:'auto',    label:'Auto'},
    {k:'grade',   label:'Grade'},
    {k:'subject', label:'Subject'},
    {k:'none',    label:'None'},
  ];
  host.innerHTML = `
    <span class="groupby-label">Group columns by</span>
    <div class="groupby-segment">
      ${opts.map(o => {
        const dim = dimmedFor[o.k];
        const title = dim ? ` title="${dimReason[o.k]}"` : '';
        return `<button class="groupby-opt ${testsGroupBy===o.k?'is-active':''} ${dim?'is-dimmed':''}"${title} onclick="setTestsGroupBy('${o.k}')">${o.label}</button>`;
      }).join('')}
    </div>
    ${testsGroupBy==='auto' ? `<span class="groupby-hint">Groups columns with more than ${GROUP_THRESHOLD} cards</span>` : ''}
  `;
}

function renderPipelineColumn(stage, label) {
  const tests = S.tests.filter(t => t.stage === stage);
  const total = tests.length;

  // Decide whether to group this column.
  let useGroup = testsGroupBy;
  if (useGroup === 'auto') useGroup = total > GROUP_THRESHOLD ? 'grade' : 'none';

  const headerHTML = `
    <div class="pipeline-col-hdr ${stage}">
      ${label}
      <span style="font-size:10px;font-weight:700;padding:1px 7px;background:rgba(0,0,0,.08);border-radius:var(--r-pill)">${total}</span>
    </div>`;

  if (!total) {
    // Empty-stage hint — explains what the stage means + how a test gets here.
    // Helps new teachers infer the pipeline flow without reading docs.
    const hints = {
      draft:      {ic:'✏️', line:'Tests you start writing land here.', cta:'＋ Create a Test', action:"navTo('create-test')"},
      ready:      {ic:'✅', line:'Mark a draft "ready" once it\'s reviewed and ready to schedule.'},
      scheduled:  {ic:'📅', line:'Tests with a future open-date show up here.'},
      live:       {ic:'🟢', line:'Tests open for students right now.'},
      evaluating: {ic:'⏳', line:'Tests that ended; finish marking to send students their reports.'},
      done:       {ic:'📁', line:'Tests fully marked and reported.'},
    };
    const h = hints[stage] || {ic:'·', line:'No tests in this stage right now.'};
    return `<div class="pipeline-col">${headerHTML}
      <div style="padding:18px 14px;text-align:center;background:var(--surface);border:1.5px dashed var(--border);border-radius:var(--r-lg);display:flex;flex-direction:column;gap:8px;align-items:center">
        <div style="font-size:22px;opacity:.7">${h.ic}</div>
        <div style="font-size:11px;color:var(--text-2);line-height:1.45">${h.line}</div>
        ${h.cta ? `<button class="btn btn-coral btn-xs" onclick="${h.action}" style="margin-top:4px">${h.cta}</button>` : ''}
      </div>
    </div>`;
  }

  if (useGroup === 'none') {
    return `<div class="pipeline-col">${headerHTML}${tests.map(stageCard).join('')}</div>`;
  }

  const groups = groupTestsBy(tests, useGroup);
  // Sort groups by size desc, then alphabetically — keeps the biggest cluster on top.
  groups.sort((a,b) => b[1].length - a[1].length || String(a[0]).localeCompare(String(b[0])));

  const body = groups.map(([key, items]) => {
    const collapsedKey = stage + '::' + key;
    const collapsed = !!testsCollapsedGroups[collapsedKey];
    return `
      <div class="col-group ${collapsed?'is-collapsed':''}">
        <button class="col-group-hdr" onclick="toggleColumnGroup('${stage}','${key.replace(/'/g,"\\'")}')" aria-expanded="${!collapsed}">
          <span class="col-group-chev">${collapsed ? '▸' : '▾'}</span>
          <span class="col-group-key">${key}</span>
          <span class="col-group-count">${items.length}</span>
        </button>
        ${collapsed ? '' : `<div class="col-group-body">${items.map(stageCard).join('')}</div>`}
      </div>`;
  }).join('');

  return `<div class="pipeline-col">${headerHTML}${body}</div>`;
}

function renderArchive() {
  const host = document.getElementById('tests-archive');
  if (!host) return;
  const done = S.tests.filter(t => t.stage === 'done')
    .slice().sort((a,b) => (b.endedAt||0) - (a.endedAt||0));

  if (!done.length) {
    host.innerHTML = `<div class="archive-empty">No completed tests yet. As tests wrap up, they'll land here.</div>`;
    return;
  }

  // Bucket by month (calendar month based on endedAt)
  const buckets = new Map();
  for (const t of done) {
    const k = monthBucketLabel(t.endedAt);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(t);
  }

  const scoreTone = (s) => s >= 75 ? 'good' : s >= 60 ? 'mid' : 'low';

  const sections = Array.from(buckets.entries()).map(([month, items]) => {
    const avg = Math.round(items.reduce((s,t)=>s+(t.classAvg||0),0) / items.length);
    return `
      <section class="archive-month">
        <header class="archive-month-hdr">
          <div class="archive-month-title">${month}</div>
          <div class="archive-month-sub">${items.length} test${items.length===1?'':'s'} · avg ${avg}%</div>
        </header>
        <div class="archive-rows">
          ${items.map(t => `
            <div class="archive-row" data-subject="${t.subject}" data-grade="${t.grade}" data-name="${(t.name||'').toLowerCase()}" onclick="openTestDetail('${t.id}')">
              <div class="archive-row-band ${scoreTone(t.classAvg||0)}"></div>
              <div class="archive-row-main">
                <div class="archive-row-name">${t.name}</div>
                <div class="archive-row-meta">${t.grade} · ${t.subject} · ${t.date||''}</div>
              </div>
              <div class="archive-row-stats">
                <span class="archive-row-avg ${scoreTone(t.classAvg||0)}">${t.classAvg||0}%</span>
                <span class="archive-row-subm">${t.submitted||0}/${t.total||0}</span>
              </div>
              <button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();navTo('results')">Report →</button>
            </div>
          `).join('')}
        </div>
      </section>`;
  }).join('');

  host.innerHTML = `
    <div class="archive-summary">
      <div class="archive-summary-stat"><div class="archive-summary-n">${done.length}</div><div class="archive-summary-l">Completed tests</div></div>
      <div class="archive-summary-stat"><div class="archive-summary-n">${buckets.size}</div><div class="archive-summary-l">Months covered</div></div>
      <div class="archive-summary-stat"><div class="archive-summary-n">${Math.round(done.reduce((s,t)=>s+(t.classAvg||0),0)/done.length)}%</div><div class="archive-summary-l">Avg class score</div></div>
    </div>
    ${sections}`;
}

function filterTests() {
  const q = (document.getElementById('tests-search').value||'').toLowerCase();
  const sub = document.getElementById('tests-subject-filter').value;
  const grade = document.getElementById('tests-grade-filter').value;
  // Refresh group-by control so Grade/Subject options dim when filters narrow to one value
  if (testsScope === 'active' && !testsListView) renderGroupByControl();
  // Active scope — filter pipeline cards
  document.querySelectorAll('#tests-pipeline .test-card').forEach(card=>{
    const name = card.querySelector('.test-card-name').textContent.toLowerCase();
    const cSub = card.dataset.subject||''; const cGrade = card.dataset.grade||'';
    const show = (!q||name.includes(q)) && (!sub||cSub===sub) && (!grade||cGrade===grade);
    card.style.display = show?'':'none';
  });
  // Active scope · List view — filter table rows
  document.querySelectorAll('#tests-list tbody tr').forEach(row => {
    const name = row.dataset.name||'';
    const cSub = row.dataset.subject||''; const cGrade = row.dataset.grade||'';
    const show = (!q||name.includes(q)) && (!sub||cSub===sub) && (!grade||cGrade===grade);
    row.style.display = show?'':'none';
  });
  // Archive scope — filter archive rows + hide empty month sections
  document.querySelectorAll('#tests-archive .archive-month').forEach(section => {
    let visible = 0;
    section.querySelectorAll('.archive-row').forEach(row => {
      const name = row.dataset.name||'';
      const cSub = row.dataset.subject||''; const cGrade = row.dataset.grade||'';
      const show = (!q||name.includes(q)) && (!sub||cSub===sub) && (!grade||cGrade===grade);
      row.style.display = show?'':'none';
      if (show) visible++;
    });
    section.style.display = visible ? '' : 'none';
  });
}

/* ══ CREATE TEST WIZARD ══ */
let wStep = 1; const W_TOTAL = 6;
let wData = {type:'',sections:[],topics:[],buildMethod:'pick',scheduled:'later',duration:40};

const STEP_LABELS = ['Test Type','For Whom','Topics','Build It','Setup','Review'];
const TEST_TYPES = [
  {id:'quiz',icon:'⚡',name:'Quick Quiz',desc:'5–15 Qs · 15–30 min'},
  {id:'chapter',icon:'📖',name:'Chapter Test',desc:'15–25 Qs · 40–60 min'},
  {id:'fortnightly',icon:'📋',name:'Fortnightly Mock',desc:'25–40 Qs · 60–90 min'},
  {id:'unit',icon:'📅',name:'Unit Test',desc:'20–30 Qs · 45–75 min'},
  {id:'term',icon:'🏆',name:'Term Exam',desc:'40–60 Qs · 90–120 min'},
  {id:'custom',icon:'🔧',name:'Custom',desc:'I will set everything'},
];

const INSTRUCTION_TEMPLATES = {
  quiz: (d) => `Quick check on what we've been learning. You have ${d.duration} minutes.\n\n• Read each question carefully before you answer.\n• You can flag any question and come back to it.\n• Pick your best answer — there's no penalty for guessing.`,
  chapter: (d) => `This test covers ${d.chapters || 'the selected chapters'}. You have ${d.duration} minutes.\n\n• Answer all questions — you can move between them freely.\n• Flag questions you're unsure about and review them before submitting.\n• The test will auto-submit when time is up.`,
  fortnightly: (d) => `Fortnightly practice on ${d.chapters || 'recent chapters'}. You have ${d.duration} minutes.\n\n• Read every question carefully — some may need rough work.\n• You can navigate between questions and flag any to review.\n• Once submitted, you cannot reopen the test.`,
  unit: (d) => `Unit test on ${d.chapters || 'this unit'}. You have ${d.duration} minutes.\n\n• Answer all questions to the best of your ability.\n• Show your working where asked.\n• You can flag and revisit any question before submitting.`,
  term: (d) => `Term exam covering ${d.chapters || 'this term'}. You have ${d.duration} minutes.\n\n• This is a timed exam — manage your time across all sections.\n• Once submitted, the test cannot be reopened.\n• No calculator or external aids unless specifically stated.\n• Read each question carefully before answering.`,
  custom: (d) => `You have ${d.duration} minutes for this test.\n\n• Read each question carefully before answering.\n• You can flag questions and return to them.\n• Submit when you're done.`,
};

function buildDefaultInstructions(wd) {
  const fn = INSTRUCTION_TEMPLATES[wd.type] || INSTRUCTION_TEMPLATES.custom;
  const chapterNames = (wd.chapterIds || []).map(cid => {
    const c = (typeof curriGetChapter === 'function') ? curriGetChapter(cid) : null;
    return c ? c.chapterName.replace(/^Ch\s*\d+:\s*/, '') : '';
  }).filter(Boolean).join(', ');
  return fn({ duration: wd.duration || 40, chapters: chapterNames });
}

function refreshInstructionsIfDefault() {
  if (!wData.instructionsEdited) wData.instructions = buildDefaultInstructions(wData);
}

function escInstructions(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
const TOPICS_TREE = [
  {chapter:'Ch 3: Fractions',topics:['Equivalent Fractions','Simplification','Mixed Numbers','Comparing Fractions']},
  {chapter:'Ch 4: Geometry',topics:['Area','Perimeter','Shapes & Properties']},
  {chapter:'Ch 5: Numbers',topics:['Decimals','HCF & LCM','Place Value']},
];

function initCreateTest() {
  wStep=1; wData={type:'',sections:[],topics:[],chapterIds:[],frameworkTab:'NCERT-LO-2017',buildMethod:'pick',scheduled:'later',duration:40,aiGenerated:[],conditions:{shuffleQ:false,noBack:false,shuffleOpts:false},accessibility:{tts:true,dyslexiaFont:true,contrast:false,translations:true},instructions:'',instructionsEdited:false};
  renderWizardStep();
}

function setWizardFramework(id){ wData.frameworkTab = id; renderWizardStep(); }
// Surface a hint in Step 3 (Chapter selection) when blueprints exist for the
// chosen chapters. The full discovery picker lives in Step 4 under
// buildMethod='template'; this is a lightweight "this is available" callout
// that nudges teachers toward the blueprint flow without forcing the choice.
// 2026-05-16 spec: blueprints declare coverage; discovery reads it.
function renderWizardBlueprintHint(chapterIds){
  if (!Array.isArray(chapterIds) || !chapterIds.length) return '';
  const matches = (typeof bpDiscoverForChapters === 'function') ? bpDiscoverForChapters(chapterIds) : [];
  if (!matches.length) return '';
  const top = matches.slice(0, 3);
  const more = matches.length - top.length;
  return `
    <div style="margin-top:12px;background:linear-gradient(135deg,#EBF3FF,var(--surface));border:1.5px solid #93C5FD;border-radius:var(--r-lg);padding:12px 14px;display:flex;gap:12px;align-items:center">
      <div style="font-size:22px;flex-shrink:0">🔷</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#1D4ED8;font-family:var(--head);margin-bottom:2px">Blueprints cover these chapters</div>
        <div style="font-size:12px;color:var(--text-2)">${matches.length} reusable blueprint${matches.length===1?'':'s'} match your selection — ${top.map(t => `<strong>${escapeHtml(t.name)}</strong> (${t.cadence||'—'})`).join(' · ')}${more>0?` · +${more} more`:''}</div>
      </div>
      <button class="btn btn-blue btn-sm" onclick="jumpToBlueprintStep()" style="flex-shrink:0">Use a blueprint →</button>
    </div>`;
}

// Convenience CTA from the Step 3 hint: jump straight to Step 4 with the
// build-method pre-selected to 'template' so the discovery panel renders
// immediately.
function jumpToBlueprintStep(){
  wData.buildMethod = 'template';
  wStep = 4;
  renderWizardStep();
}

function toggleWizardChapter(chapterId){
  if (!wData.chapterIds) wData.chapterIds = [];
  const i = wData.chapterIds.indexOf(chapterId);
  if (i === -1) wData.chapterIds.push(chapterId); else wData.chapterIds.splice(i, 1);
  // Keep `topics` as a derived display list for legacy display surfaces
  wData.topics = wData.chapterIds.map(cid => {
    const c = (typeof curriGetChapter==='function') ? curriGetChapter(cid) : null;
    return c ? c.chapterName.replace(/^Ch\s*\d+:\s*/, '') : cid;
  });
  refreshInstructionsIfDefault();
  renderWizardStep();
}

function toggleAccessibility(key){
  if (!wData.accessibility) wData.accessibility = {};
  wData.accessibility[key] = !wData.accessibility[key];
  renderWizardStep();
}

function toggleCondition(key){
  if (!wData.conditions) wData.conditions = {};
  wData.conditions[key] = !wData.conditions[key];
  renderWizardStep();
}

function onWizardDurationChange(v) {
  const n = parseInt(v, 10);
  wData.duration = Number.isFinite(n) && n > 0 ? n : 40;
  refreshInstructionsIfDefault();
  renderWizardStep();
}

function onInstructionsInput(v) {
  wData.instructions = v;
  wData.instructionsEdited = true;
  const status = document.getElementById('instructions-status');
  if (status) status.textContent = 'Custom — edited by you';
}

function resetInstructionsToDefault() {
  wData.instructionsEdited = false;
  wData.instructions = buildDefaultInstructions(wData);
  renderWizardStep();
}

function openAIGenForTest(){
  if (typeof aiOpenGenerateModal !== 'function') { toast('AI module not loaded','error'); return; }
  aiOpenGenerateModal({
    context:'test',
    topic: (wData.topics&&wData.topics[0]) || '',
    types:['mcq-sc','mcq-mc','tf','fib','short'],
    count: wData.type==='quiz'?5:wData.type==='chapter'?10:wData.type==='fortnightly'?15:8,
    onAccept: (qs) => {
      wData.aiGenerated = (wData.aiGenerated||[]).concat(qs);
      renderWizardStep();
      toast('✓ '+qs.length+' AI question'+(qs.length>1?'s':'')+' added to your test','success');
    }
  });
}

function removeAIDraft(idx){
  if (!wData.aiGenerated) return;
  wData.aiGenerated.splice(idx,1);
  renderWizardStep();
}

function renderWizardStep() {
  // Step track
  document.getElementById('create-step-track').innerHTML = STEP_LABELS.map((lbl,i)=>{
    const n=i+1; const cls = n<wStep?'done':n===wStep?'active':'';
    return `<div class="step-node"><div class="step-dot ${cls}">${n<wStep?'✓':n}</div><div class="step-lbl ${cls}">${lbl}</div></div>${n<W_TOTAL?`<div class="step-line ${n<wStep?'done':''}"></div>`:''}`
  }).join('');
  document.getElementById('create-step-counter').textContent = `Step ${wStep} of ${W_TOTAL}`;
  document.getElementById('create-prev-btn').style.visibility = wStep>1?'visible':'hidden';
  document.getElementById('create-next-btn').textContent = wStep===W_TOTAL?'✅ Create Test →':'Next →';

  const body = document.getElementById('create-wizard-body');
  if(wStep===1) body.innerHTML = `
    <div style="margin-bottom:18px"><div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">What kind of test?</div><div style="font-size:13px;color:var(--text-2)">Pick a type — defaults will be set for you, and you can adjust anything</div></div>
    <div class="type-grid">${TEST_TYPES.map(t=>`
      <div class="type-card ${wData.type===t.id?'selected':''}" onclick="wData.type='${t.id}';document.querySelectorAll('.type-card').forEach(c=>c.classList.remove('selected'));this.classList.add('selected');setTypeDefaults('${t.id}')">
        <div class="type-icon">${t.icon}</div><div class="type-name">${t.name}</div><div class="type-desc">${t.desc}</div>
      </div>`).join('')}</div>
    <div id="type-defaults" style="margin-top:16px;display:none;background:var(--bg);border-radius:var(--r-md);padding:12px 14px;font-size:13px;color:var(--text-2)"></div>`;

  if(wStep===2) body.innerHTML = `
    <div style="margin-bottom:18px"><div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">Who is this test for?</div><div style="font-size:13px;color:var(--text-2)">Select the classes that will receive this test</div></div>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px">
      ${['Grade 5A · 28 students','Grade 5B · 30 students'].map((s,i)=>{
        const key=i===0?'Grade 5A':'Grade 5B';
        return `<div class="section-chip ${wData.sections.includes(key)?'selected':''}" onclick="toggleSection('${key}',this)">${s}</div>`
      }).join('')}
    </div>
    <div id="audience-summary" style="background:var(--green-l);border:1.5px solid #6EE7B7;border-radius:var(--r-lg);padding:14px 16px;font-size:14px;font-weight:700;color:#065F46">
      ${wData.sections.length ? `👩‍🎓 ${wData.sections.includes('Grade 5A')&&wData.sections.includes('Grade 5B')?58:wData.sections.includes('Grade 5A')?28:30} students will receive this test` : '⬆️ Select at least one class above'}
    </div>`;

  if(wStep===3) {
    if (!wData.chapterIds) wData.chapterIds = [];
    if (!wData.frameworkTab) wData.frameworkTab = 'NCERT-LO-2017';
    const fw = (typeof curriGetFramework==='function') ? curriGetFramework(wData.frameworkTab) : {color:'#1D4ED8',bg:'#EBF3FF',border:'#93C5FD',label:'NCERT',short:'NCERT'};
    const chapters = (typeof curriGetChaptersForGrade==='function') ? curriGetChaptersForGrade(wData.frameworkTab, 'Grade 5', 'Mathematics') : [];
    const fwTabs = (typeof CURRI_FRAMEWORKS!=='undefined' ? CURRI_FRAMEWORKS : []).map(f=>`<div onclick="setWizardFramework('${f.id}')" style="padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer;border-bottom:2.5px solid ${wData.frameworkTab===f.id?f.color:'transparent'};color:${wData.frameworkTab===f.id?f.color:'var(--text-2)'};margin-bottom:-2px;display:inline-flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${f.color}"></span>${f.label}</div>`).join('');
    // Compute covered LOs from selected chapters
    let coveredLOs = 0; const selChapters = [];
    for (const cid of (wData.chapterIds||[])) {
      const c = (typeof curriGetChapter==='function') ? curriGetChapter(cid) : null;
      if (c) selChapters.push(c.chapterName);
      coveredLOs += (typeof curriGetLOsForChapter==='function' ? curriGetLOsForChapter(cid).length : 0);
    }
    body.innerHTML = `
      <div style="margin-bottom:18px"><div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">Which chapters does this test cover?</div><div style="font-size:13px;color:var(--text-2)">Pick chapters from a framework. All Learning Outcomes in each chapter are inherited — you can override per-question later.</div></div>
      <div style="display:flex;gap:0;border-bottom:2px solid var(--border);margin-bottom:14px">${fwTabs}</div>
      ${chapters.length ? `
        <div style="display:flex;flex-direction:column;gap:8px">
          ${chapters.map(ch => {
            const sel = (wData.chapterIds||[]).includes(ch.chapterId);
            const loCount = (ch.units||[]).reduce((a,u)=>a+(u.los||[]).length, 0);
            return `<label style="display:flex;align-items:center;gap:10px;padding:12px 14px;border:1.5px solid ${sel?fw.color:'var(--border)'};background:${sel?fw.bg:'var(--surface)'};border-radius:var(--r-md);cursor:pointer;transition:all .12s">
              <input type="checkbox" ${sel?'checked':''} onchange="toggleWizardChapter('${ch.chapterId}')" style="width:16px;height:16px;accent-color:${fw.color}">
              <div style="flex:1"><div style="font-size:13px;font-weight:700">${ch.name}</div><div style="font-size:11px;color:var(--text-2)">${loCount} Learning Outcomes across ${(ch.units||[]).length} unit${(ch.units||[]).length===1?'':'s'}</div></div>
              <span style="font-size:10px;font-weight:800;padding:2px 7px;border-radius:var(--r-pill);background:${fw.bg};color:${fw.color};border:1px solid ${fw.border}">${fw.short}</span>
            </label>`;
          }).join('')}
        </div>
      ` : `<div class="empty-state" style="padding:30px 20px"><div class="empty-icon">📚</div><div class="empty-title">No chapters seeded</div><div class="empty-sub">Grade 5 Mathematics is the v1 demo scope.</div></div>`}
      <div style="margin-top:14px;background:var(--green-l);border:1.5px solid #6EE7B7;border-radius:var(--r-lg);padding:12px 14px">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#065F46;font-family:var(--head);margin-bottom:4px">Curriculum coverage</div>
        ${selChapters.length
          ? `<div style="font-size:13px;font-weight:600;color:#065F46">${selChapters.join(' · ')} — ${coveredLOs} LOs inherited from selected chapters</div>`
          : '<div style="font-size:12px;color:#065F46;font-style:italic">Select at least one chapter above to inherit its Learning Outcomes.</div>'}
      </div>
      ${(wData.chapterIds && wData.chapterIds.length && typeof bpDiscoverForChapters === 'function')
        ? renderWizardBlueprintHint(wData.chapterIds) : ''}`;
  }

  if(wStep===4) {
    const methods=[
      {id:'pick',icon:'🤚',title:'Pick questions myself',desc:'Choose from your question bank — you have full control'},
      {id:'template',icon:'🔷',title:'Start from a blueprint',desc:'Pick from blueprints that cover your selected chapters — system samples the mix'},
      {id:'suggest',icon:'🔮',title:'Let the system suggest',desc:'Tell us your intent and the system proposes a complete test'},
      {id:'ai',icon:'✨',title:'Generate with AI',desc:'AI drafts questions from a topic, passage, PDF, image, or YouTube link',badge:'NEW'},
    ];
    const aiCount = (wData.aiGenerated||[]).length;
    body.innerHTML = `
      <div style="margin-bottom:18px"><div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">How do you want to build it?</div><div style="font-size:13px;color:var(--text-2)">You can always swap questions after</div></div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:20px">
        ${methods.map(m=>`<div style="display:flex;align-items:center;gap:14px;padding:16px;border:2px solid ${wData.buildMethod===m.id?'var(--coral)':'var(--border)'};border-radius:var(--r-lg);cursor:pointer;background:${wData.buildMethod===m.id?(m.id==='ai'?'#FFF8F0':'var(--coral-l)'):'var(--surface)'};transition:all .12s" onclick="wData.buildMethod='${m.id}';renderWizardStep()">
          <div style="font-size:24px;flex-shrink:0">${m.icon}</div>
          <div style="flex:1"><div style="font-size:14px;font-weight:700;display:flex;align-items:center;gap:8px">${m.title}${m.badge?`<span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;font-size:9px;font-weight:800;padding:2px 7px;border-radius:var(--r-pill);letter-spacing:.05em">${m.badge}</span>`:''}</div><div style="font-size:12px;color:var(--text-2);margin-top:2px">${m.desc}</div></div>
          <div style="width:20px;height:20px;border-radius:50%;border:2px solid ${wData.buildMethod===m.id?'var(--coral)':'var(--border)'};background:${wData.buildMethod===m.id?'var(--coral)':'transparent'};display:flex;align-items:center;justify-content:center;font-size:11px;color:#fff;flex-shrink:0">${wData.buildMethod===m.id?'✓':''}</div>
        </div>`).join('')}
      </div>
      ${wData.buildMethod==='template'?(function(){
        const chapterIds = wData.chapterIds || [];
        const chapterNames = chapterIds.map(cid => {
          const c = (typeof curriGetChapter==='function') ? curriGetChapter(cid) : null;
          return c ? c.chapterName : cid;
        }).filter(Boolean);
        const list = (typeof bpRenderDiscoveryList==='function') ? bpRenderDiscoveryList(chapterIds) : '';
        return `<div style="margin-top:4px">
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:10px">
            <div style="font-size:12px;font-weight:700;color:var(--text-2);font-family:var(--head);text-transform:uppercase;letter-spacing:.07em">Blueprints for ${chapterNames.length?'selected chapters':'this test'}</div>
            <div style="font-size:11px;color:var(--muted)">${chapterNames.length?`Filter: ${chapterNames.join(' · ')}`:'All blueprints'}</div>
          </div>
          ${list}
          <div style="margin-top:10px;font-size:11px;color:var(--muted);text-align:right">Grouped by cadence · ctp-02 §2.6 chapter-discovery surface</div>
        </div>`;
      })():
      wData.buildMethod==='suggest'?`
        <div class="callout success"><span>🔮</span><span>System will suggest <strong>${wData.type==='quiz'?10:wData.type==='chapter'?20:wData.type==='fortnightly'?30:15} questions</strong> from your bank and the school bank based on selected topics. You can swap any question before creating the test.</span></div>`:
      wData.buildMethod==='ai'?`
        <div style="border:1.5px solid var(--coral);background:linear-gradient(135deg,#FFF8F5,#FFFBEB);border-radius:var(--r-xl);padding:18px">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
            <span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;padding:4px 12px;border-radius:var(--r-pill);font-size:11px;font-weight:800">✨ AI</span>
            <div><div style="font-family:var(--head);font-size:14px;font-weight:700">AI drafts your test questions</div><div style="font-size:12px;color:var(--text-2);margin-top:2px">You review and approve every draft. Suggested topic: <strong>${(wData.topics&&wData.topics[0])||'pick a topic in step 3'}</strong></div></div>
          </div>
          ${aiCount===0 ? `
            <button class="btn btn-coral" onclick="openAIGenForTest()" style="width:100%;justify-content:center">✨ Generate Questions with AI</button>
            <div style="text-align:center;font-size:11px;color:var(--muted);margin-top:8px">Sources: topic · paste passage · upload PDF/image · YouTube link</div>
          ` : `
            <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:12px">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <div style="font-size:13px;font-weight:700;color:var(--green-d);display:flex;align-items:center;gap:6px">✓ ${aiCount} question${aiCount>1?'s':''} drafted by AI</div>
                <button class="btn btn-ghost btn-xs" onclick="openAIGenForTest()">+ Add more</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto">
                ${wData.aiGenerated.map((q,i)=>`<div style="padding:8px 10px;border:1px solid var(--border);border-radius:var(--r-md);font-size:12px;display:flex;align-items:center;gap:8px">
                  <span style="font-family:var(--mono);color:var(--muted);font-size:11px">Q${i+1}</span>
                  <span style="font-size:10px;font-weight:700;padding:1px 7px;border-radius:var(--r-pill);background:var(--coral-l);color:var(--coral-d)">${q.diff||'Medium'}</span>
                  <span style="flex:1;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${q.stem}</span>
                  <button onclick="removeAIDraft(${i})" style="border:none;background:none;cursor:pointer;color:var(--red);font-size:14px;padding:0 4px" title="Remove">✕</button>
                </div>`).join('')}
              </div>
            </div>
          `}
        </div>`:`
        <div class="callout info"><span>🤚</span><span>After creating, you'll go directly to the question picker where you can select from your <strong>${S.questions.length} questions</strong>. You can also add from the school bank.</span></div>`}`;
  }

  if(wStep===5) {
    if (!wData.instructionsEdited) wData.instructions = buildDefaultInstructions(wData);
    const cardStyle = 'border:1.5px solid var(--border);border-radius:var(--r-lg);background:var(--surface);padding:16px 18px;margin-bottom:14px';
    const cardHdr = 'font-family:var(--head);font-size:14px;font-weight:800;margin-bottom:4px;display:flex;align-items:center;gap:8px';
    const cardSub = 'font-size:11px;color:var(--muted);margin-bottom:12px';
    body.innerHTML = `
    <div style="margin-bottom:18px">
      <div style="font-family:var(--head);font-size:18px;font-weight:700;margin-bottom:4px">How will this test run?</div>
      <div style="font-size:13px;color:var(--text-2)">Set timing, behavior, what students see, and what tools are available.</div>
    </div>

    <div style="${cardStyle}">
      <div style="${cardHdr}">🕒 Schedule</div>
      <div style="${cardSub}">Choose when students get access to this test.</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${[['now','🟢','Open now','Students can start as soon as the test is created'],['date','📅','Pick a date & time','Set a specific window — students are notified automatically'],['later','💾','Save for later','I will schedule it another time']].map(([val,ic,title,desc])=>`
          <label style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:14px 12px;border:2px solid ${wData.scheduled===val?'var(--coral)':'var(--border)'};border-radius:var(--r-lg);cursor:pointer;background:${wData.scheduled===val?'var(--coral-l)':'var(--bg)'};transition:all .12s">
            <input type="radio" name="schedule" value="${val}" ${wData.scheduled===val?'checked':''} onchange="wData.scheduled='${val}';renderWizardStep()" style="display:none">
            <span style="font-size:22px;line-height:1">${ic}</span>
            <div style="font-size:13px;font-weight:700">${title}</div>
            <div style="font-size:11px;color:var(--text-2);line-height:1.4">${desc}</div>
          </label>`).join('')}
      </div>
      ${wData.scheduled==='date'?`
        <div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--border)">
          <div class="form-row-2">
            <div class="form-group"><label class="form-label">Date</label><input class="form-input" type="date" value="2026-05-14"></div>
            <div class="form-group"><label class="form-label">Start Time</label><input class="form-input" type="time" value="09:00"></div>
          </div>
          <div class="form-row-2">
            <div class="form-group"><label class="form-label">End Time</label><input class="form-input" type="time" value="10:00"></div>
            <div class="form-group"><label class="form-label">Duration per student</label><input class="form-input" type="number" value="${wData.duration}" onchange="onWizardDurationChange(this.value)"> min</div>
          </div>
        </div>`:''}
    </div>

    <div style="${cardStyle}">
      <div style="${cardHdr}">⚙️ Test conditions</div>
      <div style="${cardSub}">How the test behaves while students are taking it.</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${[
          ['shuffleQ','🔀','Shuffle question order','Questions appear in a different order for each student'],
          ['noBack','🚫↩','Students cannot go back','Once a question is answered, student cannot revisit it'],
          ['shuffleOpts','🎲','Shuffle answer options','Answer choices appear in random order'],
        ].map(([key,ic,lbl,desc])=>{
          const on = wData.conditions && wData.conditions[key];
          return `<label style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:14px 12px;border:2px solid ${on?'var(--coral)':'var(--border)'};border-radius:var(--r-lg);cursor:pointer;background:${on?'var(--coral-l)':'var(--bg)'};transition:all .12s">
            <input type="checkbox" ${on?'checked':''} onchange="toggleCondition('${key}')" style="display:none">
            <span style="font-size:22px;line-height:1">${ic}</span>
            <div style="font-size:13px;font-weight:700">${lbl}</div>
            <div style="font-size:11px;color:var(--text-2);line-height:1.4">${desc}</div>
          </label>`;
        }).join('')}
      </div>
    </div>

    <div style="${cardStyle}">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
        <div style="${cardHdr};margin-bottom:0">📝 Instructions for students</div>
        <button type="button" class="btn btn-ghost btn-xs" onclick="resetInstructionsToDefault()" ${wData.instructionsEdited?'':'style="visibility:hidden"'}>↺ Reset to default</button>
      </div>
      <div style="${cardSub}">Students see this on a splash screen before the test begins. We pre-fill it based on test type — edit anything you like.</div>
      <textarea id="wizard-instructions" oninput="onInstructionsInput(this.value)" style="width:100%;min-height:140px;padding:12px 14px;border:1.5px solid var(--border);border-radius:var(--r-md);font-family:inherit;font-size:13px;line-height:1.55;color:var(--text);background:var(--bg);resize:vertical">${escInstructions(wData.instructions)}</textarea>
      <div id="instructions-status" style="font-size:11px;color:var(--muted);margin-top:6px">${wData.instructionsEdited?'Custom — edited by you':'Default for ' + (TEST_TYPES.find(t=>t.id===wData.type)?.name || 'this test type')}</div>
    </div>

    <div style="${cardStyle}">
      <div style="${cardHdr}">♿ Accessibility & accommodations <span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;font-size:9px;font-weight:800;padding:2px 7px;border-radius:var(--r-pill);letter-spacing:.05em">NEW</span></div>
      <div style="${cardSub}">Tools students can use during the test. You decide which are available — students opt in per-session.</div>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">
        ${[
          ['tts','🔊','Read-aloud (TTS)','Students tap 🔊 to hear the question stem read out'],
          ['dyslexiaFont','🔤','Dyslexia-friendly font','Students can switch to a dyslexia-friendly typeface'],
          ['contrast','🌓','High-contrast mode','Stronger borders + darker text for visual clarity'],
          ['translations','🌐','Show translations','If translations exist on a question, students can switch language'],
        ].map(([id,ic,title,desc])=>{
          const on = wData.accessibility && wData.accessibility[id];
          return `<label style="display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border:1.5px solid ${on?'var(--coral)':'var(--border)'};border-radius:var(--r-md);cursor:pointer;background:${on?'var(--coral-s)':'var(--bg)'};transition:all .12s">
            <input type="checkbox" ${on?'checked':''} onchange="toggleAccessibility('${id}')" style="width:16px;height:16px;accent-color:var(--coral);margin-top:2px;flex-shrink:0">
            <span style="font-size:18px;flex-shrink:0;line-height:1.2">${ic}</span>
            <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:700">${title}</div><div style="font-size:11px;color:var(--text-2);margin-top:2px;line-height:1.4">${desc}</div></div>
          </label>`;
        }).join('')}
      </div>
    </div>`;
  }

  if(wStep===6) {
    const sectionCount = wData.sections.includes('Grade 5A')&&wData.sections.includes('Grade 5B')?58:wData.sections.includes('Grade 5A')?28:30;
    const typeLabel = TEST_TYPES.find(t=>t.id===wData.type)?.name||'Custom Test';
    body.innerHTML = `
      <div style="margin-bottom:18px"><div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">Review & Create</div><div style="font-size:13px;color:var(--text-2)">Everything looks right? Hit Create Test and you're done.</div></div>
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-xl);overflow:hidden;margin-bottom:16px">
        ${[
          ['Test Type', typeLabel],
          ['For', `${wData.sections.join(', ')||'—'} · ${sectionCount} students`],
          ['Topics', wData.topics.join(', ')||'Not selected'],
          ['Curriculum', (() => {
            const ids = wData.chapterIds || [];
            if (!ids.length) return 'No chapters mapped';
            const totalLOs = ids.reduce((a, cid) => a + (typeof curriGetLOsForChapter==='function' ? curriGetLOsForChapter(cid).length : 0), 0);
            const fw = (typeof curriGetFramework==='function') ? curriGetFramework(wData.frameworkTab) : null;
            return `${ids.length} chapter${ids.length===1?'':'s'} · ${totalLOs} LOs (${fw?fw.short:''})`;
          })()],
          ['Build method', wData.buildMethod==='pick'?'Pick questions myself':wData.buildMethod==='template'?'Use a template':wData.buildMethod==='ai'?'✨ Generated with AI':'System suggests'],
          ['Accessibility', typeof accSummary==='function' ? accSummary(wData.accessibility) : 'Default'],
          ['Schedule', wData.scheduled==='now'?'Open immediately':wData.scheduled==='later'?'Save as draft':'Scheduled: May 14, 09:00–10:00'],
          ['Duration', `${wData.duration} min per student`],
          ['Instructions', wData.instructionsEdited ? '✎ Custom — edited' : `Default (${TEST_TYPES.find(t=>t.id===wData.type)?.name || 'test type'})`],
        ].map(([k,v])=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px;border-bottom:1px solid var(--border)"><span style="font-size:13px;color:var(--text-2)">${k}</span><span style="font-size:13px;font-weight:700">${v}</span></div>`).join('')}
        <div style="padding:12px 18px;border-bottom:1px solid var(--border);background:var(--bg)">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2);font-family:var(--head);margin-bottom:6px">Student-facing instructions preview</div>
          <div style="font-size:12px;line-height:1.6;color:var(--text);white-space:pre-wrap;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px;max-height:160px;overflow-y:auto">${wData.instructions ? escInstructions(wData.instructions) : '<span style="color:var(--muted);font-style:italic">No instructions set — go back to Step 5 to add some.</span>'}</div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px"><span style="font-size:13px;color:var(--text-2)">Questions</span>${(wData.buildMethod==='ai'&&wData.aiGenerated&&wData.aiGenerated.length)?`<span style="font-size:13px;font-weight:700;color:var(--green-d)">✓ ${wData.aiGenerated.length} drafted by AI — ready to go</span>`:`<span style="font-size:13px;font-weight:700;color:var(--amber)">⚠ Not yet assembled — you'll pick after creating</span>`}</div>
      </div>
      <div class="callout success"><span>✅</span><span>After creating, students in ${wData.sections.join(' & ')||'selected classes'} will be notified when the test opens.</span></div>`;
  }
}

function setTypeDefaults(id) {
  const defaults={quiz:{q:'5–15',dur:20},chapter:{q:'15–25',dur:45},fortnightly:{q:'25–40',dur:70},unit:{q:'20–30',dur:60},term:{q:'40–60',dur:110},custom:{q:'Custom',dur:null}};
  const d=defaults[id]||{}; wData.duration=d.dur||40;
  refreshInstructionsIfDefault();
  const el=document.getElementById('type-defaults');
  if(el){el.style.display='block';el.innerHTML=`Defaults: <strong>${d.q} questions</strong> · <strong>${d.dur||'—'} min</strong>`;}
}
function toggleSection(key,el){
  if(wData.sections.includes(key))wData.sections=wData.sections.filter(s=>s!==key);
  else wData.sections.push(key);
  el.classList.toggle('selected',wData.sections.includes(key));
  const count=wData.sections.includes('Grade 5A')&&wData.sections.includes('Grade 5B')?58:wData.sections.includes('Grade 5A')?28:30;
  const sum=document.getElementById('audience-summary');
  if(sum)sum.innerHTML=wData.sections.length?`👩‍🎓 ${count} students will receive this test`:'⬆️ Select at least one class above';
}
function toggleTopic(tp,lbl){
  if(wData.topics.includes(tp))wData.topics=wData.topics.filter(t=>t!==tp);
  else wData.topics.push(tp);
  const checked=wData.topics.includes(tp);
  lbl.style.background=checked?'var(--coral-l)':'var(--surface)';
  lbl.style.borderColor=checked?'var(--coral)':'var(--border)';
  lbl.style.color=checked?'var(--coral-d)':'';
  lbl.querySelector('input').checked=checked;
  lbl.childNodes[1].textContent=checked?`✓ ${tp}`:` ${tp}`;
  const pg=document.querySelector('#create-wizard-body>div:last-child strong');
  if(pg)pg.textContent=wData.topics.length?wData.topics.join(', '):'None yet';
}
function wizardNext(){
  if(wStep===2&&wData.sections.length===0){toast('Please select at least one class','error');return;}
  if(wStep===W_TOTAL){createTest();return;}
  wStep=Math.min(wStep+1,W_TOTAL); renderWizardStep();
}
function wizardPrev(){wStep=Math.max(wStep-1,1);renderWizardStep();}
function createTest(){
  const aiQs = (wData.buildMethod==='ai' ? (wData.aiGenerated||[]) : []);
  const aiCount = aiQs.length;
  const stage = wData.scheduled==='now'?'live':wData.scheduled==='later'?'draft':'scheduled';
  const t={id:'t'+Date.now(),name:`${TEST_TYPES.find(x=>x.id===wData.type)?.name||'New Test'} — ${new Date().toLocaleDateString('en-IN',{month:'short',day:'numeric'})}`,stage,subject:'Mathematics',grade:wData.sections.join(' & ')||'Grade 5',qCount:aiCount,duration:wData.duration,topics:wData.topics,chapterIds:(wData.chapterIds||[]).slice(),conditions:Object.assign({},wData.conditions||{}),accessibility:wData.accessibility,instructions:wData.instructions||'',instructionsEdited:!!wData.instructionsEdited};
  if (wData.buildMethod==='ai') t.builtBy='ai';
  S.tests.push(t);
  if (aiCount>0) {
    if (!S.testDrafts) S.testDrafts = {};
    S.testDrafts[t.id] = aiQs.map((q,i)=>({
      id:'aiq-'+t.id+'-'+i,
      type: ({'mcq-sc':'MCQ','mcq-mc':'MCQ','fib':'Fill in Blank','mtf':'Match the Following','short':'Short Answer','tf':'True/False'})[q.type]||q.type,
      stem:q.stem, diff:q.diff||'Medium', topic:q.topic||(wData.topics&&wData.topics[0])||'General',
      _aiSource:true
    }));
  }
  saveState(S);
  const msg = aiCount>0
    ? `✅ Test created with ${aiCount} AI-drafted question${aiCount>1?'s':''}!`
    : '✅ Test created! Students will be notified when it opens.';
  toast(msg,'success');
  setTimeout(()=>navTo('my-tests'),1200);
}

