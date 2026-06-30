/* ══ QUESTIONS MCQ — block-based MCQ authoring screen ══
   Spec: /specs/spec-mcq.md (v1.1, 2026-05-15).
   Replaces the legacy textarea-based MCQ flow when the USE_BLOCK_MCQ flag is on.
   Two-pane layout: author surface on the left, preview + checklist on the right.

   Session 1 scope:
     - Block model (text, image, math-stub)
     - Add / remove / reorder blocks; slot constraints
     - SC ↔ MC type switch with correct-answer marking rules from §2.7
     - 14 publish-block validation rules from §2.8 with stable reason codes
     - Always-visible right pane with Preview + Checklist tabs
     - 5 activity-log events from §6.1
   Out for session 1: TTS, video, table, code, bulk import, AI-assist, QTI export,
   bilingual pair editor, AfA PNP UI. (See spec §1.5.2 Bandwidth-Dependent.)
*/

/* ── Feature flag ── */
if (typeof window.USE_BLOCK_MCQ === 'undefined') window.USE_BLOCK_MCQ = true;

/* ── In-flight MCQ state (one item being authored) ── */
let M = null;       // current MCQItem draft
let M_PREVIEW_MODE = 'student'; // 'student' | 'print' | 'screen-reader'
let M_RIGHT_TAB = 'preview';    // 'preview' | 'checklist'

/* Auto-save state */
let M_AUTOSAVE_TIMER = null;
let M_STATUS_TICK_TIMER = null;
let M_LAST_SAVED_AT = null;     // epoch ms of last successful save
let M_DIRTY_SINCE = null;       // epoch ms when last edit happened
const AUTOSAVE_INTERVAL_MS = 10000;
const STATUS_TICK_MS = 5000;

/* ── Create a fresh draft ── */
function mcqNewDraft(type = 'mcq-sc') {
  const draft = {
    id: 'mcq-draft-' + Date.now().toString(36),
    version: 0,
    type,
    stem:        { blocks: [ newTextBlock() ] },
    options: ['A','B','C','D'].map(letter => ({ id: letter, blocks: [ newTextBlock() ], correct: false, isCompositeDistractor: false })),
    explanation: { blocks: [] },
    scoring: { mode: 'binary' },
    metadata: { grade:'', subject:'', topic:'', difficulty:'', qcode:'' },
    scope: 'private',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  return draft;
}

/* ── Entry point — invoked from router (questions.js dispatch) ── */
function renderMCQBlockAuthor(initialType = 'mcq-sc') {
  if (!M || (M.id && M.id.startsWith('mcq-published-'))) {
    M = mcqNewDraft(initialType);
    if (typeof logActivity === 'function') {
      logActivity('mcq.draft.created', `New ${initialType==='mcq-sc'?'single-correct':'multi-correct'} MCQ draft started`, { code:'MCQ_DRAFT_CREATED', mcqId:M.id, mcqType:M.type });
    }
  }
  _mcqRenderFull();
  _mcqStartAutosave();
}

/* ── Render full screen ── */
function _mcqRenderFull() {
  const root = document.getElementById('create-q-root');
  if (!root) { console.warn('mcq: #create-q-root not found'); return; }
  // Hide the legacy page-hdr while in block-author mode (we render our own action bar)
  const screen = document.getElementById('screen-create-question');
  const pageHdr = screen && screen.querySelector('.page-hdr');
  if (pageHdr) pageHdr.style.display = 'none';

  const draftCnt = (S.mcqDrafts || []).filter(d => d.id !== M.id).length;

  root.innerHTML = `
    <div style="border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden;background:var(--surface)">
      ${_renderHeader(draftCnt)}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:0;height:calc(100vh - 220px);min-height:580px;overflow:hidden">
        <div id="mcq-left" style="overflow-y:auto;padding:18px 22px;background:#FAFAF7;min-width:0">
          ${_renderLeftPane()}
        </div>
        <div id="mcq-right" style="border-left:1.5px solid var(--border);display:flex;flex-direction:column;background:var(--surface);min-width:0">
          ${_renderRightPane()}
        </div>
      </div>
    </div>
  `;
  _mcqUpdatePublishButton();
  _mcqRefreshSaveStatus();
  mcqTypesetMath(document.getElementById('mcq-right'));
  mcqTypesetMath(document.getElementById('mcq-left'));
}

function _renderHeader(draftCnt) {
  return `
    <div style="padding:10px 16px;border-bottom:1.5px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:var(--surface)">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" onclick="mcqExit()">← Back</button>
        <div>
          <div style="font-family:var(--head);font-size:15px;font-weight:800">Create MCQ</div>
          <div style="font-size:10px;color:var(--muted)">spec-mcq v1.1 · <span style="font-family:var(--mono);background:var(--coral-l);color:var(--coral-d);padding:1px 6px;border-radius:var(--r-pill);font-weight:700">PROTOTYPE</span> · Translations live in <span style="font-weight:700;color:var(--coral-d);cursor:pointer" onclick="navTo('translate')">🌐 Translate</span></div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span id="mcq-save-status" style="font-size:11px;color:var(--muted);font-weight:600;padding:3px 10px;border-radius:var(--r-pill);background:var(--bg);border:1px solid var(--border);white-space:nowrap"></span>
        <div id="mcq-type-toggle" style="display:flex;background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-pill);padding:3px;font-size:11px;font-weight:700">
          ${_renderTypeToggleButtons()}
        </div>
        <button class="btn btn-ghost btn-sm" onclick="mcqOpenDraftList()">📂 Drafts${draftCnt?` <span style="background:var(--coral);color:#fff;padding:1px 6px;border-radius:var(--r-pill);font-size:10px;margin-left:3px">${draftCnt}</span>`:''}</button>
        <button class="btn btn-coral" onclick="mcqPublish()" id="mcq-publish-btn">Publish</button>
      </div>
    </div>
  `;
}

function _renderLeftPane() {
  return _renderAuthorSurface();
}

/* ── Left pane: author surface (single-language, English).
   Translations are handled in the dedicated Translate screen — see translate.js. */
function _renderAuthorSurface() {
  const isMC = M.type === 'mcq-mc';
  const correctCount = M.options.filter(o => o.correct).length;
  const maxOptions = isMC ? 8 : 6;
  const minOptions = 2;
  const correctValid = isMC ? (correctCount >= 2 && correctCount < M.options.length) : correctCount === 1;

  return `
    <!-- Stem -->
    <section style="margin-bottom:24px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <h3 style="font-family:var(--head);font-size:14px;font-weight:800;margin:0;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Stem</h3>
        <span style="font-size:11px;color:var(--muted)">${M.stem.blocks.length} block${M.stem.blocks.length!==1?'s':''}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${_renderSlotBlocks(M.stem.blocks, 'stem', 'stem')}
      </div>
    </section>

    <!-- Options -->
    <section style="margin-bottom:24px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <h3 style="font-family:var(--head);font-size:14px;font-weight:800;margin:0;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Options</h3>
        <div style="display:flex;gap:8px;align-items:center">
          <span style="font-size:11px;font-weight:700;padding:3px 10px;border-radius:var(--r-pill);background:${correctValid?'var(--green-l)':'var(--amber-l)'};color:${correctValid?'#065F46':'#92400E'}">${correctCount} correct ${correctValid?'✓':isMC?'(need ≥ 2, < all)':'(need exactly 1)'}</span>
          <span style="font-size:11px;color:var(--muted)">${M.options.length}/${maxOptions}</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        ${M.options.map((opt, idx) => _renderOption(opt, idx, isMC)).join('')}
      </div>
      ${M.options.length < maxOptions ? `<button class="btn btn-ghost btn-sm" style="margin-top:10px;width:100%" onclick="mcqAddOption()">＋ Add option (${M.options.length+1})</button>` : ''}
    </section>

    <!-- Explanation -->
    <section style="margin-bottom:24px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <h3 style="font-family:var(--head);font-size:14px;font-weight:800;margin:0;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Explanation <span style="font-weight:400;color:var(--muted);text-transform:none;letter-spacing:normal">— shown post-test</span></h3>
        <span style="font-size:11px;color:var(--muted)">${M.explanation.blocks.length} block${M.explanation.blocks.length!==1?'s':''}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${M.explanation.blocks.length ? _renderSlotBlocks(M.explanation.blocks, 'explanation', 'explanation') : renderBlockPicker('explanation', 'explanation', 0, 'mcqAddBlock')}
      </div>
    </section>

    <!-- Metadata -->
    <section style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 16px">
      <h3 style="font-family:var(--head);font-size:13px;font-weight:800;margin:0 0 12px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2)">Metadata <span style="font-weight:400;color:var(--muted);text-transform:none;letter-spacing:normal">— shared across translations</span></h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        ${_metadataField('grade',      'Grade *',      ['','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8'])}
        ${_metadataField('subject',    'Subject *',    ['','Mathematics','Science','English','Social Studies','Hindi'])}
        ${_metadataField('topic',      'Topic *',      null, 'e.g. Fractions, Cell biology')}
        ${_metadataField('difficulty', 'Difficulty *', ['','Easy','Medium','Hard'])}
      </div>
      <div style="margin-top:10px">
        ${_metadataField('qcode', 'QCode (optional)', null, 'e.g. M5.NUM.FRACT.ADD')}
      </div>
      <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--border);display:flex;align-items:center;gap:10px;font-size:12px">
        <span style="color:var(--text-2);font-weight:700">Scope:</span>
        <select onchange="M.scope=this.value;_mcqMarkDirty();_mcqRerenderRight()" style="padding:4px 8px;border:1px solid var(--border);border-radius:var(--r-sm);font-size:12px">
          <option value="private" ${M.scope==='private'?'selected':''}>Private (just me)</option>
          <option value="school" ${M.scope==='school'?'selected':''}>School (all teachers in my school)</option>
        </select>
      </div>
    </section>
  `;
}

function _metadataField(key, label, options, placeholder) {
  const val = (M.metadata && M.metadata[key]) || '';
  if (options) {
    return `<div>
      <label style="font-size:11px;font-weight:700;color:var(--text-2);display:block;margin-bottom:3px">${label}</label>
      <select onchange="mcqSetMetadata('${key}',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--border);border-radius:var(--r-sm);font-size:13px;background:#fff">
        ${options.map(o => `<option value="${mcqEsc(o)}" ${val===o?'selected':''}>${mcqEsc(o||'— select —')}</option>`).join('')}
      </select>
    </div>`;
  }
  return `<div>
    <label style="font-size:11px;font-weight:700;color:var(--text-2);display:block;margin-bottom:3px">${label}</label>
    <input type="text" value="${mcqEsc(val)}" placeholder="${mcqEsc(placeholder||'')}"
           oninput="mcqSetMetadata('${key}',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--border);border-radius:var(--r-sm);font-size:13px">
  </div>`;
}

function _renderOption(opt, idx, isMC) {
  const isCorrect = opt.correct;
  const correctShape = isMC ? '7px' : '50%';
  const slotKey = 'opt-' + opt.id;
  return `<div style="border:1.5px solid ${isCorrect?'var(--green)':'var(--border)'};border-radius:var(--r-lg);background:${isCorrect?'rgba(16,185,129,0.04)':'var(--surface)'};overflow:hidden">
    <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:${isCorrect?'var(--green-l)':'var(--bg)'};border-bottom:1.5px solid ${isCorrect?'var(--green)':'var(--border)'}">
      <button type="button" onclick="mcqToggleCorrect('${opt.id}')" title="Mark ${isCorrect?'incorrect':'correct'}"
              style="width:30px;height:30px;border-radius:${correctShape};border:2px solid ${isCorrect?'var(--green)':'var(--border)'};background:${isCorrect?'var(--green)':'#fff'};color:${isCorrect?'#fff':'var(--muted)'};font-family:var(--head);font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center">${isCorrect?'✓':opt.id}</button>
      <span style="font-family:var(--head);font-size:13px;font-weight:700">Option ${opt.id}</span>
      ${isCorrect?'<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:var(--green);color:#fff;letter-spacing:.05em">CORRECT</span>':''}
      <label style="display:flex;align-items:center;gap:4px;margin-left:auto;font-size:11px;color:var(--text-2);cursor:pointer" title='Tick for options whose text points at other options — e.g. "Both A and B", "A and C only", "All of the above", "None of the above". Skips the duplicate-content check at publish time.'>
        <input type="checkbox" ${opt.isCompositeDistractor?'checked':''} onchange="mcqSetCompositeDistractor('${opt.id}',this.checked)" style="accent-color:var(--coral)">
        Refers to other options (e.g. "Both A and B", "All / None of the above")
      </label>
      ${M.options.length > 2 ? `<button type="button" title="Remove option" onclick="mcqRemoveOption('${opt.id}')" style="border:none;background:none;cursor:pointer;color:var(--red);font-size:14px;padding:2px 6px">✕</button>` : ''}
    </div>
    <div style="padding:8px 12px;display:flex;flex-direction:column;gap:6px">
      ${_renderSlotBlocks(opt.blocks, 'option', slotKey, opt.blocks.length >= 2)}
    </div>
  </div>`;
}

function _renderSlotBlocks(blocks, slot, slotKey, suppressTrailingPicker) {
  const blockRows = blocks.map((b, idx) => renderBlock(b, { slot, slotKey, index:idx, totalBlocks:blocks.length })).join('');
  const trailingPicker = suppressTrailingPicker ? '' : renderBlockPicker(slot, slotKey, blocks.length, 'mcqAddBlock');
  return blockRows + trailingPicker;
}

/* ── Right pane: tabs (Preview / Checklist) ── */
function _renderRightPane() {
  const tab = M_RIGHT_TAB;
  const tabBtn = (key, label) => `<button type="button" onclick="mcqSetRightTab('${key}')" style="flex:1;padding:10px;border:none;background:${tab===key?'var(--surface)':'var(--bg)'};color:${tab===key?'var(--text)':'var(--muted)'};font-size:12px;font-weight:700;cursor:pointer;border-bottom:2px solid ${tab===key?'var(--coral)':'transparent'}">${label}</button>`;
  return `
    <div style="display:flex;border-bottom:1.5px solid var(--border)">
      ${tabBtn('preview','👁 Preview')}
      ${tabBtn('checklist','✓ Checklist')}
    </div>
    <div id="mcq-right-body" style="flex:1;overflow:hidden">
      ${tab==='preview' ? renderMCQPreview(M, M_PREVIEW_MODE) : renderValidationSidebar(M)}
    </div>
  `;
}


/* ── Re-render only the right pane (preview + checklist) — used on text input ── */
function _mcqRerenderRight() {
  const r = document.getElementById('mcq-right');
  if (r) r.innerHTML = _renderRightPane();
  _mcqUpdatePublishButton();
  mcqTypesetMath(r);
}

/* ── Re-render only the left pane — used on structural changes ── */
function _mcqRerenderLeft() {
  const l = document.getElementById('mcq-left');
  if (l) l.innerHTML = _renderAuthorSurface();
  _mcqRerenderRight();
  // Left pane contains MathLive math-fields (no MathJax needed there) and the fallback
  // raw-LaTeX preview which DOES need typesetting.
  if (l) mcqTypesetMath(l);
}

/* ── Publish button enable/disable ── */
function _mcqUpdatePublishButton() {
  const btn = document.getElementById('mcq-publish-btn');
  if (!btn) return;
  const v = validateMCQ(M);
  btn.disabled = !v.passed;
  btn.style.opacity = v.passed ? '1' : '.55';
  btn.style.cursor = v.passed ? 'pointer' : 'not-allowed';
  btn.title = v.passed ? 'Publish this MCQ' : `${v.blockingCount} issue${v.blockingCount!==1?'s':''} blocking publish — see checklist`;
}

/* ════════════════════════════════════════════════════════════════════════════
   EVENT HANDLERS (global because invoked via inline onclick)
   ════════════════════════════════════════════════════════════════════════════ */

/* Slot resolver — returns the blocks array for the given key, or null. */
function _mcqSlotBlocks(slotKey) {
  if (slotKey === 'stem') return M.stem.blocks;
  if (slotKey === 'explanation') return M.explanation.blocks;
  if (slotKey.startsWith('opt-')) {
    const id = slotKey.slice(4);
    const o = M.options.find(x => x.id === id);
    return o ? o.blocks : null;
  }
  return null;
}

function _renderTypeToggleButtons() {
  return `
    <button type="button" onclick="mcqSetType('mcq-sc')" style="padding:5px 14px;border-radius:var(--r-pill);border:none;cursor:pointer;background:${M.type==='mcq-sc'?'var(--coral)':'transparent'};color:${M.type==='mcq-sc'?'#fff':'var(--text-2)'}">Single</button>
    <button type="button" onclick="mcqSetType('mcq-mc')" style="padding:5px 14px;border-radius:var(--r-pill);border:none;cursor:pointer;background:${M.type==='mcq-mc'?'var(--blue)':'transparent'};color:${M.type==='mcq-mc'?'#fff':'var(--text-2)'}">Multi</button>
  `;
}

/* Type switch */
function mcqSetType(type) {
  if (M.type === type) return;
  M.type = type;
  _mcqMarkDirty();
  const toggle = document.getElementById('mcq-type-toggle');
  if (toggle) toggle.innerHTML = _renderTypeToggleButtons();
  _mcqRerenderLeft();
}

/* Metadata change */
function mcqSetMetadata(key, val) {
  M.metadata[key] = val;
  _mcqMarkDirty();
  _mcqRerenderRight();
}

/* Correct toggle (primary-only — propagates to secondary because secondary reads primary's correct) */
function mcqToggleCorrect(optionId) {
  const opt = M.options.find(o => o.id === optionId);
  if (!opt) return;
  if (M.type === 'mcq-sc') {
    M.options.forEach(o => o.correct = (o.id === optionId));
  } else {
    opt.correct = !opt.correct;
  }
  _mcqMarkDirty();
  _mcqRerenderLeft();
}

function mcqSetCompositeDistractor(optionId, v) {
  const opt = M.options.find(o => o.id === optionId);
  if (opt) { opt.isCompositeDistractor = !!v; _mcqMarkDirty(); _mcqRerenderRight(); }
}

/* Add / remove option */
function mcqAddOption() {
  const max = M.type === 'mcq-mc' ? 8 : 6;
  if (M.options.length >= max) return;
  const nextLetter = String.fromCharCode(65 + M.options.length); // A=65
  M.options.push({ id: nextLetter, blocks: [ newTextBlock() ], correct: false, isCompositeDistractor: false });
  _mcqMarkDirty();
  _mcqRerenderLeft();
}

function mcqRemoveOption(optionId) {
  if (M.options.length <= 2) return;
  M.options = M.options.filter(o => o.id !== optionId);
  // Re-letter
  M.options.forEach((o, i) => o.id = String.fromCharCode(65 + i));
  _mcqMarkDirty();
  _mcqRerenderLeft();
}

/* Block add / remove / reorder */
function mcqAddBlock(slotKey, position, type) {
  const blocks = _mcqSlotBlocks(slotKey);
  if (!blocks) return;
  let block;
  if (type === 'text')       block = newTextBlock();
  else if (type === 'image') block = newImageBlock();
  else if (type === 'math')  block = newMathBlock();
  else return;
  blocks.splice(position, 0, block);
  _mcqMarkDirty();
  if (typeof logActivity === 'function') logActivity('mcq.block.added', `Block ${type} added to ${slotKey}`, { code:'MCQ_BLOCK_ADDED', mcqId:M.id, blockType:type, slot:slotKey });
  _mcqRerenderLeft();
}

function mcqRemoveBlock(slotKey, index) {
  const blocks = _mcqSlotBlocks(slotKey);
  if (!blocks) return;
  if ((slotKey === 'stem' || slotKey === 'sec-stem') && blocks.length === 1) {
    if (blocks[0].type === 'text') { blocks[0].html = ''; _mcqMarkDirty(); _mcqRerenderLeft(); return; }
  }
  const removed = blocks.splice(index, 1)[0];
  _mcqMarkDirty();
  if (typeof logActivity === 'function' && removed) logActivity('mcq.block.removed', `Block ${removed.type} removed from ${slotKey}`, { code:'MCQ_BLOCK_REMOVED', mcqId:M.id, blockType:removed.type, slot:slotKey });
  _mcqRerenderLeft();
}

function mcqMoveBlock(slotKey, index, delta) {
  const blocks = _mcqSlotBlocks(slotKey);
  if (!blocks) return;
  const j = index + delta;
  if (j < 0 || j >= blocks.length) return;
  [blocks[index], blocks[j]] = [blocks[j], blocks[index]];
  _mcqMarkDirty();
  if (typeof logActivity === 'function') logActivity('mcq.block.reordered', `Block reordered in ${slotKey}`, { code:'MCQ_BLOCK_REORDERED', mcqId:M.id, slot:slotKey });
  _mcqRerenderLeft();
}

/* Block content input handlers ─ DO NOT re-render left pane (we'd lose focus). Only the right pane. */
function mcqOnTextInput(el) {
  const slotKey  = el.getAttribute('data-slot-key');
  const idx      = parseInt(el.getAttribute('data-block-index'), 10);
  const blocks = _mcqSlotBlocks(slotKey);
  if (!blocks || !blocks[idx]) return;
  blocks[idx].html = el.innerHTML;
  _mcqMarkDirty();
  _mcqRerenderRight();
}

function mcqOnTextPaste(e, el) {
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text/html')
            || (e.clipboardData || window.clipboardData).getData('text/plain');
  const cleaned = mcqSanitisePaste(text);
  // Insert at caret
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
  } else {
    el.innerHTML += cleaned;
  }
  mcqOnTextInput(el);
  if (typeof logActivity === 'function' && /mso-|<o:p|class="Mso/i.test(text)) {
    logActivity('mcq.paste.sanitised', `Pasted content sanitised`, { code:'MCQ_PASTE_FROM_WORD_SANITISED', mcqId:M.id });
  }
}

function mcqOnImagePicked(slotKey, idx, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    if (typeof toast === 'function') toast('Image exceeds 5 MB — please pick a smaller file', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const blocks = _mcqSlotBlocks(slotKey);
    if (!blocks || !blocks[idx]) return;
    blocks[idx].dataUrl = reader.result;
    _mcqMarkDirty();
    _mcqRerenderLeft();
  };
  reader.readAsDataURL(file);
}

function mcqOnImageAlt(slotKey, idx, val) {
  const blocks = _mcqSlotBlocks(slotKey);
  if (blocks && blocks[idx]) { blocks[idx].alt = val; _mcqMarkDirty(); _mcqRerenderRight(); }
}
function mcqOnImageDecorative(slotKey, idx, v) {
  const blocks = _mcqSlotBlocks(slotKey);
  if (blocks && blocks[idx]) {
    blocks[idx].decorative = !!v;
    if (v) blocks[idx].alt = '';
    _mcqMarkDirty();
    _mcqRerenderLeft();
  }
}
function mcqOnImageIpr(slotKey, idx, v) {
  const blocks = _mcqSlotBlocks(slotKey);
  if (blocks && blocks[idx]) { blocks[idx].iprAttested = !!v; _mcqMarkDirty(); _mcqRerenderLeft(); }
}

/* Math-field (MathLive web component) input handler — fired on every keystroke.
   Captures both LaTeX and MathML from the component. Does NOT re-render the left pane
   (would destroy the math-field's internal state); only updates the right pane. */
function mcqOnMathFieldInput(el) {
  const slotKey = el.getAttribute('data-slot-key');
  const idx     = parseInt(el.getAttribute('data-block-index'), 10);
  const blocks  = _mcqSlotBlocks(slotKey);
  if (!blocks || !blocks[idx]) return;
  blocks[idx].latex = el.value || '';
  try {
    if (typeof el.getValue === 'function') blocks[idx].mathml = el.getValue('math-ml') || '';
  } catch (e) { /* MathLive parse error — leave previous mathml */ }
  _mcqMarkDirty();
  _mcqRerenderRight();
}

/* Fallback raw-LaTeX text input (used when MathLive CDN failed to load). */
function mcqOnMathRawInput(slotKey, idx, val) {
  const blocks = _mcqSlotBlocks(slotKey);
  if (!blocks || !blocks[idx]) return;
  blocks[idx].latex = val;
  _mcqMarkDirty();
  _mcqRerenderRight();
  // Update the fallback's inline preview by typesetting the math-preview span
  const card = document.querySelector(`[data-block-card][data-block-id="${blocks[idx].id}"]`);
  const preview = card && card.querySelector('.mcq-math-preview');
  if (preview) {
    preview.innerHTML = val ? `\\[${mcqEscLatex(val)}\\]` : '';
    mcqTypesetMath(preview);
  }
}

/* Right-pane tab switch */
function mcqSetRightTab(tab) { M_RIGHT_TAB = tab; _mcqRerenderRight(); }
function mcqSetPreviewMode(mode) { M_PREVIEW_MODE = mode; _mcqRerenderRight(); }

/* Manual save (now delegates to the same persistence as auto-save) */
function mcqSaveDraft() {
  _mcqPersistDraft();
  M_LAST_SAVED_AT = Date.now();
  if (typeof toast === 'function') toast('Draft saved', 'success');
  if (typeof logActivity === 'function') logActivity('mcq.auto.saved', `MCQ draft saved manually`, { code:'MCQ_AUTO_SAVED', mcqId:M.id, manual:true });
  _mcqRefreshSaveStatus();
}

/* Publish */
function mcqPublish() {
  const v = validateMCQ(M);
  if (!v.passed) {
    if (typeof toast === 'function') toast(`Cannot publish — ${v.blockingCount} blocking issue${v.blockingCount!==1?'s':''}. See checklist.`, 'error');
    M_RIGHT_TAB = 'checklist';
    _mcqRerenderRight();
    if (typeof logActivity === 'function') {
      logActivity('mcq.publish.blocked', `Publish blocked — ${v.blockingCount} issue${v.blockingCount!==1?'s':''}`, { code:'MCQ_PUBLISH_BLOCKED', mcqId:M.id, blockingValidations: v.results.filter(r=>r.severity==='blocking').map(r=>r.code) });
    }
    return;
  }
  // Promote draft to a published Question record (mirrors the existing S.questions shape lightly)
  if (!S.questions) S.questions = [];
  const published = JSON.parse(JSON.stringify(M));
  published.id = 'mcq-published-' + Date.now().toString(36);
  published.version = (published.version || 0) + 1;
  published.publishedAt = Date.now();
  // Map into legacy shape so the bank can list it (lightweight)
  S.questions.unshift({
    id: published.id,
    type: published.type === 'mcq-sc' ? 'MCQ' : 'MCQ-MC',
    stem: _plainStem(published),
    grade: published.metadata.grade,
    subject: published.metadata.subject,
    topic: published.metadata.topic,
    diff: published.metadata.difficulty,
    scope: published.scope,
    version: published.version,
    chapterId: null,
    tags: [],
    _blockItem: published, // full block-model item for round-trip
  });
  // Remove the draft now that it's been promoted
  if (S.mcqDrafts) S.mcqDrafts = S.mcqDrafts.filter(d => d.id !== M.id);
  saveState(S);
  // If this is a re-publish (same English item, new version), mark any prior approved/published
  // translations as STALE so the translator gets re-prompted in the queue.
  if (typeof txMarkSourceVersionStale === 'function') txMarkSourceVersionStale(published.id, published.version);
  if (typeof toast === 'function') toast(`Published v${published.version} (${published.type.toUpperCase()})`, 'success');
  if (typeof logActivity === 'function') {
    logActivity('mcq.published', `MCQ published in ${published.scope}`, { code:'MCQ_PUBLISHED', mcqId:published.id, version:published.version, scope:published.scope, mcqType:published.type });
  }
  // Reset to a new draft, keeping the autosave loop running
  M = mcqNewDraft(M.type);
  M_LAST_SAVED_AT = null;
  M_DIRTY_SINCE = null;
  _mcqRenderFull();
}

function _plainStem(item) {
  const txt = item.stem.blocks.map(b => b.type === 'text' ? (b.html||'').replace(/<[^>]+>/g,' ') : b.type === 'image' ? '[image]' : b.type === 'math' ? `[${b.latex}]` : '').join(' ').replace(/\s+/g,' ').trim();
  return txt.slice(0, 240);
}

function mcqExit() {
  // Auto-save before leaving — drafts are not lost unless the user explicitly deletes them.
  const hasUnsaved = M_DIRTY_SINCE && (!M_LAST_SAVED_AT || M_DIRTY_SINCE > M_LAST_SAVED_AT);
  const itemIsEmpty = !M.stem.blocks.some(b => (b.type==='text' && (b.html||'').replace(/<[^>]+>/g,'').trim()) || (b.type==='image' && b.dataUrl) || (b.type==='math' && b.latex)) && M.options.every(o => !o.blocks.some(b => (b.type==='text' && (b.html||'').replace(/<[^>]+>/g,'').trim()) || (b.type==='image' && b.dataUrl) || (b.type==='math' && b.latex)));
  if (hasUnsaved) mcqAutoSave();
  if (itemIsEmpty && !hasUnsaved && M_LAST_SAVED_AT) {
    // Clean up empty drafts so the draft list isn't cluttered with junk
    if (S.mcqDrafts) { S.mcqDrafts = S.mcqDrafts.filter(d => d.id !== M.id); saveState(S); }
  }
  _mcqStopAutosave();
  M = null;
  M_LAST_SAVED_AT = null;
  M_DIRTY_SINCE = null;
  // Restore the legacy page-hdr in case we come back to create-question
  const screen = document.getElementById('screen-create-question');
  const pageHdr = screen && screen.querySelector('.page-hdr');
  if (pageHdr) pageHdr.style.display = '';
  if (typeof navTo === 'function') navTo('bank');
}

/* ════════════════════════════════════════════════════════════════════════════
   AUTO-SAVE — interval + on-blur, with status indicator
   Spec: spec-mcq §3.3 (Auto-save interval: 10 s + on blur).
   §6.1 event: MCQ_AUTO_SAVED.
   ════════════════════════════════════════════════════════════════════════════ */

function _mcqMarkDirty() {
  M_DIRTY_SINCE = Date.now();
  M.updatedAt = M_DIRTY_SINCE;
  _mcqRefreshSaveStatus();
}

function _mcqStartAutosave() {
  if (M_AUTOSAVE_TIMER) clearInterval(M_AUTOSAVE_TIMER);
  if (M_STATUS_TICK_TIMER) clearInterval(M_STATUS_TICK_TIMER);
  M_AUTOSAVE_TIMER  = setInterval(() => mcqAutoSave(), AUTOSAVE_INTERVAL_MS);
  M_STATUS_TICK_TIMER = setInterval(() => _mcqRefreshSaveStatus(), STATUS_TICK_MS);
  // Save on tab close / page hide
  window.addEventListener('beforeunload', _mcqBeforeUnload, { once: false });
}

function _mcqStopAutosave() {
  if (M_AUTOSAVE_TIMER)  { clearInterval(M_AUTOSAVE_TIMER); M_AUTOSAVE_TIMER = null; }
  if (M_STATUS_TICK_TIMER) { clearInterval(M_STATUS_TICK_TIMER); M_STATUS_TICK_TIMER = null; }
  window.removeEventListener('beforeunload', _mcqBeforeUnload);
}

function _mcqBeforeUnload(e) {
  if (M && M_DIRTY_SINCE && (!M_LAST_SAVED_AT || M_DIRTY_SINCE > M_LAST_SAVED_AT)) {
    mcqAutoSave();
  }
}

function mcqAutoSave() {
  if (!M) return;
  if (M_LAST_SAVED_AT && M_DIRTY_SINCE && M_DIRTY_SINCE <= M_LAST_SAVED_AT) return; // nothing changed
  _mcqPersistDraft();
  M_LAST_SAVED_AT = Date.now();
  if (typeof logActivity === 'function') {
    logActivity('mcq.auto.saved', `Auto-saved MCQ draft`, { code:'MCQ_AUTO_SAVED', mcqId:M.id });
  }
  _mcqRefreshSaveStatus();
}

function _mcqPersistDraft() {
  if (!S.mcqDrafts) S.mcqDrafts = [];
  const snapshot = JSON.parse(JSON.stringify(M));
  const idx = S.mcqDrafts.findIndex(d => d.id === M.id);
  if (idx >= 0) S.mcqDrafts[idx] = snapshot;
  else S.mcqDrafts.unshift(snapshot);
  // Cap at 50 drafts
  if (S.mcqDrafts.length > 50) S.mcqDrafts.length = 50;
  saveState(S);
}

function _mcqRefreshSaveStatus() {
  const el = document.getElementById('mcq-save-status');
  if (!el) return;
  if (!M_LAST_SAVED_AT && !M_DIRTY_SINCE) { el.textContent = 'New draft'; el.style.color = 'var(--muted)'; return; }
  if (!M_LAST_SAVED_AT)                    { el.textContent = '○ Unsaved'; el.style.color = 'var(--amber)'; return; }
  const unsavedChanges = M_DIRTY_SINCE && M_DIRTY_SINCE > M_LAST_SAVED_AT;
  if (unsavedChanges) {
    const sec = Math.max(1, Math.floor((Date.now() - M_DIRTY_SINCE) / 1000));
    el.textContent = `● Unsaved changes (${sec}s)`;
    el.style.color = 'var(--amber)';
  } else {
    const sec = Math.floor((Date.now() - M_LAST_SAVED_AT) / 1000);
    el.textContent = sec < 5 ? '✓ Saved just now' : sec < 60 ? `✓ Saved ${sec}s ago` : `✓ Saved ${Math.floor(sec/60)}m ago`;
    el.style.color = '#065F46';
  }
}

/* ════════════════════════════════════════════════════════════════════════════
   DRAFT LIST MODAL
   Show user's local drafts; resume opens it; delete removes it.
   ════════════════════════════════════════════════════════════════════════════ */

function mcqOpenDraftList() {
  const drafts = (S.mcqDrafts || []).filter(d => d.id !== M.id);
  const modal = document.createElement('div');
  modal.className = 'modal-overlay open';
  modal.id = 'mcq-draft-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:2000;display:flex;align-items:center;justify-content:center';
  modal.innerHTML = `
    <div style="background:#fff;border-radius:var(--r-lg);width:640px;max-width:90vw;max-height:80vh;display:flex;flex-direction:column;overflow:hidden">
      <div style="padding:14px 18px;border-bottom:1.5px solid var(--border);display:flex;align-items:center;justify-content:space-between">
        <div>
          <div style="font-family:var(--head);font-size:16px;font-weight:800">Saved MCQ drafts</div>
          <div style="font-size:11px;color:var(--muted)">${drafts.length} draft${drafts.length!==1?'s':''} in your local storage</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('mcq-draft-modal').remove()">✕</button>
      </div>
      <div style="flex:1;overflow-y:auto;padding:8px">
        ${drafts.length === 0
          ? `<div style="padding:36px;text-align:center;color:var(--muted)"><div style="font-size:32px;margin-bottom:8px">📭</div>No other drafts yet. Auto-saves every 10 seconds.</div>`
          : drafts.map(d => _renderDraftRow(d)).join('')}
      </div>
      <div style="padding:12px 18px;border-top:1.5px solid var(--border);background:var(--bg);font-size:11px;color:var(--muted);text-align:center">
        Drafts are saved locally in your browser. Publishing moves a draft to the question bank.
      </div>
    </div>
  `;
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

function _renderDraftRow(d) {
  const stemTxt  = (d.stem.blocks.map(b => b.type === 'text' ? (b.html||'').replace(/<[^>]+>/g,' ') : b.type === 'image' ? '[image]' : b.type === 'math' ? `[${b.latex}]` : '').join(' ').replace(/\s+/g,' ').trim().slice(0, 100)) || '(empty)';
  const corr = d.options.filter(o => o.correct).length;
  const ageMs = Date.now() - (d.updatedAt || 0);
  const age = ageMs < 60000 ? `${Math.floor(ageMs/1000)}s ago` : ageMs < 3600000 ? `${Math.floor(ageMs/60000)}m ago` : `${Math.floor(ageMs/3600000)}h ago`;
  return `<div style="display:flex;gap:12px;padding:12px 14px;border-bottom:1px solid var(--border);align-items:flex-start">
    <div style="flex:1;min-width:0">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap">
        <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:var(--r-pill);background:${d.type==='mcq-mc'?'var(--blue-l)':'var(--coral-l)'};color:${d.type==='mcq-mc'?'#1D4ED8':'var(--coral-d)'}">${d.type==='mcq-mc'?'MC':'SC'}</span>
        <span style="font-size:11px;color:var(--muted)">${d.options.length} opt · ${corr} correct</span>
        <span style="font-size:11px;color:var(--muted);margin-left:auto">${age}</span>
      </div>
      <div style="font-size:13px;color:var(--text);line-height:1.4;margin-bottom:3px">${mcqEsc(stemTxt)}</div>
      <div style="font-size:11px;color:var(--muted);font-family:var(--mono)">${mcqEsc(d.id)}</div>
    </div>
    <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">
      <button class="btn btn-coral btn-xs" onclick="mcqResumeDraft('${d.id}')">Resume →</button>
      <button class="btn btn-ghost btn-xs" style="color:var(--red)" onclick="mcqDeleteDraft('${d.id}')">Delete</button>
    </div>
  </div>`;
}

function mcqResumeDraft(id) {
  const draft = (S.mcqDrafts || []).find(d => d.id === id);
  if (!draft) return;
  // Save current draft first
  mcqAutoSave();
  M = JSON.parse(JSON.stringify(draft));
  M_LAST_SAVED_AT = M.updatedAt || Date.now();
  M_DIRTY_SINCE = null;
  const modal = document.getElementById('mcq-draft-modal');
  if (modal) modal.remove();
  if (typeof logActivity === 'function') {
    logActivity('mcq.draft.resumed', `Resumed draft`, { code:'MCQ_DRAFT_RESUMED', mcqId:M.id });
  }
  _mcqRenderFull();
}

function mcqDeleteDraft(id) {
  if (!confirm('Delete this draft? This cannot be undone.')) return;
  S.mcqDrafts = (S.mcqDrafts || []).filter(d => d.id !== id);
  saveState(S);
  if (typeof toast === 'function') toast('Draft deleted', 'success');
  // Re-render the modal in place
  const modal = document.getElementById('mcq-draft-modal');
  if (modal) { modal.remove(); mcqOpenDraftList(); }
}

/* ════════════════════════════════════════════════════════════════════════════
   ASYNC CDN-LOAD HOOKS — re-render or re-typeset when MathLive / MathJax
   finish loading after the user has already opened the MCQ author.
   ════════════════════════════════════════════════════════════════════════════ */

(function _mcqMathLiveLateLoad() {
  if (typeof customElements === 'undefined') return;
  customElements.whenDefined('math-field').then(() => {
    // If the author is currently mounted with the fallback, re-render the left
    // pane so the <math-field> replaces the plain text input.
    if (M && document.getElementById('mcq-left')) {
      try { _mcqRerenderLeft(); } catch (e) { /* layout may have changed */ }
    }
  }).catch(() => { /* MathLive CDN failed — fallback stays */ });
})();

(function _mcqMathJaxLateLoad() {
  const hook = () => {
    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise.then(() => {
        const right = document.getElementById('mcq-right');
        const left  = document.getElementById('mcq-left');
        if (right) mcqTypesetMath(right);
        if (left)  mcqTypesetMath(left);
      });
      return true;
    }
    return false;
  };
  if (hook()) return;
  // MathJax script hasn't installed startup yet — retry briefly
  let tries = 0;
  const iv = setInterval(() => { if (hook() || ++tries > 30) clearInterval(iv); }, 100);
})();
