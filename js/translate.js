/* ══ TRANSLATE — MCQ translation workflow (AI-drafted, human-reviewed) ══
   Direction set 2026-05-15: translations are a separate persona's workflow, not part
   of authoring. Translation is requested per-language on a published English MCQ; an
   AI stub generates a draft; a human reviews/edits; status moves through a state
   machine. When the source English MCQ is re-published, dependent translations are
   marked STALE and re-surface in the queue.

   State machine:
     pending     — created, no AI draft yet
     ai-drafted  — AI draft generated, awaiting human review
     under-review — translator has made an edit (any keystroke)
     approved    — translator marked complete; ready to publish
     published   — live alongside the English source
     stale       — source English changed after this translation was approved/published
     rejected    — translator rejected the AI draft (returns to pending, humanEdit cleared)

   Activity events: MCQ_TRANSLATION_REQUESTED, _AI_DRAFTED, _EDITED, _APPROVED,
   _REJECTED, _PUBLISHED, _STALE.
*/

/* ── Module-level state ── */
let T = null;                     // current Translation entity being edited (null when in list view)
let T_VIEW = 'list';              // 'list' | 'editor'
let T_FILTER = 'open';            // 'open' (everything not published) | 'pending' | 'ai-drafted' | 'under-review' | 'approved' | 'stale' | 'published' | 'all'

/* ── State init / migration ── */
function _txEnsureState() {
  if (!S.translations) S.translations = [];
}

/* ── ID generator ── */
const _txNextId = (() => { let n = 0; return () => 'tx-' + Date.now().toString(36) + (n++).toString(36); })();

/* ── Status metadata for rendering ── */
const TX_STATUS_META = {
  'pending':      { label: 'Pending',       color: 'var(--muted)',  bg: '#F3F4F6', text: '#374151', icon: '⏳' },
  'ai-drafted':   { label: 'AI Drafted',    color: '#7C3AED',       bg: '#EDE9FE', text: '#5B21B6', icon: '✨' },
  'under-review': { label: 'Under Review',  color: '#0891B2',       bg: '#CFFAFE', text: '#0E7490', icon: '📝' },
  'approved':     { label: 'Approved',      color: 'var(--green)',  bg: 'var(--green-l)', text: '#065F46', icon: '✓' },
  'published':    { label: 'Published',     color: '#1E40AF',       bg: '#DBEAFE', text: '#1E40AF', icon: '🌐' },
  'stale':        { label: 'Stale',         color: '#92400E',       bg: 'var(--amber-l)', text: '#92400E', icon: '⚠' },
  'rejected':     { label: 'Rejected',      color: 'var(--red)',    bg: '#FEE2E2', text: '#991B1B', icon: '✕' },
};

/* ── Lookup helpers ── */
function txFindSourceItem(sourceItemId) {
  // Items created via the new block-based author have `_blockItem` attached.
  const q = (S.questions || []).find(x => x.id === sourceItemId);
  return (q && q._blockItem) ? q._blockItem : null;
}

function txAllTranslations() { _txEnsureState(); return S.translations; }

function txTranslationsFor(sourceItemId) { return txAllTranslations().filter(t => t.sourceItemId === sourceItemId); }

function txExists(sourceItemId, targetLang) {
  return txAllTranslations().some(t => t.sourceItemId === sourceItemId && t.targetLang === targetLang && t.status !== 'rejected');
}

// Find live + scheduled tests whose draft picker includes this MCQ. Used by
// the translate factory to warn authors before they spin up a translation
// for a question that's already in flight.
function txTestsCarrying(sourceItemId) {
  if (!Array.isArray(S.tests)) return [];
  const out = [];
  for (const t of S.tests) {
    if (t.stage !== 'live' && t.stage !== 'scheduled') continue;
    const draftQs = (t.draftQs || t.questions || []);
    if (draftQs.some(q => q && (q.id === sourceItemId || q.qId === sourceItemId))) {
      out.push({id:t.id, name:t.name, stage:t.stage, grade:t.grade});
    }
  }
  return out;
}

/* ── Factory: create a new Translation entity in 'pending' status ── */
function txCreate(sourceItemId, targetLang) {
  _txEnsureState();
  if (txExists(sourceItemId, targetLang)) return null;
  const src = txFindSourceItem(sourceItemId);
  if (!src) return null;

  // Surface a confirmation if this MCQ is already in a live or scheduled
  // test — publishing the translation will version the item and affect
  // running assessments. Author still has the option to proceed.
  const inFlight = txTestsCarrying(sourceItemId);
  if (inFlight.length) {
    const names = inFlight.map(x => `${x.name} (${x.stage}${x.grade?` · ${x.grade}`:''})`).join('\n  · ');
    const proceed = confirm(
      `⚠ This question is in ${inFlight.length} ${inFlight.length===1?'test':'tests'} that ${inFlight.length===1?'is':'are'} not draft yet:\n  · ${names}\n\nPublishing the translation will create v${(src.version||1)+1} and may affect students mid-test.\n\nContinue anyway?`
    );
    if (!proceed) return null;
  }

  const t = {
    id: _txNextId(),
    sourceItemId,
    sourceVersion: src.version || 1,
    targetLang,
    status: 'pending',
    aiDraft: null,
    humanEdit: _txEmptyMirror(src),
    requestedBy: (typeof user !== 'undefined' && user.name) || 'Unknown',
    reviewedBy: null,
    reviewedAt: null,
    publishedAt: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  S.translations.unshift(t);
  saveState(S);
  if (typeof logActivity === 'function') {
    logActivity('mcq.translation.requested', `Translation requested: ${mcqLanguageShort(targetLang)}`,
                { code: 'MCQ_TRANSLATION_REQUESTED', txId: t.id, sourceItemId, targetLang });
  }
  return t;
}

/* Mirror source structure with empty content blocks. Option ids carry over. */
function _txEmptyMirror(src) {
  return {
    stem:        { blocks: [ newTextBlock('') ] },
    options:     src.options.map(o => ({ id: o.id, blocks: [ newTextBlock('') ] })),
    explanation: { blocks: src.explanation && src.explanation.blocks.length ? [ newTextBlock('') ] : [] },
  };
}

/* ── AI stub — produces a marked-up draft.
   For prototype: tags each text block with a language banner so it's obvious the
   translator must replace it. Math + image blocks shared (language-agnostic).
   Production target: Azure Translator / GPT-4o mini via System AI service. */
function txStubAITranslate(src, targetLang) {
  const tag = `<span style="background:#FEF9E7;border:1px dashed #F59E0B;padding:1px 6px;border-radius:3px;font-size:11px;color:#92400E;font-weight:600">${mcqLanguageNative(targetLang)} AI draft</span>`;
  const _xt = (surf) => ({
    blocks: surf.blocks.map(b => {
      if (b.type === 'text') {
        const stripped = (b.html || '').replace(/<[^>]+>/g, '').trim();
        return { ...b, id: 'b' + Math.random().toString(36).slice(2, 8), html: stripped ? `${tag} ${_txSimulatedTranslation(stripped, targetLang)}` : '' };
      }
      if (b.type === 'math')  return { ...b, id: 'b' + Math.random().toString(36).slice(2, 8) };
      if (b.type === 'image') return { ...b, id: 'b' + Math.random().toString(36).slice(2, 8) };
      return { ...b };
    })
  });
  return {
    stem:        _xt(src.stem),
    options:     src.options.map(o => ({ id: o.id, blocks: _xt({ blocks: o.blocks }).blocks })),
    explanation: src.explanation && src.explanation.blocks.length ? _xt(src.explanation) : { blocks: [] },
  };
}

/* Stand-in for real translation: produces a recognisable token string. Real product
   replaces this with a server call. */
function _txSimulatedTranslation(englishText, targetLang) {
  const samples = {
    'hi-IN': '[यह AI-अनुवादित नमूना है — कृपया संशोधित करें]',
    'mr-IN': '[हे AI-अनुवादित नमुना आहे — कृपया दुरुस्त करा]',
    'ta-IN': '[இது AI-மொழிபெயர்ப்பு மாதிரி — திருத்தம் செய்க]',
    'te-IN': '[ఇది AI-అనువాద నమూనా — సవరించండి]',
    'kn-IN': '[ಇದು AI-ಅನುವಾದ ಮಾದರಿ — ತಿದ್ದಿ]',
    'ml-IN': '[ഇത് AI-വിവർത്തന മാതൃകയാണ് — തിരുത്തുക]',
    'bn-IN': '[এটি AI-অনূদিত নমুনা — সম্পাদনা করুন]',
    'gu-IN': '[આ AI-અનુવાદિત નમૂનો છે — સંપાદિત કરો]',
    'pa-IN': '[ਇਹ AI-ਅਨੁਵਾਦਿਤ ਨਮੂਨਾ ਹੈ — ਸੰਪਾਦਨ ਕਰੋ]',
    'ur-IN': '[یہ AI-ترجمہ شدہ نمونہ ہے — ترمیم کریں]',
  };
  const native = samples[targetLang] || `[AI ${targetLang} draft of: ${englishText}]`;
  // Show both the native placeholder and the original English for translator reference
  return `${native} <span style="opacity:.55;font-size:11px">(EN: ${englishText.length > 60 ? englishText.slice(0,60)+'…' : englishText})</span>`;
}

/* ── State transitions ── */
function txGenerateAIDraft() {
  if (!T) return;
  const src = txFindSourceItem(T.sourceItemId);
  if (!src) return;
  T.aiDraft = txStubAITranslate(src, T.targetLang);
  // Copy AI draft into humanEdit (translator will edit on top of it)
  T.humanEdit = JSON.parse(JSON.stringify(T.aiDraft));
  T.status = 'ai-drafted';
  T.updatedAt = Date.now();
  _txPersist();
  if (typeof logActivity === 'function') {
    logActivity('mcq.translation.ai-drafted', `AI draft generated (${mcqLanguageShort(T.targetLang)})`,
                { code: 'MCQ_AI_TRANSLATION_GENERATED', txId: T.id, sourceItemId: T.sourceItemId, targetLang: T.targetLang });
  }
  _txRenderEditor();
}

function txMarkUnderReview() {
  if (!T) return;
  if (T.status === 'approved' || T.status === 'published') {
    // Editing after approval drops back to under-review
    T.status = 'under-review';
    T.reviewedBy = null;
    T.reviewedAt = null;
  } else if (T.status === 'ai-drafted' || T.status === 'stale' || T.status === 'rejected') {
    T.status = 'under-review';
  }
  T.updatedAt = Date.now();
  _txPersist();
  _txUpdateActionBar();
  if (typeof logActivity === 'function') {
    logActivity('mcq.translation.edited', `Translation edited (${mcqLanguageShort(T.targetLang)})`,
                { code: 'MCQ_TRANSLATION_EDITED', txId: T.id });
  }
}

function txApprove() {
  if (!T) return;
  if (T.status === 'pending') { toast && toast('Generate an AI draft first or add content before approving.', 'info'); return; }
  T.status = 'approved';
  T.reviewedBy = (typeof user !== 'undefined' && user.name) || 'Unknown';
  T.reviewedAt = Date.now();
  T.updatedAt = Date.now();
  _txPersist();
  if (typeof logActivity === 'function') {
    logActivity('mcq.translation.approved', `Translation approved (${mcqLanguageShort(T.targetLang)})`,
                { code: 'MCQ_TRANSLATION_APPROVED', txId: T.id });
  }
  if (typeof toast === 'function') toast('Translation approved. Ready to publish.', 'success');
  _txRenderEditor();
}

function txReject() {
  if (!T) return;
  if (!confirm('Reject this translation? The current draft will be cleared.')) return;
  T.status = 'rejected';
  T.humanEdit = _txEmptyMirror(txFindSourceItem(T.sourceItemId));
  T.aiDraft = null;
  T.reviewedBy = null;
  T.reviewedAt = null;
  T.updatedAt = Date.now();
  _txPersist();
  if (typeof logActivity === 'function') {
    logActivity('mcq.translation.rejected', `Translation rejected (${mcqLanguageShort(T.targetLang)})`,
                { code: 'MCQ_TRANSLATION_REJECTED', txId: T.id });
  }
  if (typeof toast === 'function') toast('Translation rejected. You can re-generate or start over.', 'info');
  _txRenderEditor();
}

function txPublish() {
  if (!T) return;
  if (T.status !== 'approved') { toast && toast('Translation must be Approved before publishing.', 'error'); return; }
  T.status = 'published';
  T.publishedAt = Date.now();
  T.updatedAt = Date.now();
  _txPersist();
  if (typeof logActivity === 'function') {
    logActivity('mcq.translation.published', `Translation published (${mcqLanguageShort(T.targetLang)})`,
                { code: 'MCQ_TRANSLATION_PUBLISHED', txId: T.id, sourceItemId: T.sourceItemId, targetLang: T.targetLang });
  }
  if (typeof toast === 'function') toast(`Translation published. Students can take this MCQ in ${mcqLanguageShort(T.targetLang)} now.`, 'success');
  _txRenderEditor();
}

/* Source MCQ re-published → mark dependent translations stale.
   Called from mcqPublish in questions-mcq.js. */
function txMarkSourceVersionStale(sourceItemId, newVersion) {
  _txEnsureState();
  let n = 0;
  S.translations.forEach(t => {
    if (t.sourceItemId !== sourceItemId) return;
    if (t.sourceVersion >= newVersion)   return;
    if (t.status === 'approved' || t.status === 'published' || t.status === 'ai-drafted' || t.status === 'under-review') {
      t.status = 'stale';
      t.sourceVersion = newVersion;
      t.updatedAt = Date.now();
      n++;
      if (typeof logActivity === 'function') {
        logActivity('mcq.translation.stale', `Translation marked stale (${mcqLanguageShort(t.targetLang)}) — source updated`,
                    { code: 'MCQ_TRANSLATION_MARKED_STALE', txId: t.id, sourceItemId, newVersion });
      }
    }
  });
  if (n > 0) saveState(S);
  return n;
}

function _txPersist() { saveState(S); }

/* ══════════════════════════════════════════════════════════════════════════════
   RENDER — entry point + list view + editor view
   ══════════════════════════════════════════════════════════════════════════════ */

function renderTranslate() {
  _txEnsureState();
  const root = document.getElementById('translate-root');
  if (!root) { console.warn('translate: #translate-root not found'); return; }
  if (T_VIEW === 'editor' && T) _txRenderEditor();
  else                          _txRenderList();
}

function _txRenderList() {
  T_VIEW = 'list';
  T = null;
  const root = document.getElementById('translate-root');
  const all = txAllTranslations();
  const filterFn = (t) => {
    if (T_FILTER === 'all')   return true;
    if (T_FILTER === 'open')  return t.status !== 'published';
    return t.status === T_FILTER;
  };
  const filtered = all.filter(filterFn).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const counts = {
    open:           all.filter(t => t.status !== 'published').length,
    pending:        all.filter(t => t.status === 'pending').length,
    'ai-drafted':   all.filter(t => t.status === 'ai-drafted').length,
    'under-review': all.filter(t => t.status === 'under-review').length,
    approved:       all.filter(t => t.status === 'approved').length,
    stale:          all.filter(t => t.status === 'stale').length,
    published:      all.filter(t => t.status === 'published').length,
    all:            all.length,
  };

  const filterBtn = (key, label) => `<button onclick="txSetFilter('${key}')" style="padding:6px 12px;border:1.5px solid ${T_FILTER===key?'var(--coral)':'var(--border)'};border-radius:var(--r-pill);background:${T_FILTER===key?'var(--coral-l)':'#fff'};color:${T_FILTER===key?'var(--coral-d)':'var(--text-2)'};font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">${label}${counts[key]?`<span style="background:${T_FILTER===key?'var(--coral)':'var(--bg)'};color:${T_FILTER===key?'#fff':'var(--text-2)'};padding:0 6px;border-radius:var(--r-pill);font-size:10px;font-weight:800">${counts[key]}</span>`:''}</button>`;

  root.innerHTML = `
    <div style="padding:18px 22px">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:18px;flex-wrap:wrap">
        <div>
          <div style="font-family:var(--head);font-size:22px;font-weight:800;margin-bottom:4px">🌐 Translate</div>
          <div style="font-size:13px;color:var(--text-2)">Review AI-drafted translations of published English MCQs. Approved translations go live alongside the English version.</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="font-size:11px;color:var(--muted)">Reviewer: <strong>${(typeof user!=='undefined'&&user.name)||'You'}</strong></span>
        </div>
      </div>

      <div style="display:flex;gap:6px;margin-bottom:16px;flex-wrap:wrap">
        ${filterBtn('open', '📋 Open Queue')}
        ${filterBtn('ai-drafted', `${TX_STATUS_META['ai-drafted'].icon} AI Drafted`)}
        ${filterBtn('under-review', `${TX_STATUS_META['under-review'].icon} Under Review`)}
        ${filterBtn('approved', `${TX_STATUS_META['approved'].icon} Approved`)}
        ${filterBtn('stale', `${TX_STATUS_META['stale'].icon} Stale`)}
        ${filterBtn('pending', `${TX_STATUS_META['pending'].icon} Pending`)}
        ${filterBtn('published', `${TX_STATUS_META['published'].icon} Published`)}
        ${filterBtn('all', 'All')}
      </div>

      ${filtered.length === 0 ? _txRenderEmpty() : `
        <div style="display:flex;flex-direction:column;gap:8px">
          ${filtered.map(t => _txRenderListRow(t)).join('')}
        </div>
      `}
    </div>
  `;
}

function _txRenderListRow(t) {
  const src = txFindSourceItem(t.sourceItemId);
  const meta = TX_STATUS_META[t.status] || TX_STATUS_META['pending'];
  const stemTxt = src ? (src.stem.blocks.map(b => b.type === 'text' ? (b.html||'').replace(/<[^>]+>/g,' ') : b.type === 'image' ? '[image]' : b.type === 'math' ? `[${b.latex||'math'}]` : '').join(' ').replace(/\s+/g,' ').trim().slice(0,140)) : '(source not found)';
  const ageMs = Date.now() - (t.updatedAt || 0);
  const age = ageMs < 60000 ? `${Math.floor(ageMs/1000)}s ago` : ageMs < 3600000 ? `${Math.floor(ageMs/60000)}m ago` : `${Math.floor(ageMs/3600000)}h ago`;
  const srcType = src ? (src.type === 'mcq-mc' ? 'MC' : 'SC') : '?';
  return `<div onclick="txOpen('${t.id}')" style="background:#fff;border:1.5px solid var(--border);border-radius:var(--r-md);padding:14px 16px;display:flex;gap:14px;align-items:flex-start;cursor:pointer;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)';this.style.boxShadow='var(--shadow-sm)'" onmouseout="this.style.borderColor='var(--border)';this.style.boxShadow='none'">
    <div style="flex:1;min-width:0">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap">
        <span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:var(--r-pill);background:${meta.bg};color:${meta.text};letter-spacing:.04em;display:inline-flex;align-items:center;gap:4px">${meta.icon} ${meta.label.toUpperCase()}</span>
        <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:#FEF3E7;color:#9A3412;display:inline-flex;align-items:center;gap:4px">🌐 ${mcqLanguageShort(t.targetLang)}</span>
        <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:var(--bg);color:var(--text-2)">${srcType}</span>
        ${src && t.sourceVersion ? `<span style="font-size:10px;color:var(--muted);font-family:var(--mono)">v${t.sourceVersion}${src.version > t.sourceVersion ? ' (source now v'+src.version+')' : ''}</span>` : ''}
        <span style="font-size:11px;color:var(--muted);margin-left:auto">${age}</span>
      </div>
      <div style="font-size:14px;line-height:1.5;color:var(--text);margin-bottom:4px">${mcqEsc(stemTxt) || '<em style="color:var(--muted)">(empty stem)</em>'}</div>
      <div style="font-size:11px;color:var(--muted)">Requested by ${mcqEsc(t.requestedBy)} · ${t.reviewedBy ? `reviewed by ${mcqEsc(t.reviewedBy)} · ` : ''}<span style="font-family:var(--mono)">${t.id}</span></div>
    </div>
    <button class="btn btn-coral btn-sm" style="flex-shrink:0">Open →</button>
  </div>`;
}

function _txRenderEmpty() {
  const hint = T_FILTER === 'published'
    ? 'No published translations yet.'
    : T_FILTER === 'stale'
    ? 'No stale translations. Source MCQs are not yet changed after translation.'
    : 'No translations match this filter. To request a translation, open a published MCQ in the Question Bank and click 🌐 Translate.';
  return `<div style="background:#fff;border:1.5px dashed var(--border);border-radius:var(--r-lg);padding:40px;text-align:center">
    <div style="font-size:36px;margin-bottom:10px">🌐</div>
    <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:6px">${T_FILTER === 'open' ? 'Translation queue is empty' : 'No translations'}</div>
    <div style="font-size:13px;color:var(--text-2);max-width:480px;margin:0 auto">${hint}</div>
    <button class="btn btn-coral btn-sm" style="margin-top:14px" onclick="navTo('bank')">📚 Open Question Bank</button>
  </div>`;
}

function txSetFilter(key) { T_FILTER = key; _txRenderList(); }

function txOpen(id) {
  _txEnsureState();
  const t = S.translations.find(x => x.id === id);
  if (!t) return;
  T = t;
  T_VIEW = 'editor';
  _txRenderEditor();
}

function txBackToList() { T = null; T_VIEW = 'list'; _txRenderList(); }

/* ══════════════════════════════════════════════════════════════════════════════
   EDITOR VIEW — split: source English (left, read-only) | target (right, editable)
   ══════════════════════════════════════════════════════════════════════════════ */

function _txRenderEditor() {
  const root = document.getElementById('translate-root');
  if (!root || !T) return;
  const src = txFindSourceItem(T.sourceItemId);
  if (!src) {
    root.innerHTML = `<div style="padding:30px;text-align:center"><div style="font-size:36px;margin-bottom:10px">⚠</div><div>Source MCQ not found. It may have been deleted.</div><button class="btn btn-coral btn-sm" style="margin-top:14px" onclick="txBackToList()">← Back to list</button></div>`;
    return;
  }
  const meta = TX_STATUS_META[T.status] || TX_STATUS_META['pending'];
  const isMC = src.type === 'mcq-mc';
  const stale = T.status === 'stale' || T.sourceVersion < (src.version || 1);

  root.innerHTML = `
    <div style="display:flex;flex-direction:column;height:calc(100vh - 145px);min-height:600px;overflow:hidden">
      <div style="padding:12px 16px;border-bottom:1.5px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:var(--surface)">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" onclick="txBackToList()">← Back to queue</button>
          <div>
            <div style="font-family:var(--head);font-size:15px;font-weight:800">Translate MCQ → ${mcqLanguageNative(T.targetLang)}</div>
            <div style="font-size:10px;color:var(--muted)">Source: ${mcqEsc(T.sourceItemId)} · v${T.sourceVersion}${stale?'  ·  source is now v'+(src.version||1):''}</div>
          </div>
          <span style="font-size:10px;font-weight:800;padding:2px 9px;border-radius:var(--r-pill);background:${meta.bg};color:${meta.text};letter-spacing:.04em;display:inline-flex;align-items:center;gap:4px">${meta.icon} ${meta.label.toUpperCase()}</span>
          ${stale ? '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:var(--amber-l);color:#92400E">⚠ SOURCE UPDATED</span>' : ''}
        </div>
        <div id="tx-actionbar" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          ${_txRenderActionBar()}
        </div>
      </div>

      <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:0;overflow:hidden">
        <div id="tx-src" style="overflow-y:auto;padding:18px 22px;background:#F5F7FA;border-right:1.5px solid var(--border)">
          ${_txRenderSourcePane(src)}
        </div>
        <div id="tx-tgt" style="overflow-y:auto;padding:18px 22px;background:#FAFAF7">
          ${_txRenderTargetPane(src, isMC)}
        </div>
      </div>
    </div>
  `;

  mcqTypesetMath(document.getElementById('tx-src'));
  mcqTypesetMath(document.getElementById('tx-tgt'));
}

function _txRenderActionBar() {
  const status = T.status;
  const hasAIDraft = status !== 'pending';
  const canApprove = ['ai-drafted','under-review','stale'].includes(status);
  const canPublish = status === 'approved';
  const aiBtnLabel = hasAIDraft ? '✨ Regenerate AI draft' : '✨ Generate AI draft';
  return `
    <button class="btn btn-ghost btn-sm" onclick="txGenerateAIDraft()" title="Use AI to draft the translation. You can edit afterwards.">${aiBtnLabel}</button>
    ${canApprove ? '<button class="btn btn-ghost btn-sm" onclick="txReject()" style="color:var(--red)">✕ Reject</button>' : ''}
    ${canApprove ? '<button class="btn btn-coral btn-sm" onclick="txApprove()">✓ Approve</button>' : ''}
    ${canPublish ? '<button class="btn btn-coral btn-sm" onclick="txPublish()">🌐 Publish</button>' : ''}
  `;
}

function _txUpdateActionBar() {
  const el = document.getElementById('tx-actionbar');
  if (el) el.innerHTML = _txRenderActionBar();
}

/* Source pane — fully read-only render of the English MCQ via renderBlockReadonly */
function _txRenderSourcePane(src) {
  const isMC = src.type === 'mcq-mc';
  return `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;padding:6px 10px;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:var(--r-pill);font-size:11px;font-weight:700;color:#1E40AF;width:fit-content">
      <span style="font-size:13px">🌐</span><span>SOURCE · English</span>
    </div>
    <section style="margin-bottom:20px">
      <h3 style="font-family:var(--head);font-size:13px;font-weight:800;margin:0 0 8px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Stem</h3>
      <div style="background:#fff;border:1px solid var(--border);border-radius:var(--r-md);padding:12px;font-size:14px;line-height:1.55">${renderSurfaceReadonly(src.stem)}</div>
    </section>
    <section style="margin-bottom:20px">
      <h3 style="font-family:var(--head);font-size:13px;font-weight:800;margin:0 0 8px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Options</h3>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${src.options.map(o => `
          <div style="background:#fff;border:1.5px solid ${o.correct?'var(--green)':'var(--border)'};border-radius:var(--r-md);padding:10px 12px;display:flex;gap:10px;align-items:flex-start">
            <div style="width:28px;height:28px;border-radius:${isMC?'7px':'50%'};border:2px solid ${o.correct?'var(--green)':'var(--border)'};background:${o.correct?'var(--green)':'#fff'};color:${o.correct?'#fff':'var(--muted)'};font-family:var(--head);font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0">${o.correct?'✓':o.id}</div>
            <div style="flex:1;min-width:0;font-size:13.5px;line-height:1.5">${renderSurfaceReadonly({blocks:o.blocks})}</div>
          </div>
        `).join('')}
      </div>
    </section>
    ${src.explanation && src.explanation.blocks.length ? `
    <section style="margin-bottom:20px">
      <h3 style="font-family:var(--head);font-size:13px;font-weight:800;margin:0 0 8px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Explanation</h3>
      <div style="background:#fff;border:1px solid var(--border);border-radius:var(--r-md);padding:12px;font-size:13.5px;line-height:1.55">${renderSurfaceReadonly(src.explanation)}</div>
    </section>` : ''}
  `;
}

/* Target pane — editable using renderBlock with prefix='tx' */
function _txRenderTargetPane(src, isMC) {
  const stale = T.status === 'stale' || T.sourceVersion < (src.version || 1);
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:#FEF3E7;border:1px solid #FED7AA;border-radius:var(--r-pill);font-size:11px;font-weight:700;color:#9A3412">
        <span style="font-size:13px">🌐</span><span>TARGET · ${mcqLanguageNative(T.targetLang)}</span>
      </div>
      ${T.status === 'pending' ? '<button class="btn btn-coral btn-sm" onclick="txGenerateAIDraft()">✨ Generate AI draft</button>' : ''}
    </div>

    ${stale ? `<div style="background:var(--amber-l);border:1.5px solid var(--amber);border-radius:var(--r-md);padding:10px 14px;margin-bottom:14px;font-size:12px;color:#92400E"><strong>⚠ Source updated</strong> — the English MCQ has changed since this translation was last reviewed. Compare against the source on the left, update as needed, and re-approve.</div>` : ''}

    <section style="margin-bottom:20px">
      <h3 style="font-family:var(--head);font-size:13px;font-weight:800;margin:0 0 8px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Stem</h3>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${_txRenderSlotBlocks(T.humanEdit.stem.blocks, 'stem', 'stem')}
      </div>
    </section>

    <section style="margin-bottom:20px">
      <h3 style="font-family:var(--head);font-size:13px;font-weight:800;margin:0 0 8px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Options <span style="font-weight:400;color:var(--muted);text-transform:none;letter-spacing:normal">— translate each label; correct flags inherited from source</span></h3>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${T.humanEdit.options.map((o, idx) => _txRenderOption(o, idx, src.options[idx], isMC)).join('')}
      </div>
    </section>

    ${src.explanation && src.explanation.blocks.length ? `
    <section style="margin-bottom:20px">
      <h3 style="font-family:var(--head);font-size:13px;font-weight:800;margin:0 0 8px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Explanation</h3>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${T.humanEdit.explanation.blocks.length ? _txRenderSlotBlocks(T.humanEdit.explanation.blocks, 'explanation', 'explanation') : renderBlockPicker('explanation', 'explanation', 0, 'txAddBlock')}
      </div>
    </section>` : ''}
  `;
}

function _txRenderOption(opt, idx, srcOpt, isMC) {
  const isCorrect = srcOpt && srcOpt.correct;
  const slotKey = 'opt-' + opt.id;
  return `<div style="background:#fff;border:1.5px solid ${isCorrect?'var(--green)':'var(--border)'};border-radius:var(--r-md);overflow:hidden">
    <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:${isCorrect?'var(--green-l)':'var(--bg)'};border-bottom:1.5px solid ${isCorrect?'var(--green)':'var(--border)'}">
      <div style="width:26px;height:26px;border-radius:${isMC?'7px':'50%'};border:2px solid ${isCorrect?'var(--green)':'var(--border)'};background:${isCorrect?'var(--green)':'#fff'};color:${isCorrect?'#fff':'var(--muted)'};font-family:var(--head);font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0">${isCorrect?'✓':opt.id}</div>
      <span style="font-family:var(--head);font-size:12px;font-weight:700">Option ${opt.id}</span>
      ${isCorrect?'<span style="font-size:10px;font-weight:700;padding:1px 7px;border-radius:var(--r-pill);background:var(--green);color:#fff">CORRECT</span>':''}
    </div>
    <div style="padding:8px 12px;display:flex;flex-direction:column;gap:6px">
      ${_txRenderSlotBlocks(opt.blocks, 'option', slotKey, opt.blocks.length >= 2)}
    </div>
  </div>`;
}

function _txRenderSlotBlocks(blocks, slot, slotKey, suppressTrailingPicker) {
  const blockRows = blocks.map((b, idx) => renderBlock(b, { slot, slotKey, index:idx, totalBlocks:blocks.length, prefix:'tx' })).join('');
  const trailingPicker = suppressTrailingPicker ? '' : renderBlockPicker(slot, slotKey, blocks.length, 'txAddBlock');
  return blockRows + trailingPicker;
}

/* ══════════════════════════════════════════════════════════════════════════════
   TX HANDLERS — block operations on T.humanEdit
   ══════════════════════════════════════════════════════════════════════════════ */

function _txSlotBlocks(slotKey) {
  if (!T) return null;
  if (slotKey === 'stem') return T.humanEdit.stem.blocks;
  if (slotKey === 'explanation') return T.humanEdit.explanation.blocks;
  if (slotKey.startsWith('opt-')) {
    const id = slotKey.slice(4);
    const o = T.humanEdit.options.find(x => x.id === id);
    return o ? o.blocks : null;
  }
  return null;
}

function _txRerenderTarget() {
  const src = txFindSourceItem(T.sourceItemId);
  if (!src) return;
  const tgt = document.getElementById('tx-tgt');
  if (tgt) tgt.innerHTML = _txRenderTargetPane(src, src.type === 'mcq-mc');
  mcqTypesetMath(tgt);
}

function txAddBlock(slotKey, position, type) {
  const blocks = _txSlotBlocks(slotKey);
  if (!blocks) return;
  let block;
  if (type === 'text')       block = newTextBlock();
  else if (type === 'image') block = newImageBlock();
  else if (type === 'math')  block = newMathBlock();
  else return;
  blocks.splice(position, 0, block);
  txMarkUnderReview();
  _txRerenderTarget();
}

function txRemoveBlock(slotKey, index) {
  const blocks = _txSlotBlocks(slotKey);
  if (!blocks) return;
  if ((slotKey === 'stem' || slotKey === 'explanation') && blocks.length === 1 && blocks[0].type === 'text') {
    blocks[0].html = ''; txMarkUnderReview(); _txRerenderTarget(); return;
  }
  blocks.splice(index, 1);
  txMarkUnderReview();
  _txRerenderTarget();
}

function txMoveBlock(slotKey, index, delta) {
  const blocks = _txSlotBlocks(slotKey);
  if (!blocks) return;
  const j = index + delta;
  if (j < 0 || j >= blocks.length) return;
  [blocks[index], blocks[j]] = [blocks[j], blocks[index]];
  txMarkUnderReview();
  _txRerenderTarget();
}

function txOnTextInput(el) {
  const slotKey = el.getAttribute('data-slot-key');
  const idx     = parseInt(el.getAttribute('data-block-index'), 10);
  const blocks  = _txSlotBlocks(slotKey);
  if (!blocks || !blocks[idx]) return;
  blocks[idx].html = el.innerHTML;
  txMarkUnderReview();
  _txPersist();
}

function txOnTextPaste(e, el) {
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text/html')
            || (e.clipboardData || window.clipboardData).getData('text/plain');
  const cleaned = mcqSanitisePaste(text);
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0) {
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const tmp = document.createElement('div');
    tmp.innerHTML = cleaned;
    const frag = document.createDocumentFragment();
    while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    range.insertNode(frag);
    range.collapse(false);
  } else { el.innerHTML += cleaned; }
  txOnTextInput(el);
}

function txOnImagePicked(slotKey, idx, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { toast && toast('Image exceeds 5 MB', 'error'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const blocks = _txSlotBlocks(slotKey);
    if (!blocks || !blocks[idx]) return;
    blocks[idx].dataUrl = reader.result;
    txMarkUnderReview();
    _txRerenderTarget();
  };
  reader.readAsDataURL(file);
}

function txOnImageAlt(slotKey, idx, val) {
  const blocks = _txSlotBlocks(slotKey);
  if (blocks && blocks[idx]) { blocks[idx].alt = val; txMarkUnderReview(); _txPersist(); }
}
function txOnImageDecorative(slotKey, idx, v) {
  const blocks = _txSlotBlocks(slotKey);
  if (blocks && blocks[idx]) { blocks[idx].decorative = !!v; if (v) blocks[idx].alt = ''; txMarkUnderReview(); _txRerenderTarget(); }
}
function txOnImageIpr(slotKey, idx, v) {
  const blocks = _txSlotBlocks(slotKey);
  if (blocks && blocks[idx]) { blocks[idx].iprAttested = !!v; txMarkUnderReview(); _txRerenderTarget(); }
}

function txOnMathFieldInput(el) {
  const slotKey = el.getAttribute('data-slot-key');
  const idx     = parseInt(el.getAttribute('data-block-index'), 10);
  const blocks  = _txSlotBlocks(slotKey);
  if (!blocks || !blocks[idx]) return;
  blocks[idx].latex = el.value || '';
  try { if (typeof el.getValue === 'function') blocks[idx].mathml = el.getValue('math-ml') || ''; } catch (e) {}
  txMarkUnderReview();
  _txPersist();
}

function txOnMathRawInput(slotKey, idx, val) {
  const blocks = _txSlotBlocks(slotKey);
  if (!blocks || !blocks[idx]) return;
  blocks[idx].latex = val;
  txMarkUnderReview();
  _txPersist();
  const card = document.querySelector(`[data-block-card][data-block-id="${blocks[idx].id}"]`);
  const preview = card && card.querySelector('.mcq-math-preview');
  if (preview) {
    preview.innerHTML = val ? `\\[${mcqEscLatex(val)}\\]` : '';
    mcqTypesetMath(preview);
  }
}

/* ══════════════════════════════════════════════════════════════════════════════
   PUBLIC ENTRY — invoked from bank "🌐 Translate" action
   ══════════════════════════════════════════════════════════════════════════════ */

function txRequestFromBank(sourceItemId) {
  const src = txFindSourceItem(sourceItemId);
  if (!src) { toast && toast('This MCQ does not yet support translation (no block-model data).', 'info'); return; }
  // Show language picker
  const existing = txTranslationsFor(sourceItemId).filter(t => t.status !== 'rejected').map(t => t.targetLang);
  const choices = MCQ_LANGUAGES.filter(l => l.code !== 'en-IN');
  const modal = document.createElement('div');
  modal.id = 'tx-lang-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:2000;display:flex;align-items:center;justify-content:center';
  modal.innerHTML = `
    <div style="background:#fff;border-radius:var(--r-lg);width:540px;max-width:90vw;max-height:80vh;display:flex;flex-direction:column;overflow:hidden">
      <div style="padding:14px 18px;border-bottom:1.5px solid var(--border);display:flex;align-items:center;justify-content:space-between">
        <div>
          <div style="font-family:var(--head);font-size:16px;font-weight:800">Request a translation</div>
          <div style="font-size:11px;color:var(--muted)">AI will draft, then you or a translator can review.</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('tx-lang-modal').remove()">✕</button>
      </div>
      <div style="padding:10px;overflow-y:auto">
        ${choices.map(l => {
          const taken = existing.includes(l.code);
          return `<button ${taken?'disabled':''} onclick="txStartFromBank('${sourceItemId}','${l.code}')" style="display:flex;align-items:center;gap:12px;padding:12px 14px;width:100%;border:1.5px solid var(--border);border-radius:var(--r-md);background:${taken?'#F9FAFB':'#fff'};cursor:${taken?'not-allowed':'pointer'};margin-bottom:6px;text-align:left;opacity:${taken?'.55':'1'};transition:all .12s" ${taken?'':"onmouseover=\"this.style.borderColor='var(--coral)';this.style.background='var(--coral-l)'\" onmouseout=\"this.style.borderColor='var(--border)';this.style.background='#fff'\""}>
            <span style="font-size:18px;font-family:var(--head);min-width:96px">${l.native}</span>
            <span style="font-size:13px;color:var(--text-2);flex:1">${l.label}</span>
            ${taken?'<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:var(--green-l);color:#065F46">In queue</span>':'<span style="font-family:var(--mono);font-size:10px;color:var(--muted);background:var(--bg);padding:2px 7px;border-radius:var(--r-pill)">'+l.code+'</span>'}
          </button>`;
        }).join('')}
      </div>
    </div>
  `;
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

function txStartFromBank(sourceItemId, targetLang) {
  const t = txCreate(sourceItemId, targetLang);
  const modal = document.getElementById('tx-lang-modal');
  if (modal) modal.remove();
  if (!t) { toast && toast('A translation in that language is already queued.', 'info'); return; }
  if (typeof toast === 'function') toast(`Translation queued. Opening in Translate…`, 'success');
  T = t;
  T_VIEW = 'editor';
  if (typeof navTo === 'function') navTo('translate');
}

/* Status summary chip for the bank list */
function txBankStatusSummary(sourceItemId) {
  _txEnsureState();
  const txs = txTranslationsFor(sourceItemId).filter(t => t.status !== 'rejected');
  if (!txs.length) return '';
  return txs.map(t => {
    const m = TX_STATUS_META[t.status] || TX_STATUS_META['pending'];
    return `<span title="${m.label}" style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:var(--r-pill);background:${m.bg};color:${m.text};display:inline-flex;align-items:center;gap:3px">${m.icon} ${mcqLanguageShort(t.targetLang)}</span>`;
  }).join(' ');
}
