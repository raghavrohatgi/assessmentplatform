/* ══ QUESTION CREATION WIZARD ══ */

/* ── Math symbol insertion ── */
let _qLastInput = null;
document.addEventListener('focusin', e => { if (e.target.matches('textarea,input[type=text],input:not([type])')) _qLastInput = e.target; });

function qInsertSymbol(sym) {
  const el = _qLastInput || document.getElementById('q-stem-input') || document.getElementById('q-fib-stem');
  if (!el) { toast('Click inside a text field first, then pick a symbol','info'); return; }
  const s = el.selectionStart || 0, e2 = el.selectionEnd || s;
  el.value = el.value.slice(0,s) + sym + el.value.slice(e2);
  el.selectionStart = el.selectionEnd = s + sym.length;
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.focus();
}

function qMathToolbarHTML(targetHint) {
  const groups = [
    {label:'Operators', syms:['÷','×','±','−','≠','≤','≥','≈','∞','∝']},
    {label:'Powers & Roots', syms:['²','³','⁴','⁰','¹','√','∛','∜','⁻¹']},
    {label:'Fractions', syms:['½','⅓','⅔','¼','¾','⅛','⅜','⅝','⅞']},
    {label:'Greek', syms:['π','θ','α','β','γ','δ','λ','μ','σ','Σ','Δ','∫']},
    {label:'Misc', syms:['°','%','‰','∈','∉','∩','∪','⊂','∠','⊥','∥','∴']},
  ];
  return `<div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:10px 12px;margin-bottom:10px">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
      <span style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;flex-shrink:0">∑ Math</span>
      ${groups.map(g=>`
        <span style="font-size:10px;font-weight:600;color:var(--muted);padding:0 4px 0 8px;border-left:1px solid var(--border)">${g.label}:</span>
        ${g.syms.map(s=>`<button type="button" onclick="qInsertSymbol('${s}')" style="min-width:28px;height:26px;border:1.5px solid var(--border);border-radius:var(--r-sm);background:var(--surface);font-size:13px;cursor:pointer;padding:0 4px;font-family:serif;transition:all .1s" onmouseover="this.style.background='var(--coral-l)';this.style.borderColor='var(--coral)'" onmouseout="this.style.background='var(--surface)';this.style.borderColor='var(--border)'" title="Insert ${s}">${s}</button>`).join('')}`).join('')}
      <button type="button" onclick="qShowEqBuilder()" style="margin-left:4px;padding:3px 10px;border:1.5px solid var(--blue);border-radius:var(--r-pill);background:var(--blue-l);color:#1D4ED8;font-size:11px;font-weight:700;cursor:pointer">f(x) Equation</button>
    </div>
  </div>`;
}

function qShowEqBuilder() {
  const templates = [
    {label:'Fraction a/b',    val:'a/b',     preview:'a ÷ b'},
    {label:'x squared',       val:'x²',      preview:'x²'},
    {label:'x cubed',         val:'x³',      preview:'x³'},
    {label:'Square root',     val:'√x',      preview:'√x'},
    {label:'Cube root',       val:'∛x',      preview:'∛x'},
    {label:'Percentage',      val:'x%',      preview:'x%'},
    {label:'Triangle ABC',    val:'△ABC',    preview:'△ABC'},
    {label:'Angle θ',         val:'∠θ = ',   preview:'∠θ ='},
    {label:'Parallel lines',  val:'AB ∥ CD', preview:'AB ∥ CD'},
    {label:'Sum formula',     val:'∑(n)',    preview:'∑(n)'},
  ];
  const modal = document.getElementById('eq-builder-modal');
  if (modal) { modal.classList.add('open'); return; }
  const m = document.createElement('div');
  m.className='modal-overlay'; m.id='eq-builder-modal';
  m.innerHTML=`<div class="modal" style="width:480px">
    <div class="modal-hdr"><div class="modal-title">f(x) Equation Builder</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById('eq-builder-modal').classList.remove('open')">✕</button></div>
    <div class="modal-body">
      <div style="font-size:13px;color:var(--text-2);margin-bottom:14px">Click a template to insert it at your cursor position, then edit the variables.</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        ${templates.map(t=>`<div onclick="qInsertSymbol('${t.val}');document.getElementById('eq-builder-modal').classList.remove('open')" style="padding:12px;border:1.5px solid var(--border);border-radius:var(--r-md);cursor:pointer;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)';this.style.background='var(--coral-l)'" onmouseout="this.style.borderColor='var(--border)';this.style.background=''">
          <div style="font-size:20px;font-family:serif;margin-bottom:4px">${t.preview}</div>
          <div style="font-size:11px;color:var(--muted)">${t.label}</div>
        </div>`).join('')}
      </div>
      <div style="margin-top:14px">
        <div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:6px">Or type your own equation:</div>
        <div style="display:flex;gap:8px">
          <input id="eq-custom" class="form-input" placeholder="e.g. 2x² + 3x − 5 = 0" style="flex:1">
          <button class="btn btn-coral btn-sm" onclick="const v=document.getElementById('eq-custom').value;if(v){qInsertSymbol(v);document.getElementById('eq-builder-modal').classList.remove('open')}">Insert</button>
        </div>
      </div>
    </div>
  </div>`;
  document.body.appendChild(m);
  m.addEventListener('click', e=>{ if(e.target===m) m.classList.remove('open'); });
  m.classList.add('open');
}

/* ── Image simulation ── */
function qAddImage(target) {
  // target: 'stem' | 'explanation' | 'opt-0' | 'opt-1' etc.
  // In prototype: pick from a small set of sample images
  const samples = [
    {name:'geometry-triangle.png', color:'#4A8FE7', emoji:'📐'},
    {name:'number-line.png',       color:'#10B981', emoji:'📏'},
    {name:'fraction-pie.png',      color:'#F47C57', emoji:'🥧'},
    {name:'graph-bars.png',        color:'#7C3AED', emoji:'📊'},
    {name:'solar-system.png',      color:'#1A1A2E', emoji:'🪐'},
    {name:'plant-diagram.png',     color:'#059669', emoji:'🌱'},
  ];
  const sample = samples[Math.floor(Math.random() * samples.length)];
  const img = {name: sample.name, color: sample.color, emoji: sample.emoji};

  if (target === 'stem') QW.stemImage = img;
  else if (target === 'explanation') QW.explanationImage = img;
  else if (target.startsWith('opt-')) {
    const idx = parseInt(target.split('-')[1]);
    if (!QW.optionImages) QW.optionImages = Array(QW.options.length).fill(null);
    QW.optionImages[idx] = img;
  }
  qPersistAll(); renderQWizard();
}

function qImageHTML(img, removeFn) {
  if (!img) return '';
  return `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:${img.color}18;border:1.5px solid ${img.color}44;border-radius:var(--r-md);margin-top:6px">
    <div style="width:48px;height:36px;border-radius:var(--r-sm);background:${img.color};display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0">${img.emoji}</div>
    <div style="flex:1;font-size:12px;font-weight:600;color:var(--text-2)">${img.name}</div>
    <button onclick="${removeFn}" style="border:none;background:none;cursor:pointer;color:var(--red);font-size:14px;padding:2px 4px">✕</button>
  </div>`;
}

/* ── Persist all form values to QW state ── */
function qPersistAll() {
  const stemEl = document.getElementById('q-stem-input') || document.getElementById('q-fib-stem');
  if (stemEl) QW.stem = stemEl.value;
  if (QW.type === 'mcq-sc' || QW.type === 'mcq-mc') {
    QW.options.forEach((_,i) => { const el=document.getElementById('q-opt-input-'+i); if(el) QW.options[i]=el.value; });
    const expEl = document.getElementById('q-explanation-input');
    if (expEl) QW.explanation = expEl.value;
  }
  if (QW.type === 'fib') {
    const fibStem = document.getElementById('q-fib-stem');
    if (fibStem) QW.stem = fibStem.value;
    const blankCount = (QW.stem.match(/\[blank\]/g)||[]).length;
    QW.blanks.forEach((_,i) => { const el=document.getElementById('q-fib-ans-'+i); if(el) QW.blanks[i].newVal=el.value; });
    while (QW.blanks.length < blankCount) QW.blanks.push({accepted:[],newVal:''});
    QW.blanks = QW.blanks.slice(0, blankCount);
  }
  if (QW.type === 'mtf') {
    QW.pairs.forEach((_,i) => {
      const a=document.getElementById('q-mtf-a-'+i), b=document.getElementById('q-mtf-b-'+i);
      if(a) QW.pairs[i].a=a.value; if(b) QW.pairs[i].b=b.value;
    });
    const ctx=document.getElementById('q-mtf-context'); if(ctx) QW.stem=ctx.value;
  }
  if (QW.type === 'short') {
    const newEl=document.getElementById('q-short-ans-input'); if(newEl) QW.shortNewVal=newEl.value;
    const expEl=document.getElementById('q-explanation-input'); if(expEl) QW.explanation=expEl.value;
  }
  if (QW.type === 'tf') {
    const expEl=document.getElementById('q-explanation-input'); if(expEl) QW.explanation=expEl.value;
  }
  const loEl=document.getElementById('q-learning-obj'); if(loEl) QW.learningObjective=loEl.value;
  const topicEl=document.getElementById('q-topic'); if(topicEl) QW.topic=topicEl.value;
  if (QW.type==='passage') qPassagePersist();
}

let QW = {};
const QW_TYPES = [
  {id:'mcq-sc',   icon:'🔘', name:'MCQ — Single Correct',      desc:'2–6 options · new block-based authoring (spec-mcq v1.1)'},
  {id:'mcq-mc',   icon:'☑️', name:'MCQ — Multi-Correct',       desc:'2–8 options · new block-based authoring (spec-mcq v1.1)'},
  // Hidden from authoring UI for now — re-enable by removing `hidden:true`. Lookups still resolve so legacy data renders.
  {id:'fib',      icon:'📝', name:'Fill in the Blank',          desc:'1–6 blanks — click Insert Blank at cursor', hidden:true},
  {id:'mtf',      icon:'🔗', name:'Match the Following',        desc:'2–8 column A ↔ column B pairs', hidden:true},
  {id:'short',    icon:'📖', name:'Short Answer',               desc:'Free-text, auto-scored by accepted answers', hidden:true},
  {id:'tf',       icon:'✅', name:'True / False',               desc:'Statement — student picks True or False'},
  {id:'passage',  icon:'📄', name:'Comprehension / Passage',    desc:'Shared text + multiple sub-questions'},
];

function renderCreateQuestion() {
  // Ensure the legacy page-hdr is visible — the block-based MCQ flow hides it during use
  const _scr = document.getElementById('screen-create-question');
  const _phdr = _scr && _scr.querySelector('.page-hdr');
  if (_phdr) _phdr.style.display = '';

  QW = {
    step:1, type:null, stem:'',
    options:['','','',''], correct:new Set(), // no option pre-selected
    optionImages:[null,null,null,null],
    stemImage:null, explanationImage:null,
    blanks:[{accepted:[],newVal:''}],
    pairs:[{a:'',b:''},{a:'',b:''},{a:'',b:''}],
    shortAnswers:[], shortNewVal:'',
    tfCorrect:null, explanation:'',
    learningObjective:'',
    grade:'Grade 5', subject:'Mathematics', topic:'', difficulty:'Medium', scope:'private',
    tags:[], chapterId:null, // multi-framework LO tags + chapter inheritance link
    translations:{}, // {hi:'…', mr:'…'} — English original lives in QW.stem
    // passage
    passageTitle:'', passageText:'', passageImage:null,
    subQuestions:[], // [{type,stem,options,correct,blanks,tfCorrect,explanation,optionImages}]
  };
  renderQWizard();
}

/* ── Translations panel — shown when one or more translations exist ── */
function qTranslationsPanelHTML(){
  const trs = (QW && QW.translations) || {};
  const codes = Object.keys(trs);
  if (!codes.length) return '';
  const langs = (typeof AI_LANGS !== 'undefined') ? AI_LANGS : [];
  const escape = s => (s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const isMCQ = QW.type==='mcq-sc' || QW.type==='mcq-mc';
  const correct = QW.correct || new Set();
  // Pull the freshest values from live form fields (user may have edited after translating)
  const liveStem = (document.getElementById('q-stem-input')?.value || document.getElementById('q-fib-stem')?.value || QW.stem || '').trim();
  const liveOptions = isMCQ ? (QW.options||[]).map((o,i)=>{
    const el = document.getElementById('q-opt-input-'+i);
    return el ? el.value : o;
  }) : [];
  const liveExplanation = (document.getElementById('q-explanation-input')?.value || QW.explanation || '').trim();

  const renderOptions = (options) => {
    if (!isMCQ || !options || !options.length) return '';
    return `<div style="border-top:1px dashed var(--border);margin-top:8px;padding-top:8px;display:flex;flex-direction:column;gap:4px">
      ${options.map((opt,oi)=>{
        const isC = correct.has(oi);
        return `<div style="font-size:12.5px;color:${isC?'#065F46':'var(--text-2)'};font-weight:${isC?'700':'500'};display:flex;align-items:flex-start;gap:6px"><span style="font-family:var(--mono);flex-shrink:0">${String.fromCharCode(65+oi)}.</span><span style="flex:1">${opt?escape(opt):'<em style="color:var(--muted)">empty</em>'}</span>${isC?'<span style="color:var(--green);font-weight:800;flex-shrink:0">✓</span>':''}</div>`;
      }).join('')}
    </div>`;
  };

  const renderExplanation = (text) => {
    if (!text || !text.trim()) return '';
    return `<div style="border-top:1px dashed var(--border);margin-top:8px;padding-top:8px;font-size:12px;color:var(--text-2);line-height:1.55;white-space:pre-wrap;font-style:italic">💡 ${escape(text)}</div>`;
  };

  // Header summary — what's included in the panel
  const summaryBits = ['stem'];
  if (isMCQ) summaryBits.push('options');
  if (liveExplanation) summaryBits.push('explanation');

  return `<div style="border:1.5px solid #FCD34D;background:linear-gradient(135deg,#FFFBEB,#FEF3C7);border-radius:var(--r-lg);padding:12px 14px;margin-top:-8px;margin-bottom:16px">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:6px">
      <div style="font-size:11px;font-weight:700;color:#92400E;font-family:var(--head);text-transform:uppercase;letter-spacing:.06em;display:inline-flex;align-items:center;gap:6px">📋 Side-by-side preview · ${codes.length+1} version${codes.length?'s':''} · ${summaryBits.join(' + ')}</div>
      <div style="font-size:11px;color:#92400E;opacity:.85">Edit the English above — click 🌐 Translate again on a language to refresh</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px">
      <div style="border:1.5px solid var(--border);background:#fff;border-radius:var(--r-md);padding:10px 12px">
        <div style="font-size:11px;font-weight:700;color:var(--text-2);margin-bottom:5px;display:flex;align-items:center;gap:5px">🇬🇧 English <span style="font-size:9px;font-weight:700;padding:1px 6px;border-radius:var(--r-pill);background:var(--green-l);color:#065F46">ORIGINAL</span></div>
        <div style="font-size:13.5px;color:var(--text);line-height:1.55;white-space:pre-wrap;min-height:42px">${liveStem ? escape(liveStem) : '<em style="color:var(--muted);font-size:12px">Type the English question above…</em>'}</div>
        ${renderOptions(liveOptions)}
        ${renderExplanation(liveExplanation)}
      </div>
      ${codes.map(code => {
        const lang = langs.find(l=>l.code===code);
        const label = lang ? lang.label : code;
        const tr = trs[code];
        // Backwards-compat: legacy string form vs new object form {stem, options, explanation}
        const trStem = (typeof tr === 'string') ? tr : (tr.stem || '');
        const trOptions = (typeof tr === 'object' && Array.isArray(tr.options)) ? tr.options : [];
        const trExplanation = (typeof tr === 'object') ? (tr.explanation || '') : '';
        return `<div style="border:1.5px solid #FCD34D;background:#fff;border-radius:var(--r-md);padding:10px 12px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
            <span style="font-size:11px;font-weight:700;color:#92400E;display:inline-flex;align-items:center;gap:5px">🌐 ${label}</span>
            <button onclick="qRemoveTranslation('${code}')" style="border:none;background:none;cursor:pointer;color:var(--red);font-size:14px;padding:0 4px;line-height:1" title="Remove this translation">✕</button>
          </div>
          <div style="font-size:13.5px;color:var(--text);line-height:1.55;white-space:pre-wrap;min-height:42px">${escape(trStem)}</div>
          ${renderOptions(trOptions)}
          ${renderExplanation(trExplanation)}
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function qRemoveTranslation(code){
  if (!QW.translations) return;
  delete QW.translations[code];
  renderQWizard();
  toast('Translation removed','info');
}

/* ── Curriculum tagging actions (step 3) ── */
function qOpenLOPicker(){
  if (typeof curriOpenLOPicker !== 'function') { toast('Curriculum module not loaded','error'); return; }
  curriOpenLOPicker({
    currentTags: QW.tags || [],
    gradeHint: QW.grade,
    subjectHint: QW.subject,
    onConfirm: (tags) => {
      QW.tags = tags;
      renderQWizard();
      toast('✓ '+tags.length+' Learning Outcome'+(tags.length===1?'':'s')+' tagged','success');
    },
  });
}

function qRemoveTag(idx){
  if (!QW.tags) return;
  QW.tags.splice(idx, 1);
  renderQWizard();
}

function renderQWizard() {
  const root = document.getElementById('create-q-root');
  if (!root) return;

  const stepLabels = ['Question Type','Author Content','Metadata','Preview & Save'];
  const stepTrack = stepLabels.map((lbl,i)=>{
    const n=i+1, cls=n<QW.step?'done':n===QW.step?'active':'';
    return `<div class="step-node"><div class="step-dot ${cls}">${n<QW.step?'✓':n}</div><div class="step-lbl ${cls}">${lbl}</div></div>${n<4?`<div class="step-line ${n<QW.step?'done':''}"></div>`:''}`;
  }).join('');

  let body = '';
  if (QW.step===1) body = renderQStep1();
  else if (QW.step===2) body = renderQStep2();
  else if (QW.step===3) body = renderQStep3();
  else body = renderQStep4();

  root.innerHTML = `
    <div class="wizard-wrap">
      <div class="wizard-hdr">
        <div class="step-track">${stepTrack}</div>
        <div class="autosave-note">Step ${QW.step} of 4 · ${QW.type ? QW_TYPES.find(t=>t.id===QW.type)?.name : 'Select a type'}</div>
      </div>
      <div class="wizard-body">${body}</div>
      <div class="wizard-footer">
        <button class="btn btn-ghost" id="q-prev-btn" onclick="qWizPrev()" style="visibility:${QW.step>1?'visible':'hidden'}">← Back</button>
        <span class="text-muted" id="q-step-label">Step ${QW.step} of 4</span>
        <button class="btn btn-coral" onclick="qWizNext()">${QW.step===4?'✅ Save to Bank →':'Next →'}</button>
      </div>
    </div>`;
}

/* Step 1 — Type picker */
function renderQStep1() {
  return `
    ${typeof aiCreateQuestionHeroHTML==='function' ? aiCreateQuestionHeroHTML() : ''}
    <div style="margin-bottom:18px"><div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">What kind of question is this?</div><div style="font-size:13px;color:var(--text-2)">Each type has a different authoring and student experience</div></div>
    <div class="type-grid">
      ${QW_TYPES.filter(t=>!t.hidden).map(t=>`
        <div class="type-card ${QW.type===t.id?'selected':''}" onclick="QW.type='${t.id}';renderQWizard()">
          <div class="type-icon">${t.icon}</div>
          <div class="type-name">${t.name}</div>
          <div class="type-desc">${t.desc}</div>
        </div>`).join('')}
    </div>
    ${QW.type ? `<div class="callout success" style="margin-top:16px"><span>${QW_TYPES.find(t=>t.id===QW.type)?.icon}</span><span>Selected: <strong>${QW_TYPES.find(t=>t.id===QW.type)?.name}</strong> — click Next to start authoring</span></div>` : '<div class="callout info" style="margin-top:16px"><span>👆</span><span>Click a question type above to select it, then click Next</span></div>'}`;
}

/* Step 2 — type-specific authoring */
function renderQStep2() {
  const type = QW.type;
  if (type==='mcq-sc'||type==='mcq-mc') return renderMCQAuthor();
  if (type==='fib')     return renderFIBAuthor();
  if (type==='mtf')     return renderMTFAuthor();
  if (type==='short')   return renderShortAuthor();
  if (type==='tf')      return renderTFAuthor();
  if (type==='passage') return renderPassageAuthor();
  return '<div class="callout error"><span>⚠</span><span>No type selected — go back and pick a question type</span></div>';
}

/* ── MCQ Author ── */
function renderMCQAuthor() {
  const isMC = QW.type==='mcq-mc';
  if (!QW.optionImages || QW.optionImages.length < QW.options.length)
    QW.optionImages = Array(QW.options.length).fill(null).map((_,i)=>QW.optionImages?.[i]||null);

  const optRows = QW.options.map((opt,i)=>{
    const isCorrect = QW.correct.has(i);
    const img = QW.optionImages[i];
    return `
      <div style="border:1.5px solid ${isCorrect?'var(--green)':'var(--border)'};border-radius:var(--r-lg);background:${isCorrect?'var(--green-l)':'var(--surface)'};overflow:hidden;" id="q-opt-row-${i}">
        <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;">
          <div onclick="qMCQToggleCorrect(${i})" style="width:28px;height:28px;border-radius:${isMC?'7px':'50%'};border:2px solid ${isCorrect?'var(--green)':'var(--border)'};background:${isCorrect?'var(--green)':'#fff'};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:${isCorrect?'#fff':'var(--muted)'};flex-shrink:0;cursor:pointer;font-family:var(--head);transition:all .12s">${isCorrect?'✓':String.fromCharCode(65+i)}</div>
          <input class="form-input" style="flex:1;padding:6px 10px;border:none;background:transparent;font-size:13.5px" placeholder="Option ${String.fromCharCode(65+i)} text…" value="${opt.replace(/"/g,'&quot;')}" oninput="QW.options[${i}]=this.value" id="q-opt-input-${i}" onkeydown="if(event.key==='Enter'){event.preventDefault();const nx=document.getElementById('q-opt-input-${i+1}');if(nx)nx.focus()}">
          <button type="button" class="btn btn-ghost btn-xs" onclick="qAddImage('opt-${i}')" title="Add image to this option" style="flex-shrink:0">📷</button>
          <button type="button" class="btn btn-ghost btn-xs" style="color:${isCorrect?'var(--green)':'var(--text-2)'};border-color:${isCorrect?'var(--green)':'var(--border)'};flex-shrink:0" onclick="qMCQToggleCorrect(${i})">${isCorrect?'✓ Correct':'Mark correct'}</button>
          ${QW.options.length>2?`<button type="button" style="border:none;background:none;cursor:pointer;color:var(--red);font-size:16px;padding:0 4px;flex-shrink:0" onclick="qRemoveOption(${i})">✕</button>`:''}
        </div>
        ${img ? `<div style="padding:0 12px 10px">${qImageHTML(img,`QW.optionImages[${i}]=null;renderQWizard()`)}</div>` : ''}
      </div>`;
  }).join('');

  const correctCount = QW.correct.size;
  const correctValid = isMC ? correctCount >= 2 : correctCount === 1;

  return `
    <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
      <div>
        <div style="font-family:var(--head);font-size:15px;font-weight:700;display:flex;align-items:center;gap:8px">${isMC?'☑️ MCQ — Multi-Correct':'🔘 MCQ — Single Correct'}<span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:var(--r-pill);background:${isMC?'var(--blue-l)':'var(--coral-l)'};color:${isMC?'#1D4ED8':'var(--coral-d)'}">${isMC?'Select all correct':'Exactly 1 correct'}</span></div>
        <div style="font-size:12px;color:var(--text-2);margin-top:3px">${isMC?'Submit button shown — student selects all correct options then submits':'Answer locks on tap — no Submit button shown to student'}</div>
      </div>
      <span style="font-size:12px;font-weight:700;padding:4px 12px;border-radius:var(--r-pill);background:${correctValid?'var(--green-l)':'var(--amber-l)'};color:${correctValid?'#065F46':'#92400E'}">${correctCount} correct marked ${correctValid?'✓':'— '+(isMC?'need ≥2':'need exactly 1')}</span>
    </div>

    ${typeof aiAssistToolbarHTML==='function' ? aiAssistToolbarHTML() : ''}
    ${qMathToolbarHTML('stem')}

    <div class="form-group">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <label class="form-label" style="margin-bottom:0">Question Stem <span style="color:var(--red)">*</span></label>
        <button type="button" class="btn btn-ghost btn-xs" onclick="qAddImage('stem')">📷 Add Image</button>
      </div>
      <textarea class="form-input" style="min-height:88px;font-size:14px;line-height:1.6" placeholder="Type your question here. Use the math toolbar above for symbols…" id="q-stem-input" oninput="QW.stem=this.value">${QW.stem}</textarea>
      ${QW.stemImage ? qImageHTML(QW.stemImage, 'QW.stemImage=null;renderQWizard()') : ''}
    </div>

    <div class="form-group">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <label class="form-label" style="margin-bottom:0">Answer Options <span style="color:var(--red)">*</span> <span style="font-size:11px;font-weight:400;color:var(--muted)">(click letter to mark correct)</span></label>
        <span style="font-size:11px;color:var(--muted)">${QW.options.length}/6 options</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">${optRows}</div>
      ${QW.options.length<6?`<button type="button" class="btn btn-ghost btn-sm" style="margin-top:8px;width:100%" onclick="qAddOption()">+ Add Option</button>`:''}
    </div>

    ${!correctValid && QW.options.some(o=>o) ? `<div class="callout warning"><span>⚠️</span><span>${isMC?'Mark at least 2 correct options for a multi-correct question.':'Mark exactly 1 correct option for a single-correct question.'}</span></div>` : ''}

    <div class="form-group">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <label class="form-label" style="margin-bottom:0">Explanation <span style="font-size:11px;font-weight:400;color:var(--muted)">(shown after test, not during)</span></label>
        <button type="button" class="btn btn-ghost btn-xs" onclick="qAddImage('explanation')">📷 Add Image</button>
      </div>
      <textarea class="form-input" style="min-height:64px" placeholder="Explain why the correct answer is right. Students see this after the test." id="q-explanation-input" oninput="QW.explanation=this.value">${QW.explanation}</textarea>
      ${QW.explanationImage ? qImageHTML(QW.explanationImage,'QW.explanationImage=null;renderQWizard()') : ''}
    </div>

    ${qTranslationsPanelHTML()}`;
}

function qMCQToggleCorrect(i) {
  qPersistAll();
  if (QW.type==='mcq-sc') QW.correct = new Set([i]);
  else { if (QW.correct.has(i)) QW.correct.delete(i); else QW.correct.add(i); }
  renderQWizard();
}

function qAddOption() {
  qPersistAll();
  if (QW.options.length < 6) {
    QW.options.push('');
    if (!QW.optionImages) QW.optionImages = [];
    QW.optionImages.push(null);
    renderQWizard();
  }
}

function qRemoveOption(i) {
  qPersistAll();
  QW.options.splice(i,1);
  if (QW.optionImages) QW.optionImages.splice(i,1);
  QW.correct = new Set([...QW.correct].filter(c=>c<QW.options.length).map(c=>c>i?c-1:c));
  renderQWizard();
}

/* ── FIB Author ── */
function renderFIBAuthor() {
  const blankCount = (QW.stem.match(/\[blank\]/g)||[]).length;
  while (QW.blanks.length < blankCount) QW.blanks.push({accepted:[],newVal:''});
  QW.blanks = QW.blanks.slice(0, blankCount); // fix: was Math.max(blankCount,1)

  return `
    <div style="margin-bottom:20px">
      <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:4px">📝 Fill in the Blank</div>
      <div style="font-size:12px;color:var(--text-2)">Type your sentence, then click "Insert Blank" where each blank should appear. Add accepted answers for each blank.</div>
    </div>

    ${typeof aiAssistToolbarHTML==='function' ? aiAssistToolbarHTML() : ''}
    ${qMathToolbarHTML('fib')}
    <div class="form-group">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <label class="form-label" style="margin-bottom:0">Question Stem <span style="color:var(--red)">*</span></label>
        <button type="button" class="btn btn-coral btn-xs" onmousedown="event.preventDefault()" onclick="qFIBInsertBlank()">+ Insert Blank</button>
      </div>
      <textarea class="form-input" style="min-height:90px;font-size:14px" id="q-fib-stem"
        placeholder="Type your question, then click Insert Blank where each gap should go."
        oninput="QW.stem=this.value;qFIBSyncBlanks()"
        onkeyup="_fibCursorPos=this.selectionStart"
        onmouseup="_fibCursorPos=this.selectionStart"
        onfocus="_fibCursorPos=this.selectionStart"
        onclick="_fibCursorPos=this.selectionStart">${QW.stem}</textarea>
      <div style="display:flex;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap">
        <div style="font-size:11px;color:${blankCount>0?'var(--green)':'var(--muted)'}">
          ${blankCount>0 ? `✓ ${blankCount} blank${blankCount>1?'s':''} inserted` : 'No blanks yet — position cursor in the text above, then click Insert Blank'}
        </div>
        ${blankCount>0?`<button type="button" class="btn btn-ghost btn-xs" onclick="qFIBClearAllBlanks()" style="color:var(--red)">✕ Clear all blanks</button>`:''}
      </div>
    </div>

    ${blankCount > 0 ? `
    <div class="form-group">
      <label class="form-label">Accepted Answers per Blank <span style="color:var(--red)">*</span></label>
      <div style="display:flex;flex-direction:column;gap:12px">
        ${QW.blanks.slice(0,blankCount).map((b,i)=>`
          <div style="border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px;background:var(--surface)">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
              <span style="background:var(--coral);color:#fff;font-size:11px;font-weight:700;padding:2px 9px;border-radius:var(--r-pill)">Blank ${i+1}</span>
              <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-2);cursor:pointer;margin-left:auto">
                <input type="checkbox" checked style="accent-color:var(--coral)"> Case-insensitive
              </label>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">
              ${b.accepted.map((a,j)=>`<span style="background:var(--green-l);border:1px solid #6EE7B7;border-radius:var(--r-pill);padding:4px 10px;font-size:13px;font-weight:600;color:#065F46;display:flex;align-items:center;gap:5px">${a}<span style="cursor:pointer;color:#065F46;font-size:14px" onclick="QW.blanks[${i}].accepted.splice(${j},1);renderQWizard()">×</span></span>`).join('')}
              ${b.accepted.length===0?'<span style="font-size:12px;color:var(--muted)">No answers added yet</span>':''}
            </div>
            <div style="display:flex;gap:8px">
              <input class="form-input" style="flex:1;padding:6px 10px;font-size:13px" placeholder="Type answer and press Enter…" id="q-fib-ans-${i}" value="${b.newVal||''}" oninput="QW.blanks[${i}].newVal=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();qFIBAddAnswer(${i})}">
              <button class="btn btn-ghost btn-sm" onclick="qFIBAddAnswer(${i})">+ Add</button>
            </div>
          </div>`).join('')}
      </div>
    </div>` : ''}

    <div class="form-group">
      <label class="form-label">Explanation <span style="font-size:11px;font-weight:400;color:var(--muted)">(shown after test)</span></label>
      <textarea class="form-input" id="q-explanation-input" style="min-height:64px" placeholder="Explain the correct answers…" oninput="QW.explanation=this.value">${QW.explanation}</textarea>
    </div>

    ${qTranslationsPanelHTML()}`;
}

let _fibCursorPos = null; // saved before Insert Blank button click steals focus

function qFIBInsertBlank() {
  const el = document.getElementById('q-fib-stem');
  if (!el) return;
  // Use saved cursor pos (set via onblur/onkeyup) or fall back to end
  const pos = (_fibCursorPos !== null) ? _fibCursorPos : (el.selectionStart !== undefined ? el.selectionStart : el.value.length);
  _fibCursorPos = null;
  QW.stem = el.value.slice(0, pos) + '[blank]' + el.value.slice(pos);
  qFIBSyncBlanks();
  renderQWizard();
  // Restore focus and cursor after re-render
  setTimeout(() => {
    const el2 = document.getElementById('q-fib-stem');
    if (el2) { el2.focus(); el2.selectionStart = el2.selectionEnd = pos + 7; _fibCursorPos = pos + 7; }
  }, 30);
}

function qFIBClearAllBlanks() {
  const el = document.getElementById('q-fib-stem');
  QW.stem = (el ? el.value : QW.stem).replace(/\[blank\]/g, '___');
  QW.blanks = [];
  renderQWizard();
}

function qFIBSyncBlanks() {
  const stem = document.getElementById('q-fib-stem')?.value || QW.stem;
  QW.stem = stem;
  const count = (stem.match(/\[blank\]/g)||[]).length;
  while (QW.blanks.length < count) QW.blanks.push({accepted:[],newVal:''});
  QW.blanks = QW.blanks.slice(0, count);
}

function qFIBAddAnswer(blankIdx) {
  const el = document.getElementById('q-fib-ans-'+blankIdx);
  const val = (el ? el.value : QW.blanks[blankIdx].newVal||'').trim();
  if (!val) return;
  if (!QW.blanks[blankIdx].accepted.includes(val)) QW.blanks[blankIdx].accepted.push(val);
  QW.blanks[blankIdx].newVal = '';
  renderQWizard();
}

/* ── MTF Author ── */
function renderMTFAuthor() {
  return `
    <div style="margin-bottom:20px">
      <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:4px">🔗 Match the Following</div>
      <div style="font-size:12px;color:var(--text-2)">Enter items in Column A and their matching answers in Column B. Students drag or connect the pairs. Add 2–8 pairs.</div>
    </div>

    ${typeof aiAssistToolbarHTML==='function' ? aiAssistToolbarHTML() : ''}
    ${qMathToolbarHTML('mtf')}
    <div class="form-group">
      <label class="form-label">Context / Instruction <span style="font-size:11px;font-weight:400;color:var(--muted)">(optional)</span></label>
      <textarea class="form-input" style="min-height:60px" id="q-mtf-context" placeholder="e.g. Match each planet with its distance from the Sun." oninput="QW.stem=this.value">${QW.stem}</textarea>
    </div>

    <div class="form-group">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <label class="form-label" style="margin-bottom:0">Matching Pairs <span style="color:var(--red)">*</span></label>
        <span style="font-size:11px;color:var(--muted)">${QW.pairs.length} pairs (2–8)</span>
      </div>
      <div style="display:grid;grid-template-columns:auto 1fr 40px 1fr auto;gap:8px;align-items:center;margin-bottom:4px">
        <div></div>
        <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;padding:0 8px">Column A</div>
        <div></div>
        <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;padding:0 8px">Column B</div>
        <div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px" id="q-mtf-pairs">
        ${QW.pairs.map((p,i)=>`
          <div style="display:grid;grid-template-columns:auto 1fr 40px 1fr auto;gap:8px;align-items:center">
            <span style="font-family:var(--mono);font-size:12px;color:var(--muted);background:var(--bg);border-radius:var(--r-sm);padding:4px 8px;text-align:center">${i+1}</span>
            <input class="form-input" style="padding:8px 12px;font-size:13px" placeholder="Column A item…" id="q-mtf-a-${i}" value="${p.a.replace(/"/g,'&quot;')}" oninput="QW.pairs[${i}].a=this.value">
            <div style="text-align:center;color:var(--muted);font-size:20px">↔</div>
            <input class="form-input" style="padding:8px 12px;font-size:13px" placeholder="Column B match…" id="q-mtf-b-${i}" value="${p.b.replace(/"/g,'&quot;')}" oninput="QW.pairs[${i}].b=this.value">
            ${QW.pairs.length>2?`<button type="button" style="border:none;background:none;cursor:pointer;color:var(--red);font-size:16px" onclick="qPersistAll();QW.pairs.splice(${i},1);renderQWizard()">✕</button>`:'<div></div>'}
          </div>`).join('')}
      </div>
      ${QW.pairs.length<8?`<button type="button" class="btn btn-ghost btn-sm" style="margin-top:8px" onclick="qPersistAll();QW.pairs.push({a:'',b:''});renderQWizard()">+ Add Pair (${QW.pairs.length}/8)</button>`:''}
    </div>

    <div class="callout info">
      <span>🔀</span>
      <span>Column B items are automatically shuffled for each student. Column A order stays fixed.</span>
    </div>`;
}

/* ── Short Answer Author ── */
function renderShortAuthor() {
  return `
    <div style="margin-bottom:16px">
      <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:4px">📖 Short Answer</div>
      <div style="font-size:12px;color:var(--text-2)">Student types a short free-text answer (up to 100 characters). Auto-scored by exact match or keyword list. Unmatched responses go to your Evaluation Queue.</div>
    </div>

    ${typeof aiAssistToolbarHTML==='function' ? aiAssistToolbarHTML() : ''}
    ${qMathToolbarHTML('short')}
    <div class="form-group">
      <label class="form-label">Question Stem <span style="color:var(--red)">*</span></label>
      <textarea class="form-input" style="min-height:90px;font-size:14px" id="q-stem-input" placeholder="e.g. What is the chemical symbol for water?" oninput="QW.stem=this.value">${QW.stem}</textarea>
    </div>

    <div class="form-group">
      <label class="form-label">Accepted Answers <span style="color:var(--red)">*</span> <span style="font-size:11px;font-weight:400;color:var(--muted)">(press Enter to add each)</span></label>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px;min-height:36px;padding:8px;border:1.5px solid var(--border);border-radius:var(--r-md);background:var(--surface)">
        ${QW.shortAnswers.map((a,i)=>`<span style="background:var(--green-l);border:1px solid #6EE7B7;border-radius:var(--r-pill);padding:4px 10px;font-size:13px;font-weight:600;color:#065F46;display:flex;align-items:center;gap:5px">${a}<span style="cursor:pointer;font-size:14px" onclick="QW.shortAnswers.splice(${i},1);renderQWizard()">×</span></span>`).join('')}
        ${QW.shortAnswers.length===0?'<span style="font-size:12px;color:var(--muted)">Add accepted answers below…</span>':''}
      </div>
      <div style="display:flex;gap:8px">
        <input class="form-input" id="q-short-ans-input" placeholder="e.g. H₂O or water" style="flex:1" oninput="QW.shortNewVal=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();qShortAddAnswer()}">
        <button class="btn btn-ghost btn-sm" onclick="qShortAddAnswer()">+ Add</button>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:4px">Add all acceptable spellings and formats. Matching is case-insensitive by default.</div>
    </div>

    <div class="form-row-2">
      <div class="form-group">
        <label class="form-label">Max Characters</label>
        <input class="form-input" type="number" value="100" min="10" max="500" placeholder="100">
      </div>
      <div class="form-group">
        <label class="form-label">Unmatched responses</label>
        <select class="form-input"><option>Send to Evaluation Queue</option><option>Mark as incorrect</option></select>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">Explanation <span style="font-size:11px;font-weight:400;color:var(--muted)">(shown after test)</span></label>
      <textarea class="form-input" id="q-explanation-input" style="min-height:60px" placeholder="Explain the correct answer…" oninput="QW.explanation=this.value">${QW.explanation}</textarea>
    </div>

    ${qTranslationsPanelHTML()}`;
}

function qShortAddAnswer() {
  const el = document.getElementById('q-short-ans-input');
  const val = (el?el.value:QW.shortNewVal||'').trim();
  if (!val) return;
  if (!QW.shortAnswers.includes(val)) QW.shortAnswers.push(val);
  QW.shortNewVal=''; renderQWizard();
}

/* ── True/False Author ── */
function renderTFAuthor() {
  return `
    <div style="margin-bottom:16px">
      <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:4px">✅ True / False</div>
      <div style="font-size:12px;color:var(--text-2)">Write a statement. Mark whether it is True or False. Answer locks immediately when student taps — no Submit button.</div>
    </div>

    ${typeof aiAssistToolbarHTML==='function' ? aiAssistToolbarHTML() : ''}
    ${qMathToolbarHTML('tf')}
    <div class="form-group">
      <label class="form-label">Statement <span style="color:var(--red)">*</span></label>
      <div style="font-size:11px;color:var(--muted);margin-bottom:6px">Write a clear, unambiguous statement that is definitely true or definitely false</div>
      <textarea class="form-input" style="min-height:90px;font-size:15px" id="q-stem-input" placeholder="e.g. The square root of 144 is 12." oninput="QW.stem=this.value">${QW.stem}</textarea>
    </div>

    <div class="form-group">
      <label class="form-label">Correct Answer <span style="color:var(--red)">*</span></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:4px">
        <div onclick="QW.tfCorrect='true';renderQWizard()" style="border:2px solid ${QW.tfCorrect==='true'?'var(--green)':'var(--border)'};border-radius:var(--r-xl);padding:24px;text-align:center;cursor:pointer;background:${QW.tfCorrect==='true'?'var(--green-l)':'var(--surface)'};transition:all .15s">
          <div style="font-size:36px;margin-bottom:8px">✅</div>
          <div style="font-family:var(--head);font-size:18px;font-weight:800;color:${QW.tfCorrect==='true'?'#065F46':'var(--text-2)'}">TRUE</div>
          <div style="font-size:12px;color:${QW.tfCorrect==='true'?'#065F46':'var(--muted)'}">This statement is correct</div>
          ${QW.tfCorrect==='true'?'<div style="margin-top:10px;font-size:12px;font-weight:700;color:var(--green)">✓ Selected as correct answer</div>':''}
        </div>
        <div onclick="QW.tfCorrect='false';renderQWizard()" style="border:2px solid ${QW.tfCorrect==='false'?'var(--red)':'var(--border)'};border-radius:var(--r-xl);padding:24px;text-align:center;cursor:pointer;background:${QW.tfCorrect==='false'?'var(--red-l)':'var(--surface)'};transition:all .15s">
          <div style="font-size:36px;margin-bottom:8px">❌</div>
          <div style="font-family:var(--head);font-size:18px;font-weight:800;color:${QW.tfCorrect==='false'?'var(--red)':'var(--text-2)'}">FALSE</div>
          <div style="font-size:12px;color:${QW.tfCorrect==='false'?'var(--red)':'var(--muted)'}">This statement is incorrect</div>
          ${QW.tfCorrect==='false'?'<div style="margin-top:10px;font-size:12px;font-weight:700;color:var(--red)">✓ Selected as correct answer</div>':''}
        </div>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">Explanation <span style="font-size:11px;font-weight:400;color:var(--muted)">(shown after test)</span></label>
      <textarea class="form-input" style="min-height:64px" id="q-explanation-input" placeholder="Explain why the answer is True/False…" oninput="QW.explanation=this.value">${QW.explanation}</textarea>
    </div>

    ${qTranslationsPanelHTML()}`;
}

/* ── Passage / Comprehension Author ── */
function renderPassageAuthor() {
  const subQHTML = QW.subQuestions.map((sq,i) => renderSubQCard(sq,i)).join('');
  return `
    <div style="margin-bottom:16px">
      <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:4px">📄 Comprehension / Passage</div>
      <div style="font-size:12px;color:var(--text-2)">Students see the passage on the left while answering all sub-questions on the right. Add 1–8 sub-questions of any type.</div>
    </div>

    <!-- Passage context -->
    <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-xl);padding:18px;margin-bottom:16px">
      <div style="font-family:var(--head);font-size:13px;font-weight:700;margin-bottom:12px;display:flex;align-items:center;gap:8px">
        <span style="background:var(--coral);color:#fff;font-size:11px;padding:2px 8px;border-radius:var(--r-pill)">PASSAGE</span>
        The shared text students read
      </div>
      <div class="form-group">
        <label class="form-label">Passage Title <span style="font-weight:400;color:var(--muted)">(optional)</span></label>
        <input class="form-input" id="q-passage-title" placeholder="e.g. Read the following paragraph about the water cycle" value="${QW.passageTitle||''}" oninput="QW.passageTitle=this.value">
      </div>
      ${qMathToolbarHTML('passage')}
      <div class="form-group" style="margin-bottom:8px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
          <label class="form-label" style="margin-bottom:0">Passage Text <span style="color:var(--red)">*</span></label>
          <button type="button" class="btn btn-ghost btn-xs" onclick="qAddImage('stem')">📷 Add Image / Diagram</button>
        </div>
        <textarea class="form-input" style="min-height:140px;font-size:14px;line-height:1.7" id="q-passage-text"
          placeholder="Paste or type the passage here. This can be a paragraph, a poem, a data table, or a diagram caption…"
          oninput="QW.passageText=this.value">${QW.passageText||''}</textarea>
        ${QW.stemImage ? qImageHTML(QW.stemImage,'QW.stemImage=null;renderQWizard()') : ''}
      </div>
      <div style="font-size:11px;color:var(--muted)">💡 Tip: You can include tables, bullet lists, or short poems here. Students see this while answering all questions below.</div>
    </div>

    <!-- Sub-questions -->
    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div style="font-family:var(--head);font-size:13px;font-weight:700;display:flex;align-items:center;gap:8px">
          <span style="background:var(--blue);color:#fff;font-size:11px;padding:2px 8px;border-radius:var(--r-pill)">QUESTIONS</span>
          ${QW.subQuestions.length} sub-question${QW.subQuestions.length!==1?'s':''} added
        </div>
        ${QW.subQuestions.length<8?`<button type="button" class="btn btn-coral btn-sm" onclick="qAddSubQuestion()">+ Add Sub-question</button>`:''}
      </div>

      ${QW.subQuestions.length===0 ? `
        <div style="border:2px dashed var(--border);border-radius:var(--r-xl);padding:32px;text-align:center">
          <div style="font-size:32px;margin-bottom:10px">❓</div>
          <div style="font-family:var(--head);font-size:14px;font-weight:700;margin-bottom:6px">No sub-questions yet</div>
          <div style="font-size:13px;color:var(--text-2);margin-bottom:16px">Add questions that refer to the passage above</div>
          <button type="button" class="btn btn-coral" onclick="qAddSubQuestion()">+ Add First Sub-question</button>
        </div>` :
        `<div style="display:flex;flex-direction:column;gap:12px">${subQHTML}</div>`}
    </div>`;
}

function renderSubQCard(sq, i) {
  const SUB_TYPES = [
    {id:'mcq-sc', icon:'🔘', label:'MCQ Single'},
    {id:'mcq-mc', icon:'☑️', label:'MCQ Multi'},
    {id:'fib',    icon:'📝', label:'Fill Blank'},
    {id:'short',  icon:'📖', label:'Short Ans.'},
    {id:'tf',     icon:'✅', label:'True/False'},
  ];

  const typeSpecific = renderSubQTypeSpecific(sq, i);

  return `
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-xl);overflow:hidden" id="subq-card-${i}">
      <div style="background:var(--bg);padding:12px 16px;border-bottom:1.5px solid var(--border);display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-family:var(--mono);font-size:11px;color:var(--muted);flex-shrink:0">Q${i+1}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${SUB_TYPES.map(t=>`<button type="button" onmousedown="event.preventDefault()" onclick="qSubQSetType(${i},'${t.id}')" style="padding:4px 10px;border:1.5px solid ${sq.type===t.id?'var(--coral)':'var(--border)'};border-radius:var(--r-pill);font-size:11px;font-weight:700;cursor:pointer;background:${sq.type===t.id?'var(--coral-l)':'var(--surface)'};color:${sq.type===t.id?'var(--coral-d)':'var(--text-2)'};white-space:nowrap">${t.icon} ${t.label}</button>`).join('')}
        </div>
        <div style="margin-left:auto;display:flex;gap:6px">
          ${i>0?`<button type="button" class="btn btn-ghost btn-xs" onclick="qMoveSubQ(${i},-1)">↑</button>`:''}
          ${i<QW.subQuestions.length-1?`<button type="button" class="btn btn-ghost btn-xs" onclick="qMoveSubQ(${i},1)">↓</button>`:''}
          <button type="button" class="btn btn-ghost btn-xs" style="color:var(--red)" onclick="qRemoveSubQ(${i})">✕ Remove</button>
        </div>
      </div>
      <div style="padding:16px">
        <div class="form-group" style="margin-bottom:12px">
          <label class="form-label" style="margin-bottom:4px">Sub-question ${i+1} <span style="color:var(--red)">*</span></label>
          <textarea class="form-input" style="min-height:72px;font-size:13.5px" placeholder="Question referring to the passage above…"
            id="subq-stem-${i}" oninput="QW.subQuestions[${i}].stem=this.value">${sq.stem||''}</textarea>
        </div>
        ${typeSpecific}
      </div>
    </div>`;
}

function renderSubQTypeSpecific(sq, i) {
  const type = sq.type;
  if (!type) return `<div class="callout info" style="padding:8px 12px;font-size:12px"><span>👆</span><span>Select a question type above to configure answers</span></div>`;

  if (type === 'mcq-sc' || type === 'mcq-mc') {
    const isMC = type === 'mcq-mc';
    if (!sq.options || !sq.options.length) sq.options = ['','','',''];
    if (!sq.correct) sq.correct = new Set();
    return `
      <div style="display:flex;flex-direction:column;gap:6px">
        ${sq.options.map((opt,j)=>{
          const isC = sq.correct instanceof Set ? sq.correct.has(j) : (sq.correct||[]).includes(j);
          return `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1.5px solid ${isC?'var(--green)':'var(--border)'};border-radius:var(--r-md);background:${isC?'var(--green-l)':'var(--surface)'}">
            <div onmousedown="event.preventDefault()" onclick="qSubQToggleCorrect(${i},${j})" style="width:24px;height:24px;border-radius:${isMC?'5px':'50%'};border:2px solid ${isC?'var(--green)':'var(--border)'};background:${isC?'var(--green)':'#fff'};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;cursor:pointer;color:${isC?'#fff':'var(--muted)'};font-family:var(--head);flex-shrink:0">${isC?'✓':String.fromCharCode(65+j)}</div>
            <input class="form-input" style="flex:1;border:none;background:transparent;padding:4px 6px;font-size:13px" placeholder="Option ${String.fromCharCode(65+j)}…" value="${(opt||'').replace(/"/g,'&quot;')}" oninput="QW.subQuestions[${i}].options[${j}]=this.value">
            ${sq.options.length>2?`<button type="button" style="border:none;background:none;color:var(--red);cursor:pointer;font-size:14px" onclick="QW.subQuestions[${i}].options.splice(${j},1);renderQWizard()">✕</button>`:''}
          </div>`;
        }).join('')}
        ${sq.options.length<6?`<button type="button" class="btn btn-ghost btn-xs" style="margin-top:4px" onclick="QW.subQuestions[${i}].options.push('');renderQWizard()">+ Option</button>`:''}
      </div>`;
  }

  if (type === 'fib') {
    const blankCount = ((sq.stem||'').match(/\[blank\]/g)||[]).length;
    if (!sq.blanks) sq.blanks = [];
    while (sq.blanks.length < blankCount) sq.blanks.push({accepted:[]});
    sq.blanks = sq.blanks.slice(0, blankCount);
    return `
      <div style="margin-bottom:8px">
        <button type="button" class="btn btn-coral btn-xs" onmousedown="event.preventDefault()" onclick="qSubQInsertBlank(${i})">+ Insert Blank in Q${i+1}</button>
        ${blankCount>0?`<span style="margin-left:8px;font-size:11px;color:var(--green)">✓ ${blankCount} blank${blankCount>1?'s':''}</span>`:''}
      </div>
      ${blankCount>0?sq.blanks.map((b,bi)=>`
        <div style="border:1.5px solid var(--border);border-radius:var(--r-md);padding:10px;margin-bottom:6px;background:var(--bg)">
          <div style="font-size:11px;font-weight:700;color:var(--coral-d);margin-bottom:6px">Blank ${bi+1} accepted answers:</div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">
            ${(b.accepted||[]).map((a,ai)=>`<span style="background:var(--green-l);border:1px solid #6EE7B7;border-radius:var(--r-pill);padding:3px 8px;font-size:12px;font-weight:600;color:#065F46;display:flex;align-items:center;gap:4px">${a}<span style="cursor:pointer" onclick="QW.subQuestions[${i}].blanks[${bi}].accepted.splice(${ai},1);renderQWizard()">×</span></span>`).join('')}
            ${!b.accepted||b.accepted.length===0?'<span style="font-size:11px;color:var(--muted)">None added yet</span>':''}
          </div>
          <div style="display:flex;gap:6px">
            <input class="form-input" style="flex:1;padding:5px 8px;font-size:12px" placeholder="Type answer, press Enter" id="subq-fib-${i}-${bi}" onkeydown="if(event.key==='Enter'){event.preventDefault();qSubQAddFIBAnswer(${i},${bi})}">
            <button type="button" class="btn btn-ghost btn-xs" onclick="qSubQAddFIBAnswer(${i},${bi})">+ Add</button>
          </div>
        </div>`).join(''):''}`;
  }

  if (type === 'tf') {
    return `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div onclick="QW.subQuestions[${i}].tfCorrect='true';renderQWizard()" style="padding:14px;border:2px solid ${sq.tfCorrect==='true'?'var(--green)':'var(--border)'};border-radius:var(--r-lg);text-align:center;cursor:pointer;background:${sq.tfCorrect==='true'?'var(--green-l)':'var(--surface)'}">
          <div style="font-size:22px">✅</div><div style="font-weight:700;font-size:14px;margin-top:4px;color:${sq.tfCorrect==='true'?'#065F46':'var(--text-2)'}">TRUE ${sq.tfCorrect==='true'?'✓':''}</div>
        </div>
        <div onclick="QW.subQuestions[${i}].tfCorrect='false';renderQWizard()" style="padding:14px;border:2px solid ${sq.tfCorrect==='false'?'var(--red)':'var(--border)'};border-radius:var(--r-lg);text-align:center;cursor:pointer;background:${sq.tfCorrect==='false'?'var(--red-l)':'var(--surface)'}">
          <div style="font-size:22px">❌</div><div style="font-weight:700;font-size:14px;margin-top:4px;color:${sq.tfCorrect==='false'?'var(--red)':'var(--text-2)'}">FALSE ${sq.tfCorrect==='false'?'✓':''}</div>
        </div>
      </div>`;
  }

  if (type === 'short') {
    return `
      <div style="display:flex;flex-wrap:wrap;gap:4px;padding:8px;border:1.5px solid var(--border);border-radius:var(--r-md);background:var(--surface);min-height:36px;margin-bottom:6px">
        ${(sq.shortAnswers||[]).map((a,ai)=>`<span style="background:var(--green-l);border:1px solid #6EE7B7;border-radius:var(--r-pill);padding:3px 8px;font-size:12px;font-weight:600;color:#065F46;display:flex;align-items:center;gap:4px">${a}<span style="cursor:pointer" onclick="QW.subQuestions[${i}].shortAnswers.splice(${ai},1);renderQWizard()">×</span></span>`).join('')}
        ${!sq.shortAnswers||sq.shortAnswers.length===0?'<span style="font-size:11px;color:var(--muted)">Add accepted answers below</span>':''}
      </div>
      <div style="display:flex;gap:6px">
        <input class="form-input" style="flex:1;padding:5px 8px;font-size:12px" placeholder="Accepted answer, press Enter" id="subq-short-${i}" onkeydown="if(event.key==='Enter'){event.preventDefault();qSubQAddShortAnswer(${i})}">
        <button type="button" class="btn btn-ghost btn-xs" onclick="qSubQAddShortAnswer(${i})">+ Add</button>
      </div>`;
  }

  return '';
}

/* Sub-question management */
function qAddSubQuestion() {
  qPassagePersist();
  QW.subQuestions.push({type:'mcq-sc', stem:'', options:['','','',''], correct:new Set(), blanks:[], tfCorrect:null, shortAnswers:[]});
  renderQWizard();
}

function qRemoveSubQ(i) {
  qPassagePersist();
  QW.subQuestions.splice(i,1);
  renderQWizard();
}

function qMoveSubQ(i, dir) {
  qPassagePersist();
  const j = i + dir;
  if (j < 0 || j >= QW.subQuestions.length) return;
  [QW.subQuestions[i], QW.subQuestions[j]] = [QW.subQuestions[j], QW.subQuestions[i]];
  renderQWizard();
}

function qSubQSetType(i, type) {
  qPassagePersist();
  QW.subQuestions[i].type = type;
  if (type==='mcq-sc'||type==='mcq-mc') { if(!QW.subQuestions[i].options||!QW.subQuestions[i].options.length) QW.subQuestions[i].options=['','','','']; if(!QW.subQuestions[i].correct) QW.subQuestions[i].correct=new Set(); }
  renderQWizard();
}

function qSubQToggleCorrect(sqIdx, optIdx) {
  qPassagePersist();
  const sq = QW.subQuestions[sqIdx];
  if (!(sq.correct instanceof Set)) sq.correct = new Set(sq.correct||[]);
  if (sq.type === 'mcq-sc') { sq.correct = new Set([optIdx]); }
  else { if (sq.correct.has(optIdx)) sq.correct.delete(optIdx); else sq.correct.add(optIdx); }
  renderQWizard();
}

function qSubQInsertBlank(sqIdx) {
  qPassagePersist();
  const el = document.getElementById('subq-stem-'+sqIdx);
  const sq = QW.subQuestions[sqIdx];
  const pos = el ? (el.selectionStart || el.value.length) : (sq.stem||'').length;
  sq.stem = (el ? el.value : sq.stem||'').slice(0,pos) + '[blank]' + (el ? el.value : sq.stem||'').slice(pos);
  if (!sq.blanks) sq.blanks = [];
  const count = (sq.stem.match(/\[blank\]/g)||[]).length;
  while (sq.blanks.length < count) sq.blanks.push({accepted:[]});
  sq.blanks = sq.blanks.slice(0, count);
  renderQWizard();
  setTimeout(()=>{ const el2=document.getElementById('subq-stem-'+sqIdx); if(el2){el2.focus();el2.selectionStart=el2.selectionEnd=pos+7;} },30);
}

function qSubQAddFIBAnswer(sqIdx, blankIdx) {
  const el = document.getElementById(`subq-fib-${sqIdx}-${blankIdx}`);
  const val = (el ? el.value : '').trim();
  if (!val) return;
  if (!QW.subQuestions[sqIdx].blanks[blankIdx].accepted) QW.subQuestions[sqIdx].blanks[blankIdx].accepted=[];
  if (!QW.subQuestions[sqIdx].blanks[blankIdx].accepted.includes(val)) QW.subQuestions[sqIdx].blanks[blankIdx].accepted.push(val);
  if (el) el.value='';
  renderQWizard();
}

function qSubQAddShortAnswer(sqIdx) {
  const el = document.getElementById('subq-short-'+sqIdx);
  const val = (el ? el.value : '').trim();
  if (!val) return;
  if (!QW.subQuestions[sqIdx].shortAnswers) QW.subQuestions[sqIdx].shortAnswers=[];
  if (!QW.subQuestions[sqIdx].shortAnswers.includes(val)) QW.subQuestions[sqIdx].shortAnswers.push(val);
  if (el) el.value='';
  renderQWizard();
}

function qPassagePersist() {
  const titleEl = document.getElementById('q-passage-title');
  const textEl  = document.getElementById('q-passage-text');
  if (titleEl) QW.passageTitle = titleEl.value;
  if (textEl)  QW.passageText  = textEl.value;
  QW.subQuestions.forEach((sq,i) => {
    const stemEl = document.getElementById('subq-stem-'+i);
    if (stemEl) sq.stem = stemEl.value;
  });
}

/* Step 3 — Metadata */
function renderQStep3() {
  const t = QW_TYPES.find(x=>x.id===QW.type);
  return `
    <div style="margin-bottom:18px">
      <div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">Tag your question</div>
      <div style="font-size:13px;color:var(--text-2)">Good tags make your question findable in the bank and help the blueprint system pick the right questions</div>
    </div>

    <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 16px;margin-bottom:20px;display:flex;align-items:center;gap:10px">
      <span style="font-size:20px">${t?.icon||'?'}</span>
      <div>
        <div style="font-size:12px;font-weight:700;color:var(--text-2)">${t?.name||''}</div>
        <div style="font-size:13px;font-weight:600;color:var(--text);margin-top:2px">${QW.stem||'(no stem entered)'}</div>
      </div>
    </div>

    <div class="form-row-2">
      <div class="form-group">
        <label class="form-label">Grade <span style="color:var(--red)">*</span></label>
        <select class="form-input" onchange="QW.grade=this.value">
          ${['Grade 1','Grade 2','Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8'].map(g=>`<option ${QW.grade===g?'selected':''}>${g}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Subject <span style="color:var(--red)">*</span></label>
        <select class="form-input" onchange="QW.subject=this.value">
          ${['Mathematics','Science','English','Social Studies','Hindi'].map(s=>`<option ${QW.subject===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">Topic / Chapter <span style="color:var(--red)">*</span></label>
      <input class="form-input" id="q-topic" placeholder="e.g. Fractions, Area & Perimeter, Photosynthesis" value="${QW.topic}" oninput="QW.topic=this.value">
      <div style="font-size:11px;color:var(--muted);margin-top:4px">Free-text label. For curriculum-aligned tagging, use Learning Outcomes below.</div>
    </div>

    <div class="form-group">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;flex-wrap:wrap;gap:6px">
        <label class="form-label" style="margin-bottom:0">🎯 Learning Outcomes <span style="font-size:11px;font-weight:400;color:var(--muted)">— multi-framework</span></label>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn btn-ghost btn-xs" onclick="aiSuggestLOsForQuestion()">✨ AI Suggest</button>
          <button type="button" class="btn btn-coral btn-xs" onclick="qOpenLOPicker()">+ Add LO</button>
        </div>
      </div>
      <div style="border:1.5px solid ${(QW.tags||[]).length?'var(--border)':'var(--amber)'};background:${(QW.tags||[]).length?'var(--surface)':'#FFFBEB'};border-radius:var(--r-md);padding:10px 12px;min-height:42px">
        ${(QW.tags||[]).length
          ? curriRenderTagChips(QW.tags, {removable:true, onRemove:'qRemoveTag(__i__)'})
          : '<span style="font-size:12px;color:#92400E;font-style:italic">No LOs tagged yet. Click <strong>✨ AI Suggest</strong> for AI-picked tags, or <strong>+ Add LO</strong> to browse the NCERT 2017 / CBSE CBE 2024 frameworks.</span>'}
      </div>
      ${QW.chapterId ? `<div style="margin-top:6px;font-size:11px;color:var(--text-2)">Inherited from chapter <strong>${curriGetChapter(QW.chapterId)?.chapterName || QW.chapterId}</strong> — overridable per question.</div>` : ''}
    </div>

    <div class="form-group">
      <label class="form-label">Learning Objective <span style="font-size:11px;font-weight:400;color:var(--muted)">(optional, free-text)</span></label>
      <input class="form-input" id="q-learning-obj" placeholder="e.g. Student can identify equivalent fractions using visual models" value="${QW.learningObjective||''}" oninput="QW.learningObjective=this.value">
      <div style="font-size:11px;color:var(--muted);margin-top:4px">Free-text supplement to the Learning Outcomes above.</div>
    </div>

    <div class="form-row-2">
      <div class="form-group">
        <label class="form-label">Difficulty</label>
        <div style="display:flex;gap:8px">
          ${['Easy','Medium','Hard'].map(d=>`<div onclick="QW.difficulty='${d}';renderQWizard()" style="flex:1;padding:10px;border:2px solid ${QW.difficulty===d?'var(--coral)':'var(--border)'};border-radius:var(--r-md);text-align:center;cursor:pointer;background:${QW.difficulty===d?'var(--coral-l)':'var(--surface)'}">
            <div style="font-size:14px">${d==='Easy'?'😊':d==='Medium'?'🤔':'😓'}</div>
            <div style="font-size:12px;font-weight:700;color:${QW.difficulty===d?'var(--coral-d)':'var(--text-2)'};">${d}</div>
          </div>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Visibility / Scope</label>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${[['private','🔒 Private','Only visible to you'],['school','🏫 School','Shared with all school teachers (needs admin approval)']].map(([v,lbl,desc])=>`
            <label style="display:flex;align-items:flex-start;gap:10px;padding:10px;border:2px solid ${QW.scope===v?'var(--coral)':'var(--border)'};border-radius:var(--r-md);cursor:pointer;background:${QW.scope===v?'var(--coral-l)':'var(--surface)'}">
              <input type="radio" name="q-scope" value="${v}" ${QW.scope===v?'checked':''} onchange="QW.scope=this.value;renderQWizard()" style="margin-top:2px;accent-color:var(--coral)">
              <div><div style="font-size:13px;font-weight:700">${lbl}</div><div style="font-size:11px;color:var(--text-2)">${desc}</div></div>
            </label>`).join('')}
        </div>
      </div>
    </div>`;
}

/* Step 4 — Preview */
function renderQStep4() {
  const t = QW_TYPES.find(x=>x.id===QW.type);
  let previewContent = '';

  if (QW.type==='mcq-sc'||QW.type==='mcq-mc') {
    previewContent = `
      <div style="display:flex;flex-direction:column;gap:8px">
        ${QW.options.filter(o=>o).map((opt,i)=>{
          const isCorrect = QW.correct.has(i);
          return `<div style="display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:var(--r-md);border:1.5px solid ${isCorrect?'var(--green)':'var(--border)'};background:${isCorrect?'var(--green-l)':'#fff'};font-size:13.5px">
            <div style="width:22px;height:22px;border-radius:${QW.type==='mcq-mc'?'5px':'50%'};border:2px solid ${isCorrect?'var(--green)':'var(--border)'};background:${isCorrect?'var(--green)':'transparent'};display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;flex-shrink:0">${isCorrect?'✓':''}</div>
            <span style="${isCorrect?'font-weight:700;color:#065F46':''}">${opt}</span>
            ${isCorrect?'<span style="margin-left:auto;font-size:11px;font-weight:700;color:var(--green)">Correct</span>':''}
          </div>`;
        }).join('')}
      </div>`;
  } else if (QW.type==='tf') {
    previewContent = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div style="padding:16px;border:2px solid ${QW.tfCorrect==='true'?'var(--green)':'var(--border)'};border-radius:var(--r-lg);text-align:center;background:${QW.tfCorrect==='true'?'var(--green-l)':'#fff'}"><div style="font-size:28px">✅</div><div style="font-weight:700;font-size:16px;margin-top:6px;color:${QW.tfCorrect==='true'?'#065F46':'var(--text-2)'}">TRUE ${QW.tfCorrect==='true'?'✓':''}</div></div>
        <div style="padding:16px;border:2px solid ${QW.tfCorrect==='false'?'var(--red)':'var(--border)'};border-radius:var(--r-lg);text-align:center;background:${QW.tfCorrect==='false'?'var(--red-l)':'#fff'}"><div style="font-size:28px">❌</div><div style="font-weight:700;font-size:16px;margin-top:6px;color:${QW.tfCorrect==='false'?'var(--red)':'var(--text-2)'}">FALSE ${QW.tfCorrect==='false'?'✓':''}</div></div>
      </div>`;
  } else if (QW.type==='fib') {
    const displayStem = QW.stem.replace(/\[blank\]/g, (m,i)=>`<span style="display:inline-block;background:var(--coral-l);border:1.5px solid var(--coral);border-radius:4px;padding:1px 10px;font-weight:700;color:var(--coral-d);font-size:13px;margin:0 3px">________</span>`);
    previewContent = `<div style="font-size:14px;line-height:2">${displayStem}</div>`;
  } else if (QW.type==='mtf') {
    previewContent = `
      <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center">
        <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;padding:0 8px">Column A</div><div></div><div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;padding:0 8px">Column B (shuffled for students)</div>
        ${QW.pairs.filter(p=>p.a&&p.b).map((p,i)=>`
          <div style="padding:9px 12px;border:1.5px solid var(--border);border-radius:var(--r-md);font-size:13px;font-weight:600">${i+1}. ${p.a}</div>
          <div style="text-align:center;color:var(--muted);font-size:18px">—</div>
          <div style="padding:9px 12px;border:1.5px solid var(--green);border-radius:var(--r-md);font-size:13px;font-weight:600;background:var(--green-l);color:#065F46">${p.b}</div>`).join('')}
      </div>`;
  } else if (QW.type==='short') {
    previewContent = `
      <div style="border:1.5px solid var(--border);border-radius:var(--r-md);padding:12px;font-size:13px;color:var(--muted);min-height:60px">Student types their answer here…</div>
      <div style="margin-top:10px;font-size:12px;color:var(--text-2)">Accepted: ${QW.shortAnswers.length?QW.shortAnswers.map(a=>`<strong>${a}</strong>`).join(', '):'(none added yet)'}</div>`;
  } else if (QW.type==='passage') {
    const subQPreviews = QW.subQuestions.map((sq,i)=>{
      let ansSection = '';
      if (sq.type==='mcq-sc'||sq.type==='mcq-mc') {
        ansSection = (sq.options||[]).filter(o=>o).map((o,j)=>{
          const isC = sq.correct instanceof Set ? sq.correct.has(j) : false;
          return `<div style="padding:7px 10px;border:1.5px solid ${isC?'var(--green)':'var(--border)'};border-radius:var(--r-sm);font-size:12px;background:${isC?'var(--green-l)':'#fff'};margin-bottom:4px">${isC?'✓ ':''}<strong>${String.fromCharCode(65+j)}.</strong> ${o}</div>`;
        }).join('');
      } else if (sq.type==='tf') {
        ansSection = `<div style="display:flex;gap:8px"><div style="padding:8px 16px;border:2px solid ${sq.tfCorrect==='true'?'var(--green)':'var(--border)'};border-radius:var(--r-md);font-size:12px;font-weight:700;background:${sq.tfCorrect==='true'?'var(--green-l)':'#fff'}">TRUE${sq.tfCorrect==='true'?' ✓':''}</div><div style="padding:8px 16px;border:2px solid ${sq.tfCorrect==='false'?'var(--red)':'var(--border)'};border-radius:var(--r-md);font-size:12px;font-weight:700;background:${sq.tfCorrect==='false'?'var(--red-l)':'#fff'}">FALSE${sq.tfCorrect==='false'?' ✓':''}</div></div>`;
      } else if (sq.type==='fib') {
        const display = (sq.stem||'').replace(/\[blank\]/g,'<span style="display:inline-block;background:var(--coral-l);border:1.5px solid var(--coral);border-radius:3px;padding:1px 10px;font-weight:700;color:var(--coral-d)">______</span>');
        return `<div style="padding:12px;border:1.5px solid var(--border);border-radius:var(--r-lg);margin-bottom:8px"><div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px">Q${i+1} · Fill in the Blank</div><div style="font-size:13px;line-height:1.8">${display}</div></div>`;
      } else {
        ansSection = `<div style="border:1.5px solid var(--border);border-radius:var(--r-md);padding:8px 10px;font-size:12px;color:var(--muted)">Student types answer here…</div>`;
      }
      return `<div style="padding:12px;border:1.5px solid var(--border);border-radius:var(--r-lg);margin-bottom:8px"><div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px">Q${i+1} · ${sq.type}</div><div style="font-size:13px;font-weight:600;margin-bottom:8px">${sq.stem||'(no stem)'}</div>${ansSection}</div>`;
    }).join('');

    previewContent = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:4px">
        <div style="background:#FFFDF8;border:1.5px solid #FCD34D;border-radius:var(--r-lg);padding:16px">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin-bottom:8px">PASSAGE</div>
          ${QW.passageTitle?`<div style="font-weight:700;font-size:13px;margin-bottom:8px">${QW.passageTitle}</div>`:''}
          <div style="font-size:13px;line-height:1.8;white-space:pre-wrap">${QW.passageText||'(passage text)'}</div>
          ${QW.stemImage?`<div style="margin-top:10px">${qImageHTML(QW.stemImage,'')}</div>`:''}
        </div>
        <div>
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin-bottom:8px">QUESTIONS (${QW.subQuestions.length})</div>
          ${subQPreviews||'<div style="color:var(--muted);font-size:13px">No sub-questions added</div>'}
        </div>
      </div>`;
    // Override summary to not show single stem
    return `
      <div style="margin-bottom:16px"><div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">Preview — Student View</div></div>
      <div style="background:#F9FAFB;border:1.5px solid var(--border);border-radius:var(--r-xl);padding:20px;margin-bottom:16px">${previewContent}</div>
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 16px">
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;font-size:13px">
          <div><div style="color:var(--muted);font-size:11px">Type</div><div style="font-weight:700">📄 Passage — ${QW.subQuestions.length} sub-questions</div></div>
          <div><div style="color:var(--muted);font-size:11px">Grade & Subject</div><div style="font-weight:700">${QW.grade} · ${QW.subject}</div></div>
          <div><div style="color:var(--muted);font-size:11px">Topic</div><div style="font-weight:700">${QW.topic||'—'}</div></div>
          <div><div style="color:var(--muted);font-size:11px">Difficulty</div><div style="font-weight:700">${QW.difficulty}</div></div>
          <div><div style="color:var(--muted);font-size:11px">Scope</div><div style="font-weight:700">${QW.scope==='private'?'🔒 Private':'🏫 School'}</div></div>
        </div>
      </div>`;
  }

  return `
    <div style="margin-bottom:16px;display:flex;align-items:start;justify-content:space-between;gap:14px;flex-wrap:wrap">
      <div>
        <div style="font-family:var(--head);font-size:16px;font-weight:700;margin-bottom:4px">Preview — Student View</div>
        <div style="font-size:13px;color:var(--text-2)">This is how the question appears to a student during a test</div>
      </div>
      <button class="btn btn-blue btn-sm" onclick="accOpenPreview(accPreviewFromWizard())">👁 Preview as student (with accessibility tools)</button>
    </div>

    <div style="background:#F9FAFB;border:1.5px solid var(--border);border-radius:var(--r-xl);padding:24px;margin-bottom:16px">
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin-bottom:10px">${t?.icon} ${t?.name} · ${QW.difficulty} · ${QW.subject} · ${QW.grade}</div>
      <div style="font-size:16px;font-weight:600;line-height:1.7;margin-bottom:16px;color:var(--navy)">${QW.stem||'<span style="color:var(--muted)">(no question stem entered)</span>'}</div>
      ${previewContent}
      ${QW.explanation?`<div style="margin-top:16px;padding:12px 14px;background:var(--blue-l);border-radius:var(--r-md);font-size:12px;color:#1D4ED8"><strong>Explanation (shown after test):</strong> ${QW.explanation}</div>`:''}
    </div>

    <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 16px;margin-bottom:16px">
      <div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:8px;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head)">Question Summary</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;font-size:13px">
        <div><div style="color:var(--muted);font-size:11px">Type</div><div style="font-weight:700">${t?.name}</div></div>
        <div><div style="color:var(--muted);font-size:11px">Grade & Subject</div><div style="font-weight:700">${QW.grade} · ${QW.subject}</div></div>
        <div><div style="color:var(--muted);font-size:11px">Topic</div><div style="font-weight:700">${QW.topic||'—'}</div></div>
        <div><div style="color:var(--muted);font-size:11px">Difficulty</div><div style="font-weight:700">${QW.difficulty}</div></div>
        <div><div style="color:var(--muted);font-size:11px">Scope</div><div style="font-weight:700">${QW.scope==='private'?'🔒 Private':'🏫 School (pending approval)'}</div></div>
        <div><div style="color:var(--muted);font-size:11px">Version</div><div style="font-weight:700">v1 (new)</div></div>
      </div>
    </div>`;
}

/* Wizard navigation */
function qWizNext() {
  qPersistAll(); // always persist before validating or advancing
  if (QW.step===1) {
    if (!QW.type) { toast('Select a question type to continue','error'); return; }
    // Dispatch MCQ-SC / MCQ-MC to the new block-based author (spec-mcq v1.1)
    if (window.USE_BLOCK_MCQ && (QW.type === 'mcq-sc' || QW.type === 'mcq-mc') && typeof renderMCQBlockAuthor === 'function') {
      renderMCQBlockAuthor(QW.type);
      return;
    }
  }
  if (QW.step===2) {
    if (!QW.stem.trim()) { toast('Please enter a question stem','error'); return; }
    if ((QW.type==='mcq-sc'||QW.type==='mcq-mc') && QW.correct.size===0) { toast('Mark at least one option as correct','error'); return; }
    if (QW.type==='mcq-sc' && QW.correct.size>1) { toast('Single-correct questions can only have 1 correct answer','error'); return; }
    if (QW.type==='mcq-mc' && QW.correct.size<2) { toast('Multi-correct questions need at least 2 correct options','error'); return; }
    if (QW.type==='tf' && !QW.tfCorrect) { toast('Select True or False as the correct answer','error'); return; }
    if (QW.type==='fib') {
      const blankCount=(QW.stem.match(/\[blank\]/g)||[]).length;
      if (blankCount===0) { toast('Add at least one [blank] to the stem','error'); return; }
      if (QW.blanks.some(b=>b.accepted.length===0)) { toast('Add at least one accepted answer for each blank','error'); return; }
    }
    if (QW.type==='short' && QW.shortAnswers.length===0) { toast('Add at least one accepted answer','error'); return; }
    if (QW.type==='mtf' && QW.pairs.filter(p=>p.a&&p.b).length<2) { toast('Add at least 2 complete pairs','error'); return; }
    if (QW.type==='passage') {
      if (!QW.passageText.trim()) { toast('Please enter the passage text','error'); return; }
      if (QW.subQuestions.length===0) { toast('Add at least one sub-question to the passage','error'); return; }
      const incomplete = QW.subQuestions.findIndex(sq=>!sq.stem.trim());
      if (incomplete>=0) { toast(`Sub-question ${incomplete+1} needs a question stem`,'error'); return; }
    }
  }
  if (QW.step===3) {
    if (!QW.topic.trim()) { toast('Please enter a topic — it helps the bank and reports','error'); return; }
  }
  if (QW.step===4) { qSaveQuestion(); return; }
  QW.step++;
  renderQWizard();
}

function qWizPrev() {
  qPersistAll();
  if (QW.step>1) { QW.step--; renderQWizard(); }
}

function qSaveQuestion() {
  const t = QW_TYPES.find(x=>x.id===QW.type);
  const isPassage = QW.type === 'passage';
  const newQ = {
    id:'q'+Date.now(), type:t?.name||QW.type,
    stem: isPassage ? (QW.passageTitle||'Passage') + ' (' + QW.subQuestions.length + ' sub-questions)' : QW.stem,
    grade:QW.grade, subject:QW.subject,
    topic:QW.topic, diff:QW.difficulty, scope:QW.scope, version:1,
    learningObjective: QW.learningObjective||'',
    tags: (QW.tags||[]).slice(),
    chapterId: QW.chapterId || null,
    hasImage: !!(QW.stemImage || (QW.optionImages||[]).some(Boolean)),
    subQuestionCount: isPassage ? QW.subQuestions.length : undefined,
  };
  S.questions.unshift(newQ);
  const cnt = document.getElementById('bank-mine-count');
  if(cnt) cnt.textContent = '('+S.questions.length+')';
  saveState(S);
  // Replace the bare auto-redirect with an inline success card that lets the
  // teacher choose: keep authoring, jump to bank, or use the new question in
  // a test right now. Preserves momentum + matches the spec's "what's next"
  // intent on the create-question screen.
  const root = document.getElementById('create-q-root');
  if (root) {
    root.innerHTML = `
      <div class="callout success" style="margin-top:8px;display:flex;align-items:center;gap:12px;padding:18px">
        <span style="font-size:28px">✅</span>
        <div style="flex:1">
          <div style="font-family:var(--head);font-size:15px;font-weight:800">Question saved — v1 · Private</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">"${escapeHtml((newQ.stem||'').slice(0,80))}${(newQ.stem||'').length>80?'…':''}"</div>
        </div>
        <div style="display:flex;gap:8px;flex-shrink:0">
          <button class="btn btn-ghost btn-sm" onclick="navTo('create-question')">+ Create Another</button>
          <button class="btn btn-coral btn-sm" onclick="navTo('bank')">View in Bank →</button>
        </div>
      </div>`;
  } else {
    toast('✅ Question saved — v1 · Private','success');
  }
}

