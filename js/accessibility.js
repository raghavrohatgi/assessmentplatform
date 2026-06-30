/* ══ ACCESSIBILITY ══
   Three features in scope: Read-aloud (TTS), Dyslexia-friendly font, High-contrast mode,
   plus the Translation language switcher inside the "Preview as student" modal. */

const ACC_LANGS = [
  {code:'en', label:'English',  ttsCode:'en-IN'},
  {code:'hi', label:'Hindi',    ttsCode:'hi-IN'},
  {code:'mr', label:'Marathi',  ttsCode:'mr-IN'},
  {code:'ta', label:'Tamil',    ttsCode:'ta-IN'},
  {code:'bn', label:'Bengali',  ttsCode:'bn-IN'},
  {code:'gu', label:'Gujarati', ttsCode:'gu-IN'},
  {code:'kn', label:'Kannada',  ttsCode:'kn-IN'},
  {code:'te', label:'Telugu',   ttsCode:'te-IN'},
];

/* ── TTS via Web Speech API ── */
let _ttsUtter = null;

function ttsSpeak(text, langCode){
  if (!text || !String(text).trim()) { toast('Nothing to read','info'); return; }
  if (!('speechSynthesis' in window)) { toast('Read-aloud not supported in this browser','error'); return; }
  speechSynthesis.cancel();
  const lang = (ACC_LANGS.find(l=>l.code===langCode) || ACC_LANGS[0]).ttsCode;
  _ttsUtter = new SpeechSynthesisUtterance(String(text));
  _ttsUtter.lang = lang;
  _ttsUtter.rate = 0.95;
  const voices = speechSynthesis.getVoices() || [];
  const v = voices.find(x => x.lang === lang)
         || voices.find(x => x.lang && x.lang.startsWith(lang.split('-')[0]))
         || voices.find(x => x.lang && x.lang.startsWith('en'));
  if (v) _ttsUtter.voice = v;
  _ttsUtter.onend = () => { _ttsUtter = null; _ttsRefreshButtons(); };
  _ttsUtter.onerror = () => { _ttsUtter = null; _ttsRefreshButtons(); };
  speechSynthesis.speak(_ttsUtter);
  _ttsRefreshButtons();
}

function ttsStop(){
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  _ttsUtter = null;
  _ttsRefreshButtons();
}

function ttsToggle(text, langCode){
  if (_ttsUtter) ttsStop();
  else ttsSpeak(text, langCode);
}

function _ttsRefreshButtons(){
  document.querySelectorAll('[data-tts-btn]').forEach(b => {
    b.innerHTML = _ttsUtter ? '⏸ Stop' : '🔊 Listen';
  });
}

/* ── Teacher's own UI prefs ── */
function accApplyUserPrefs(){
  if (typeof S === 'undefined') return;
  if (!S.userPrefs) S.userPrefs = {dyslexia:false, contrast:false};
  document.body.classList.toggle('acc-dyslexia', !!S.userPrefs.dyslexia);
  document.body.classList.toggle('acc-contrast', !!S.userPrefs.contrast);
  const btn = document.getElementById('acc-btn');
  if (btn) btn.classList.toggle('active', !!(S.userPrefs.dyslexia || S.userPrefs.contrast));
}

function accToggleUserPref(key){
  S.userPrefs = S.userPrefs || {};
  S.userPrefs[key] = !S.userPrefs[key];
  saveState(S);
  accApplyUserPrefs();
  accRenderMenu();
}

function accToggleMenu(e){
  if (e) e.stopPropagation();
  const m = document.getElementById('acc-menu');
  if (!m) return;
  m.classList.toggle('open');
  if (m.classList.contains('open')) accRenderMenu();
}

function accRenderMenu(){
  const m = document.getElementById('acc-menu');
  if (!m) return;
  const dys = !!(S.userPrefs && S.userPrefs.dyslexia);
  const con = !!(S.userPrefs && S.userPrefs.contrast);
  m.innerHTML = `
    <div style="padding:14px 16px 10px;border-bottom:1.5px solid var(--border)">
      <div style="font-family:var(--head);font-size:14px;font-weight:700">♿ Accessibility</div>
      <div style="font-size:11px;color:var(--text-2);margin-top:2px">Adjust your own view of the system. Affects you only.</div>
    </div>
    <div style="padding:8px 12px">
      ${_accToggleRow('🔤','Dyslexia-friendly font','OpenDyslexic-style spacing & shape',dys,"accToggleUserPref('dyslexia')")}
      ${_accToggleRow('🌓','High-contrast mode','Stronger borders, darker text, no soft greys',con,"accToggleUserPref('contrast')")}
    </div>
    <div style="padding:10px 14px;border-top:1.5px solid var(--border);background:var(--bg);font-size:11px;color:var(--text-2)">
      <span style="font-weight:700;color:#92400E">Read-aloud (TTS):</span> available per-question — click 👁 Preview as student on any question to try.
    </div>
  `;
}

function _accToggleRow(ic, title, sub, on, action){
  return `<div onclick="${action}" style="display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:var(--r-md);cursor:pointer;transition:background .12s" onmouseover="this.style.background='var(--bg)'" onmouseout="this.style.background=''">
    <div style="font-size:18px;flex-shrink:0">${ic}</div>
    <div style="flex:1;min-width:0">
      <div style="font-size:13px;font-weight:700">${title}</div>
      <div style="font-size:11px;color:var(--text-2);margin-top:1px">${sub}</div>
    </div>
    <div style="width:34px;height:20px;border-radius:var(--r-pill);background:${on?'var(--coral)':'var(--border-2)'};position:relative;transition:background .14s;flex-shrink:0">
      <div style="position:absolute;top:2px;left:${on?'16px':'2px'};width:16px;height:16px;border-radius:50%;background:#fff;transition:left .14s;box-shadow:0 1px 2px rgba(0,0,0,.25)"></div>
    </div>
  </div>`;
}

document.addEventListener('click', e=>{
  const b = document.getElementById('acc-btn');
  const m = document.getElementById('acc-menu');
  if (b && m && m.classList.contains('open') && !b.contains(e.target) && !m.contains(e.target)) m.classList.remove('open');
});

/* ══ "PREVIEW AS STUDENT" MODAL ══ */
let _accPreview = {};

function accOpenPreview(question){
  _accPreview = {
    q: question || {},
    lang: 'en',
    dyslexia: false,
    contrast: false,
    selected: null,
    showAnswer: false,
  };
  let m = document.getElementById('acc-preview-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'acc-preview-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e => { if (e.target===m) accClosePreview(); });
  accRenderPreview();
  m.classList.add('open');
}

function accClosePreview(){
  ttsStop();
  document.getElementById('acc-preview-modal')?.remove();
}

function accRenderPreview(){
  const m = document.getElementById('acc-preview-modal');
  if (!m) return;
  const p = _accPreview;
  const q = p.q;
  const trs = q.translations || {};
  const availLangCodes = ['en'].concat(Object.keys(trs));
  const isEn = p.lang === 'en';
  const trObj = trs[p.lang] || {};
  const stem = isEn ? (q.stem || '') : (trObj.stem || q.stem || '');
  const options = isEn
    ? (q.options || [])
    : (Array.isArray(trObj.options) && trObj.options.length ? trObj.options : (q.options || []));
  const explanation = isEn ? (q.explanation || '') : (trObj.explanation || q.explanation || '');

  const langs = ACC_LANGS.filter(l => availLangCodes.includes(l.code));
  const ttsLangCode = p.lang;
  const langSwitcher = langs.length > 1 ? `
    <div style="display:flex;align-items:center;gap:6px;border-left:1px solid rgba(0,0,0,.12);padding-left:12px;margin-left:4px;flex-wrap:wrap">
      <span style="font-size:11px;font-weight:700;color:#92400E">🌐</span>
      ${langs.map(l => `<button onclick="accSetLang('${l.code}')" style="padding:4px 10px;border-radius:var(--r-pill);border:1.5px solid ${p.lang===l.code?'var(--coral)':'#FCD34D'};background:${p.lang===l.code?'var(--coral-l)':'#fff'};color:${p.lang===l.code?'var(--coral-d)':'#92400E'};font-size:11px;font-weight:700;cursor:pointer">${l.label}</button>`).join('')}
    </div>
  ` : '<span style="margin-left:8px;font-size:11px;color:#92400E;opacity:.7">Add translations from AI Assist to switch language</span>';

  const view = _accRenderStudentView(q, stem, options, explanation, p);
  const stageClasses = (p.dyslexia?'acc-dyslexia ':'') + (p.contrast?'acc-contrast ':'');

  m.innerHTML = `<div class="modal" style="width:760px;max-width:96vw;max-height:90vh">
    <div class="modal-hdr" style="background:linear-gradient(135deg,var(--blue-l),#F0F7FF);border-bottom:1.5px solid var(--blue)">
      <div>
        <div class="modal-title" style="display:flex;align-items:center;gap:8px"><span style="background:var(--blue);color:#fff;padding:3px 10px;border-radius:var(--r-pill);font-size:11px;font-weight:800">👁 PREVIEW</span> Preview as a student</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:3px">Try the accessibility tools below — students will have the same controls</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="accClosePreview()">✕ Close</button>
    </div>
    <div class="modal-body" style="max-height:74vh;padding:0">
      <div style="display:flex;align-items:center;gap:8px;padding:10px 16px;background:#FFFBEB;border-bottom:1.5px solid #FCD34D;flex-wrap:wrap">
        <span style="font-size:10px;font-weight:800;color:#92400E;text-transform:uppercase;letter-spacing:.08em">♿ Student tools:</span>
        <button data-tts-btn onclick='ttsToggle(${JSON.stringify(stem)},"${ttsLangCode}")' style="padding:5px 12px;border-radius:var(--r-pill);border:1.5px solid #FCD34D;background:#fff;color:#92400E;font-size:11px;font-weight:700;cursor:pointer">${_ttsUtter?'⏸ Stop':'🔊 Listen'}</button>
        <button onclick="accTogglePreview('dyslexia')" style="padding:5px 12px;border-radius:var(--r-pill);border:1.5px solid ${p.dyslexia?'var(--coral)':'#FCD34D'};background:${p.dyslexia?'var(--coral-l)':'#fff'};color:${p.dyslexia?'var(--coral-d)':'#92400E'};font-size:11px;font-weight:700;cursor:pointer">🔤 Dyslexia font${p.dyslexia?' ✓':''}</button>
        <button onclick="accTogglePreview('contrast')" style="padding:5px 12px;border-radius:var(--r-pill);border:1.5px solid ${p.contrast?'var(--coral)':'#FCD34D'};background:${p.contrast?'var(--coral-l)':'#fff'};color:${p.contrast?'var(--coral-d)':'#92400E'};font-size:11px;font-weight:700;cursor:pointer">🌓 High contrast${p.contrast?' ✓':''}</button>
        ${langSwitcher}
      </div>
      <div class="acc-stage ${stageClasses}" style="padding:24px">
        ${view}
      </div>
    </div>
  </div>`;
}

function accSetLang(code){ ttsStop(); _accPreview.lang = code; _accPreview.selected = null; _accPreview.showAnswer = false; accRenderPreview(); }
function accTogglePreview(key){ _accPreview[key] = !_accPreview[key]; accRenderPreview(); }
function accPickOption(i){ _accPreview.selected = i; accRenderPreview(); }
function accRevealAnswer(){ _accPreview.showAnswer = true; accRenderPreview(); }
function accResetAttempt(){ _accPreview.selected = null; _accPreview.showAnswer = false; accRenderPreview(); }

function _accRenderStudentView(q, stem, options, explanation, p){
  const rawType = q.type || '';
  // Normalise both internal codes (mcq-sc) and label forms (MCQ, Fill in Blank, …) from bank data
  const t = String(rawType).toLowerCase();
  const isMCQ = t==='mcq-sc' || t==='mcq-mc' || t==='mcq';
  const isFib = t==='fib' || t.includes('fill');
  const isTF  = t==='tf'  || t.includes('true');
  const isShort = t==='short' || t.includes('short');
  const correct = q.correct instanceof Set ? q.correct
    : (Array.isArray(q.correct) ? new Set(q.correct)
    : (q.correct!==undefined ? new Set([q.correct]) : new Set()));

  let body = `<div style="font-family:var(--head);font-size:18px;font-weight:700;line-height:1.5;color:var(--text);margin-bottom:18px">${stem || '<em style="color:var(--muted)">(no question stem)</em>'}</div>`;

  if (isMCQ && options && options.length) {
    body += `<div style="display:flex;flex-direction:column;gap:10px;max-width:560px">
      ${options.filter(Boolean).map((opt,i) => {
        const isC = correct.has(i);
        const picked = p.selected === i;
        const reveal = p.showAnswer;
        const bg = reveal ? (isC ? 'var(--green-l)' : (picked ? 'var(--red-l)' : '#fff')) : (picked ? 'var(--coral-l)' : '#fff');
        const bd = reveal ? (isC ? 'var(--green)' : (picked ? 'var(--red)' : 'var(--border)')) : (picked ? 'var(--coral)' : 'var(--border)');
        return `<div onclick="accPickOption(${i})" style="padding:14px 16px;border:2px solid ${bd};border-radius:var(--r-lg);background:${bg};cursor:pointer;display:flex;align-items:center;gap:12px;font-size:15px;transition:all .12s">
          <span style="width:32px;height:32px;border-radius:50%;background:${reveal&&isC?'var(--green)':(picked?'var(--coral)':'var(--bg)')};color:${(reveal&&isC)||picked?'#fff':'var(--text-2)'};display:flex;align-items:center;justify-content:center;font-family:var(--head);font-weight:800;font-size:14px;flex-shrink:0">${String.fromCharCode(65+i)}</span>
          <span style="flex:1">${opt}</span>
          ${reveal&&isC ? '<span style="color:var(--green);font-weight:800">✓</span>':''}
          ${reveal&&picked&&!isC ? '<span style="color:var(--red);font-weight:800">✗</span>':''}
        </div>`;
      }).join('')}
    </div>`;
  } else if (isTF) {
    body += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;max-width:420px">
      ${['true','false'].map(v => {
        const picked = p.selected === v;
        const reveal = p.showAnswer;
        const isC = q.tfCorrect === v;
        const bg = reveal ? (isC ? 'var(--green-l)' : (picked ? 'var(--red-l)' : '#fff')) : (picked ? 'var(--coral-l)' : '#fff');
        const bd = reveal ? (isC ? 'var(--green)' : (picked ? 'var(--red)' : 'var(--border)')) : (picked ? 'var(--coral)' : 'var(--border)');
        return `<div onclick="accPickOption('${v}')" style="border:2px solid ${bd};border-radius:var(--r-xl);padding:24px;text-align:center;background:${bg};cursor:pointer">
          <div style="font-size:32px;margin-bottom:6px">${v==='true'?'✅':'❌'}</div>
          <div style="font-family:var(--head);font-size:18px;font-weight:800">${v.toUpperCase()}</div>
        </div>`;
      }).join('')}
    </div>`;
  } else if (isFib) {
    body = `<div style="font-family:var(--head);font-size:18px;font-weight:700;line-height:1.9;color:var(--text);margin-bottom:18px">${(stem||'').replace(/\[blank\]/g,'<input type="text" style="padding:4px 12px;border:2px solid var(--coral);border-radius:var(--r-md);font-size:16px;width:140px;text-align:center;font-family:var(--head);font-weight:700;color:var(--coral-d);margin:0 4px">')}</div>`;
  } else if (isShort) {
    body += `<textarea placeholder="Type your answer here…" style="width:100%;max-width:560px;min-height:90px;padding:12px 16px;border:2px solid var(--border);border-radius:var(--r-lg);font-size:15px;font-family:var(--body);resize:vertical"></textarea>`;
  } else {
    body += `<div style="color:var(--muted);font-size:13px;font-style:italic">No interactive preview for this question type — text-only view above.</div>`;
  }

  const canReveal = isMCQ ? p.selected !== null : (isTF ? p.selected !== null : true);
  body += `<div style="margin-top:24px;padding-top:18px;border-top:1.5px solid var(--border);display:flex;align-items:center;gap:10px;flex-wrap:wrap">
    ${!p.showAnswer
      ? `<button class="btn btn-coral" onclick="accRevealAnswer()" ${canReveal?'':'disabled style="opacity:.5;cursor:not-allowed"'}>Submit answer</button>`
      : `<button class="btn btn-ghost btn-sm" onclick="accResetAttempt()">↺ Try again</button>`}
    <span style="font-size:12px;color:var(--muted);margin-left:auto">In a real test, the answer is hidden until the test ends</span>
  </div>`;

  if (p.showAnswer && explanation) {
    body += `<div style="margin-top:14px;padding:12px 16px;background:var(--green-l);border:1.5px solid #6EE7B7;border-radius:var(--r-md);font-size:14px;color:#065F46;line-height:1.55"><strong>💡 Explanation:</strong> ${explanation}</div>`;
  }
  return body;
}

/* ══ HELPER: build the payload for accOpenPreview from the QW wizard state ══ */
function accPreviewFromWizard(){
  return {
    type: QW.type,
    stem: QW.stem,
    options: (QW.options||[]).slice(),
    correct: QW.correct ? Array.from(QW.correct) : [],
    tfCorrect: QW.tfCorrect,
    blanks: QW.blanks,
    shortAnswers: QW.shortAnswers,
    explanation: QW.explanation,
    translations: QW.translations,
  };
}

/* ══ HELPER: summarise a test's accessibility config for the Review step ══ */
function accSummary(acc){
  if (!acc) return 'Default — none enabled';
  const on = [];
  if (acc.tts)           on.push('🔊 TTS');
  if (acc.dyslexiaFont)  on.push('🔤 Dyslexia font');
  if (acc.contrast)      on.push('🌓 High contrast');
  if (acc.translations)  on.push('🌐 Translations');
  return on.length ? on.join(' · ') : 'None enabled';
}
