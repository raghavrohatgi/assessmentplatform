/* ══ QUESTION BANK ══ */
let currentBankTab='mine';
// Type labels temporarily hidden from the bank list — mirrors hidden:true in QW_TYPES.
const HIDDEN_Q_TYPES = new Set(['Fill in Blank','Fill in the Blank','Match the Following','MTF','Short Answer']);
function switchBankTab(tab,el){
  currentBankTab=tab;
  document.querySelectorAll('.tab-bar .tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active'); renderBank();
}
function renderBank(){
  const raw = currentBankTab==='system'
    ? [{type:'MCQ',stem:'The square root of 144 is ___?',grade:'Grade 5',subject:'Maths',topic:'Squares & Roots',diff:'Easy',scope:'System Bank'},{type:'MCQ',stem:'Which planet is closest to the Sun?',grade:'Grade 4',subject:'Science',topic:'Solar System',diff:'Easy',scope:'System Bank'},{type:'Fill in Blank',stem:'Photosynthesis occurs in the ___ of the leaf.',grade:'Grade 6',subject:'Science',topic:'Plants',diff:'Medium',scope:'System Bank'}]
    : currentBankTab==='school'
    ? S.questions.filter(q => q.scope === 'school' && !q.retired)
    : S.questions.filter(q => q.scope === 'private' && !q.retired);
  const qs = raw.filter(q => !HIDDEN_Q_TYPES.has(q.type));

  // Compute promotion-status summary for the Mine tab so teachers can see at
  // a glance how many of their privates are pending review / approved / rejected.
  if (currentBankTab === 'mine') {
    const pending = qs.filter(q => q.scopeRequest).length;
    const rejected = qs.filter(q => q.scopeRejection && !q.scopeRequest).length;
    const summaryEl = document.getElementById('bank-promo-summary');
    const summaryHtml = (pending || rejected) ? `
      <div id="bank-promo-summary" style="margin-bottom:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        ${pending ? `<span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:var(--r-pill);background:var(--amber-l);color:#92400E">⏳ ${pending} pending school promotion</span>` : ''}
        ${rejected ? `<span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:var(--r-pill);background:#FEE2E2;color:#991B1B">✗ ${rejected} rejected — revise and resubmit</span>` : ''}
      </div>` : '<div id="bank-promo-summary" style="display:none"></div>';
    // Will be prepended below into list.
    window._bankPromoSummaryHtml = summaryHtml;
  } else {
    window._bankPromoSummaryHtml = '';
  }

  // Auto-promote panel: only on Mine tab when there are candidates
  const panelHtml = currentBankTab === 'mine' && typeof psyRenderAutoPromotePanel === 'function'
    ? psyRenderAutoPromotePanel()
    : '';

  const list=document.getElementById('bank-list');
  list.innerHTML = (window._bankPromoSummaryHtml||'') + panelHtml + qs.map(q=>{
    const promoStatus = q.scopeRequest ? 'pending' : q.scopeRejection ? 'rejected' : '';
    const promoBadge = promoStatus === 'pending'
      ? `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:var(--amber-l);color:#92400E" title="Awaiting school admin review">⏳ Pending school</span>`
      : promoStatus === 'rejected'
        ? `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:#FEE2E2;color:#991B1B" title="${escapeHtml(((q.scopeRejection&&q.scopeRejection.reason)||'Rejected — no reason given'))}">✗ Rejected</span>`
        : '';
    const ps = q.psychometrics;
    const hasPsy = !!ps;
    const verdictHtml = hasPsy && typeof psyRenderVerdictPill === 'function' ? psyRenderVerdictPill(ps.verdict) : '';
    const discrimHtml = hasPsy && typeof psyRenderDiscrimDot === 'function' ? psyRenderDiscrimDot(ps.discrimination) : '';
    const diffDeltaHtml = hasPsy && typeof psyRenderDiffDelta === 'function' ? psyRenderDiffDelta(q.diff, ps.pValue) : '';
    const adminHtml = hasPsy && typeof psyRenderAdminBadge === 'function' ? psyRenderAdminBadge(ps.administrations) : '';
    return `
    <div class="card" style="display:grid;grid-template-columns:1fr auto;gap:16px;align-items:start" data-type="${q.type}" data-diff="${q.diff}" data-topic="${q.topic||''}" data-frameworks="${((q.tags||[]).map(t=>t.framework).join(',')) || ''}" data-chapter="${q.chapterId||''}" data-tagcount="${(q.tags||[]).length}" data-verdict="${hasPsy?ps.verdict:''}" data-promo="${promoStatus}">
      <div>
        <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap">
          <span style="font-size:10px;font-weight:800;padding:2px 9px;border-radius:var(--r-pill);background:var(--coral-l);color:var(--coral-d)">${q.type||'MCQ'}</span>
          <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:var(--r-pill);background:var(--bg);color:var(--text-2);border:1px solid var(--border)">${q.diff||'Medium'}</span>
          ${verdictHtml}
          ${promoBadge}
        </div>
        <div style="font-size:14px;font-weight:600;line-height:1.5;margin-bottom:8px">${q.stem}</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;align-items:center">
          <span class="tag">${q.grade||'Grade 5'}</span><span class="tag">${q.subject||'Maths'}</span><span class="tag">${q.topic||''}</span>
          <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:${q.scope==='System Bank'?'var(--green-l)':q.scope==='school'||q.scope==='School'?'var(--blue-l)':'#F3F4F6'};color:${q.scope==='System Bank'?'#065F46':q.scope==='school'||q.scope==='School'?'#1D4ED8':'#374151'}">${q.scope==='private'?'🔒 Private':q.scope==='school'||q.scope==='School'?'🏫 School':'✅ System'}</span>
        </div>
        ${q._blockItem && typeof txBankStatusSummary === 'function' ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;align-items:center">${txBankStatusSummary(q.id)}</div>` : ''}
        ${hasPsy ? `<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:5px 0 1px;margin-bottom:6px;border-top:1px dashed var(--border)">${discrimHtml}${diffDeltaHtml}${adminHtml}<span style="font-size:10.5px;color:var(--muted);font-style:italic">${ps.lastUsed||''}</span></div>` : ''}
        ${(q.tags||[]).length && typeof curriRenderTagChips==='function' ? curriRenderTagChips(q.tags, {compact:true}) : ''}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <button class="btn btn-coral btn-xs" onclick="addQFromBank(this)" data-qid="${q.id||''}" data-stem="${(q.stem||'').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}" data-type="${q.type||'MCQ'}" data-diff="${q.diff||'Medium'}" data-topic="${(q.topic||'').replace(/"/g,'&quot;')}">Use in Test</button>
        <button class="btn btn-ghost btn-xs" onclick="previewBankQuestion(this)" data-stem="${(q.stem||'').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}" data-type="${q.type||'MCQ'}" title="See how a student experiences this question with accessibility tools">👁 Preview</button>
        ${q._blockItem && typeof txRequestFromBank === 'function' ? `<button class="btn btn-ghost btn-xs" onclick="txRequestFromBank('${q.id}')" title="Request a translation in another language">🌐 Translate</button>` : ''}
        ${hasPsy ? `<button class="btn btn-ghost btn-xs" onclick="psyOpenItemDetail('${q.id}')" title="See discrimination, distractor efficiency, and history">📊 Psychometrics</button>` : ''}
        ${currentBankTab==='mine' && q.scope==='private' && (!ps || ps.verdict!=='promote') ? `<button class="btn btn-ghost btn-xs" onclick="promoteQuestion('${q.id||''}',this)">⬆️ Promote</button>` : ''}
        <button class="btn btn-ghost btn-xs" onclick="cloneQuestion(this)" data-qid="${q.id||''}" data-stem="${(q.stem||'').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}" data-type="${q.type||'MCQ'}" data-diff="${q.diff||'Medium'}" data-topic="${(q.topic||'').replace(/"/g,'&quot;')}">Clone</button>
      </div>
    </div>`;
  }).join('');
}
function filterBank(){
  const q=document.getElementById('bank-search').value.toLowerCase();
  const type=document.getElementById('bank-type').value;
  const diff=document.getElementById('bank-diff').value;
  const topic=document.getElementById('bank-topic').value;
  const fwSel = document.getElementById('bank-framework')?.value || '';
  const chSel = document.getElementById('bank-chapter')?.value || '';
  const verdictSel = document.getElementById('bank-verdict')?.value || '';
  const promoSel = document.getElementById('bank-promo')?.value || '';
  const untagged = document.getElementById('bank-untagged')?.checked;
  let visible=0;
  document.querySelectorAll('#bank-list .card').forEach(card=>{
    const txt=card.textContent.toLowerCase();
    const fwList = (card.dataset.frameworks||'').split(',').filter(Boolean);
    const tagCount = parseInt(card.dataset.tagcount||'0', 10);
    const promo = card.dataset.promo || '';
    const promoMatch = !promoSel
      || (promoSel === 'none' ? promo === '' : promo === promoSel);
    const show=(!q||txt.includes(q))
      &&(!type||card.dataset.type===type)
      &&(!diff||card.dataset.diff===diff)
      &&(!topic||card.dataset.topic===topic)
      &&(!fwSel||fwList.includes(fwSel))
      &&(!chSel||card.dataset.chapter===chSel)
      &&(!verdictSel||card.dataset.verdict===verdictSel)
      &&promoMatch
      &&(!untagged||tagCount===0);
    card.style.display=show?'':'none'; if(show)visible++;
  });
  const existing=document.getElementById('bank-empty');
  if(!visible){
    if(!existing){const e=document.createElement('div');e.id='bank-empty';e.className='empty-state';e.innerHTML=`<div class="empty-icon">🔍</div><div class="empty-title">No questions match</div><div class="empty-sub">Try adjusting your filters, or create a new question.</div><button class="btn btn-coral btn-sm" onclick="navTo('create-question')">＋ Create Question</button>`;document.getElementById('bank-list').after(e);}
  } else { const e=document.getElementById('bank-empty');if(e)e.remove(); }
}
function promoteQuestion(qid, btn) {
  const q = S.questions.find(x => x.id === qid);
  if (!q) { toast('Cannot promote this question', 'warning'); return; }
  if (q.scope === 'school') { toast('Already in school bank', 'info'); return; }
  if (q.scopeRequest)        { toast('Already pending — admin will review', 'info'); return; }
  // Promotion is a REQUEST, not a direct mutation. School admin acts on it
  // via the Approvals queue; q.scope flips only on approve.
  q.scopeRequest = {
    from: q.scope || 'private', to: 'school',
    requestedBy: (user && user.id) || '',
    requestedByName: (user && user.name) || 'Teacher',
    requestedAt: Date.now(),
    note: '',
  };
  // Clear any prior rejection so it doesn't surface alongside the new request.
  delete q.scopeRejection;
  if (typeof logActivity === 'function') {
    logActivity('question.scope-request', `Requested promotion of ${q.id} to school bank`,
      {entityId:q.id, from:q.scopeRequest.from, to:'school'});
  }
  saveState(S);
  btn.textContent = '⏳ Pending';
  btn.disabled = true;
  toast('Submitted for school bank — admin will review', 'success');
}

function cloneQuestion(btn) {
  const clone = {
    id: 'q' + Date.now(),
    stem:    btn.dataset.stem,
    type:    btn.dataset.type,
    diff:    btn.dataset.diff,
    topic:   btn.dataset.topic,
    grade:   'Grade 5',
    subject: 'Mathematics',
    scope:   'private',
    version: 1,
  };
  S.questions.push(clone);
  saveState(S);
  btn.textContent = '✓ Cloned';
  btn.disabled = true;
  toast(`"${clone.stem.slice(0, 40)}…" cloned to your bank`, 'success');
}

function addQFromBank(btn) {
  const q = {
    id:    btn.dataset.qid || 'bk_' + btn.dataset.stem.slice(0, 25).replace(/\s+/g, '_').toLowerCase(),
    stem:  btn.dataset.stem,
    type:  btn.dataset.type,
    diff:  btn.dataset.diff,
    topic: btn.dataset.topic,
  };
  const target = (currentTestId && S.tests.find(t => t.id === currentTestId && t.stage === 'draft'))
              || S.tests.find(t => t.stage === 'draft');
  if (!target) { toast('No draft test — create a test first', 'warning'); return; }
  const draft = getTestDraft(target.id);
  if (draft.find(x => x.id === q.id)) { toast('Already in this test', 'info'); return; }
  draft.push({...q});
  saveState(S);
  btn.textContent = '✓ Added';
  btn.disabled = true;
  btn.style.background = 'var(--green)';
  const name = target.name.length > 32 ? target.name.slice(0, 32) + '…' : target.name;
  toast(`Added to "${name}"`, 'success');
}

function previewBankQuestion(btn){
  if (typeof accOpenPreview !== 'function') { toast('Accessibility module not loaded','error'); return; }
  accOpenPreview({
    type: btn.dataset.type || 'MCQ',
    stem: btn.dataset.stem || '',
    options: [], correct: [],
    explanation: '',
    translations: {},
  });
}

