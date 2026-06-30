/* ══ BLUEPRINTS — ctp-02 §2.6 Blueprint Builder ══
   Authoring surface for reusable sampling plans. Page route id stays 'templates' for
   compatibility with the rest of the prototype; user-facing label is "Blueprints". */

const BP_PURPOSES = ['Diagnostic','Formative','Summative','Practice','Baseline','Midline','Endline','Mock Board'];
const BP_CADENCES = ['Daily','Weekly','Fortnightly','Monthly','Quarterly','Term','Annual','Ad-hoc'];
const BP_BLOOMS   = ['Remember','Understand','Apply','Analyse','Evaluate','Create'];
const BP_DIFFS    = ['Easy','Medium','Hard'];
const BP_TYPES    = ['MCQ']; // v1 MCQ only (ctp-01 expansion lights others up)
const BP_SCOPES = [
  {id:'private', label:'Private — only me'},
  {id:'school',  label:'School — visible to my school'},
  {id:'group',   label:'Group — visible to my school group'},
  {id:'shared',  label:'Shared — System-wide'},
];
const BP_SHARING_MODELS = [
  {id:'direct-copy',   label:'Direct copy',     desc:'Consumers fork an independent copy. Source and copy diverge after fork.'},
  {id:'subscribe',     label:'Subscribe',       desc:'Consumers receive auto-propagated updates. Unsubscribe converts to a copy.'},
  {id:'group-managed', label:'Group-managed',   desc:'Locked at consumer. Group Curriculum Admin only; group scope only.'},
];

// §2.6.2 named system templates (starting points; fully editable after applying)
const BP_SYSTEM_TEMPLATES = [
  {id:'sys-baseline',    name:'Baseline Test',  purpose:'Baseline',  cadence:'Ad-hoc',      duration:30, blurb:'20 Qs · mixed difficulty · cross-grade · Bloom mixed'},
  {id:'sys-midline',     name:'Midline Test',   purpose:'Midline',   cadence:'Term',        duration:40, blurb:'25 Qs · balanced difficulty · anchors pinned · Bloom mixed'},
  {id:'sys-endline',     name:'Endline Test',   purpose:'Endline',   cadence:'Term',        duration:40, blurb:'25 Qs · anchored to Baseline · Bloom emphasis on Apply / Analyse'},
  {id:'sys-quarterly',   name:'Quarterly Exam', purpose:'Summative', cadence:'Quarterly',   duration:90, blurb:'40 Qs · full chapter coverage · E30 / M50 / H20 · Bloom mix'},
  {id:'sys-unit',        name:'Unit Test',      purpose:'Formative', cadence:'Ad-hoc',      duration:30, blurb:'15 Qs · single chapter · Understand + Apply bias'},
  {id:'sys-monthly',     name:'Monthly Test',   purpose:'Summative', cadence:'Monthly',     duration:60, blurb:'25 Qs · 2–3 chapters · E30 / M50 / H20'},
  {id:'sys-fortnightly', name:'Fortnightly',    purpose:'Formative', cadence:'Fortnightly', duration:30, blurb:'10–15 Qs · two recent chapters · E40 / M40 / H20'},
  {id:'sys-weekly',      name:'Weekly Quiz',    purpose:'Formative', cadence:'Weekly',      duration:15, blurb:'5–10 Qs · last week\'s chapter · recall-focused'},
];

// Bloom is mandatory for any cell in a school+ blueprint per §2.6.2 validations
function bpBloomRequired(scope){ return scope && scope !== 'private'; }

// ═══════════════════ LIBRARY VIEW ═══════════════════

function renderTemplates(){
  const me = (typeof user !== 'undefined' && user && user.name) || 'You';
  const mine   = (S.templates || []).filter(t => (t.owner || me) === me);
  const shared = (S.templates || []).filter(t => (t.owner || me) !== me);

  document.getElementById('templates-root').innerHTML = `
    <div class="section-label">My Blueprints (${mine.length})</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:24px">
      ${mine.map(t => bpMineCard(t)).join('')}
      <div style="border:2px dashed var(--border);border-radius:var(--r-lg);padding:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer;transition:all .12s" onclick="bpOpenTemplatePicker()" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
        <div style="font-size:28px">＋</div>
        <div style="font-size:13px;font-weight:700;color:var(--text-2)">New Blueprint</div>
        <div style="font-size:11px;color:var(--muted);text-align:center">Start blank or from a named template</div>
      </div>
    </div>

    <div class="section-label">Shared Blueprints (${shared.length})</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">
      ${shared.length ? shared.map(t => bpSharedCard(t)).join('') :
        `<div style="grid-column:1/-1;color:var(--muted);font-size:13px;padding:24px;text-align:center;border:1.5px dashed var(--border);border-radius:var(--r-lg)">No blueprints shared with you yet.</div>`}
    </div>
  `;
}

function bpMineCard(t){
  const sm = BP_SHARING_MODELS.find(x => x.id === t.sharing_model) || {label:'—'};
  const versionCount = (t.versions||[]).length;
  return `
    <div class="card" style="cursor:default">
      <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px">
        <div style="font-size:24px">🔷</div>
        <div style="flex:1;min-width:0">
          <div style="font-family:var(--head);font-size:14px;font-weight:700;display:flex;align-items:center;gap:6px">
            <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.name}</span>
            <span title="${versionCount?`${versionCount} prior version${versionCount>1?'s':''}`:'No prior versions'}" onclick="event.stopPropagation();bpOpenVersionHistory('${t.id}')" style="cursor:pointer;background:var(--bg);border:1px solid var(--border);padding:1px 6px;border-radius:var(--r-pill);font-family:var(--mono);font-size:10px;font-weight:800;color:var(--text-2)">v${t.version||1}</span>
          </div>
          <div style="font-size:11px;color:var(--muted);margin-top:2px">${t.purpose} · ${t.cadence} · ${t.duration} min</div>
        </div>
      </div>
      <div style="font-size:12px;color:var(--text-2);margin-bottom:8px">${t.qCount} Qs · ${t.mix}</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px">${(t.topics||[]).map(tp => `<span class="tag">${tp}</span>`).join('')}</div>
      <div style="display:flex;align-items:center;gap:6px;font-size:10px;color:var(--muted);margin-bottom:12px;font-family:var(--head);text-transform:uppercase;letter-spacing:.05em">
        <span>${bpScopeChip(t.scope)}</span>
        <span>·</span>
        <span>${sm.label}</span>
        <span>·</span>
        <span>Used ${t.timesUsed||0}× · Last ${t.lastUsed||'—'}</span>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-coral btn-sm" onclick="bpUseInTest('${t.id}')">Use in New Test</button>
        <button class="btn btn-ghost btn-sm" onclick="editTemplate('${t.id}')">Edit</button>
      </div>
    </div>`;
}

function bpSharedCard(t){
  const sm = BP_SHARING_MODELS.find(x => x.id === t.sharing_model) || {label:'—'};
  const locked = t.sharing_model === 'group-managed' || t.locked;
  const versionCount = (t.versions||[]).length;
  return `
    <div class="card" style="cursor:default;${locked ? 'background:linear-gradient(135deg,#FFFBEB,#FFF8F5)' : ''}">
      <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px">
        <div style="font-size:24px">${locked ? '🔒' : '🏫'}</div>
        <div style="flex:1;min-width:0">
          <div style="font-family:var(--head);font-size:14px;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1">${t.name}</span>
            ${locked ? `<span style="font-size:9px;font-weight:800;background:var(--amber-l);color:#92400E;padding:2px 6px;border-radius:var(--r-pill);letter-spacing:.05em">LOCKED</span>` : ''}
            <span title="${versionCount?`${versionCount} prior version${versionCount>1?'s':''}`:'No prior versions'}" onclick="event.stopPropagation();bpOpenVersionHistory('${t.id}')" style="cursor:pointer;background:var(--surface);border:1px solid var(--border);padding:1px 6px;border-radius:var(--r-pill);font-family:var(--mono);font-size:10px;font-weight:800;color:var(--text-2)">v${t.version||1}</span>
          </div>
          <div style="font-size:11px;color:var(--muted);margin-top:2px">Shared by ${t.sharedBy || t.owner}</div>
        </div>
      </div>
      <div style="font-size:12px;color:var(--text-2);margin-bottom:6px">${t.purpose} · ${t.cadence} · ${t.duration} min</div>
      <div style="font-size:12px;color:var(--text-2);margin-bottom:10px">${t.qCount} Qs · ${t.mix}</div>
      <div style="display:flex;align-items:center;gap:6px;font-size:10px;color:var(--muted);margin-bottom:12px;font-family:var(--head);text-transform:uppercase;letter-spacing:.05em">
        <span>${bpScopeChip(t.scope)}</span>
        <span>·</span>
        <span>${sm.label}${t.subscribed ? ' · subscribed' : ''}</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-coral btn-sm" onclick="bpUseInTest('${t.id}')">Use in New Test</button>
        ${locked
          ? `<button class="btn btn-ghost btn-sm" onclick="toast('Group-managed blueprints are read-only at the consumer','info')">View</button>`
          : t.sharing_model === 'subscribe'
            ? (t.subscribed
                ? `<button class="btn btn-ghost btn-sm" onclick="bpUnsubscribe('${t.id}')">Unsubscribe</button>`
                : `<button class="btn btn-ghost btn-sm" onclick="bpSubscribe('${t.id}')">Subscribe</button>`)
            : `<button class="btn btn-ghost btn-sm" onclick="bpFork('${t.id}')">Fork to my library</button>`}
      </div>
    </div>`;
}

function bpScopeChip(scope){
  const map = {private:'PRIVATE', school:'SCHOOL', group:'GROUP', shared:'SYSTEM-WIDE'};
  return map[scope] || (scope || '').toUpperCase();
}

function bpSubscribe(id){
  const t = S.templates.find(x => x.id === id);
  if (!t) return;
  t.subscribed = true;
  saveState(S);
  toast(`Subscribed to "${t.name}" — updates auto-propagate`, 'success');
  renderTemplates();
}

function bpUnsubscribe(id){
  const t = S.templates.find(x => x.id === id);
  if (!t) return;
  t.subscribed = false;
  saveState(S);
  toast(`Unsubscribed — converted to a copy at the current version`, 'info');
  renderTemplates();
}

function bpFork(id){
  const src = S.templates.find(x => x.id === id);
  if (!src) return;
  const me = (typeof user !== 'undefined' && user && user.name) || 'You';
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = 'bp' + Date.now();
  copy.name = src.name + ' (copy)';
  copy.owner = me;
  copy.scope = 'private';
  copy.sharing_model = 'direct-copy';
  delete copy.sharedBy; delete copy.locked; delete copy.subscribed;
  copy.timesUsed = 0; copy.lastUsed = '—';
  S.templates.unshift(copy);
  saveState(S);
  toast(`Forked "${src.name}" into your library`, 'success');
  renderTemplates();
}

// ═══════════════════ TEMPLATE PICKER (system starting points) ═══════════════════

function bpOpenTemplatePicker(){
  const id = 'bp-template-picker';
  let el = document.getElementById(id);
  if (!el){
    el = document.createElement('div');
    el.className = 'modal-overlay';
    el.id = id;
    document.body.appendChild(el);
  }
  el.innerHTML = `
    <div class="modal" style="width:760px;max-width:96vw;max-height:88vh">
      <div class="modal-hdr">
        <div>
          <div class="modal-title">Start a new blueprint</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">Pick a named template as a starting shape — fully editable after applying</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('${id}').classList.remove('open')">✕ Close</button>
      </div>
      <div class="modal-body" style="max-height:70vh">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
          ${BP_SYSTEM_TEMPLATES.map(s => `
            <div style="border:1.5px solid var(--border);border-radius:var(--r-md);padding:12px 14px;cursor:pointer;transition:all .12s" onclick="bpApplyTemplate('${s.id}')" onmouseover="this.style.borderColor='var(--coral)';this.style.background='var(--bg)'" onmouseout="this.style.borderColor='var(--border)';this.style.background='transparent'">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
                <div style="font-family:var(--head);font-size:13px;font-weight:700">${s.name}</div>
                <div style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em">${s.cadence}</div>
              </div>
              <div style="font-size:11px;color:var(--text-2)">${s.blurb}</div>
            </div>`).join('')}
        </div>
        <div style="border-top:1px dashed var(--border);padding-top:12px;display:flex;justify-content:space-between;align-items:center">
          <div style="font-size:12px;color:var(--muted)">Or skip templates and define everything yourself.</div>
          <button class="btn btn-ghost btn-sm" onclick="bpStartBlank()">Start blank →</button>
        </div>
      </div>
    </div>`;
  el.classList.add('open');
}

function bpApplyTemplate(sysId){
  const s = BP_SYSTEM_TEMPLATES.find(x => x.id === sysId);
  if (!s) return;
  S._newTemplate = {
    name: '',
    purpose: s.purpose, cadence: s.cadence, duration: s.duration, placement: '',
    curriculum: 'NCERT-LO-2017', grade: 'Grade 5', subject: 'Mathematics',
    scope: 'private', sharing_model: 'direct-copy',
    cells: [
      {chapterId:'', topic:'', subtopic:'', bloom:'',         diff:'Medium', type:'MCQ', marks:1, count:5},
    ],
    _startedFromTemplate: s.name,
  };
  const el = document.getElementById('bp-template-picker');
  if (el) el.classList.remove('open');
  navTo('create-template');
}

function bpStartBlank(){
  S._newTemplate = bpEmptyBlueprint();
  const el = document.getElementById('bp-template-picker');
  if (el) el.classList.remove('open');
  navTo('create-template');
}

function bpEmptyBlueprint(){
  return {
    name:'', purpose:'Formative', cadence:'Fortnightly', duration:30, placement:'',
    curriculum:'NCERT-LO-2017', grade:'Grade 5', subject:'Mathematics',
    scope:'private', sharing_model:'direct-copy',
    cells:[{chapterId:'', topic:'', subtopic:'', bloom:'', diff:'Medium', type:'MCQ', marks:1, count:5}],
    bankSources:['private','school'], bilingualRequired:false, anchorSet:'none', crossGrade:'on-grade',
  };
}

const BP_BANK_SOURCES = [
  {id:'private', label:'My private bank',  hint:'Questions I authored'},
  {id:'school',  label:'School bank',      hint:'Curated by school admin'},
  {id:'group',   label:'Group bank',       hint:'Curated by group admin'},
  {id:'system',      label:'System content bank',  hint:'Programme content'},
];
const BP_ANCHOR_SETS = [
  {id:'none',     label:'No anchor pinning'},
  {id:'baseline', label:'Baseline anchors'},
  {id:'midline',  label:'Midline anchors'},
  {id:'endline',  label:'Endline anchors (auto-pinned from Baseline family)'},
];
const BP_CROSS_GRADE = [
  {id:'on-grade',  label:'Only this grade',          hint:'Sample only from selected grade'},
  {id:'n-minus-1', label:'Allow n-1 (remediation)',  hint:'Pull in prior-grade questions for support cells'},
  {id:'n-plus-1',  label:'Allow n+1 (stretch)',      hint:'Pull in next-grade questions for advanced cells'},
  {id:'flex',      label:'Both n-1 and n+1',          hint:'Maximum flexibility'},
];

// Legacy entry point (sidebar / page header "+ New Blueprint" button)
function showCreateTemplate(){ bpOpenTemplatePicker(); }

function editTemplate(id){
  const t = S.templates.find(x => x.id === id);
  if (!t) return;
  if (t.locked && !isGCA()){
    toast('Group-managed blueprints are read-only — editing requires Group Curriculum Admin', 'info');
    return;
  }
  S._newTemplate = JSON.parse(JSON.stringify(t));
  navTo('create-template');
}

// ═══════════════════ BUILDER ═══════════════════

function renderCreateTemplate(){
  const nt = S._newTemplate || bpEmptyBlueprint();
  const root = document.getElementById('create-template-root');
  if (!root) return;

  const startedFrom = nt._startedFromTemplate
    ? `<div class="callout info" style="margin-bottom:12px"><span>📋</span><span>Started from template <strong>${nt._startedFromTemplate}</strong> — metadata pre-filled. Edit anything below; the original template is unchanged.</span></div>`
    : '';

  const existing = nt.id ? S.templates.find(x => x.id === nt.id) : null;
  const versionCount = (existing && existing.versions) ? existing.versions.length : 0;
  const versionBar = existing
    ? `<div style="display:flex;align-items:center;justify-content:space-between;background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-md);padding:8px 14px;margin-bottom:12px;font-size:12px">
        <div style="display:flex;align-items:center;gap:10px">
          <span style="font-family:var(--head);font-weight:700;color:var(--text-2)">Editing existing blueprint</span>
          <span style="background:var(--surface);border:1px solid var(--border);padding:2px 8px;border-radius:var(--r-pill);font-family:var(--mono);font-size:11px;font-weight:700">v${(existing.version||1)}</span>
          ${versionCount ? `<span style="color:var(--muted)">${versionCount} prior version${versionCount>1?'s':''}</span>` : '<span style="color:var(--muted)">No prior versions</span>'}
        </div>
        <button class="btn btn-ghost btn-xs" onclick="bpOpenVersionHistory('${existing.id}')" ${versionCount?'':'disabled'}>📜 Version history</button>
      </div>`
    : '';

  root.innerHTML = `
    ${startedFrom}
    ${versionBar}

    <!-- Metadata panel (§2.6.2 A) -->
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-xl);padding:16px 18px;margin-bottom:16px">
      <div style="font-family:var(--head);font-size:13px;font-weight:700;margin-bottom:12px;display:flex;align-items:center;gap:8px">
        <span>Blueprint metadata</span>
        <span style="font-size:10px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.05em">ctp-02 §2.6</span>
      </div>

      <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:12px;margin-bottom:10px">
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Blueprint name *</label>
          <input class="form-input" id="tpl-name" placeholder="e.g. Fortnightly Maths — Term 1" value="${nt.name||''}">
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Curriculum *</label>
          <select class="form-input" id="tpl-curriculum" onchange="bpOnMetaChange()">
            ${CURRI_FRAMEWORKS.map(fw => `<option value="${fw.id}" ${nt.curriculum===fw.id?'selected':''}>${fw.label}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Grade *</label>
          <select class="form-input" id="tpl-grade" onchange="bpOnMetaChange()">
            ${['Grade 5','Grade 6'].map(g => `<option ${nt.grade===g?'selected':''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Subject *</label>
          <select class="form-input" id="tpl-subject" onchange="bpOnMetaChange()">
            ${['Mathematics','Science','English'].map(s => `<option ${nt.subject===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 2fr;gap:12px;margin-bottom:10px">
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Purpose *</label>
          <select class="form-input" id="tpl-purpose">
            ${BP_PURPOSES.map(p => `<option ${nt.purpose===p?'selected':''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Cadence *</label>
          <select class="form-input" id="tpl-cadence">
            ${BP_CADENCES.map(c => `<option ${nt.cadence===c?'selected':''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Duration (min) *</label>
          <input class="form-input" id="tpl-duration" type="number" min="5" max="240" value="${nt.duration||30}">
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Placement</label>
          <input class="form-input" id="tpl-placement" placeholder="e.g. Term 1 Week 4 · Pre-Diwali" value="${nt.placement||''}">
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 3fr;gap:12px;align-items:start">
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Scope *</label>
          <select class="form-input" id="tpl-scope" onchange="bpOnScopeChange()">
            ${BP_SCOPES.map(s => `<option value="${s.id}" ${nt.scope===s.id?'selected':''}>${s.label}</option>`).join('')}
          </select>
          <div id="tpl-scope-note" style="font-size:11px;color:var(--muted);margin-top:6px">${bpScopeNote(nt.scope)}</div>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Sharing model *</label>
          <div id="tpl-sharing-radios" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:4px">
            ${BP_SHARING_MODELS.map(sm => bpSharingRadio(sm, nt)).join('')}
          </div>
          <div id="tpl-sharing-note" style="font-size:11px;color:var(--muted);margin-top:6px">${bpSharingNote(nt)}</div>
        </div>
      </div>
    </div>

    <!-- Coverage heatmap (§2.6.4) -->
    ${bpRenderCoverageHeatmap(nt)}

    <!-- Advanced sampling options (§2.6.2 bank-source policy + cross-cutting filters) -->
    ${bpRenderAdvancedPanel(nt)}

    <!-- Cells (§2.6.2 B) -->
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-xl);overflow:hidden;margin-bottom:16px">
      <div style="padding:14px 18px;background:var(--bg);border-bottom:1.5px solid var(--border);display:flex;align-items:center;justify-content:space-between">
        <div style="font-family:var(--head);font-size:14px;font-weight:700">Question Mix (cells)</div>
        <div style="font-size:12px;color:var(--text-2)">Total: <strong id="tpl-total">${bpTotalQs(nt.cells)} questions · ${bpTotalMarks(nt.cells)} marks</strong></div>
      </div>
      <div style="overflow-x:auto">
        <table class="template-cell-table" id="tpl-cell-table">
          <thead><tr>
            <th>#</th>
            <th>Chapter *</th>
            <th>Topic</th>
            <th>Subtopic</th>
            <th id="tpl-th-bloom">Bloom${bpBloomRequired(nt.scope)?' *':''}</th>
            <th>Difficulty *</th>
            <th>Type *</th>
            <th>Marks *</th>
            <th>Count *</th>
            <th>Fill rate</th>
            <th></th>
          </tr></thead>
          <tbody id="tpl-cell-body">
            ${nt.cells.map((c,i) => bpCellRow(c, i, nt)).join('')}
          </tbody>
        </table>
      </div>
      <div style="padding:12px 18px;border-top:1px dashed var(--border)">
        <button class="btn btn-ghost btn-sm" onclick="bpAddCell()">+ Add cell</button>
      </div>
    </div>

    <div class="callout info" style="margin-bottom:16px">
      <span>💡</span>
      <span><strong>Bloom</strong> is required for cells in <em>School</em>, <em>Group</em>, and <em>Shared</em> blueprints (§2.6.2). <strong>Fill rate</strong> shows how many questions in your bank match each cell — low fill rate means you may need to author more questions before assembling tests from this blueprint.</span>
    </div>

    ${(function(){
      const cells = nt.cells || [];
      const missing = bpBloomRequired(nt.scope) ? cells.filter(c => !c.bloom).length : 0;
      if (!missing) return '';
      return `<div class="callout warning" style="margin-bottom:16px;display:flex;align-items:center;gap:10px">
        <span>⚠️</span>
        <span><strong>${missing} of ${cells.length} cell${cells.length===1?'':'s'}</strong> need${missing===1?'s':''} a Bloom level before this blueprint can be saved at <em>${nt.scope}</em> scope. Pick Bloom in the rows highlighted red below, or switch the scope to Private if you're still drafting.</span>
      </div>`;
    })()}

    <div style="display:flex;gap:10px;justify-content:flex-end">
      <button class="btn btn-ghost" onclick="bpExitGuard()">Cancel</button>
      <button class="btn btn-ghost btn-sm" onclick="toast('Blueprint saved as draft','info')">Save as draft</button>
      ${(function(){
        const missing = bpBloomRequired(nt.scope) ? (nt.cells||[]).filter(c => !c.bloom).length : 0;
        const disabled = missing > 0;
        return `<button class="btn btn-coral" onclick="bpSave()" ${disabled?'disabled title="Fill in the missing Bloom levels above"':''} style="${disabled?'opacity:.55;cursor:not-allowed':''}">Save blueprint →</button>`;
      })()}
    </div>
  `;
}

function bpSharingRadio(sm, nt){
  const gcaGated = sm.id === 'group-managed';
  const disabled = gcaGated && !isGCA();
  const selected = nt.sharing_model === sm.id;
  const reason = disabled ? 'Requires Group Curriculum Admin role' : '';
  return `
    <label title="${reason}" style="display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1.5px solid ${selected?'var(--coral)':'var(--border)'};border-radius:var(--r-md);cursor:${disabled?'not-allowed':'pointer'};opacity:${disabled?0.55:1};background:${selected?'var(--coral-l, #FFF8F5)':'var(--surface)'};transition:all .12s">
      <div style="display:flex;align-items:center;gap:8px">
        <input type="radio" name="tpl-sharing" value="${sm.id}" ${selected?'checked':''} ${disabled?'disabled':''} onchange="bpOnSharingChange('${sm.id}')" style="margin:0">
        <span style="font-family:var(--head);font-size:12px;font-weight:700">${sm.label}</span>
        ${gcaGated ? `<span style="font-size:9px;font-weight:800;background:var(--amber-l);color:#92400E;padding:1px 6px;border-radius:var(--r-pill);letter-spacing:.05em">GCA</span>` : ''}
      </div>
      <div style="font-size:11px;color:var(--muted);line-height:1.4">${sm.desc}</div>
    </label>`;
}

function bpScopeNote(scope){
  const notes = {
    private: 'Only you can see this blueprint. Bloom is optional on cells.',
    school:  'Visible to everyone in your school. Bloom is mandatory on every cell.',
    group:   'Visible to every school in your group. Bloom mandatory; group-managed sharing available.',
    shared:  'Visible System-wide. Bloom mandatory on every cell.',
  };
  return notes[scope] || '';
}

function bpSharingNote(nt){
  if (nt.sharing_model === 'group-managed' && nt.scope !== 'group') {
    return '⚠ Group-managed requires Group scope. Selecting it will switch scope to Group.';
  }
  if (nt.sharing_model === 'subscribe' && nt.scope === 'private') {
    return '⚠ Subscribe needs at least School scope so others can subscribe.';
  }
  return '';
}

function bpCellRow(c, i, nt){
  const chapters = bpAvailableChapters(nt);
  const bloomNeeded = bpBloomRequired(nt.scope);
  const fill = bpFillRate(c);
  const fillCls = fill >= 80 ? 'full' : fill >= 50 ? 'part' : 'none';
  const bloomMissing = bloomNeeded && !c.bloom;
  return `
    <tr id="tpl-row-${i}" data-row="${i}">
      <td style="color:var(--muted);font-family:var(--mono);font-size:11px;text-align:center">${i+1}</td>
      <td>
        <select class="cell-select" data-f="chapterId" onchange="bpOnCellChange(${i})" style="min-width:160px">
          <option value="">— Pick chapter —</option>
          ${chapters.map(ch => `<option value="${ch.chapterId}" ${c.chapterId===ch.chapterId?'selected':''}>${ch.name}</option>`).join('')}
        </select>
      </td>
      <td><input class="cell-input" data-f="topic" placeholder="(any)" value="${(c.topic||'').replace(/"/g,'&quot;')}" onchange="bpOnCellChange(${i})" style="min-width:130px"></td>
      <td><input class="cell-input" data-f="subtopic" placeholder="(any)" value="${(c.subtopic||'').replace(/"/g,'&quot;')}" onchange="bpOnCellChange(${i})" style="min-width:110px"></td>
      <td>
        <select class="cell-select" data-f="bloom" onchange="bpOnCellChange(${i})" style="border-color:${bloomMissing?'var(--red)':'var(--border)'}">
          <option value="">${bloomNeeded?'— Required —':'— Any —'}</option>
          ${BP_BLOOMS.map(b => `<option ${c.bloom===b?'selected':''}>${b}</option>`).join('')}
        </select>
      </td>
      <td>
        <select class="cell-select" data-f="diff" onchange="bpOnCellChange(${i})">
          ${BP_DIFFS.map(d => `<option ${c.diff===d?'selected':''}>${d}</option>`).join('')}
          <option ${c.diff==='Any'?'selected':''}>Any</option>
        </select>
      </td>
      <td>
        <select class="cell-select" data-f="type" onchange="bpOnCellChange(${i})">
          ${BP_TYPES.map(t => `<option ${c.type===t?'selected':''}>${t}</option>`).join('')}
        </select>
      </td>
      <td><input class="cell-count" data-f="marks" type="number" min="1" max="10" value="${c.marks||1}" onchange="bpOnCellChange(${i})"></td>
      <td><input class="cell-count" data-f="count" type="number" min="1" max="40" value="${c.count||5}" onchange="bpOnCellChange(${i})"></td>
      <td>
        <div style="display:flex;align-items:center;gap:6px">
          <div style="flex:1;height:8px;background:var(--border);border-radius:4px;overflow:hidden;min-width:50px"><div style="height:100%;width:${fill}%;background:${fill>=80?'var(--green)':fill>=50?'var(--amber)':'var(--red)'};border-radius:4px"></div></div>
          <span class="fill-pill ${fillCls}">${fill}%</span>
        </div>
      </td>
      <td><button class="btn btn-ghost btn-xs" style="color:var(--red)" onclick="bpRemoveCell(${i})">✕</button></td>
    </tr>`;
}

function bpAvailableChapters(nt){
  if (typeof curriGetChaptersForGrade !== 'function') return [];
  return curriGetChaptersForGrade(nt.curriculum, nt.grade, nt.subject) || [];
}

function bpFillRate(c){
  // Prototype heuristic — count questions in S.questions whose chapter / diff / type matches the cell.
  const qs = S.questions || [];
  const candidates = qs.filter(q =>
    (!c.chapterId || q.chapterId === c.chapterId) &&
    (c.diff === 'Any' || !c.diff || (q.diff || '').toLowerCase() === c.diff.toLowerCase()) &&
    (!c.type || c.type === 'Any' || (q.type || '').toUpperCase() === c.type.toUpperCase())
  ).length;
  const need = +c.count || 1;
  return Math.max(0, Math.min(100, Math.round((candidates / need) * 100)));
}

// ═══════════════════ BUILDER — STATE MUTATION ═══════════════════

function bpReadDraft(){
  // Read inputs back into S._newTemplate (cells + meta), then return it.
  const nt = S._newTemplate || bpEmptyBlueprint();
  nt.name       = (document.getElementById('tpl-name')?.value || '').trim();
  nt.curriculum = document.getElementById('tpl-curriculum')?.value || nt.curriculum;
  nt.grade      = document.getElementById('tpl-grade')?.value || nt.grade;
  nt.subject    = document.getElementById('tpl-subject')?.value || nt.subject;
  nt.purpose    = document.getElementById('tpl-purpose')?.value || nt.purpose;
  nt.cadence    = document.getElementById('tpl-cadence')?.value || nt.cadence;
  nt.duration   = +(document.getElementById('tpl-duration')?.value) || nt.duration;
  nt.placement  = document.getElementById('tpl-placement')?.value || '';
  nt.scope      = document.getElementById('tpl-scope')?.value || nt.scope;
  const checked = document.querySelector('input[name="tpl-sharing"]:checked');
  if (checked) nt.sharing_model = checked.value;

  const rows = [...document.querySelectorAll('#tpl-cell-body tr')];
  nt.cells = rows.map(row => {
    const f = sel => row.querySelector(`[data-f="${sel}"]`)?.value || '';
    return {
      chapterId: f('chapterId'),
      topic:     f('topic'),
      subtopic:  f('subtopic'),
      bloom:     f('bloom'),
      diff:      f('diff'),
      type:      f('type'),
      marks:     +f('marks') || 1,
      count:     +f('count') || 1,
    };
  });
  S._newTemplate = nt;
  return nt;
}

function bpOnMetaChange(){ bpReadDraft(); renderCreateTemplate(); }
function bpOnScopeChange(){
  bpReadDraft();
  const nt = S._newTemplate;
  // If user picks group-managed but scope is not group, keep the radio invalid — re-render highlights it.
  renderCreateTemplate();
}
function bpOnSharingChange(smId){
  bpReadDraft();
  const nt = S._newTemplate;
  nt.sharing_model = smId;
  if (smId === 'group-managed' && nt.scope !== 'group') {
    nt.scope = 'group';
    toast('Switched scope to Group — group-managed requires Group scope', 'info');
  }
  renderCreateTemplate();
}
function bpOnCellChange(i){
  bpReadDraft();
  // Recompute total and refresh just this row's fill rate; cheap to re-render the table.
  renderCreateTemplate();
}

function bpAddCell(){
  bpReadDraft();
  S._newTemplate.cells.push({chapterId:'', topic:'', subtopic:'', bloom:'', diff:'Medium', type:'MCQ', marks:1, count:5});
  renderCreateTemplate();
}

function bpRemoveCell(i){
  bpReadDraft();
  S._newTemplate.cells.splice(i, 1);
  if (S._newTemplate.cells.length === 0){
    S._newTemplate.cells.push({chapterId:'', topic:'', subtopic:'', bloom:'', diff:'Medium', type:'MCQ', marks:1, count:5});
  }
  renderCreateTemplate();
}

function bpTotalQs(cells){    return (cells||[]).reduce((a,c) => a + (+c.count || 0), 0); }
function bpTotalMarks(cells){ return (cells||[]).reduce((a,c) => a + ((+c.count||0) * (+c.marks||1)), 0); }

// ═══════════════════ SAVE / VALIDATION ═══════════════════

function bpSave(){
  const nt = bpReadDraft();
  bpReadAdvanced();

  // Validations per §2.6.2
  if (!nt.name) { toast('Blueprint name is required', 'error'); return; }
  if (!nt.purpose || !nt.cadence || !nt.duration) { toast('Purpose, cadence and duration are required', 'error'); return; }
  if (!nt.cells || nt.cells.length === 0) { toast('Add at least one cell', 'error'); return; }
  if (!(nt.bankSources && nt.bankSources.length)) { toast('Pick at least one bank source in Advanced sampling options', 'error'); return; }
  if (nt.sharing_model === 'group-managed' && !isGCA()) {
    toast('Group-managed blueprints can only be authored by a Group Curriculum Admin', 'error');
    return;
  }
  if (nt.sharing_model === 'group-managed' && nt.scope !== 'group') {
    toast('Group-managed requires Group scope', 'error'); return;
  }

  const bloomNeeded = bpBloomRequired(nt.scope);
  for (let i = 0; i < nt.cells.length; i++){
    const c = nt.cells[i];
    if (!c.chapterId) { toast(`Cell ${i+1}: chapter is required`, 'error'); return; }
    if (!c.diff)      { toast(`Cell ${i+1}: difficulty is required`, 'error'); return; }
    if (!c.type)      { toast(`Cell ${i+1}: question type is required`, 'error'); return; }
    if (!(+c.marks) || +c.marks < 1) { toast(`Cell ${i+1}: marks must be ≥ 1`, 'error'); return; }
    if (!(+c.count) || +c.count < 1) { toast(`Cell ${i+1}: count must be ≥ 1`, 'error'); return; }
    if (bloomNeeded && !c.bloom) {
      toast(`Cell ${i+1}: Bloom level is required for ${nt.scope} scope`, 'error');
      return;
    }
  }

  // Derive display fields for legacy consumers (tests.js picker reads qCount / mix / topics)
  const total = bpTotalQs(nt.cells);
  const pct = lvl => Math.round((nt.cells.filter(c => c.diff === lvl).reduce((a,c) => a + c.count, 0) * 100) / total) || 0;
  const mix = `Easy ${pct('Easy')}% / Med ${pct('Medium')}% / Hard ${pct('Hard')}%`;
  const chapterNames = [...new Set(nt.cells.map(c => {
    const meta = (typeof curriGetChapter === 'function') ? curriGetChapter(c.chapterId) : null;
    return meta ? meta.chapterName : '';
  }).filter(Boolean))];

  const me = (typeof user !== 'undefined' && user && user.name) || 'You';
  const existing = nt.id && S.templates.find(x => x.id === nt.id);

  // Version handling (§2.6.5) — append-only snapshot of the prior record before overwriting.
  const priorVersions = (existing && existing.versions) ? existing.versions.slice() : [];
  if (existing) {
    const snapshot = {
      name: existing.name,
      purpose: existing.purpose, cadence: existing.cadence, duration: existing.duration, placement: existing.placement || '',
      curriculum: existing.curriculum, grade: existing.grade, subject: existing.subject,
      scope: existing.scope, sharing_model: existing.sharing_model,
      cells: (existing.cells || []).map(c => ({...c})),
      qCount: existing.qCount, mix: existing.mix, topics: existing.topics ? existing.topics.slice() : [],
      bankSources: existing.bankSources, bilingualRequired: existing.bilingualRequired, anchorSet: existing.anchorSet, crossGrade: existing.crossGrade,
    };
    priorVersions.push({
      version: existing.version || 1,
      ts: existing.updatedAt || Date.now(),
      author: existing.owner || me,
      note: nt._revertingFrom ? `Reverted to v${nt._revertingFrom}; new version snapshots the pre-revert state` : '',
      snapshot,
    });
  }
  const nextVersion = existing ? ((existing.version || 1) + 1) : 1;

  const record = {
    id: nt.id || ('bp' + Date.now()),
    name: nt.name,
    purpose: nt.purpose, cadence: nt.cadence, duration: nt.duration, placement: nt.placement || '',
    curriculum: nt.curriculum, grade: nt.grade, subject: nt.subject,
    scope: nt.scope, sharing_model: nt.sharing_model,
    bankSources: nt.bankSources || [],
    bilingualRequired: !!nt.bilingualRequired,
    anchorSet: nt.anchorSet || 'none',
    crossGrade: nt.crossGrade || 'on-grade',
    owner: existing?.owner || me,
    cells: nt.cells.map(c => ({...c})),
    qCount: total, mix, topics: chapterNames,
    timesUsed: existing?.timesUsed || 0,
    lastUsed: existing?.lastUsed || '—',
    version: nextVersion,
    versions: priorVersions,
    updatedAt: Date.now(),
  };
  // Carry over shared-blueprint metadata if editing
  if (existing){
    if (existing.sharedBy)    record.sharedBy    = existing.sharedBy;
    if (existing.subscribed)  record.subscribed  = existing.subscribed;
    if (existing.locked)      record.locked      = existing.locked;
  }

  if (existing){
    const idx = S.templates.indexOf(existing);
    S.templates[idx] = record;
  } else {
    S.templates.unshift(record);
  }
  saveState(S);
  delete S._newTemplate;
  if (typeof logActivity === 'function') {
    logActivity('blueprint.save', `Saved blueprint "${record.name}" v${record.version} (${record.qCount} Qs, ${record.scope})`, {id: record.id, version: record.version});
  }
  toast(`✅ Blueprint "${record.name}" saved as v${record.version}`, 'success');
  setTimeout(() => navTo('templates'), 900);
}

// Legacy aliases — preserved so existing onclicks in case of stale HTML still resolve.
function addTemplateCell(){ bpAddCell(); }
function updateTplTotal(){ /* no-op: kept for back-compat; new flow re-renders */ }
function saveTemplate(){ bpSave(); }

// ═══════════════════ COVERAGE HEATMAP (§2.6.4) ═══════════════════

function bpRenderCoverageHeatmap(nt){
  const chapters = bpAvailableChapters(nt);
  if (!chapters.length) {
    return `
      <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-xl);padding:14px 18px;margin-bottom:16px">
        <div style="font-family:var(--head);font-size:14px;font-weight:700;margin-bottom:6px">Coverage</div>
        <div style="font-size:12px;color:var(--muted)">No chapters available for ${nt.curriculum} · ${nt.grade} · ${nt.subject}. Pick a curriculum/grade/subject that has a seeded chapter tree.</div>
      </div>`;
  }

  // For each chapter, compute total depth (sum of count × marks) for matching cells
  // and per-unit depth (matching topic strings) — cells without a topic count toward chapter only.
  const touched = new Set();
  let maxDepth = 1;
  const chapterStats = chapters.map(ch => {
    const cellsForCh = (nt.cells || []).filter(c => c.chapterId === ch.chapterId);
    const chapterWide = cellsForCh.filter(c => !c.topic).reduce((a,c) => a + (+c.count||0)*(+c.marks||1), 0);
    const units = (ch.units || []).map(u => {
      const matching = cellsForCh.filter(c => (c.topic||'').toLowerCase() === u.name.toLowerCase());
      const depth = matching.reduce((a,c) => a + (+c.count||0)*(+c.marks||1), 0);
      if (depth > 0) touched.add(ch.chapterId);
      if (depth > maxDepth) maxDepth = depth;
      return {name:u.name, depth, count: matching.length};
    });
    const total = cellsForCh.reduce((a,c) => a + (+c.count||0)*(+c.marks||1), 0);
    if (total > 0) touched.add(ch.chapterId);
    if (chapterWide > maxDepth) maxDepth = chapterWide;
    return {chapter:ch, units, total, chapterWide, cellCount: cellsForCh.length};
  });

  const coveredCount = touched.size;
  const totalChapters = chapters.length;

  const colorFor = depth => {
    if (depth === 0) return {bg:'var(--bg)', border:'var(--border)', color:'var(--muted)'};
    const t = Math.min(1, depth / maxDepth);
    if (t < 0.34) return {bg:'#ECFDF5', border:'#A7F3D0', color:'#065F46'};
    if (t < 0.67) return {bg:'#D1FAE5', border:'#6EE7B7', color:'#065F46'};
    return {bg:'#A7F3D0', border:'#10B981', color:'#064E3B'};
  };

  const summaryNote = coveredCount === 0
    ? `<span style="color:var(--muted)">No chapters covered yet — add cells below or click an uncovered tile</span>`
    : `<span><strong>${coveredCount}</strong> of <strong>${totalChapters}</strong> chapters covered · ${nt.cells.length} cell${nt.cells.length===1?'':'s'} · ${bpTotalMarks(nt.cells)} total marks</span>`;

  return `
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-xl);padding:14px 18px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <div style="font-family:var(--head);font-size:14px;font-weight:700">Coverage heatmap</div>
        <div style="font-size:11px;color:var(--text-2)">${summaryNote}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${chapterStats.map(cs => {
          const chCol = colorFor(cs.total);
          const isCovered = cs.total > 0;
          return `
            <div style="display:grid;grid-template-columns:200px 1fr 80px;gap:10px;align-items:center;padding:8px 10px;border-radius:var(--r-md);background:${isCovered?'var(--surface)':'var(--bg)'};border:1px solid ${isCovered?chCol.border:'var(--border)'};${isCovered?'':'opacity:.65'}">
              <div style="display:flex;flex-direction:column;gap:2px;min-width:0">
                <div style="font-family:var(--head);font-size:12px;font-weight:700;color:${chCol.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${cs.chapter.name}">${cs.chapter.name}</div>
                <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;font-weight:700">${isCovered?`${cs.cellCount} cell${cs.cellCount===1?'':'s'}`:'Uncovered'}</div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:5px">
                ${cs.chapterWide > 0 ? `
                  <span title="Cells with no specific topic — applies chapter-wide" style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:var(--r-pill);background:${colorFor(cs.chapterWide).bg};border:1px solid ${colorFor(cs.chapterWide).border};color:${colorFor(cs.chapterWide).color};font-size:10px;font-weight:700">
                    <span style="opacity:.7">chapter-wide</span><span>${cs.chapterWide}m</span>
                  </span>` : ''}
                ${cs.units.map(u => {
                  const uc = colorFor(u.depth);
                  const covered = u.depth > 0;
                  return `
                    <span onclick="bpHeatmapClick('${cs.chapter.chapterId}','${u.name.replace(/'/g,"\\'")}')" title="${covered?`${u.count} cell(s), ${u.depth} marks — click to focus`:'Uncovered — click to add a cell'}" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:var(--r-pill);background:${uc.bg};border:1px solid ${uc.border};color:${uc.color};font-size:11px;font-weight:600;${covered?'':'opacity:.7'}">
                      <span>${u.name}</span>${covered?`<span style="font-weight:700">${u.depth}m</span>`:''}
                    </span>`;
                }).join('')}
              </div>
              <div style="text-align:right;font-family:var(--mono);font-size:12px;font-weight:700;color:${chCol.color}">${isCovered?`${cs.total}m`:'—'}</div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

function bpHeatmapClick(chapterId, unitName){
  bpReadDraft();
  const nt = S._newTemplate;
  // Find first cell matching chapter + unit. If none, find first cell on chapter. If none, add a new cell.
  let idx = nt.cells.findIndex(c => c.chapterId === chapterId && (c.topic||'').toLowerCase() === unitName.toLowerCase());
  if (idx === -1) idx = nt.cells.findIndex(c => c.chapterId === chapterId);
  if (idx === -1){
    nt.cells.push({chapterId, topic:unitName, subtopic:'', bloom:'', diff:'Medium', type:'MCQ', marks:1, count:5});
    idx = nt.cells.length - 1;
    renderCreateTemplate();
    setTimeout(() => {
      const row = document.getElementById('tpl-row-'+idx);
      if (row){ row.scrollIntoView({behavior:'smooth', block:'center'}); row.style.transition='background .4s'; row.style.background='var(--coral-l, #FFF8F5)'; setTimeout(()=>row.style.background='', 900); }
    }, 50);
    toast(`Added a cell for ${unitName}`, 'info');
    return;
  }
  // Existing cell — scroll and flash
  const row = document.getElementById('tpl-row-'+idx);
  if (row){
    row.scrollIntoView({behavior:'smooth', block:'center'});
    row.style.transition='background .4s';
    row.style.background='var(--coral-l, #FFF8F5)';
    setTimeout(() => row.style.background='', 900);
  }
}

// ═══════════════════ ADVANCED SAMPLING OPTIONS (§2.6.2) ═══════════════════

function bpRenderAdvancedPanel(nt){
  const sources = nt.bankSources || ['private','school'];
  const expanded = nt._advancedExpanded;
  return `
    <details ${expanded?'open':''} style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-xl);margin-bottom:16px" ontoggle="bpToggleAdvanced(this.open)">
      <summary style="cursor:pointer;padding:14px 18px;font-family:var(--head);font-size:13px;font-weight:700;list-style:none;display:flex;align-items:center;justify-content:space-between">
        <span style="display:flex;align-items:center;gap:8px">
          <span>Advanced sampling options</span>
          <span style="font-size:10px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.05em">optional · applies to all cells</span>
        </span>
        <span style="font-size:11px;color:var(--muted);font-weight:600">${bpAdvancedSummary(nt)}</span>
      </summary>
      <div style="padding:0 18px 16px;display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em;font-family:var(--head);margin-bottom:6px">Bank sources</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            ${BP_BANK_SOURCES.map(bs => `
              <label style="display:flex;align-items:center;gap:8px;padding:6px 10px;border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;background:${sources.includes(bs.id)?'var(--bg)':'var(--surface)'}">
                <input type="checkbox" data-bp-bank="${bs.id}" ${sources.includes(bs.id)?'checked':''} onchange="bpOnAdvancedChange()">
                <div style="flex:1"><div style="font-size:12px;font-weight:700">${bs.label}</div><div style="font-size:10px;color:var(--muted)">${bs.hint}</div></div>
              </label>`).join('')}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <div>
            <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em;font-family:var(--head);margin-bottom:6px">Anchor set</div>
            <select class="form-input" id="tpl-anchor" onchange="bpOnAdvancedChange()">
              ${BP_ANCHOR_SETS.map(a => `<option value="${a.id}" ${(nt.anchorSet||'none')===a.id?'selected':''}>${a.label}</option>`).join('')}
            </select>
            <div style="font-size:10px;color:var(--muted);margin-top:4px">Constrains sampling to anchor questions in linked-test families (Baseline / Midline / Endline).</div>
          </div>
          <div>
            <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em;font-family:var(--head);margin-bottom:6px">Cross-grade tag filter</div>
            <select class="form-input" id="tpl-crossgrade" onchange="bpOnAdvancedChange()">
              ${BP_CROSS_GRADE.map(x => `<option value="${x.id}" ${(nt.crossGrade||'on-grade')===x.id?'selected':''}>${x.label}</option>`).join('')}
            </select>
            <div style="font-size:10px;color:var(--muted);margin-top:4px">${(BP_CROSS_GRADE.find(x => x.id===(nt.crossGrade||'on-grade'))||{}).hint||''}</div>
          </div>
          <label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;background:${nt.bilingualRequired?'var(--bg)':'var(--surface)'}">
            <input type="checkbox" id="tpl-bilingual" ${nt.bilingualRequired?'checked':''} onchange="bpOnAdvancedChange()">
            <div style="flex:1"><div style="font-size:12px;font-weight:700">Bilingual required</div><div style="font-size:10px;color:var(--muted)">Every sampled question must have an approved translation pair.</div></div>
          </label>
        </div>
      </div>
    </details>`;
}

function bpAdvancedSummary(nt){
  const parts = [];
  const srcs = (nt.bankSources || ['private','school']);
  if (srcs.length === BP_BANK_SOURCES.length) parts.push('All banks');
  else if (srcs.length === 0) parts.push('⚠ No bank source picked');
  else parts.push(`${srcs.length} bank${srcs.length===1?'':'s'}`);
  if (nt.anchorSet && nt.anchorSet !== 'none') parts.push((BP_ANCHOR_SETS.find(a=>a.id===nt.anchorSet)||{}).label || nt.anchorSet);
  if (nt.bilingualRequired) parts.push('Bilingual required');
  if (nt.crossGrade && nt.crossGrade !== 'on-grade') parts.push((BP_CROSS_GRADE.find(x=>x.id===nt.crossGrade)||{}).label || nt.crossGrade);
  return parts.join(' · ');
}

function bpToggleAdvanced(open){
  if (S._newTemplate) S._newTemplate._advancedExpanded = open;
}

function bpOnAdvancedChange(){
  if (!S._newTemplate) return;
  bpReadAdvanced();
  // Soft refresh of summary in the <summary>; cheap path is full re-render.
  renderCreateTemplate();
}

function bpReadAdvanced(){
  const nt = S._newTemplate;
  if (!nt) return;
  const checked = [...document.querySelectorAll('input[data-bp-bank]:checked')].map(i => i.getAttribute('data-bp-bank'));
  nt.bankSources = checked;
  nt.anchorSet = document.getElementById('tpl-anchor')?.value || nt.anchorSet || 'none';
  nt.crossGrade = document.getElementById('tpl-crossgrade')?.value || nt.crossGrade || 'on-grade';
  nt.bilingualRequired = !!document.getElementById('tpl-bilingual')?.checked;
}

// ═══════════════════ VERSION HISTORY (§2.6.5) ═══════════════════

function bpOpenVersionHistory(blueprintId){
  const t = S.templates.find(x => x.id === blueprintId);
  if (!t) return;
  const versions = (t.versions || []).slice().reverse(); // newest first
  const id = 'bp-version-modal';
  let el = document.getElementById(id);
  if (!el){
    el = document.createElement('div');
    el.className = 'modal-overlay';
    el.id = id;
    document.body.appendChild(el);
  }
  el.innerHTML = `
    <div class="modal" style="width:680px;max-width:96vw;max-height:85vh">
      <div class="modal-hdr">
        <div>
          <div class="modal-title">Version history — ${t.name}</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">Append-only audit trail · current is v${t.version||1} · ${versions.length} prior version${versions.length===1?'':'s'}</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('${id}').classList.remove('open')">✕ Close</button>
      </div>
      <div class="modal-body" style="max-height:65vh">
        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="padding:10px 14px;border:1.5px solid var(--coral);border-radius:var(--r-md);background:var(--coral-l, #FFF8F5)">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
              <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
                <span style="background:var(--coral);color:#fff;padding:2px 8px;border-radius:var(--r-pill);font-size:10px;font-weight:800;font-family:var(--mono)">v${t.version||1}</span>
                <span style="font-family:var(--head);font-size:12px;font-weight:700">Current</span>
                <span style="font-size:11px;color:var(--text-2)">${t.qCount} Qs · ${t.mix}</span>
              </div>
              <span style="font-size:11px;color:var(--muted)">${t.updatedAt ? new Date(t.updatedAt).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'}) : '—'}</span>
            </div>
          </div>
          ${versions.length ? versions.map(v => `
            <div style="padding:10px 14px;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface)">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
                  <span style="background:var(--bg);border:1px solid var(--border);padding:2px 8px;border-radius:var(--r-pill);font-size:10px;font-weight:800;font-family:var(--mono)">v${v.version}</span>
                  <span style="font-size:11px;color:var(--text-2)">${v.snapshot.qCount} Qs · ${v.snapshot.mix}</span>
                  <span style="font-size:11px;color:var(--muted)">by ${v.author||'—'}</span>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:11px;color:var(--muted)">${v.ts ? new Date(v.ts).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'}) : '—'}</span>
                  <button class="btn btn-ghost btn-xs" onclick="bpRevertToVersion('${t.id}', ${v.version})">↺ Revert</button>
                </div>
              </div>
              ${v.note ? `<div style="font-size:11px;color:var(--text-2);margin-top:4px">${v.note}</div>` : ''}
            </div>`).join('') : '<div style="padding:24px;text-align:center;color:var(--muted);font-size:13px">No prior versions yet — first edit will create v1.</div>'}
        </div>
        <div style="margin-top:14px;padding:10px 14px;background:var(--bg);border-radius:var(--r-md);font-size:11px;color:var(--muted)">
          Audit retention: ≥ 3 academic years per ctp-02 §2.6.5. Versions are append-only; reverting creates a new version pointing back at the snapshot.
        </div>
      </div>
    </div>`;
  el.classList.add('open');
}

function bpRevertToVersion(blueprintId, versionNumber){
  const t = S.templates.find(x => x.id === blueprintId);
  if (!t) return;
  const v = (t.versions || []).find(x => x.version === versionNumber);
  if (!v) { toast('Version not found', 'error'); return; }
  // Load the snapshot into the editor; on save it becomes the next version pointing to the snapshot.
  S._newTemplate = JSON.parse(JSON.stringify(v.snapshot));
  S._newTemplate.id = t.id;
  S._newTemplate._revertingFrom = versionNumber;
  const el = document.getElementById('bp-version-modal');
  if (el) el.classList.remove('open');
  toast(`Loaded v${versionNumber} for editing — save to create v${(t.version||1)+1}`, 'info');
  renderCreateTemplate();
}

// ═══════════════════ CHAPTER-DISCOVERY SURFACE (§2.6.2) ═══════════════════
// Consumed by Create Test wizard when buildMethod === 'template'

// Use-in-Test entry point that pre-warns when the blueprint auto-propagates.
// Per the 2026-05-16 sharing-model decision: subscribe + group-managed both
// auto-update consumers. Direct-copy blueprints are static once forked.
// This confirmation surfaces the propagation contract before commitment.
function bpUseInTest(tplId){
  const t = (S.templates || []).find(x => x.id === tplId);
  if (!t) { navTo('create-test'); return; }
  const sm = t.sharing_model;
  const owner = t.sharedBy || t.owner || 'the owner';
  let warning = null;
  if (sm === 'subscribe' && t.subscribed) {
    warning = `You're subscribed to "${t.name}" — when ${owner} updates this blueprint, your future tests built from it will reflect the changes automatically.\n\nOK to continue?`;
  } else if (sm === 'group-managed') {
    warning = `"${t.name}" is a Group-managed blueprint owned by ${owner}. It's locked at your end — every test built from it auto-updates when the Group Curriculum Admin publishes a change.\n\nOK to continue?`;
  }
  if (warning) {
    if (!confirm(warning)) return;
  }
  // Stash the blueprint id so the wizard can land on Step 4 / 'template' with
  // this blueprint pre-selected. Wizard reads + clears _bpSeedTplId on init.
  window._bpSeedTplId = tplId;
  navTo('create-test');
}

// TM6: Blueprint exit guard. Read the form into the draft and compare it
// against the empty baseline (for new) or the original record (for edit).
// If meaningful changes exist, prompt the user before navigating away.
function bpExitGuard(){
  try {
    const draft = (typeof bpReadDraft === 'function') ? bpReadDraft() : null;
    if (!draft) { navTo('templates'); return; }
    const isEdit = !!draft.id;
    let dirty = false;
    if (isEdit) {
      const original = (S.templates || []).find(t => t.id === draft.id);
      if (original) {
        // Field-level diff on the meaningful fields. Avoid JSON.stringify diff
        // because timesUsed / updatedAt etc. drift independently.
        const sameCells = JSON.stringify(original.cells || []) === JSON.stringify(draft.cells || []);
        const sameMeta = original.name === draft.name && original.purpose === draft.purpose &&
                        original.cadence === draft.cadence && original.duration === draft.duration &&
                        original.scope === draft.scope && original.sharing_model === draft.sharing_model;
        dirty = !(sameCells && sameMeta);
      }
    } else {
      // New: dirty if user has typed a name OR added cells beyond the default seed.
      const seed = bpEmptyBlueprint();
      const sameCells = JSON.stringify(seed.cells || []) === JSON.stringify(draft.cells || []);
      dirty = !!(draft.name && draft.name.trim()) || !sameCells;
    }
    if (dirty && !confirm('You have unsaved changes to this blueprint. Discard them and go back?')) return;
  } catch (_) { /* fall through to nav */ }
  navTo('templates');
}

function bpDiscoverForChapters(chapterIds){
  const ids = (chapterIds || []).filter(Boolean);
  const all = (S.templates || []).filter(t => !t.draft);
  if (!ids.length) return all;
  return all.filter(t => (t.cells || []).some(c => ids.includes(c.chapterId)));
}

function bpRenderDiscoveryList(chapterIds){
  const matches = bpDiscoverForChapters(chapterIds);
  if (!matches.length) {
    return `<div style="padding:18px;border:1.5px dashed var(--border);border-radius:var(--r-md);text-align:center;color:var(--muted);font-size:13px">
      No blueprints cover ${chapterIds && chapterIds.length ? 'the selected chapters' : 'these chapters'} yet.
      ${chapterIds && chapterIds.length ? '<br>Start from a template, or create one if your role permits.' : ''}
    </div>`;
  }

  // Sort by cadence priority, then by recency (lastUsed/updatedAt)
  const cadenceOrder = {Daily:1, Weekly:2, Fortnightly:3, Monthly:4, Quarterly:5, Term:6, Annual:7, 'Ad-hoc':8};
  matches.sort((a,b) => (cadenceOrder[a.cadence]||99) - (cadenceOrder[b.cadence]||99) || ((b.updatedAt||0) - (a.updatedAt||0)));

  // Group by cadence
  const groups = {};
  for (const m of matches){
    const k = m.cadence || 'Other';
    (groups[k] = groups[k] || []).push(m);
  }

  return `
    <div style="display:flex;flex-direction:column;gap:14px">
      ${Object.entries(groups).map(([cad, items]) => `
        <div>
          <div style="font-size:10px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;font-family:var(--head);margin-bottom:6px;display:flex;align-items:center;gap:8px">
            <span>${cad}</span><span style="flex:1;height:1px;background:var(--border)"></span><span>${items.length}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${items.map(t => {
              const locked = t.sharing_model === 'group-managed' || t.locked;
              const sm = (BP_SHARING_MODELS.find(x => x.id === t.sharing_model) || {label:'—'}).label;
              return `<div style="padding:12px 16px;border:1.5px solid var(--border);border-radius:var(--r-md);display:flex;align-items:center;gap:12px;background:${locked?'linear-gradient(135deg,#FFFBEB,#FFF8F5)':'var(--surface)'}">
                <div style="font-size:20px">${locked?'🔒':'🔷'}</div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px">
                    ${t.name}
                    ${locked?`<span style="font-size:9px;font-weight:800;background:var(--amber-l);color:#92400E;padding:2px 6px;border-radius:var(--r-pill);letter-spacing:.05em">LOCKED</span>`:''}
                    ${t.scope==='private'?'':`<span style="font-size:9px;font-weight:700;color:var(--muted);background:var(--bg);padding:1px 6px;border-radius:var(--r-pill);letter-spacing:.05em">${bpScopeChip(t.scope)}</span>`}
                  </div>
                  <div style="font-size:11px;color:var(--text-2);margin-top:2px">${t.qCount} Qs · ${t.duration} min · ${t.mix} · ${sm}${t.sharedBy?` · ${t.sharedBy}`:''}</div>
                </div>
                <button class="btn btn-coral btn-xs" onclick="toast('Blueprint &quot;${t.name.replace(/'/g, '&apos;')}&quot; selected — questions will be auto-picked','success')">Use this</button>
              </div>`;
            }).join('')}
          </div>
        </div>`).join('')}
    </div>`;
}
