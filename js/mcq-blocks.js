/* ══ MCQ BLOCKS — block model, factories, renderers ══
   Spec: /specs/spec-mcq.md §2.2 + Appendix A.
   Session 1: text + image + (math stub). Audio / video / table / code: picker shows them disabled.
   Production target uses TipTap + MathLive (spec §2.3, §2.4). This prototype uses contenteditable +
   a simple toolbar to validate the UX without dragging in a bundler — the *feel* is what we test. */

const BLOCK_PICKER_TYPES = [
  { id:'text',  icon:'𝓣', label:'Text',  desc:'Rich text',                    enabled:true,  stub:false },
  { id:'math',  icon:'∑', label:'Math',  desc:'Equation (LaTeX)',              enabled:true,  stub:true  },
  { id:'image', icon:'🖼', label:'Image', desc:'Upload — alt text required',    enabled:true,  stub:false },
  { id:'audio', icon:'🔊', label:'Audio', desc:'TTS or upload (session 2)',     enabled:false, stub:true  },
  { id:'video', icon:'▶',  label:'Video', desc:'Upload / embed (session 2)',    enabled:false, stub:true  },
  { id:'table', icon:'⊞',  label:'Table', desc:'Tabular data (session 2)',     enabled:false, stub:true  },
  { id:'code',  icon:'</>',label:'Code',  desc:'Monospace, no exec (session 2)',enabled:false, stub:true  },
];

/* ── Slot constraints (spec §2.2 table) ── */
function slotAllowsType(slot, type) {
  // slot: 'stem' | 'option' | 'explanation'
  if (slot === 'option') {
    // No video, no table, no audio in options. Per spec, option may carry text/math/image/code.
    if (type === 'video' || type === 'table' || type === 'audio') return false;
  }
  return true;
}

/* ── Block factories ── */
const _nextBlockId = (() => { let n = 0; return () => 'b'+Date.now().toString(36)+(n++).toString(36); })();

function newTextBlock(html = '')    { return { id:_nextBlockId(), type:'text',  html }; }
function newImageBlock()            { return { id:_nextBlockId(), type:'image', dataUrl:'', alt:'', decorative:false, iprAttested:false, caption:'' }; }
function newMathBlock(latex='')     { return { id:_nextBlockId(), type:'math',  latex, mathml:'', display:'block' }; }

/* ── HTML escape (used for safe rendering of stored text/alt) ── */
function mcqEsc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ── LaTeX HTML escape — only < and > are HTML-unsafe; & is meaningful in LaTeX matrices.
   Use when emitting LaTeX into innerHTML for MathJax or as <math-field> textContent. */
function mcqEscLatex(s) { return String(s ?? '').replace(/[<>]/g, c => c === '<' ? '&lt;' : '&gt;'); }

/* ── MathLive availability check (custom element registered after CDN script loads) ── */
function mcqMathLiveReady() { return typeof customElements !== 'undefined' && !!customElements.get('math-field'); }

/* ── MathJax typeset trigger — call after DOM updates in preview / checklist.
   Safe to call before MathJax has loaded; will silently no-op and re-fire is acceptable
   since MathJax 3 internally queues typesetPromise calls. */
function mcqTypesetMath(rootEl) {
  if (!rootEl) return;
  const mj = typeof window !== 'undefined' && window.MathJax;
  if (!mj || !mj.typesetPromise) return;
  // Defer to microtask so DOM mutations land first
  Promise.resolve().then(() => {
    try { mj.typesetPromise([rootEl]).catch(err => console.warn('MathJax typeset failed:', err)); }
    catch (e) { console.warn('MathJax typeset threw:', e); }
  });
}

/* ── Paste sanitiser (prototype simplification — real product uses sanitize-html allowlist).
   Strips MSO-prefixed styles, scripts, and event handlers. Keeps b/i/u/sub/sup/ul/ol/li/p/br/a. */
function mcqSanitisePaste(html) {
  if (!html) return '';
  // Drop entire <script>, <style>, <meta>, <link>
  html = html.replace(/<\/?(?:script|style|meta|link)[^>]*>/gi, '');
  // Strip mso-* style fragments
  html = html.replace(/style="[^"]*"/gi, m => m.replace(/mso-[^;"]*;?/gi, ''));
  // Strip on* event handlers
  html = html.replace(/\son\w+="[^"]*"/gi, '');
  // Strip class attributes (Word loves to add these)
  html = html.replace(/\sclass="[^"]*"/gi, '');
  // Collapse repeated <p>&nbsp;</p>
  html = html.replace(/(<p>(\s|&nbsp;)*<\/p>\s*){2,}/gi, '<p>&nbsp;</p>');
  return html;
}

/* ── Block-picker UI (used between blocks) ──
   slot     — slot abstraction used for constraint check ('stem' | 'option' | 'explanation')
   slotKey  — concrete key passed to the callback ('stem' | 'opt-A' | 'opt-B' | ... | 'explanation')
   position — index where the new block will be inserted

   Renders as a compact "＋ Add block" pill. Click to expand into the type chooser
   inline. Only enabled types allowed in this slot are shown — disabled/stub types
   stay hidden until they ship. */
function renderBlockPicker(slot, slotKey, position, callbackName) {
  const allowed = BLOCK_PICKER_TYPES.filter(t => t.enabled && slotAllowsType(slot, t.id));
  if (!allowed.length) return '';

  const pid = 'bp-' + Math.random().toString(36).slice(2, 8);
  const showRow  = `var r=document.getElementById('${pid}-row'),b=document.getElementById('${pid}-btn');if(r&&b){r.style.display='flex';b.style.display='none'}`;
  const hideRow  = `var r=document.getElementById('${pid}-row'),b=document.getElementById('${pid}-btn');if(r&&b){r.style.display='none';b.style.display='inline-flex'}`;

  const items = allowed.map(t => `<button type="button"
      onclick="${callbackName}('${slotKey}',${position},'${t.id}')"
      title="${mcqEsc(t.desc)}"
      style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid var(--border);border-radius:var(--r-pill);background:var(--surface);cursor:pointer;font-size:12px;font-weight:600"
      onmouseover="this.style.borderColor='var(--coral)';this.style.background='var(--coral-l)'"
      onmouseout="this.style.borderColor='var(--border)';this.style.background='var(--surface)'">
      <span style="font-family:serif;font-size:14px">${t.icon}</span>${t.label}
    </button>`).join('');

  return `<div data-block-picker style="margin:4px 0">
    <button id="${pid}-btn" type="button"
      onclick="${showRow}"
      style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border:1.5px dashed var(--border);border-radius:var(--r-pill);background:transparent;cursor:pointer;font-size:11px;font-weight:600;color:var(--muted)"
      onmouseover="this.style.borderColor='var(--coral)';this.style.color='var(--coral)'"
      onmouseout="this.style.borderColor='var(--border)';this.style.color='var(--muted)'">
      ＋ Add block
    </button>
    <div id="${pid}-row" style="display:none;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 8px;border:1.5px dashed var(--border);border-radius:var(--r-md);background:var(--bg)">
      <span style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-right:2px">Insert</span>
      ${items}
      <button type="button" title="Cancel" onclick="${hideRow}"
        style="margin-left:auto;border:none;background:none;cursor:pointer;color:var(--muted);font-size:13px;padding:2px 6px">✕</button>
    </div>
  </div>`;
}

/* ── Block renderer (editing mode) ──
   ctx: { slot, slotKey, index, totalBlocks, prefix? }
   prefix selects which screen's handlers fire (default 'mcq' for the MCQ author;
   'tx' for the Translate screen). Handler names are `${prefix}RemoveBlock`, etc. */
function renderBlock(block, ctx) {
  const {slot, slotKey, index, totalBlocks} = ctx;
  const prefix = ctx.prefix || 'mcq';
  const removeBtn = `<button type="button" title="Remove block" onclick="${prefix}RemoveBlock('${slotKey}',${index})" style="border:none;background:none;cursor:pointer;color:var(--red);font-size:14px;padding:2px 6px">✕</button>`;
  const reorderBtns = `${index>0?`<button type="button" title="Move up" onclick="${prefix}MoveBlock('${slotKey}',${index},-1)" style="border:none;background:none;cursor:pointer;color:var(--muted);font-size:12px;padding:2px 4px">▲</button>`:''}${index<totalBlocks-1?`<button type="button" title="Move down" onclick="${prefix}MoveBlock('${slotKey}',${index},1)" style="border:none;background:none;cursor:pointer;color:var(--muted);font-size:12px;padding:2px 4px">▼</button>`:''}`;
  const typeLabel = BLOCK_PICKER_TYPES.find(t=>t.id===block.type)?.label || block.type;
  const typeIcon = BLOCK_PICKER_TYPES.find(t=>t.id===block.type)?.icon || '?';

  const header = `<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 8px;background:var(--bg);border-bottom:1px solid var(--border);font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em">
    <span style="display:flex;align-items:center;gap:6px"><span style="font-family:serif;font-size:14px">${typeIcon}</span>${typeLabel}</span>
    <span style="display:flex;gap:2px;align-items:center">${reorderBtns}${removeBtn}</span>
  </div>`;

  let body = '';
  if (block.type === 'text') {
    body = `<div class="mcq-text-toolbar" style="display:flex;gap:3px;padding:4px 8px;background:#FAFAF7;border-bottom:1px solid var(--border);flex-wrap:wrap">
      ${['bold','italic','underline','subscript','superscript'].map(cmd=>{
        const lbl = {bold:'B',italic:'I',underline:'U',subscript:'x₂',superscript:'x²'}[cmd];
        const style = cmd==='bold'?'font-weight:700':cmd==='italic'?'font-style:italic':cmd==='underline'?'text-decoration:underline':'';
        return `<button type="button" onmousedown="event.preventDefault()" onclick="document.execCommand('${cmd}')" title="${cmd}" style="width:26px;height:24px;border:1px solid var(--border);border-radius:var(--r-sm);background:#fff;cursor:pointer;font-size:11px;${style}">${lbl}</button>`;
      }).join('')}
      <span style="width:1px;background:var(--border);margin:2px 4px"></span>
      <button type="button" onmousedown="event.preventDefault()" onclick="document.execCommand('insertUnorderedList')" title="Bullet list" style="width:26px;height:24px;border:1px solid var(--border);border-radius:var(--r-sm);background:#fff;cursor:pointer;font-size:13px">•</button>
      <button type="button" onmousedown="event.preventDefault()" onclick="document.execCommand('insertOrderedList')" title="Numbered list" style="width:26px;height:24px;border:1px solid var(--border);border-radius:var(--r-sm);background:#fff;cursor:pointer;font-size:11px">1.</button>
      <button type="button" onmousedown="event.preventDefault()" onclick="document.execCommand('removeFormat')" title="Clear formatting" style="width:26px;height:24px;border:1px solid var(--border);border-radius:var(--r-sm);background:#fff;cursor:pointer;font-size:11px">×</button>
    </div>
    <div contenteditable="true" data-block-id="${block.id}" data-slot-key="${slotKey}" data-block-index="${index}"
         oninput="${prefix}OnTextInput(this)"
         onpaste="${prefix}OnTextPaste(event, this)"
         style="min-height:60px;padding:10px 12px;font-size:14px;line-height:1.55;outline:none">${block.html || ''}</div>`;
  } else if (block.type === 'image') {
    if (!block.dataUrl) {
      body = `<div style="padding:14px;text-align:center">
        <input type="file" accept="image/*" id="img-input-${block.id}" style="display:none" onchange="${prefix}OnImagePicked('${slotKey}',${index},this)">
        <button type="button" class="btn btn-ghost btn-sm" onclick="document.getElementById('img-input-${block.id}').click()">📁 Choose image</button>
        <div style="font-size:11px;color:var(--muted);margin-top:6px">JPG / PNG / WEBP, ≤ 5 MB</div>
      </div>`;
    } else {
      body = `<div style="padding:10px 12px">
        <img src="${block.dataUrl}" alt="${mcqEsc(block.alt)}" style="max-width:100%;max-height:240px;border-radius:var(--r-sm);border:1px solid var(--border);display:block;margin-bottom:8px">
        <div style="display:flex;flex-direction:column;gap:6px">
          <div>
            <label style="font-size:11px;font-weight:700;color:var(--text-2);display:block;margin-bottom:2px">Alt text ${block.decorative?'<span style="color:var(--muted);font-weight:400">(not required — decorative)</span>':'<span style="color:var(--red)">*</span>'}</label>
            <input class="form-input" type="text" placeholder="Describe this image for screen readers" value="${mcqEsc(block.alt)}"
                   oninput="${prefix}OnImageAlt('${slotKey}',${index},this.value)" ${block.decorative?'disabled':''}
                   style="padding:6px 10px;font-size:13px;width:100%">
          </div>
          <div style="display:flex;gap:14px;flex-wrap:wrap">
            <label style="display:flex;align-items:center;gap:5px;font-size:12px;color:var(--text-2);cursor:pointer">
              <input type="checkbox" ${block.decorative?'checked':''} onchange="${prefix}OnImageDecorative('${slotKey}',${index},this.checked)" style="accent-color:var(--coral)">
              Decorative (no alt text needed)
            </label>
            <label style="display:flex;align-items:center;gap:5px;font-size:12px;color:${block.iprAttested?'#065F46':'var(--red)'};cursor:pointer;font-weight:${block.iprAttested?'400':'600'}">
              <input type="checkbox" ${block.iprAttested?'checked':''} onchange="${prefix}OnImageIpr('${slotKey}',${index},this.checked)" style="accent-color:var(--coral)">
              I own or have rights to this image *
            </label>
          </div>
        </div>
      </div>`;
    }
  } else if (block.type === 'math') {
    const hint = `<div style="font-size:11px;color:var(--muted);margin-bottom:6px;display:flex;align-items:center;gap:6px">
      <span>Type math directly. Use the keyboard icon for symbols.</span>
      <span style="font-family:var(--mono);background:var(--bg);padding:1px 6px;border-radius:var(--r-pill);font-size:10px">MathLive</span>
    </div>`;
    if (mcqMathLiveReady()) {
      // MathLive web component — value is set via textContent on first render
      body = `<div style="padding:10px 12px">
        ${hint}
        <math-field
          data-block-id="${block.id}"
          data-slot-key="${slotKey}"
          data-block-index="${index}"
          virtual-keyboard-mode="manual"
          style="font-size:18px;display:block;width:100%;min-height:48px;border:1.5px solid var(--border);border-radius:var(--r-sm);padding:10px 12px;background:#fff"
          oninput="${prefix}OnMathFieldInput(this)"
        >${mcqEscLatex(block.latex)}</math-field>
        ${block.latex ? `<div style="margin-top:8px;font-family:var(--mono);font-size:10px;color:var(--muted);padding:4px 8px;background:var(--bg);border-radius:var(--r-sm);overflow-x:auto;white-space:nowrap">LaTeX: ${mcqEsc(block.latex)}</div>` : ''}
      </div>`;
    } else {
      // Fallback when MathLive CDN hasn't loaded — accept raw LaTeX text input
      body = `<div style="padding:10px 12px">
        <div style="font-size:11px;color:var(--amber);margin-bottom:6px">⚠ MathLive editor not loaded — using plain-text LaTeX input. Reload to retry.</div>
        <input type="text" placeholder="e.g.  \\frac{a}{b}  or  x^2 + 3x = 0"
               value="${mcqEsc(block.latex)}"
               oninput="${prefix}OnMathRawInput('${slotKey}',${index},this.value)"
               style="padding:8px 10px;font-size:14px;font-family:var(--mono);width:100%;border:1.5px solid var(--border);border-radius:var(--r-sm)">
        ${block.latex ? `<div class="mcq-math-preview" style="margin-top:8px;padding:10px;background:var(--bg);border:1px dashed var(--border);border-radius:var(--r-sm);min-height:36px;font-size:16px;text-align:center">\\[${mcqEscLatex(block.latex)}\\]</div>` : ''}
      </div>`;
    }
  } else {
    body = `<div style="padding:14px;color:var(--muted);font-style:italic;font-size:13px">Block type "${block.type}" — stub (session 2).</div>`;
  }

  return `<div data-block-card data-block-id="${block.id}" style="border:1.5px solid var(--border);border-radius:var(--r-md);background:var(--surface);overflow:hidden;margin:0">
    ${header}
    ${body}
  </div>`;
}

/* ── Read-only renderer (preview pane) ── */
function renderBlockReadonly(block) {
  if (!block) return '';
  if (block.type === 'text') {
    // Author may include inline math as $..$ or \(..\) — MathJax types these after render via mcqTypesetMath().
    return `<div class="mcq-rt">${block.html || '<span style="color:var(--muted);font-style:italic">(empty)</span>'}</div>`;
  }
  if (block.type === 'image') {
    if (!block.dataUrl) return `<div style="color:var(--muted);font-style:italic;font-size:13px">(image not uploaded)</div>`;
    const cap = block.caption ? `<div style="font-size:12px;color:var(--muted);margin-top:4px;text-align:center">${mcqEsc(block.caption)}</div>` : '';
    return `<figure style="margin:6px 0"><img src="${block.dataUrl}" alt="${mcqEsc(block.alt)}" style="max-width:100%;max-height:300px;display:block;margin:0 auto;border-radius:var(--r-sm)">${cap}</figure>`;
  }
  if (block.type === 'math') {
    if (!block.latex) return `<div style="color:var(--muted);font-style:italic;font-size:13px;padding:6px 10px;background:var(--bg);border-radius:var(--r-sm);display:inline-block;margin:4px 0">(empty math)</div>`;
    // Display math via \[..\] — MathJax renders centred + display style. block.display === 'inline' would use \(..\).
    const delim = (block.display === 'inline') ? ['\\(','\\)'] : ['\\[','\\]'];
    return `<div class="mcq-math" style="margin:6px 0;font-size:18px;text-align:center">${delim[0]}${mcqEscLatex(block.latex)}${delim[1]}</div>`;
  }
  return `<div style="color:var(--muted);font-style:italic">(${block.type} block — preview coming in a later session)</div>`;
}

/* Render a whole Surface (stem / option blocks / explanation) read-only */
function renderSurfaceReadonly(surface) {
  if (!surface || !surface.blocks || !surface.blocks.length) return '<div style="color:var(--muted);font-style:italic;font-size:13px">(empty)</div>';
  return surface.blocks.map(renderBlockReadonly).join('');
}
