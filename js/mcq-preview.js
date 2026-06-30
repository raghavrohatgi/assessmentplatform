/* ══ MCQ PREVIEW PANE — production-renderer reuse ══
   Spec: /specs/spec-mcq.md §2.8 "Live preview".
   Uses the same renderSurfaceReadonly() function as the runtime would. */

function renderMCQPreview(item, viewMode = 'student') {
  // viewMode: 'student' | 'print' | 'screen-reader'
  const isMC = item.type === 'mcq-mc';
  const surf = { stem: item.stem, options: item.options, explanation: item.explanation };
  const correctMap = new Map(item.options.map(o => [o.id, !!o.correct]));
  const correctCount = item.options.filter(o => o.correct).length;

  const typeBadge = `<span style="font-size:10px;font-weight:700;padding:3px 9px;border-radius:var(--r-pill);background:${isMC?'var(--blue-l)':'var(--coral-l)'};color:${isMC?'#1D4ED8':'var(--coral-d)'};letter-spacing:.05em">${isMC?'MULTI-CORRECT':'SINGLE-CORRECT'}</span>`;
  const instruction = isMC
    ? `Select <strong>all</strong> correct options${correctCount?` <span style="color:var(--muted)">(${correctCount} correct)</span>`:''}, then Submit.`
    : `Tap your answer — it will lock immediately.`;

  const optionRows = surf.options.map((opt, idx) => {
    const letter = opt.id;
    const isCorrect = correctMap.get(opt.id) === true;
    const shape = isMC ? '7px' : '50%';
    const indicator = viewMode === 'screen-reader' || viewMode === 'print'
      ? (isCorrect ? `<span style="color:var(--green);font-size:11px;font-weight:700;margin-left:6px">✓ correct</span>` : '')
      : '';
    return `<div style="display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1.5px solid ${isCorrect && viewMode!=='student'?'var(--green)':'var(--border)'};border-radius:var(--r-md);background:${isCorrect && viewMode!=='student'?'var(--green-l)':'var(--surface)'};margin-bottom:8px">
      <div style="width:26px;height:26px;border-radius:${shape};border:2px solid var(--border);background:#fff;display:flex;align-items:center;justify-content:center;font-family:var(--head);font-size:11px;font-weight:800;color:var(--muted);flex-shrink:0">${letter}</div>
      <div style="flex:1;min-width:0;font-size:14px;line-height:1.5">
        ${renderSurfaceReadonly({blocks:opt.blocks})}
        ${indicator}
      </div>
    </div>`;
  }).join('');

  const metaChips = (() => {
    const m = item.metadata || {};
    const chips = [];
    if (m.grade)       chips.push(m.grade);
    if (m.subject)     chips.push(m.subject);
    if (m.topic)       chips.push(m.topic);
    if (m.difficulty)  chips.push(m.difficulty);
    return chips.map(c => `<span style="font-size:10px;font-weight:600;padding:2px 8px;border-radius:var(--r-pill);background:var(--bg);color:var(--text-2)">${mcqEsc(c)}</span>`).join('');
  })();

  const explanationBlock = (viewMode !== 'student' && surf.explanation.blocks.some(b => (b.type==='text' && (b.html||'').replace(/<[^>]+>/g,'').trim()) || (b.type==='image' && b.dataUrl) || (b.type==='math' && b.latex)))
    ? `<div style="margin-top:18px;padding:14px;background:#FEF3E7;border-left:3px solid var(--coral);border-radius:var(--r-md)">
        <div style="font-size:11px;font-weight:700;color:var(--coral-d);text-transform:uppercase;letter-spacing:.07em;margin-bottom:6px">Explanation (shown post-test)</div>
        <div style="font-size:13.5px;line-height:1.55">${renderSurfaceReadonly(surf.explanation)}</div>
      </div>`
    : '';

  const viewTabs = `<div style="display:flex;gap:4px;padding:6px;background:var(--bg);border-bottom:1.5px solid var(--border);border-radius:var(--r-md) var(--r-md) 0 0;align-items:center;flex-wrap:wrap">
    ${[['student','👁 Student'],['print','🖨 Print'],['screen-reader','♿ Screen-reader']].map(([k,l])=>`
      <button type="button" onclick="mcqSetPreviewMode('${k}')" style="padding:4px 10px;font-size:11px;font-weight:700;border:none;border-radius:var(--r-sm);cursor:pointer;background:${viewMode===k?'var(--surface)':'transparent'};color:${viewMode===k?'var(--text)':'var(--muted)'};box-shadow:${viewMode===k?'var(--shadow-sm)':'none'}">${l}</button>
    `).join('')}
  </div>`;

  return `<div style="display:flex;flex-direction:column;height:100%">
    ${viewTabs}
    <div style="flex:1;overflow-y:auto;padding:20px;background:#FCFCF9">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
        ${typeBadge}
        ${metaChips}
      </div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:14px">${instruction}</div>
      <div style="font-size:15px;line-height:1.6;margin-bottom:18px">${renderSurfaceReadonly(surf.stem)}</div>
      <div>${optionRows || '<div style="color:var(--muted);font-style:italic;font-size:13px">(no options yet)</div>'}</div>
      ${explanationBlock}
      ${viewMode === 'screen-reader' ? `<div style="margin-top:18px;padding:12px;background:#F5F5FA;border-radius:var(--r-md);font-family:var(--mono);font-size:11px;color:var(--text-2)">
        <div style="font-weight:700;margin-bottom:6px">Speech preview (illustrative)</div>
        <div>${mcqEsc(_speechString(item))}</div>
      </div>` : ''}
    </div>
  </div>`;
}

function _speechString(item) {
  const sentences = [];
  const textOf = s => s.blocks.map(b => b.type==='text' ? (b.html||'').replace(/<[^>]+>/g,' ') : b.type==='image' ? `[image: ${b.alt||'unlabelled'}]` : b.type==='math' ? `[equation: ${b.latex||'empty'}]` : '').join(' ').replace(/\s+/g,' ').trim();
  sentences.push('Question. ' + textOf(item.stem));
  item.options.forEach(o => sentences.push(`Option ${o.id}. ${textOf({blocks:o.blocks})}`));
  return sentences.join(' ');
}
