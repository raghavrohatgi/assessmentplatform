/* ══ STANDARDS / CURRICULUM ALIGNMENT ══
   Multi-framework Learning Outcome tagging, chapter inheritance, AI auto-suggest, coverage heatmap.
   Frameworks seeded: NCERT 2017 LOs + CBSE CBE 2024 (Grade 5 Maths primarily). */

const CURRI_FRAMEWORKS = [
  {id:'NCERT-LO-2017', short:'NCERT', label:'NCERT LO 2017',  color:'#1D4ED8', bg:'#EBF3FF', border:'#93C5FD'},
  {id:'CBSE-CBE-2024', short:'CBSE',  label:'CBSE CBE 2024',  color:'#7C3AED', bg:'#F5F3FF', border:'#C4B5FD'},
];

function curriGetFramework(id){ return CURRI_FRAMEWORKS.find(f => f.id === id); }

/* ── Seed tree — Grade 5 Maths, both frameworks ── */
const CURRI_TREE_SEED = {
  'NCERT-LO-2017': {
    'Grade 5': {
      'Mathematics': [
        {chapterId:'ncert-m5-ch3', name:'Ch 3: Fractions', units:[
          {unitId:'ncert-m5-ch3-u1', name:'Equivalent Fractions', los:[
            {code:'M5.NS.4', label:'Identifies equivalent fractions of a given fraction'},
            {code:'M5.NS.5', label:'Compares fractions with the same denominator and with different denominators'},
            {code:'M5.NS.6', label:'Converts fractions to lowest terms by finding common factors'},
          ]},
          {unitId:'ncert-m5-ch3-u2', name:'Fraction Operations', los:[
            {code:'M5.NS.7', label:'Adds and subtracts fractions with like and unlike denominators'},
            {code:'M5.NS.8', label:'Solves word problems involving fractions in everyday contexts'},
            {code:'M5.NS.9', label:'Represents fractions as decimals and decimals as fractions'},
          ]},
        ]},
        {chapterId:'ncert-m5-ch4', name:'Ch 4: Geometry', units:[
          {unitId:'ncert-m5-ch4-u1', name:'Area & Perimeter', los:[
            {code:'M5.GM.1', label:'Calculates area of squares, rectangles and triangles using formulae'},
            {code:'M5.GM.2', label:'Calculates perimeter of regular and irregular shapes'},
            {code:'M5.GM.3', label:'Distinguishes between perimeter and area; chooses appropriate measure for a context'},
          ]},
          {unitId:'ncert-m5-ch4-u2', name:'Shapes & Properties', los:[
            {code:'M5.GM.4', label:'Classifies 2D shapes by sides, angles and symmetry'},
            {code:'M5.GM.5', label:'Identifies congruent and similar shapes'},
          ]},
        ]},
        {chapterId:'ncert-m5-ch5', name:'Ch 5: Numbers', units:[
          {unitId:'ncert-m5-ch5-u1', name:'Place Value & Decimals', los:[
            {code:'M5.NS.1', label:'Reads, writes and compares numbers up to 1,00,000'},
            {code:'M5.NS.2', label:'Identifies place value of digits in 5- and 6-digit numbers'},
            {code:'M5.NS.3', label:'Performs operations on decimal numbers up to 2 decimal places'},
          ]},
          {unitId:'ncert-m5-ch5-u2', name:'HCF, LCM & Factors', los:[
            {code:'M5.NS.10', label:'Finds factors and multiples of given numbers'},
            {code:'M5.NS.11', label:'Calculates HCF and LCM using prime factorisation'},
          ]},
        ]},
      ],
    },
    'Grade 6': {
      'Mathematics': [
        {chapterId:'ncert-m6-ch1', name:'Ch 1: Whole Numbers', units:[
          {unitId:'ncert-m6-ch1-u1', name:'Number Operations', los:[
            {code:'M6.NS.1', label:'Performs all four operations on large whole numbers'},
            {code:'M6.NS.2', label:'Uses BODMAS to evaluate expressions'},
          ]},
        ]},
      ],
    },
  },
  'CBSE-CBE-2024': {
    'Grade 5': {
      'Mathematics': [
        {chapterId:'cbse-m5-ch3', name:'Ch 3: Fractions & Decimals', units:[
          {unitId:'cbse-m5-ch3-u1', name:'Fraction Concepts (Competency)', los:[
            {code:'CBSE.M5.C4.1', label:'Demonstrates fraction equivalence using visual models and number lines'},
            {code:'CBSE.M5.C4.2', label:'Applies fraction comparison strategies to real-world contexts'},
            {code:'CBSE.M5.C4.3', label:'Communicates reasoning when ordering fractions of unlike denominators'},
          ]},
          {unitId:'cbse-m5-ch3-u2', name:'Fraction–Decimal Bridge', los:[
            {code:'CBSE.M5.C4.4', label:'Converts between fractions and decimals fluently'},
            {code:'CBSE.M5.C4.5', label:'Solves multi-step word problems involving fractions and decimals'},
          ]},
        ]},
        {chapterId:'cbse-m5-ch4', name:'Ch 4: Spatial Sense (Geometry)', units:[
          {unitId:'cbse-m5-ch4-u1', name:'Measurement & Area', los:[
            {code:'CBSE.M5.C5.1', label:'Derives area and perimeter formulae through investigation'},
            {code:'CBSE.M5.C5.2', label:'Applies area and perimeter to authentic design problems'},
            {code:'CBSE.M5.C5.3', label:'Justifies choice of unit for measurement in a given context'},
          ]},
          {unitId:'cbse-m5-ch4-u2', name:'Shape & Pattern Reasoning', los:[
            {code:'CBSE.M5.C5.4', label:'Classifies polygons using attribute reasoning'},
          ]},
        ]},
        {chapterId:'cbse-m5-ch5', name:'Ch 5: Number Sense', units:[
          {unitId:'cbse-m5-ch5-u1', name:'Place Value Reasoning', los:[
            {code:'CBSE.M5.C3.1', label:'Reasons about place value to compare and order large numbers'},
            {code:'CBSE.M5.C3.2', label:'Applies number-sense estimation strategies to real-world problems'},
          ]},
          {unitId:'cbse-m5-ch5-u2', name:'Factors & Multiples in Context', los:[
            {code:'CBSE.M5.C3.3', label:'Uses factors and multiples to solve grouping/sharing problems'},
          ]},
        ]},
      ],
    },
  },
};

// Initialise S.curriculumTree if state.js didn't (allows hot-reload of the seed when this file is the source of truth)
if (typeof S !== 'undefined' && !S.curriculumTree) {
  S.curriculumTree = CURRI_TREE_SEED;
  if (typeof saveState === 'function') saveState(S);
}

/* ══ LOOKUPS ══ */
function curriAllLOs(){
  const out = [];
  const tree = (S && S.curriculumTree) || CURRI_TREE_SEED;
  for (const fw in tree) for (const g in tree[fw]) for (const sub in tree[fw][g]) {
    for (const ch of tree[fw][g][sub]) for (const u of (ch.units||[])) for (const lo of (u.los||[])) {
      out.push({framework:fw, grade:g, subject:sub, chapterId:ch.chapterId, chapterName:ch.name, unitId:u.unitId, unitName:u.name, code:lo.code, label:lo.label});
    }
  }
  return out;
}

function curriGetLOByCode(framework, code){
  return curriAllLOs().find(l => l.framework === framework && l.code === code);
}

function curriGetChaptersForGrade(framework, grade, subject){
  const tree = (S && S.curriculumTree) || CURRI_TREE_SEED;
  return ((tree[framework] || {})[grade] || {})[subject] || [];
}

function curriGetChapter(chapterId){
  for (const lo of curriAllLOs()) if (lo.chapterId === chapterId) return {framework:lo.framework, grade:lo.grade, subject:lo.subject, chapterName:lo.chapterName, chapterId};
  return null;
}

function curriGetLOsForChapter(chapterId){
  return curriAllLOs().filter(l => l.chapterId === chapterId);
}

function curriGetDefaultLOsForChapter(chapterId){
  // Default = first LO of each unit in this chapter (typical "core" outcomes)
  const chapters = curriAllLOs().filter(l => l.chapterId === chapterId);
  const byUnit = {};
  for (const lo of chapters) (byUnit[lo.unitId] = byUnit[lo.unitId] || []).push(lo);
  const out = [];
  for (const u in byUnit) if (byUnit[u].length) out.push(byUnit[u][0]);
  return out;
}

/* ══ TAG CHIPS RENDERER ══ */
function curriRenderTagChips(tags, opts){
  if (!tags || !tags.length) return '';
  const removable = opts && opts.removable;
  const onRemove = (opts && opts.onRemove) || '';
  const compact = opts && opts.compact;
  return `<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">${tags.map((t,i)=>{
    const fw = curriGetFramework(t.framework);
    if (!fw) return '';
    const lo = curriGetLOByCode(t.framework, t.code);
    const label = lo ? lo.label : t.code;
    return `<span class="lo-chip" style="background:${fw.bg};border:1px solid ${fw.border};color:${fw.color};display:inline-flex;align-items:center;gap:5px;padding:${compact?'2px 7px':'3px 9px'};border-radius:var(--r-pill);font-size:${compact?'10px':'11px'};font-weight:700;white-space:nowrap" title="${(label||'').replace(/"/g,'&quot;')}">
      <span style="font-size:9px;font-weight:800;opacity:.7">${fw.short}</span>
      <span style="font-family:var(--mono)">${t.code}</span>
      ${removable ? `<span style="cursor:pointer;font-size:13px;line-height:1;color:${fw.color};margin-left:2px" onclick="${onRemove.replace(/__i__/g, i)}">×</span>` : ''}
    </span>`;
  }).join('')}</div>`;
}

/* ══ LO PICKER MODAL ══ */
let _curriPicker = {};

function curriOpenLOPicker(opts){
  // opts: {currentTags, onConfirm, gradeHint, subjectHint}
  _curriPicker = {
    currentTags: ((opts && opts.currentTags) || []).slice(),
    framework: 'NCERT-LO-2017',
    grade: (opts && opts.gradeHint) || 'Grade 5',
    subject: (opts && opts.subjectHint) || 'Mathematics',
    expandedChapters: new Set(),
    onConfirm: opts && opts.onConfirm,
  };
  let m = document.getElementById('curri-picker-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'curri-picker-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e => { if (e.target===m) curriClosePicker(); });
  curriRenderPicker();
  m.classList.add('open');
}

function curriClosePicker(){ document.getElementById('curri-picker-modal')?.remove(); }
function curriPickerSetFramework(id){ _curriPicker.framework = id; _curriPicker.expandedChapters = new Set(); curriRenderPicker(); }
function curriPickerToggleChapter(chapterId){
  const set = _curriPicker.expandedChapters;
  if (set.has(chapterId)) set.delete(chapterId); else set.add(chapterId);
  curriRenderPicker();
}
function curriPickerToggleLO(framework, code){
  const tags = _curriPicker.currentTags;
  const idx = tags.findIndex(t => t.framework === framework && t.code === code);
  if (idx === -1) tags.push({framework, code});
  else tags.splice(idx, 1);
  curriRenderPicker();
}
function curriPickerAddDefaults(chapterId){
  const defaults = curriGetDefaultLOsForChapter(chapterId);
  defaults.forEach(lo => {
    if (!_curriPicker.currentTags.find(t => t.framework === lo.framework && t.code === lo.code))
      _curriPicker.currentTags.push({framework:lo.framework, code:lo.code});
  });
  curriRenderPicker();
}

function curriPickerConfirm(){
  const cb = _curriPicker.onConfirm;
  const tags = _curriPicker.currentTags.slice();
  curriClosePicker();
  if (cb) cb(tags);
}

function curriRenderPicker(){
  const m = document.getElementById('curri-picker-modal');
  if (!m) return;
  const p = _curriPicker;
  const fw = curriGetFramework(p.framework);
  const chapters = curriGetChaptersForGrade(p.framework, p.grade, p.subject);

  const fwTabs = CURRI_FRAMEWORKS.map(f => `<div onclick="curriPickerSetFramework('${f.id}')" style="padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer;border-bottom:2.5px solid ${p.framework===f.id?f.color:'transparent'};color:${p.framework===f.id?f.color:'var(--text-2)'};margin-bottom:-2px;display:inline-flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${f.color}"></span>${f.label}</div>`).join('');

  const isSelected = (fwId, code) => p.currentTags.some(t => t.framework === fwId && t.code === code);

  const chaptersHTML = chapters.length ? chapters.map(ch => {
    const expanded = p.expandedChapters.has(ch.chapterId);
    const loCount = (ch.units||[]).reduce((a,u)=>a+(u.los||[]).length, 0);
    const selectedInCh = (ch.units||[]).reduce((a,u)=>a+(u.los||[]).filter(l => isSelected(p.framework, l.code)).length, 0);
    return `<div style="border:1.5px solid var(--border);border-radius:var(--r-md);margin-bottom:8px;overflow:hidden">
      <div onclick="curriPickerToggleChapter('${ch.chapterId}')" style="padding:10px 14px;background:var(--bg);cursor:pointer;display:flex;align-items:center;gap:10px">
        <span style="font-size:12px">${expanded?'▾':'▸'}</span>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:700">${ch.name}</div>
          <div style="font-size:11px;color:var(--text-2)">${loCount} LOs across ${(ch.units||[]).length} unit${(ch.units||[]).length===1?'':'s'}${selectedInCh?` · <strong style="color:${fw.color}">${selectedInCh} selected</strong>`:''}</div>
        </div>
        <button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();curriPickerAddDefaults('${ch.chapterId}')" title="Add the default LO from each unit (typically the core outcome)">+ Add defaults</button>
      </div>
      ${expanded ? (ch.units||[]).map(u => `
        <div style="border-top:1px solid var(--border);padding:10px 14px">
          <div style="font-size:11px;font-weight:800;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px">${u.name}</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            ${(u.los||[]).map(lo => {
              const sel = isSelected(p.framework, lo.code);
              return `<label style="display:flex;align-items:flex-start;gap:10px;padding:6px 8px;border:1.5px solid ${sel?fw.color:'var(--border)'};background:${sel?fw.bg:'var(--surface)'};border-radius:var(--r-sm);cursor:pointer;transition:all .12s">
                <input type="checkbox" ${sel?'checked':''} onchange="curriPickerToggleLO('${p.framework}','${lo.code}')" style="width:14px;height:14px;accent-color:${fw.color};margin-top:2px;flex-shrink:0">
                <div style="flex:1;min-width:0">
                  <div style="font-family:var(--mono);font-size:11px;font-weight:700;color:${fw.color}">${lo.code}</div>
                  <div style="font-size:12px;color:var(--text);line-height:1.45;margin-top:1px">${lo.label}</div>
                </div>
              </label>`;
            }).join('')}
          </div>
        </div>
      `).join('') : ''}
    </div>`;
  }).join('') : `<div class="empty-state" style="padding:30px 20px"><div class="empty-icon">📚</div><div class="empty-title">No chapters for ${p.grade} ${p.subject} in ${fw.label}</div><div class="empty-sub">Try a different framework above.</div></div>`;

  m.innerHTML = `<div class="modal" style="width:680px;max-width:96vw;max-height:90vh">
    <div class="modal-hdr">
      <div>
        <div class="modal-title" style="display:flex;align-items:center;gap:8px">🎯 Add Learning Outcomes</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:3px">Tag this question to NCERT 2017 LOs, CBSE CBE 2024 competencies, or both — multi-framework is supported.</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="curriClosePicker()">✕ Close</button>
    </div>
    <div class="modal-body" style="max-height:72vh">
      <div style="display:flex;gap:0;border-bottom:2px solid var(--border);margin-bottom:14px">${fwTabs}</div>
      <div style="display:flex;gap:10px;margin-bottom:14px;align-items:center;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">Browse:</span>
        <span style="font-size:12px;font-weight:600;color:var(--text);padding:4px 10px;border:1.5px solid var(--border);border-radius:var(--r-pill);background:var(--bg)">${p.grade}</span>
        <span style="font-size:12px;color:var(--muted)">›</span>
        <span style="font-size:12px;font-weight:600;color:var(--text);padding:4px 10px;border:1.5px solid var(--border);border-radius:var(--r-pill);background:var(--bg)">${p.subject}</span>
      </div>
      <div>${chaptersHTML}</div>
      <div style="position:sticky;bottom:-22px;background:linear-gradient(to top,#fff 70%,rgba(255,255,255,0));padding:14px 0 0;margin-top:8px">
        <div style="background:var(--coral-s);border:1.5px solid var(--coral);border-radius:var(--r-md);padding:10px 14px">
          <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;margin-bottom:6px">Selected — ${p.currentTags.length} LO${p.currentTags.length===1?'':'s'}</div>
          ${p.currentTags.length ? curriRenderTagChips(p.currentTags) : '<div style="font-size:12px;color:var(--muted);font-style:italic">Pick LOs from the chapters above. You can mix frameworks freely.</div>'}
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost btn-sm" onclick="curriClosePicker()">Cancel</button>
      <button class="btn btn-coral" onclick="curriPickerConfirm()">✓ Apply ${p.currentTags.length} tag${p.currentTags.length===1?'':'s'}</button>
    </div>
  </div>`;
}

/* ══ AI AUTO-SUGGEST LOs ══ */
let _curriAISuggest = {};

function curriOpenAISuggest(opts){
  // opts: {stem, currentTags, onAdd}
  _curriAISuggest = {
    stem: (opts && opts.stem) || '',
    currentTags: (opts && opts.currentTags) || [],
    suggestions: null,
    loading: true,
    selected: new Set(),
    onAdd: opts && opts.onAdd,
  };
  let m = document.getElementById('curri-ai-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'curri-ai-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e => { if (e.target===m) curriCloseAI(); });
  curriRenderAI();
  m.classList.add('open');
  _curriRunAISuggest();
}

function curriCloseAI(){ document.getElementById('curri-ai-modal')?.remove(); }
function curriAIToggle(i){
  const set = _curriAISuggest.selected;
  if (set.has(i)) set.delete(i); else set.add(i);
  curriRenderAI();
}
function curriAIConfirm(){
  const s = _curriAISuggest;
  const picked = Array.from(s.selected).map(i => {
    const sug = s.suggestions[i];
    return {framework: sug.framework, code: sug.code};
  });
  curriCloseAI();
  if (s.onAdd) s.onAdd(picked);
}

function _curriRunAISuggest(){
  const s = _curriAISuggest;
  setTimeout(()=>{
    // Mock: keyword match against LO labels in the seed
    const stem = (s.stem || '').toLowerCase();
    const all = curriAllLOs();
    const scored = all.map(lo => {
      const label = (lo.label || '').toLowerCase();
      const chapter = (lo.chapterName || '').toLowerCase();
      let score = 0;
      // Token overlap — split into 3+ char words
      const tokens = stem.split(/[^a-z0-9]+/).filter(t => t.length >= 3);
      for (const t of tokens) {
        if (label.includes(t)) score += 3;
        if (chapter.includes(t)) score += 1;
      }
      // Boost specific math keywords
      if (stem.match(/fraction|equivalent|simplif/) && label.match(/fraction|equivalent|simplif/)) score += 5;
      if (stem.match(/area|rectangle|triangle|square/) && label.match(/area|formula/)) score += 5;
      if (stem.match(/perimeter/) && label.match(/perimeter/)) score += 5;
      if (stem.match(/decimal/) && label.match(/decimal/)) score += 3;
      if (stem.match(/place value|digit/) && label.match(/place value/)) score += 4;
      if (stem.match(/hcf|lcm|factor/) && label.match(/hcf|lcm|factor/)) score += 4;
      return {...lo, _score: score};
    });
    scored.sort((a,b) => b._score - a._score);
    const top = scored.slice(0, 4).filter(s => s._score > 0).slice(0, 3);
    const fallback = top.length ? top : scored.slice(0, 3);
    fallback.forEach(f => f._confidence = Math.min(0.96, 0.55 + (f._score / 18)));
    s.suggestions = fallback;
    s.loading = false;
    s.selected = new Set(fallback.map((_,i)=>i)); // pre-select all
    curriRenderAI();
  }, 800 + Math.random()*400);
}

function curriRenderAI(){
  const m = document.getElementById('curri-ai-modal');
  if (!m) return;
  const s = _curriAISuggest;

  const body = s.loading ? `
    <div style="text-align:center;padding:36px 20px">
      <div style="display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--coral-l),var(--amber-l));margin-bottom:12px;animation:ai-pulse 1.4s ease-in-out infinite"><span style="font-size:26px">✨</span></div>
      <div style="font-family:var(--head);font-size:14px;font-weight:700;margin-bottom:4px">AI is reading your question…</div>
      <div style="font-size:12px;color:var(--text-2);margin-bottom:14px">Matching against NCERT + CBSE Learning Outcomes</div>
      <div style="display:flex;flex-direction:column;gap:6px;max-width:400px;margin:0 auto">
        ${[1,2,3].map(()=>`<div class="ai-shimmer" style="height:48px;border-radius:var(--r-md)"></div>`).join('')}
      </div>
    </div>
  ` : (s.suggestions && s.suggestions.length ? `
    <div style="font-size:12px;color:var(--text-2);margin-bottom:12px">AI's top ${s.suggestions.length} suggestions based on your question stem. <strong>You confirm — AI never auto-applies.</strong></div>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${s.suggestions.map((sug,i) => {
        const fw = curriGetFramework(sug.framework);
        const sel = s.selected.has(i);
        const conf = Math.round(sug._confidence * 100);
        const confColor = conf>=85?'var(--green)':conf>=70?'var(--amber)':'var(--red)';
        return `<label style="display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border:1.5px solid ${sel?fw.color:'var(--border)'};background:${sel?fw.bg:'var(--surface)'};border-radius:var(--r-md);cursor:pointer;transition:all .12s">
          <input type="checkbox" ${sel?'checked':''} onchange="curriAIToggle(${i})" style="width:16px;height:16px;accent-color:${fw.color};margin-top:2px;flex-shrink:0">
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;flex-wrap:wrap">
              <span style="font-size:10px;font-weight:800;padding:2px 7px;border-radius:var(--r-pill);background:${fw.bg};color:${fw.color};border:1px solid ${fw.border}">${fw.short}</span>
              <span style="font-family:var(--mono);font-size:12px;font-weight:700;color:${fw.color}">${sug.code}</span>
              <span style="font-size:11px;color:var(--muted)">${sug.chapterName}</span>
              <span style="margin-left:auto;font-size:11px;color:var(--muted);display:inline-flex;align-items:center;gap:4px"><span style="width:6px;height:6px;border-radius:50%;background:${confColor}"></span>${conf}% confidence</span>
            </div>
            <div style="font-size:13px;color:var(--text);line-height:1.5">${sug.label}</div>
          </div>
        </label>`;
      }).join('')}
    </div>
  ` : `<div class="empty-state" style="padding:30px 20px"><div class="empty-icon">🤔</div><div class="empty-title">No strong matches</div><div class="empty-sub">Try refining the question stem, or pick LOs manually via "+ Add LO".</div></div>`);

  m.innerHTML = `<div class="modal" style="width:640px;max-width:96vw;max-height:90vh">
    <div class="modal-hdr" style="background:linear-gradient(135deg,var(--coral-l),#FFF8F5);border-bottom:1.5px solid var(--coral)">
      <div>
        <div class="modal-title" style="display:flex;align-items:center;gap:8px"><span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;padding:3px 10px;border-radius:var(--r-pill);font-size:11px;font-weight:800">✨ AI</span> Suggest Learning Outcomes</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:3px">AI reads the question stem and proposes matching LOs — you approve before they're applied</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="curriCloseAI()">✕ Close</button>
    </div>
    <div class="modal-body" style="max-height:70vh">${body}</div>
    <div class="modal-footer">
      <button class="btn btn-ghost btn-sm" onclick="curriCloseAI()">Cancel</button>
      <button class="btn btn-coral" onclick="curriAIConfirm()" ${(s.loading || !s.selected.size)?'disabled style="opacity:.5;cursor:not-allowed"':''}>✓ Apply ${s.selected.size||0} tag${s.selected.size===1?'':'s'}</button>
    </div>
  </div>`;
}

/* ══ COVERAGE COMPUTE ══ */
function curriComputeCoverage(filters){
  // filters: {framework, grade, subject, chapterId, gradeFallback}
  const f = filters || {};
  const tree = (S && S.curriculumTree) || CURRI_TREE_SEED;
  const framework = f.framework || 'NCERT-LO-2017';
  const grade = f.grade || 'Grade 5';
  const subject = f.subject || 'Mathematics';
  // LOs in scope
  const chapters = ((tree[framework] || {})[grade] || {})[subject] || [];
  const losInScope = [];
  for (const ch of chapters) {
    if (f.chapterId && ch.chapterId !== f.chapterId) continue;
    for (const u of (ch.units||[])) for (const lo of (u.los||[])) {
      losInScope.push({framework, grade, subject, chapterId:ch.chapterId, chapterName:ch.name, unitId:u.unitId, unitName:u.name, code:lo.code, label:lo.label});
    }
  }
  // Tests in scope (use last 8 done/evaluating)
  const tests = (S && S.tests ? S.tests : []).filter(t => t.stage === 'done' || t.stage === 'evaluating' || t.stage === 'live').slice(-8);
  // Build cell map: code → testId → {count, mastery}
  const cells = {};
  losInScope.forEach(lo => { cells[lo.code] = {}; });
  // For each test, look at its questions & their tags
  for (const t of tests) {
    // Use S.testDrafts (per-test question list) if available; else fall back to S.questions filtered by topic
    const qs = (S.testDrafts && S.testDrafts[t.id]) ? S.testDrafts[t.id]
             : (S.questions || []).filter(q => (q.tags||[]).some(tg => losInScope.find(l=>l.code===tg.code && l.framework===tg.framework)));
    for (const q of qs) {
      const tags = (q.tags) || [];
      for (const tag of tags) {
        if (tag.framework !== framework) continue;
        if (!cells[tag.code]) continue;
        if (!cells[tag.code][t.id]) cells[tag.code][t.id] = {count:0, mastery:t.classAvg||null};
        cells[tag.code][t.id].count += 1;
      }
    }
  }
  // Total tested + summary
  const totalLOs = losInScope.length;
  const testedLOs = losInScope.filter(lo => Object.keys(cells[lo.code]).length > 0).length;
  return {framework, grade, subject, losInScope, tests, cells, totalLOs, testedLOs, untestedLOs: totalLOs - testedLOs};
}

/* ══ COVERAGE HEATMAP RENDER ══ */
let _curriCoverageFilters = {framework:'NCERT-LO-2017', grade:'Grade 5', subject:'Mathematics', chapterId:''};

function curriRenderHeatmap(rootEl){
  const root = (typeof rootEl === 'string') ? document.getElementById(rootEl) : rootEl;
  if (!root) return;
  const f = _curriCoverageFilters;
  const data = curriComputeCoverage(f);
  const tree = (S && S.curriculumTree) || CURRI_TREE_SEED;
  const chapters = curriGetChaptersForGrade(f.framework, f.grade, f.subject);
  const cov = data.testedLOs / Math.max(1, data.totalLOs);
  const covPct = Math.round(cov * 100);

  // Filter chips
  const frameworkChips = CURRI_FRAMEWORKS.map(fw => `<button onclick="curriSetCoverageFilter('framework','${fw.id}')" style="padding:5px 12px;border-radius:var(--r-pill);border:1.5px solid ${f.framework===fw.id?fw.color:'var(--border)'};background:${f.framework===fw.id?fw.bg:'#fff'};color:${f.framework===fw.id?fw.color:'var(--text-2)'};font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px"><span style="width:8px;height:8px;border-radius:50%;background:${fw.color}"></span>${fw.label}</button>`).join('');

  const chapterOptions = `<option value="">All chapters</option>` + chapters.map(ch => `<option value="${ch.chapterId}" ${f.chapterId===ch.chapterId?'selected':''}>${ch.name}</option>`).join('');

  // Headers — tests
  const testCols = data.tests.length ? data.tests.map(t => {
    const short = (t.name||'').replace(/^(Gr\d[A-Z]?\s+Maths\s+—\s+)/, '').replace(/^(Grade\s+\d+\s+\w+\s+—\s+)/, '');
    const truncated = short.length > 22 ? short.slice(0, 20) + '…' : short;
    return `<div style="min-width:80px;flex:1;text-align:center;font-size:10px;font-weight:700;color:var(--text-2);padding:6px 2px;border-bottom:1.5px solid var(--border);writing-mode:horizontal-tb;line-height:1.25">${truncated}<div style="font-size:9px;color:var(--muted);margin-top:2px;font-weight:500">${t.date||''}</div></div>`;
  }).join('') : '';

  // Rows — LOs
  const rows = data.losInScope.length ? data.losInScope.map(lo => {
    const cellsForLO = data.cells[lo.code] || {};
    const totalQs = Object.values(cellsForLO).reduce((a,c) => a+c.count, 0);
    const fwM = curriGetFramework(lo.framework);
    const cells = data.tests.length ? data.tests.map(t => {
      const cell = cellsForLO[t.id];
      if (!cell) return `<div style="min-width:80px;flex:1;height:36px;display:flex;align-items:center;justify-content:center"><span style="width:18px;height:18px;border-radius:50%;background:#F3F4F6;display:block"></span></div>`;
      const count = cell.count;
      // Mastery colour
      const mastery = cell.mastery;
      const tone = mastery == null ? '#6B7280' : mastery >= 80 ? '#10B981' : mastery >= 60 ? '#F59E0B' : '#EF4444';
      return `<div style="min-width:80px;flex:1;height:36px;display:flex;align-items:center;justify-content:center" title="${count} question${count===1?'':'s'} in ${t.name}${mastery!=null?` · class avg ${mastery}%`:''}"><span style="display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:22px;padding:0 7px;border-radius:var(--r-pill);background:${tone};color:#fff;font-family:var(--mono);font-size:11px;font-weight:800">${count}</span></div>`;
    }).join('') : `<div style="flex:1;padding:8px;color:var(--muted);font-style:italic;font-size:12px">No tests yet</div>`;

    const neverTested = totalQs === 0;
    return `<div class="heatmap-row" style="display:flex;align-items:stretch;border-bottom:1px solid var(--border);background:${neverTested?'#FFFBEB':'transparent'}">
      <div style="position:sticky;left:0;background:${neverTested?'#FFFBEB':'#fff'};z-index:2;min-width:280px;max-width:280px;padding:8px 12px;border-right:1.5px solid var(--border);display:flex;align-items:center;gap:8px">
        <span style="font-size:9px;font-weight:800;padding:2px 6px;border-radius:var(--r-pill);background:${fwM.bg};color:${fwM.color};border:1px solid ${fwM.border};flex-shrink:0">${fwM.short}</span>
        <div style="flex:1;min-width:0">
          <div style="font-family:var(--mono);font-size:11px;font-weight:700;color:${fwM.color}">${lo.code}</div>
          <div style="font-size:11.5px;color:var(--text);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${lo.label.replace(/"/g,'&quot;')}">${lo.label}</div>
        </div>
      </div>
      ${cells}
      <div style="position:sticky;right:0;background:${neverTested?'#FEE2E2':'var(--green-l)'};z-index:2;min-width:90px;max-width:90px;display:flex;align-items:center;justify-content:center;border-left:1.5px solid var(--border)">
        ${neverTested
          ? '<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:var(--red)"><span style="width:8px;height:8px;border-radius:50%;background:var(--red)"></span>NEVER</span>'
          : `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:#065F46"><span style="width:8px;height:8px;border-radius:50%;background:var(--green)"></span>${totalQs}q</span>`}
      </div>
    </div>`;
  }).join('') : `<div class="empty-state" style="padding:30px 20px"><div class="empty-icon">📚</div><div class="empty-title">No LOs in scope</div><div class="empty-sub">Try a different filter combination.</div></div>`;

  root.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:var(--bg);border-radius:var(--r-md);border:1.5px solid var(--border)">
        <span style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">Framework:</span>${frameworkChips}
        <span style="margin-left:8px;font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">Grade:</span>
        <select class="filter-select" onchange="curriSetCoverageFilter('grade',this.value)" style="font-size:12px">${['Grade 5','Grade 6'].map(g=>`<option ${f.grade===g?'selected':''}>${g}</option>`).join('')}</select>
        <span style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">Chapter:</span>
        <select class="filter-select" onchange="curriSetCoverageFilter('chapterId',this.value)" style="font-size:12px">${chapterOptions}</select>
      </div>
      <div style="display:flex;align-items:center;gap:14px;padding:14px 16px;background:linear-gradient(135deg,${cov>=0.7?'var(--green-l)':cov>=0.4?'var(--amber-l)':'var(--red-l)'},#fff);border:1.5px solid ${cov>=0.7?'#6EE7B7':cov>=0.4?'#FCD34D':'#FCA5A5'};border-radius:var(--r-lg);flex-wrap:wrap">
        <div style="font-family:var(--head);font-size:32px;font-weight:800;color:${cov>=0.7?'#065F46':cov>=0.4?'#92400E':'var(--red)'};line-height:1">${covPct}%</div>
        <div style="flex:1;min-width:240px">
          <div style="font-size:13px;font-weight:700">Across last ${data.tests.length||0} test${data.tests.length===1?'':'s'}: <strong>${data.testedLOs} of ${data.totalLOs}</strong> LOs tested${f.chapterId?` in ${chapters.find(c=>c.chapterId===f.chapterId)?.name}`:''}</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">${data.untestedLOs} LO${data.untestedLOs===1?'':'s'} never tested. Hover any cell for question count + class mastery.</div>
        </div>
        ${data.untestedLOs > 0 ? `<button class="btn btn-coral btn-sm" onclick="curriGenerateQuizForUntested()">✨ Generate quiz on untested LOs</button>` : ''}
      </div>
      <div style="border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:auto;background:#fff">
        <div style="display:flex;align-items:stretch;position:sticky;top:0;background:#fff;z-index:3;border-bottom:1.5px solid var(--border)">
          <div style="position:sticky;left:0;background:#fff;min-width:280px;max-width:280px;padding:10px 12px;border-right:1.5px solid var(--border);z-index:4;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2);font-family:var(--head)">Learning Outcome</div>
          ${testCols}
          <div style="position:sticky;right:0;background:#fff;min-width:90px;max-width:90px;padding:10px 8px;border-left:1.5px solid var(--border);z-index:4;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2);font-family:var(--head);text-align:center">Coverage</div>
        </div>
        ${rows}
      </div>
    </div>`;
}

function curriSetCoverageFilter(key, value){
  _curriCoverageFilters[key] = value;
  // Reset chapter when framework / grade changes
  if (key === 'framework' || key === 'grade') _curriCoverageFilters.chapterId = '';
  const panel = document.getElementById('res-coverage');
  if (panel) curriRenderHeatmap(panel);
}

function curriGenerateQuizForUntested(){
  toast('✨ Building a 5-Q quiz on untested LOs… (would auto-fill the Create Test wizard)','success');
  setTimeout(()=>navTo('create-test'), 600);
}
