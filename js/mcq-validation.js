/* ══ MCQ VALIDATION — publish-block rules + reason codes ══
   Spec: /specs/spec-mcq.md §2.8 + §6.2.
   14 publish-blocking rules + soft warnings, each with a stable reason code. */

const MCQ_REASON_CODES = {
  PUBLISH_BLOCKED_NO_STEM:                         { label:'Stem is empty',                                why:'Every MCQ needs a stem with at least one block.' },
  PUBLISH_BLOCKED_OPTION_COUNT_OUT_OF_RANGE:       { label:'Option count out of range',                    why:'MCQ-SC needs 2–6 options. MCQ-MC needs 2–8 options.' },
  PUBLISH_BLOCKED_SC_INVALID_CORRECT_COUNT:        { label:'Single-correct needs exactly 1 correct',       why:'MCQ-SC must have exactly one option marked correct.' },
  PUBLISH_BLOCKED_MC_INVALID_CORRECT_COUNT:        { label:'Multi-correct needs ≥ 2 correct, not all',     why:'MCQ-MC must have at least 2 correct, and not every option correct. Binary scoring would make all-correct meaningless.' },
  PUBLISH_BLOCKED_OPTIONS_DUPLICATE:               { label:'Two options have identical content',           why:'Each option must be distinct so students can choose meaningfully.' },
  PUBLISH_BLOCKED_IMAGE_MISSING_ALT_TEXT:          { label:'Image is missing alt text',                    why:'WCAG 2.2 AA — non-decorative images must have alt text for screen readers.' },
  PUBLISH_BLOCKED_VIDEO_MISSING_CAPTIONS:          { label:'Video is missing captions',                    why:'WCAG 2.2 AA — videos with audio must have captions.' },
  PUBLISH_BLOCKED_MATH_PARSE_FAILED:               { label:'Math equation could not be parsed',            why:'Every math block must contain valid LaTeX.' },
  PUBLISH_BLOCKED_METADATA_INCOMPLETE:             { label:'Metadata incomplete',                          why:'Grade, Subject, Topic and Difficulty are required.' },
  PUBLISH_BLOCKED_TRANSLATION_PARITY:              { label:'Translation pair structure differs',           why:'Bilingual pairs must have the same number of options and blocks.' },
  PUBLISH_BLOCKED_SCOPE_ABOVE_CEILING:             { label:'Selected scope exceeds your permissions',      why:'Your role / packaging does not permit this scope.' },
  PUBLISH_BLOCKED_EXPLANATION_MISSING_FOR_SCOPE:   { label:'Explanation required for shared scope',        why:'Shared-bank items must carry an explanation for students post-test.' },
  PUBLISH_BLOCKED_TTS_TEXT_TOO_LONG:               { label:'TTS source text too long',                     why:'TTS source text must be ≤ 5000 chars per block.' },
  PUBLISH_BLOCKED_IPR_ATTESTATION_MISSING:         { label:'IPR attestation missing on media',             why:'You must confirm ownership / rights to upload media.' },
  PUBLISH_BLOCKED_QTI_GENERATION_FAILED:           { label:'QTI 3.0 export failed',                        why:'Internal error generating QTI XML.' },

  // soft warnings
  WARN_STEM_TOO_LONG:                              { label:'Stem is long — consider splitting',            why:'Stems beyond 8 blocks may overwhelm students.' },
  WARN_OPTION_LENGTH_DIVERGENT:                    { label:'Distractors look unbalanced',                  why:'When one option is much longer, students guess it.' },
  WARN_ALL_TEXT_ITEM:                              { label:'Consider adding an image / math',              why:'Pure-text items can be harder for visual learners.' },
};

/* Helper — does a text block contain non-whitespace content? */
function _textBlockHasContent(block) {
  if (block.type !== 'text') return true;
  const stripped = (block.html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
  return stripped.length > 0;
}

/* Helper — sanitised option content fingerprint for duplicate detection */
function _optionFingerprint(option) {
  return option.blocks.map(b => {
    if (b.type === 'text')  return 't:' + (b.html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (b.type === 'math')  return 'm:' + (b.latex || '').trim();
    if (b.type === 'image') return 'i:' + (b.dataUrl ? b.dataUrl.slice(0,80) : '');
    return b.type + ':' + JSON.stringify(b);
  }).join('|');
}

/* ── Core validator. Returns { results, blockingCount, warningCount, passed } */
function validateMCQ(item) {
  const results = [];
  const push = (code, severity = 'blocking', extra = {}) => {
    const meta = MCQ_REASON_CODES[code] || { label: code, why: '' };
    results.push({ code, severity, label: meta.label, why: meta.why, ...extra });
  };

  // 1. Stem present
  const stemHasContent = item.stem.blocks.some(_textBlockHasContent) || item.stem.blocks.some(b => b.type === 'image' && b.dataUrl) || item.stem.blocks.some(b => b.type === 'math' && b.latex);
  if (!item.stem.blocks.length || !stemHasContent) push('PUBLISH_BLOCKED_NO_STEM');

  // 2. Option count
  const N = item.options.length;
  if (item.type === 'mcq-sc' && (N < 2 || N > 6)) push('PUBLISH_BLOCKED_OPTION_COUNT_OUT_OF_RANGE', 'blocking', { detail:`${N} options (need 2–6)` });
  if (item.type === 'mcq-mc' && (N < 2 || N > 8)) push('PUBLISH_BLOCKED_OPTION_COUNT_OUT_OF_RANGE', 'blocking', { detail:`${N} options (need 2–8)` });

  // 3. Correct count
  const correctCount = item.options.filter(o => o.correct).length;
  if (item.type === 'mcq-sc' && correctCount !== 1) push('PUBLISH_BLOCKED_SC_INVALID_CORRECT_COUNT', 'blocking', { detail:`${correctCount} marked` });
  if (item.type === 'mcq-mc') {
    if (correctCount < 2 || correctCount >= N) push('PUBLISH_BLOCKED_MC_INVALID_CORRECT_COUNT', 'blocking', { detail:`${correctCount}/${N} marked` });
  }

  // Each option must have at least one content block
  item.options.forEach((opt, i) => {
    const hasContent = opt.blocks.some(_textBlockHasContent) || opt.blocks.some(b => b.type === 'image' && b.dataUrl) || opt.blocks.some(b => b.type === 'math' && b.latex);
    if (!hasContent) push('PUBLISH_BLOCKED_NO_STEM', 'blocking', { detail:`Option ${opt.id} is empty`, locator:`opt-${i}` });
  });

  // 4. Option uniqueness (composite-distractor exception via opt.isCompositeDistractor)
  const seen = new Map();
  item.options.forEach((opt, i) => {
    if (opt.isCompositeDistractor) return;
    const fp = _optionFingerprint(opt);
    if (!fp || fp === 't:' || fp === 'm:') return; // skip empty
    if (seen.has(fp)) push('PUBLISH_BLOCKED_OPTIONS_DUPLICATE', 'blocking', { detail:`Option ${opt.id} matches Option ${item.options[seen.get(fp)].id}` });
    else seen.set(fp, i);
  });

  // 5. Alt text on non-decorative images (stem + options + explanation)
  const checkImages = (blocks, where) => {
    blocks.forEach((b, idx) => {
      if (b.type === 'image' && b.dataUrl) {
        if (!b.decorative && (!b.alt || !b.alt.trim())) push('PUBLISH_BLOCKED_IMAGE_MISSING_ALT_TEXT', 'blocking', { detail:`Image in ${where}` });
        if (!b.iprAttested) push('PUBLISH_BLOCKED_IPR_ATTESTATION_MISSING', 'blocking', { detail:`Image in ${where}` });
      }
    });
  };
  checkImages(item.stem.blocks, 'stem');
  item.options.forEach(o => checkImages(o.blocks, `option ${o.id}`));
  checkImages(item.explanation.blocks, 'explanation');

  // 7. Math parses
  //    Prototype validation (real product uses MathLive AST + MathML round-trip):
  //      a) latex must be non-empty
  //      b) braces must balance
  //      c) if MathLive produced a MathML serialisation, the math is parseable; if MathML
  //         is empty after non-empty latex, MathLive rejected the input → flag parse fail
  const checkMath = (blocks, where) => {
    blocks.forEach(b => {
      if (b.type === 'math') {
        const latex = (b.latex || '').trim();
        if (!latex) { push('PUBLISH_BLOCKED_MATH_PARSE_FAILED', 'blocking', { detail:`Empty math in ${where}` }); return; }
        const open = (latex.match(/\{/g)||[]).length, close = (latex.match(/\}/g)||[]).length;
        if (open !== close) { push('PUBLISH_BLOCKED_MATH_PARSE_FAILED', 'blocking', { detail:`Unbalanced braces in ${where}` }); return; }
        // If MathLive is in use and produced no MathML for non-empty latex → parse failure
        if (typeof customElements !== 'undefined' && customElements.get && customElements.get('math-field')) {
          if (b.mathml !== undefined && b.mathml === '') {
            push('PUBLISH_BLOCKED_MATH_PARSE_FAILED', 'blocking', { detail:`MathLive rejected ${where}` });
          }
        }
      }
    });
  };
  checkMath(item.stem.blocks, 'stem');
  item.options.forEach(o => checkMath(o.blocks, `option ${o.id}`));
  checkMath(item.explanation.blocks, 'explanation');

  // 8. Required metadata
  const m = item.metadata || {};
  const missing = ['grade','subject','topic','difficulty'].filter(k => !m[k]);
  if (missing.length) push('PUBLISH_BLOCKED_METADATA_INCOMPLETE', 'blocking', { detail: missing.join(', ') });

  // 11. Explanation required for school+ scope
  if (item.scope && item.scope !== 'private') {
    const hasExp = item.explanation.blocks.some(_textBlockHasContent) || item.explanation.blocks.some(b => b.type === 'image' && b.dataUrl) || item.explanation.blocks.some(b => b.type === 'math' && b.latex);
    if (!hasExp) push('PUBLISH_BLOCKED_EXPLANATION_MISSING_FOR_SCOPE', 'blocking');
  }

  // Translation parity (spec-mcq §2.8 rule 9) is now enforced inside the Translate
  // screen against the Translation entity in S.translations[] — not on the source
  // MCQ here. See translate.js. This MCQ author validates only the English source.

  // Soft warnings
  if (item.stem.blocks.length > 8) push('WARN_STEM_TOO_LONG', 'warning');
  const textLens = item.options.map(o => o.blocks.filter(b=>b.type==='text').map(b => (b.html||'').replace(/<[^>]+>/g,'').length).reduce((a,b)=>a+b,0)).filter(n => n > 0);
  if (textLens.length >= 2) {
    const max = Math.max(...textLens), min = Math.min(...textLens);
    if (min > 0 && max / min > 3) push('WARN_OPTION_LENGTH_DIVERGENT', 'warning');
  }
  const hasImage = item.stem.blocks.some(b => b.type === 'image' && b.dataUrl) || item.options.some(o => o.blocks.some(b => b.type === 'image' && b.dataUrl));
  const hasMath = item.stem.blocks.some(b => b.type === 'math' && b.latex) || item.options.some(o => o.blocks.some(b => b.type === 'math' && b.latex));
  if (!hasImage && !hasMath) push('WARN_ALL_TEXT_ITEM', 'warning');

  const blockingCount = results.filter(r => r.severity === 'blocking').length;
  const warningCount  = results.filter(r => r.severity === 'warning').length;
  return { results, blockingCount, warningCount, passed: blockingCount === 0 };
}

/* ── Sidebar rendering ── */
function renderValidationSidebar(item) {
  const v = validateMCQ(item);
  const groupedBlocking = v.results.filter(r => r.severity === 'blocking');
  const groupedWarnings = v.results.filter(r => r.severity === 'warning');

  const headerColor = v.passed ? 'var(--green)' : 'var(--amber)';
  const headerBg    = v.passed ? 'var(--green-l)' : 'var(--amber-l)';
  const headerText  = v.passed ? `✓ Ready to publish` : `${v.blockingCount} blocking · ${v.warningCount} warning${v.warningCount!==1?'s':''}`;

  const blockingRows = groupedBlocking.map(r => `<div style="display:flex;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border);align-items:flex-start">
    <span style="color:var(--red);font-size:14px;flex-shrink:0;line-height:1.4">✗</span>
    <div style="flex:1;min-width:0">
      <div style="font-size:12.5px;font-weight:700;color:var(--text);line-height:1.4">${mcqEsc(r.label)}${r.detail?` <span style="color:var(--muted);font-weight:400">— ${mcqEsc(r.detail)}</span>`:''}</div>
      <div style="font-size:11px;color:var(--muted);margin-top:2px;line-height:1.4">${mcqEsc(r.why)}</div>
      <div style="font-family:var(--mono);font-size:10px;color:var(--muted);margin-top:3px;opacity:.7">${r.code}</div>
    </div>
  </div>`).join('');

  const warningRows = groupedWarnings.map(r => `<div style="display:flex;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border);align-items:flex-start">
    <span style="color:var(--amber);font-size:14px;flex-shrink:0;line-height:1.4">!</span>
    <div style="flex:1;min-width:0">
      <div style="font-size:12.5px;font-weight:600;color:var(--text-2);line-height:1.4">${mcqEsc(r.label)}</div>
      <div style="font-size:11px;color:var(--muted);margin-top:2px;line-height:1.4">${mcqEsc(r.why)}</div>
      <div style="font-family:var(--mono);font-size:10px;color:var(--muted);margin-top:3px;opacity:.7">${r.code}</div>
    </div>
  </div>`).join('');

  const passedRows = v.passed ? `<div style="padding:18px;text-align:center;color:#065F46;background:var(--green-l);font-size:13px">
    <div style="font-size:24px;margin-bottom:6px">✓</div>
    <div style="font-weight:700">All checks passed</div>
    <div style="font-size:11px;color:var(--text-2);margin-top:4px">Ready to publish in your selected scope.</div>
  </div>` : '';

  return `<div style="display:flex;flex-direction:column;height:100%">
    <div style="padding:10px 14px;background:${headerBg};border-bottom:1.5px solid ${headerColor};display:flex;align-items:center;justify-content:space-between">
      <span style="font-family:var(--head);font-size:13px;font-weight:700;color:var(--text)">Pre-publish checklist</span>
      <span style="font-size:11px;font-weight:700;color:var(--text-2)">${headerText}</span>
    </div>
    <div style="flex:1;overflow-y:auto;background:var(--surface)">
      ${blockingRows}
      ${groupedBlocking.length && groupedWarnings.length ? '<div style="padding:8px 12px;background:var(--bg);font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em">Warnings (non-blocking)</div>' : ''}
      ${warningRows}
      ${passedRows}
    </div>
  </div>`;
}
