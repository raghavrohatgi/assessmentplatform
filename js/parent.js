/* ══ PARENT LOOP ══
   Two surfaces:
   1. Share with Parent — one-page summary modal (per-student results)
   2. AI-drafted message — for at-risk students from the Action Plan tab
   Both are mocked: simulated send via toast + log in S.parentShares. */

const PARENT_LANGS = [
  {code:'en', label:'English'},
  {code:'hi', label:'Hindi (हिन्दी)'},
  {code:'mr', label:'Marathi (मराठी)'},
  {code:'ta', label:'Tamil (தமிழ்)'},
];

const PARENT_CHANNELS = [
  {id:'email',    ic:'📧', label:'Email'},
  {id:'whatsapp', ic:'💬', label:'WhatsApp'},
  {id:'sms',      ic:'📱', label:'SMS'},
];

const PARENT_TONES = [
  {id:'encouraging', ic:'🌱', label:'Encouraging', desc:'Warm and positive — celebrates effort, frames gaps as growth opportunities'},
  {id:'direct',      ic:'📋', label:'Direct',      desc:'Clear and factual — states the situation and what is needed'},
  {id:'concerned',   ic:'⚠️',  label:'Concerned',   desc:'Honest about the urgency — asks for a parent-teacher conversation'},
];

/* Translation map for parent-loop UI strings */
const PARENT_PHRASES = {
  'Score':                              {hi:'अंक',                          mr:'गुण'},
  'On track':                           {hi:'सही दिशा में',                 mr:'योग्य मार्गावर'},
  'Needs attention':                    {hi:'ध्यान देने की आवश्यकता',         mr:'लक्ष देणे आवश्यक'},
  'At risk':                            {hi:'जोखिम में',                    mr:'धोका'},
  'Strengths':                          {hi:'मजबूतियाँ',                    mr:'सामर्थ्य'},
  'Areas to improve':                   {hi:'सुधार के क्षेत्र',                mr:'सुधारणेची क्षेत्रे'},
  'Recommended practice this week':     {hi:'इस सप्ताह के लिए अनुशंसित अभ्यास', mr:'या आठवड्यासाठी शिफारस केलेला सराव'},
  'Dear Parent,':                       {hi:'प्रिय अभिभावक,',                 mr:'प्रिय पालक,'},
  'Best regards,':                      {hi:'सादर,',                       mr:'धन्यवाद,'},
  'Your child\'s teacher':              {hi:"आपके बच्चे की शिक्षिका",          mr:'तुमच्या मुलाची शिक्षिका'},
  'How they did':                       {hi:'उनका प्रदर्शन',                  mr:'त्यांचे प्रदर्शन'},
};

function parentT(text, lang){
  if (!text || lang==='en') return text;
  const entry = PARENT_PHRASES[text];
  return (entry && entry[lang]) || text;
}

/* ── Build a summary from a per-test student result + test data ── */
function _parentBuildSummary(studentResult, testData){
  const topics = (testData && testData.topics) || [];
  const sortedDesc = [...topics].sort((a,b) => b.pct - a.pct);
  const sortedAsc  = [...topics].sort((a,b) => a.pct - b.pct);
  const strengths = sortedDesc.filter(t => t.pct >= 60).slice(0, 2);
  const gaps      = sortedAsc.filter(t => t.pct < 80).slice(0, 2);
  const pct = studentResult.pct;
  const band = pct === null ? 'Not submitted'
             : pct >= 80 ? 'On track'
             : pct >= 50 ? 'Needs attention'
             : 'At risk';
  const practice = gaps.length
    ? gaps.map(t => `Spend 10 mins/day on ${t.name} — try 5 practice questions from the NCERT workbook`)
    : ['Keep up the current practice routine — your child is doing well across topics'];
  return {
    student: studentResult.name,
    studentId: studentResult.id,
    testName: testData.testName,
    testDate: testData.date,
    score: studentResult.score,
    total: studentResult.total,
    pct,
    band,
    strengths, gaps, practice,
  };
}

/* ══ MODAL 1 — SHARE WITH PARENT (one-page summary) ══ */
let _parentShare = {};

function parentOpenSummary(studentResult, testData){
  if (!studentResult || studentResult.notSubmitted) {
    toast('No score to share — student did not submit','warning'); return;
  }
  _parentShare = {
    summary: _parentBuildSummary(studentResult, testData),
    lang: 'en',
    channel: 'email',
    sending: false,
  };
  let m = document.getElementById('parent-share-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'parent-share-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e => { if (e.target===m) parentCloseShare(); });
  parentRenderShare();
  m.classList.add('open');
}

function parentCloseShare(){ document.getElementById('parent-share-modal')?.remove(); }

function parentSetShareLang(code){ _parentShare.lang = code; parentRenderShare(); }
function parentSetShareChannel(id){ _parentShare.channel = id; parentRenderShare(); }

function parentRenderShare(){
  const m = document.getElementById('parent-share-modal');
  if (!m) return;
  const s = _parentShare;
  const sm = s.summary;
  const L = s.lang;
  const bandColor = sm.pct >= 80 ? 'var(--green)' : sm.pct >= 50 ? 'var(--amber)' : 'var(--red)';
  const bandBg    = sm.pct >= 80 ? 'var(--green-l)' : sm.pct >= 50 ? 'var(--amber-l)' : 'var(--red-l)';
  const bandFg    = sm.pct >= 80 ? '#065F46' : sm.pct >= 50 ? '#92400E' : 'var(--red)';

  const langChips = PARENT_LANGS.map(l => `<button onclick="parentSetShareLang('${l.code}')" style="padding:5px 12px;border-radius:var(--r-pill);border:1.5px solid ${L===l.code?'var(--coral)':'var(--border)'};background:${L===l.code?'var(--coral-l)':'#fff'};color:${L===l.code?'var(--coral-d)':'var(--text-2)'};font-size:11px;font-weight:700;cursor:pointer">${l.label}</button>`).join('');

  const channelChips = PARENT_CHANNELS.map(c => `<button onclick="parentSetShareChannel('${c.id}')" style="padding:6px 14px;border-radius:var(--r-pill);border:1.5px solid ${s.channel===c.id?'var(--coral)':'var(--border)'};background:${s.channel===c.id?'var(--coral-l)':'#fff'};color:${s.channel===c.id?'var(--coral-d)':'var(--text-2)'};font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px">${c.ic} ${c.label}</button>`).join('');

  const card = `<div style="background:#fff;border:1.5px solid var(--border);border-radius:var(--r-xl);overflow:hidden">
    <div style="padding:16px 18px;background:linear-gradient(135deg,var(--coral-s),#FFFBEB);border-bottom:1.5px solid var(--border)">
      <div style="font-size:11px;font-weight:800;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;font-family:var(--head)">${parentT('Dear Parent,', L)}</div>
      <div style="font-family:var(--head);font-size:18px;font-weight:800;margin-top:4px">${sm.student}</div>
      <div style="font-size:12px;color:var(--text-2);margin-top:2px">${sm.testName} · ${sm.testDate}</div>
    </div>
    <div style="padding:16px 18px">
      <div style="display:flex;align-items:center;gap:14px;padding:14px;background:${bandBg};border-radius:var(--r-md);margin-bottom:14px">
        <div style="font-family:var(--head);font-size:28px;font-weight:800;color:${bandColor};line-height:1">${sm.pct}%</div>
        <div>
          <div style="font-size:11px;font-weight:700;color:${bandFg};text-transform:uppercase;letter-spacing:.06em">${parentT(sm.band, L)}</div>
          <div style="font-size:12px;color:${bandFg};margin-top:1px">${parentT('Score', L)}: ${sm.score}/${sm.total}</div>
        </div>
      </div>
      ${sm.strengths.length ? `
      <div style="margin-bottom:12px">
        <div style="font-size:11px;font-weight:800;color:var(--green-d);text-transform:uppercase;letter-spacing:.07em;font-family:var(--head);margin-bottom:6px">✅ ${parentT('Strengths', L)}</div>
        ${sm.strengths.map(t=>`<div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13px"><span style="font-family:var(--mono);color:var(--green);font-weight:700;width:42px">${t.pct}%</span><span>${t.name}</span></div>`).join('')}
      </div>`:''}
      ${sm.gaps.length ? `
      <div style="margin-bottom:12px">
        <div style="font-size:11px;font-weight:800;color:var(--amber);text-transform:uppercase;letter-spacing:.07em;font-family:var(--head);margin-bottom:6px">📈 ${parentT('Areas to improve', L)}</div>
        ${sm.gaps.map(t=>`<div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13px"><span style="font-family:var(--mono);color:var(--amber);font-weight:700;width:42px">${t.pct}%</span><span>${t.name}</span></div>`).join('')}
      </div>`:''}
      <div>
        <div style="font-size:11px;font-weight:800;color:var(--coral-d);text-transform:uppercase;letter-spacing:.07em;font-family:var(--head);margin-bottom:6px">🏠 ${parentT('Recommended practice this week', L)}</div>
        ${sm.practice.map(p=>`<div style="font-size:13px;line-height:1.55;padding:4px 0">• ${p}</div>`).join('')}
      </div>
    </div>
    <div style="padding:14px 18px;background:var(--bg);border-top:1.5px solid var(--border);font-size:12px;color:var(--text-2)">
      ${parentT('Best regards,', L)}<br>
      <strong>${user.name}</strong> · ${parentT('Your child\'s teacher', L)}<br>
      <span style="font-size:11px;color:var(--muted)">${user.school || ''}</span>
    </div>
  </div>`;

  m.innerHTML = `<div class="modal" style="width:640px;max-width:96vw;max-height:90vh">
    <div class="modal-hdr" style="background:linear-gradient(135deg,var(--coral-l),#FFF8F5);border-bottom:1.5px solid var(--coral)">
      <div>
        <div class="modal-title" style="display:flex;align-items:center;gap:8px"><span style="background:var(--coral);color:#fff;padding:3px 10px;border-radius:var(--r-pill);font-size:11px;font-weight:800">📤 PARENT</span> Share with parent</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:3px">One-page summary translatable to the family's home language</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="parentCloseShare()">✕ Close</button>
    </div>
    <div class="modal-body" style="max-height:70vh">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">🌐 Language:</span>
        ${langChips}
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:10px;margin-bottom:14px;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">Channel:</span>
        ${channelChips}
      </div>
      ${card}
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost btn-sm" onclick="parentCloseShare()">Cancel</button>
      <button class="btn btn-coral" onclick="parentSendShare()" ${s.sending?'disabled style="opacity:.5"':''}>📤 Send to parent</button>
    </div>
  </div>`;
}

function parentSendShare(){
  const s = _parentShare;
  if (s.sending) return;
  s.sending = true;
  parentRenderShare();
  const channel = PARENT_CHANNELS.find(c=>c.id===s.channel);
  const lang = PARENT_LANGS.find(l=>l.code===s.lang);
  setTimeout(()=>{
    if (!S.parentShares) S.parentShares = [];
    S.parentShares.push({
      studentId: s.summary.studentId,
      studentName: s.summary.student,
      testName: s.summary.testName,
      channel: s.channel,
      language: s.lang,
      sentAt: new Date().toISOString(),
      kind: 'summary',
    });
    saveState(S);
    parentCloseShare();
    toast(`✓ ${channel.ic} ${channel.label} sent to ${s.summary.student}'s parent in ${lang.label}`,'success');
  }, 900);
}

/* ══ MODAL 2 — AI-DRAFTED MESSAGE (at-risk student) ══ */
let _parentCompose = {};

function parentOpenAICompose(studentResult, testData){
  _parentCompose = {
    summary: _parentBuildSummary(studentResult, testData),
    tone: 'encouraging',
    lang: 'en',
    channel: 'email',
    subject: '',
    body: '',
    loading: false,
    sending: false,
  };
  let m = document.getElementById('parent-compose-modal');
  if (m) m.remove();
  m = document.createElement('div');
  m.className = 'modal-overlay'; m.id = 'parent-compose-modal';
  document.body.appendChild(m);
  m.addEventListener('click', e => { if (e.target===m) parentCloseCompose(); });
  // kick off the first AI draft
  _parentDraftMessage();
}

function parentCloseCompose(){ document.getElementById('parent-compose-modal')?.remove(); }

function parentSetComposeTone(id){ _parentCompose.tone = id; _parentDraftMessage(); }
function parentSetComposeLang(code){ _parentCompose.lang = code; parentRenderCompose(); }
function parentSetComposeChannel(id){ _parentCompose.channel = id; parentRenderCompose(); }

function _parentDraftMessage(){
  const c = _parentCompose;
  c.loading = true;
  parentRenderCompose();
  setTimeout(()=>{
    const sm = c.summary;
    const gapNames = sm.gaps.map(g=>g.name).join(' and ') || 'a few topics';
    const tone = c.tone;
    if (tone === 'encouraging') {
      c.subject = `Quick update on ${sm.student}'s progress`;
      c.body = `Dear Parent,

I wanted to share an update on ${sm.student}'s recent ${sm.testName} (${sm.testDate}). They scored ${sm.score}/${sm.total} (${sm.pct}%).

${sm.strengths.length ? `${sm.student} did really well on ${sm.strengths.map(s=>s.name).join(' and ')} — please celebrate this with them.` : ''}

I'd love your help reinforcing ${gapNames} at home this week. Even 10 minutes a day of practice with ${sm.student} on these topics will make a real difference. I've included a few ideas in the summary.

Happy to chat any time — feel free to reply to this message or drop a note in the diary.

Warm regards,
${user.name}
${user.subject || ''}`;
    } else if (tone === 'direct') {
      c.subject = `${sm.student} — ${sm.testName} result and next steps`;
      c.body = `Dear Parent,

${sm.student} scored ${sm.score}/${sm.total} (${sm.pct}%) on the ${sm.testName} held on ${sm.testDate}.

${sm.strengths.length ? `Strengths: ${sm.strengths.map(s=>`${s.name} (${s.pct}%)`).join(', ')}.` : ''}
${sm.gaps.length ? `Topics to focus on: ${sm.gaps.map(g=>`${g.name} (${g.pct}%)`).join(', ')}.` : ''}

Action requested: please spend 10 minutes a day with ${sm.student} on the gap topics this week. We will reassess in the next fortnightly test.

Regards,
${user.name}`;
    } else {
      c.subject = `Request: short call about ${sm.student}'s progress`;
      c.body = `Dear Parent,

I'm writing because I'd like to flag a concern about ${sm.student}'s recent ${sm.testName} performance (${sm.score}/${sm.total} · ${sm.pct}%). ${sm.gaps.length ? `${sm.student} is struggling on ${gapNames}.` : ''}

I'd like to set up a brief 15-minute parent-teacher conversation this week to discuss how we can support ${sm.student} together. Could you let me know two or three times that would work for you?

In the meantime, I'm sharing a one-page summary with practice ideas in the diary.

Best regards,
${user.name}
${user.subject || ''}`;
    }
    c.loading = false;
    parentRenderCompose();
  }, 900);
}

function parentRenderCompose(){
  let m = document.getElementById('parent-compose-modal');
  if (!m) return;
  const c = _parentCompose;
  const sm = c.summary;

  const toneTabs = PARENT_TONES.map(t => `<div onclick="parentSetComposeTone('${t.id}')" style="padding:10px 12px;border:1.5px solid ${c.tone===t.id?'var(--coral)':'var(--border)'};background:${c.tone===t.id?'var(--coral-s)':'#fff'};border-radius:var(--r-md);cursor:pointer;flex:1;display:flex;align-items:flex-start;gap:8px;transition:all .12s">
    <div style="font-size:18px;flex-shrink:0">${t.ic}</div>
    <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:700">${t.label}</div><div style="font-size:10px;color:var(--text-2);margin-top:1px;line-height:1.35">${t.desc}</div></div>
    <div style="width:14px;height:14px;border-radius:50%;border:2px solid ${c.tone===t.id?'var(--coral)':'var(--border)'};background:${c.tone===t.id?'var(--coral)':'transparent'};flex-shrink:0;margin-top:1px"></div>
  </div>`).join('');

  const langChips = PARENT_LANGS.map(l => `<button onclick="parentSetComposeLang('${l.code}')" style="padding:4px 10px;border-radius:var(--r-pill);border:1.5px solid ${c.lang===l.code?'var(--coral)':'var(--border)'};background:${c.lang===l.code?'var(--coral-l)':'#fff'};color:${c.lang===l.code?'var(--coral-d)':'var(--text-2)'};font-size:11px;font-weight:700;cursor:pointer">${l.label}</button>`).join('');

  const channelChips = PARENT_CHANNELS.map(c2 => `<button onclick="parentSetComposeChannel('${c2.id}')" style="padding:5px 12px;border-radius:var(--r-pill);border:1.5px solid ${c.channel===c2.id?'var(--coral)':'var(--border)'};background:${c.channel===c2.id?'var(--coral-l)':'#fff'};color:${c.channel===c2.id?'var(--coral-d)':'var(--text-2)'};font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px">${c2.ic} ${c2.label}</button>`).join('');

  const bodyHTML = c.loading ? `
    <div style="text-align:center;padding:30px 20px">
      <div style="display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--coral-l),var(--amber-l));margin-bottom:12px;animation:ai-pulse 1.4s ease-in-out infinite"><span style="font-size:26px">✨</span></div>
      <div style="font-family:var(--head);font-size:14px;font-weight:700;margin-bottom:4px">AI is drafting your message…</div>
      <div style="font-size:12px;color:var(--text-2);margin-bottom:14px">Using <strong>${PARENT_TONES.find(t=>t.id===c.tone).label}</strong> tone</div>
      <div style="display:flex;flex-direction:column;gap:6px;max-width:380px;margin:0 auto">
        ${[1,2,3].map(()=>`<div class="ai-shimmer" style="height:36px;border-radius:var(--r-md)"></div>`).join('')}
      </div>
    </div>
  ` : `
    <div class="form-group">
      <label class="form-label">Subject</label>
      <input class="form-input" id="parent-subject" value="${(c.subject||'').replace(/"/g,'&quot;')}" oninput="_parentCompose.subject=this.value">
    </div>
    <div class="form-group" style="margin-bottom:0">
      <label class="form-label">Message body <span style="font-size:11px;font-weight:400;color:var(--muted)">— edit freely before sending</span></label>
      <textarea class="form-input" id="parent-body" rows="14" style="font-size:13px;line-height:1.6;font-family:var(--body)" oninput="_parentCompose.body=this.value">${(c.body||'').replace(/</g,'&lt;')}</textarea>
    </div>
  `;

  m.innerHTML = `<div class="modal" style="width:720px;max-width:96vw;max-height:92vh">
    <div class="modal-hdr" style="background:linear-gradient(135deg,#FFFBEB,#FEF3C7);border-bottom:1.5px solid var(--amber)">
      <div>
        <div class="modal-title" style="display:flex;align-items:center;gap:8px"><span style="background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff;padding:3px 10px;border-radius:var(--r-pill);font-size:11px;font-weight:800">✨ AI</span> Draft a message to ${sm.student}'s parent</div>
        <div style="font-size:12px;color:var(--text-2);margin-top:3px">${sm.testName} · ${sm.score}/${sm.total} (${sm.pct}%) · You review and edit before sending</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="parentCloseCompose()">✕ Close</button>
    </div>
    <div class="modal-body" style="max-height:74vh">
      <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px">Tone</div>
      <div style="display:flex;gap:8px;margin-bottom:14px">${toneTabs}</div>

      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">🌐 Language:</span>${langChips}
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em">Channel:</span>${channelChips}
      </div>

      ${bodyHTML}
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost btn-sm" onclick="parentCloseCompose()">Cancel</button>
      <button class="btn btn-ghost btn-sm" onclick="_parentDraftMessage()" ${c.loading?'disabled style="opacity:.5"':''}>↻ Regenerate</button>
      <button class="btn btn-coral" onclick="parentSendCompose()" ${(c.loading||c.sending)?'disabled style="opacity:.5"':''}>📤 Send</button>
    </div>
  </div>`;

  if (!m.classList.contains('open')) m.classList.add('open');
}

function parentSendCompose(){
  const c = _parentCompose;
  if (c.loading || c.sending) return;
  c.sending = true;
  parentRenderCompose();
  const channel = PARENT_CHANNELS.find(x=>x.id===c.channel);
  const lang = PARENT_LANGS.find(l=>l.code===c.lang);
  const tone = PARENT_TONES.find(t=>t.id===c.tone);
  setTimeout(()=>{
    if (!S.parentShares) S.parentShares = [];
    S.parentShares.push({
      studentId: c.summary.studentId,
      studentName: c.summary.student,
      testName: c.summary.testName,
      channel: c.channel,
      language: c.lang,
      tone: c.tone,
      subject: c.subject,
      sentAt: new Date().toISOString(),
      kind: 'compose',
    });
    saveState(S);
    parentCloseCompose();
    toast(`✓ ${channel.ic} Sent ${tone.label.toLowerCase()} message to ${c.summary.student}'s parent in ${lang.label}`,'success');
  }, 900);
}

/* ══ HELPER: build a fake per-student result for a roster student (My Students flow) ══ */
function parentSummaryForRosterStudent(student){
  // Use the most recent done/evaluating test data we have
  const testKeys = Object.keys(S.resultsData || {});
  const testData = testKeys.length ? S.resultsData[testKeys[0]] : null;
  if (!testData) { toast('No test results available yet','warning'); return null; }
  // Find this student in the results, else synthesise from the roster
  let entry = testData.students.find(x => x.id === student.id);
  if (!entry) {
    const sc = (student.scores || []).filter(x => x !== null).slice(-1)[0] || 0;
    const total = 15;
    entry = {
      id: student.id, name: student.name,
      score: Math.round((sc/100)*total), total, pct: sc,
      correct: Math.round((sc/100)*total), wrong: total - Math.round((sc/100)*total), skipped: 0,
      notSubmitted: sc === 0 && student.notSubmitted,
    };
  }
  return {studentResult: entry, testData};
}
