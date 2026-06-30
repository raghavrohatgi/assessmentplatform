/* ══ ITEM PSYCHOMETRICS ══
 * Surfaces discrimination, difficulty, distractor efficiency, AI verdicts (retire/revise/promote)
 * across the Question Bank and Results & Analysis Question Analysis tab.
 *
 * Public entry points:
 *   psyVerdictMeta(verdict)            → {label, icon, colour, bg, border}
 *   psyDiscrimBand(d)                  → {label, colour, bg}
 *   psyRenderVerdictPill(verdict)      → HTML
 *   psyRenderDiscrimDot(d)             → HTML (small dot with tooltip)
 *   psyRenderDiffDelta(authored, p)    → HTML (authored vs observed badge)
 *   psyRenderAutoPromotePanel(scope?)  → HTML panel for Bank "Mine" tab
 *   psyRenderBlueprintHealth(qs)       → HTML for Results > Questions tab
 *   psyOpenItemDetail(qId)             → opens dynamic modal
 *   psyOpenItemDetailFromResults(idx)  → builds q-on-the-fly from results data
 *   psyPromote(qId, btn?)              → action
 *   psyRetire(qId, btn?)               → action
 *   psyRevise(qId, btn?)               → action
 *   psyGenerateTwins(qId, btn?)        → AI-mocked reworks modal
 *   psyPromoteAllCandidates()          → bulk action
 */

/* ── Verdict + band helpers ───────────────────────────────────────── */

const PSY_VERDICT_META = {
  promote: {label:'Promote',   icon:'⬆️', colour:'#065F46', bg:'var(--green-l)', border:'#6EE7B7'},
  keep:    {label:'Keep',      icon:'✓',  colour:'var(--text-2)', bg:'var(--bg)', border:'var(--border)'},
  revise:  {label:'Revise',    icon:'✎',  colour:'#92400E', bg:'var(--amber-l)', border:'#FCD34D'},
  retire:  {label:'Retire',    icon:'🗑️', colour:'var(--red)', bg:'var(--red-l)', border:'#FCA5A5'},
};

function psyVerdictMeta(verdict){ return PSY_VERDICT_META[verdict] || PSY_VERDICT_META.keep; }

function psyDiscrimBand(d){
  if (d >= 0.40) return {label:'Strong',    colour:'var(--green)', bg:'var(--green-l)'};
  if (d >= 0.30) return {label:'Good',      colour:'var(--blue)',  bg:'var(--blue-l)'};
  if (d >= 0.20) return {label:'Marginal',  colour:'#92400E',      bg:'var(--amber-l)'};
  return            {label:'Poor',          colour:'var(--red)',   bg:'var(--red-l)'};
}

function psyDiffBandFromP(p){
  if (p >= 0.85) return 'Easy';
  if (p >= 0.50) return 'Medium';
  return 'Hard';
}

/* ── Compact renderers ────────────────────────────────────────────── */

function psyRenderVerdictPill(verdict){
  const m = psyVerdictMeta(verdict);
  return `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:800;padding:2px 9px;border-radius:var(--r-pill);background:${m.bg};color:${m.colour};border:1px solid ${m.border};text-transform:uppercase;letter-spacing:.05em">${m.icon} ${m.label}</span>`;
}

function psyRenderDiscrimDot(d){
  const b = psyDiscrimBand(d);
  return `<span title="Discrimination ${d.toFixed(2)} — ${b.label}" style="display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;color:var(--text-2);font-family:var(--mono)">
    <span style="width:8px;height:8px;border-radius:50%;background:${b.colour};box-shadow:0 0 0 2px ${b.bg};flex-shrink:0"></span>
    D ${d.toFixed(2)}
  </span>`;
}

function psyRenderDiffDelta(authored, p){
  const observed = psyDiffBandFromP(p);
  const mismatch = authored && observed !== authored;
  const pct = Math.round(p*100);
  if (!mismatch) {
    return `<span title="Authored ${authored} · Observed ${pct}% correct" style="display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:var(--text-2);font-family:var(--mono)">📈 ${pct}%</span>`;
  }
  return `<span title="Authored as ${authored} but ${pct}% answer correctly — observed difficulty is ${observed}" style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:800;padding:2px 8px;border-radius:var(--r-pill);background:var(--amber-l);color:#92400E;border:1px solid #FCD34D">⚠ ${authored} → ${observed} <span style="opacity:.7;font-family:var(--mono);font-weight:700">${pct}%</span></span>`;
}

function psyRenderAdminBadge(n){
  return `<span title="Administered ${n} time${n===1?'':'s'}" style="font-size:10.5px;font-weight:700;color:var(--muted);font-family:var(--mono)">🔁 ${n}×</span>`;
}

/* ── Auto-promote candidates panel (top of Bank > Mine) ──────────── */

function psyAutoPromoteCandidates(){
  return (S.questions || []).filter(q =>
    q.scope === 'private' && q.psychometrics && q.psychometrics.verdict === 'promote'
  );
}

function psyRenderAutoPromotePanel(){
  const cands = psyAutoPromoteCandidates();
  if (!cands.length) return '';
  return `
    <div style="background:linear-gradient(135deg, #ECFDF5, #F0FDF4);border:1.5px solid #6EE7B7;border-radius:var(--r-lg);padding:14px 18px;margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="width:36px;height:36px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;border:1.5px solid #6EE7B7">📊</div>
        <div style="flex:1;min-width:200px">
          <div style="font-family:var(--head);font-size:13px;font-weight:800;color:#065F46">✨ ${cands.length} item${cands.length===1?'':'s'} ready to promote to school bank</div>
          <div style="font-size:11.5px;color:#047857;margin-top:2px">${cands.length===1?'This item is':'These items are'} outperforming the school benchmark with strong discrimination — share with your colleagues?</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="btn btn-ghost btn-sm" onclick="psyShowAutoPromoteList()">See candidates</button>
          <button class="btn btn-green btn-sm" onclick="psyPromoteAllCandidates()">⬆️ Promote all ${cands.length}</button>
        </div>
      </div>
    </div>`;
}

function psyShowAutoPromoteList(){
  const cands = psyAutoPromoteCandidates();
  if (!cands.length) { toast('No items currently meet promote criteria','info'); return; }
  const html = cands.map((q,i) => {
    const ps = q.psychometrics;
    const delta = Math.round((ps.pValue - ps.schoolBenchmark + 0.30) * 100);
    return `
      <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-md);padding:12px 14px;display:flex;align-items:center;gap:12px">
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:600;line-height:1.4;margin-bottom:6px">${q.stem}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${psyRenderDiscrimDot(ps.discrimination)}
            ${psyRenderDiffDelta(q.diff, ps.pValue)}
            ${psyRenderAdminBadge(ps.administrations)}
            <span style="font-size:10.5px;font-weight:700;padding:1px 8px;border-radius:var(--r-pill);background:var(--green-l);color:#065F46">+${Math.round((ps.discrimination - ps.schoolBenchmark)*100)}pp vs school</span>
          </div>
        </div>
        <button class="btn btn-green btn-xs" onclick="psyPromote('${q.id}', this); psyRefreshAutoPromoteModal();">⬆️ Promote</button>
      </div>`;
  }).join('');
  psyOpenGenericModal('Auto-promote candidates', `<div style="font-size:12.5px;color:var(--text-2);margin-bottom:14px;line-height:1.6">These items you authored have strong discrimination + above-benchmark performance across multiple administrations. Promoting shares them with the school bank where other Grade 5 Maths teachers can use them.</div>
  <div style="display:flex;flex-direction:column;gap:8px" id="psy-auto-promote-list">${html}</div>
  <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px"><button class="btn btn-green btn-sm" onclick="psyPromoteAllCandidates(); closeModal('psy-modal')">⬆️ Promote all</button></div>`);
}

function psyRefreshAutoPromoteModal(){
  const cands = psyAutoPromoteCandidates();
  const listEl = document.getElementById('psy-auto-promote-list');
  if (!listEl) return;
  if (!cands.length) {
    listEl.innerHTML = `<div style="text-align:center;padding:30px 20px"><div style="font-size:36px;margin-bottom:8px">✅</div><div style="font-family:var(--head);font-size:14px;font-weight:700">All caught up</div><div style="font-size:12px;color:var(--text-2);margin-top:4px">No items currently meet promote criteria.</div></div>`;
    return;
  }
  listEl.innerHTML = cands.map(q => {
    const ps = q.psychometrics;
    return `
      <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-md);padding:12px 14px;display:flex;align-items:center;gap:12px">
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:600;line-height:1.4;margin-bottom:6px">${q.stem}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${psyRenderDiscrimDot(ps.discrimination)}
            ${psyRenderDiffDelta(q.diff, ps.pValue)}
            ${psyRenderAdminBadge(ps.administrations)}
            <span style="font-size:10.5px;font-weight:700;padding:1px 8px;border-radius:var(--r-pill);background:var(--green-l);color:#065F46">+${Math.round((ps.discrimination - ps.schoolBenchmark)*100)}pp vs school</span>
          </div>
        </div>
        <button class="btn btn-green btn-xs" onclick="psyPromote('${q.id}', this); psyRefreshAutoPromoteModal();">⬆️ Promote</button>
      </div>`;
  }).join('');
}

function psyPromoteAllCandidates(){
  const cands = psyAutoPromoteCandidates();
  if (!cands.length) { toast('No items to promote','info'); return; }
  cands.forEach(q => { q.scope = 'school'; });
  saveState(S);
  toast(`Promoted ${cands.length} item${cands.length===1?'':'s'} to school bank — admin will review`, 'success');
  if (typeof renderBank === 'function') renderBank();
}

/* ── Blueprint health (Results > Questions tab) ──────────────────── */

function psyRenderBlueprintHealth(questions){
  if (!questions || !questions.length) return '';
  const withPsy = questions.filter(q => q.discrimination !== undefined);
  if (!withPsy.length) return '';

  const weak = withPsy.filter(q => q.discrimination < 0.20);
  const marginal = withPsy.filter(q => q.discrimination >= 0.20 && q.discrimination < 0.30);
  const good = withPsy.filter(q => q.discrimination >= 0.30);

  // Bloom concentration of weak items
  const weakBloomCounts = {};
  weak.forEach(q => { if (q.bloom) weakBloomCounts[q.bloom] = (weakBloomCounts[q.bloom]||0) + 1; });
  const dominantBloom = Object.entries(weakBloomCounts).sort((a,b)=>b[1]-a[1])[0];

  // Difficulty mismatches
  const mismatches = withPsy.filter(q => q.authoredDiff && psyDiffBandFromP(q.pct/100) !== q.authoredDiff);

  const overallHealth = good.length / withPsy.length;
  const healthBg = overallHealth >= 0.6 ? 'var(--green-l)' : overallHealth >= 0.4 ? 'var(--amber-l)' : 'var(--red-l)';
  const healthColor = overallHealth >= 0.6 ? '#065F46' : overallHealth >= 0.4 ? '#92400E' : 'var(--red)';
  const healthLabel = overallHealth >= 0.6 ? 'Healthy' : overallHealth >= 0.4 ? 'Mixed' : 'Weak';

  return `
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 18px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:10px">
        <div style="display:flex;align-items:center;gap:10px">
          <span style="font-size:18px">📐</span>
          <div>
            <div style="font-family:var(--head);font-size:13px;font-weight:800">Blueprint health · psychometrics rollup</div>
            <div style="font-size:11px;color:var(--text-2)">Across ${withPsy.length} items on this test</div>
          </div>
        </div>
        <span style="font-size:11px;font-weight:800;padding:3px 12px;border-radius:var(--r-pill);background:${healthBg};color:${healthColor};border:1.5px solid ${healthColor}">${healthLabel}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px">
        <div style="background:var(--green-l);border-radius:var(--r-md);padding:10px 12px;text-align:center">
          <div style="font-family:var(--head);font-size:22px;font-weight:800;color:var(--green)">${good.length}</div>
          <div style="font-size:10px;font-weight:700;color:#065F46;text-transform:uppercase;letter-spacing:.05em">Strong discriminators</div>
        </div>
        <div style="background:var(--amber-l);border-radius:var(--r-md);padding:10px 12px;text-align:center">
          <div style="font-family:var(--head);font-size:22px;font-weight:800;color:#92400E">${marginal.length}</div>
          <div style="font-size:10px;font-weight:700;color:#92400E;text-transform:uppercase;letter-spacing:.05em">Marginal</div>
        </div>
        <div style="background:var(--red-l);border-radius:var(--r-md);padding:10px 12px;text-align:center">
          <div style="font-family:var(--head);font-size:22px;font-weight:800;color:var(--red)">${weak.length}</div>
          <div style="font-size:10px;font-weight:700;color:var(--red);text-transform:uppercase;letter-spacing:.05em">Weak (revise)</div>
        </div>
      </div>
      ${dominantBloom && dominantBloom[1] >= 2 ? `
      <div style="background:var(--red-l);border:1px solid #FCA5A5;border-radius:var(--r-md);padding:10px 14px;font-size:12.5px;color:#7F1D1D;margin-bottom:8px">
        ⚠️ <strong>${dominantBloom[1]} of ${weak.length} weak items are at Bloom level "${dominantBloom[0]}"</strong> — your test may be over-relying on one cognitive level. Consider re-balancing.
      </div>` : ''}
      ${mismatches.length ? `
      <div style="background:var(--amber-l);border:1px solid #FCD34D;border-radius:var(--r-md);padding:10px 14px;font-size:12.5px;color:#7C2D12">
        📊 <strong>${mismatches.length} item${mismatches.length===1?'':'s'} drifted from authored difficulty</strong> — observed performance suggests re-tagging. ${mismatches.slice(0,3).map((q,i) => `<span style="font-family:var(--mono);font-size:11px;color:#92400E">Q${questions.indexOf(q)+1}</span>`).join(' · ')}${mismatches.length>3?` +${mismatches.length-3} more`:''}
      </div>` : ''}
    </div>`;
}

/* ── Item detail modal (full breakdown) ──────────────────────────── */

function psyEnsureModal(){
  let m = document.getElementById('psy-modal');
  if (m) return m;
  m = document.createElement('div');
  m.className = 'modal-overlay';
  m.id = 'psy-modal';
  m.innerHTML = `<div class="modal" style="width:780px;max-width:96vw;max-height:90vh">
    <div class="modal-hdr">
      <div>
        <div class="modal-title" id="psy-modal-title">Item Psychometrics</div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px" id="psy-modal-sub"></div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="closeModal('psy-modal')">✕ Close</button>
    </div>
    <div class="modal-body" id="psy-modal-body" style="max-height:74vh"></div>
  </div>`;
  // close on backdrop click
  m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); });
  document.body.appendChild(m);
  return m;
}

function psyOpenGenericModal(title, bodyHtml, subTitle){
  const m = psyEnsureModal();
  document.getElementById('psy-modal-title').textContent = title;
  document.getElementById('psy-modal-sub').textContent = subTitle || '';
  document.getElementById('psy-modal-body').innerHTML = bodyHtml;
  m.classList.add('open');
}

function psyOpenItemDetail(qId){
  const q = S.questions.find(x => x.id === qId);
  if (!q || !q.psychometrics) { toast('No psychometric data for this item yet','info'); return; }
  psyOpenGenericModal(`${q.type} · ${q.topic||q.subject||''}`, psyBuildDetailHtml(q), q.stem);
}

function psyBuildDetailHtml(q){
  const ps = q.psychometrics;
  const v = psyVerdictMeta(ps.verdict);
  const dBand = psyDiscrimBand(ps.discrimination);
  const observedDiff = psyDiffBandFromP(ps.pValue);
  const driftWarn = q.diff && observedDiff !== q.diff;
  const pPct = Math.round(ps.pValue*100);

  // verdict actions
  const actions = ps.verdict === 'retire'
    ? `<button class="btn btn-coral btn-sm" onclick="psyGenerateTwins('${q.id}', this)">✨ Generate twin items</button>
       <button class="btn btn-danger btn-sm" onclick="psyRetire('${q.id}', this)">🗑️ Retire item</button>`
    : ps.verdict === 'revise'
    ? `<button class="btn btn-coral btn-sm" onclick="psyGenerateTwins('${q.id}', this)">✨ AI-suggest revisions</button>
       <button class="btn btn-ghost btn-sm" onclick="psyRevise('${q.id}', this)">✎ Open in editor</button>`
    : ps.verdict === 'promote'
    ? `<button class="btn btn-green btn-sm" onclick="psyPromote('${q.id}', this)">⬆️ Promote to school bank</button>
       <button class="btn btn-ghost btn-sm" onclick="psyRevise('${q.id}', this)">✎ Edit first</button>`
    : `<button class="btn btn-ghost btn-sm" onclick="psyRevise('${q.id}', this)">✎ Open in editor</button>`;

  return `
    <!-- AI verdict banner -->
    <div style="background:${v.bg};border:1.5px solid ${v.border};border-radius:var(--r-lg);padding:14px 16px;margin-bottom:18px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
        <span style="font-size:11px;font-weight:800;padding:3px 10px;border-radius:var(--r-pill);background:#fff;color:${v.colour};text-transform:uppercase;letter-spacing:.06em;border:1px solid ${v.border}">${v.icon} AI Verdict · ${v.label}</span>
        <span style="font-size:11px;color:var(--text-2);font-family:var(--mono)">Based on ${ps.administrations} administration${ps.administrations===1?'':'s'} · ${ps.observations} student attempts</span>
      </div>
      <div style="font-size:13.5px;line-height:1.55;color:${v.colour}">${ps.verdictReason}</div>
    </div>

    <!-- 4 key stats -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px">
      <div style="background:${pPct>=70?'var(--green-l)':pPct>=50?'var(--amber-l)':'var(--red-l)'};border-radius:var(--r-md);padding:12px;text-align:center">
        <div style="font-family:var(--head);font-size:24px;font-weight:800;color:${pPct>=70?'var(--green)':pPct>=50?'var(--amber)':'var(--red)'}">${pPct}%</div>
        <div style="font-size:10px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em">Difficulty (p)</div>
        <div style="font-size:10px;color:var(--muted);margin-top:2px;font-family:var(--mono)">${observedDiff}</div>
      </div>
      <div style="background:${dBand.bg};border-radius:var(--r-md);padding:12px;text-align:center">
        <div style="font-family:var(--head);font-size:24px;font-weight:800;color:${dBand.colour}">${ps.discrimination.toFixed(2)}</div>
        <div style="font-size:10px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em">Discrimination</div>
        <div style="font-size:10px;color:var(--muted);margin-top:2px;font-family:var(--mono)">${dBand.label}</div>
      </div>
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-md);padding:12px;text-align:center">
        <div style="font-family:var(--head);font-size:24px;font-weight:800;color:var(--text)">${ps.administrations}</div>
        <div style="font-size:10px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em">Administrations</div>
      </div>
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-md);padding:12px;text-align:center">
        <div style="font-family:var(--head);font-size:24px;font-weight:800;color:var(--text)">${ps.observations}</div>
        <div style="font-size:10px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em">Observations</div>
      </div>
    </div>

    ${driftWarn ? `
    <div style="background:var(--amber-l);border:1.5px solid #FCD34D;border-radius:var(--r-md);padding:10px 14px;margin-bottom:18px;display:flex;align-items:center;gap:10px">
      <span style="font-size:18px">📊</span>
      <div style="flex:1;font-size:12.5px;color:#7C2D12"><strong>Difficulty drift</strong> — authored as <span style="font-family:var(--mono);font-weight:700">${q.diff}</span> but observed performance matches <span style="font-family:var(--mono);font-weight:700">${observedDiff}</span>. ${ps.verdict==='revise'?'Re-classify or rewrite the stem.':'Consider re-tagging.'}</div>
    </div>` : ''}

    ${ps.outperformsSchool && ps.verdict === 'promote' ? `
    <div style="background:var(--green-l);border:1.5px solid #6EE7B7;border-radius:var(--r-md);padding:10px 14px;margin-bottom:18px;display:flex;align-items:center;gap:10px">
      <span style="font-size:18px">🏆</span>
      <div style="flex:1;font-size:12.5px;color:#065F46"><strong>+${Math.round((ps.discrimination - ps.schoolBenchmark)*100)}pp above school benchmark</strong> on items in this chapter — strong candidate for the school bank.</div>
    </div>` : ''}

    <!-- Distractor efficiency -->
    ${ps.distractors && ps.distractors.length ? `
    <div style="font-family:var(--head);font-size:13px;font-weight:800;margin-bottom:10px">📊 Distractor analysis</div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px">
      ${ps.distractors.map(d => {
        const col = d.isCorrect ? 'var(--green)' : d.efficiency === 'dead' ? 'var(--muted)' : 'var(--red)';
        const labelCol = d.isCorrect ? 'var(--green)' : d.efficiency === 'dead' ? 'var(--muted)' : 'var(--text)';
        return `<div style="display:flex;align-items:center;gap:10px">
          <div style="width:130px;font-size:12px;font-weight:${d.isCorrect?'700':'600'};color:${labelCol};flex-shrink:0;font-family:var(--mono)">${d.isCorrect?'✓ ':''}${d.label}</div>
          <div style="flex:1;height:22px;background:var(--border);border-radius:4px;overflow:hidden">
            <div style="height:100%;width:${d.pct}%;background:${col};border-radius:4px;display:flex;align-items:center;padding-left:${d.pct>8?'8px':'0'};font-size:11px;font-weight:700;color:#fff">${d.pct>8?d.pct+'%':''}</div>
          </div>
          <div style="width:160px;font-size:11px;color:${d.efficiency==='dead'?'var(--muted)':'var(--text-2)'};flex-shrink:0;text-align:right">${d.pct<=8?d.pct+'% · ':''}${d.efficiency==='dead'?'<span style="color:var(--red);font-weight:700">DEAD WEIGHT</span>':d.note||(d.isCorrect?'correct answer':'')}</div>
        </div>`;
      }).join('')}
    </div>
    ${ps.distractors.some(d => d.efficiency === 'dead') ? `
    <div style="background:var(--bg);border:1.5px dashed var(--border);border-radius:var(--r-md);padding:10px 14px;margin-bottom:18px;font-size:12px;color:var(--text-2)">
      💡 <strong>Distractor efficiency:</strong> options chosen by &lt;5% of students are doing no work — replace with stronger wrong answers that capture common misconceptions to lift discrimination.
    </div>` : ''}` : ''}

    <!-- Cross-administration history -->
    <div style="font-family:var(--head);font-size:13px;font-weight:800;margin-bottom:10px">🔁 Performance across administrations</div>
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-md);overflow:hidden;margin-bottom:18px">
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr>
          <th style="padding:8px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">Test</th>
          <th style="padding:8px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">Date</th>
          <th style="padding:8px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:center">Difficulty</th>
          <th style="padding:8px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:center">Discrimination</th>
          <th style="padding:8px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:center">n</th>
        </tr></thead>
        <tbody>
          ${(ps.history||[]).map(h => {
            const dB = psyDiscrimBand(h.discrim);
            return `<tr>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);font-weight:600">${h.testName}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);color:var(--muted);font-family:var(--mono);font-size:11px">${h.date}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);text-align:center;font-family:var(--mono);font-weight:700;color:${h.pct>=70?'var(--green)':h.pct>=50?'var(--amber)':'var(--red)'}">${h.pct}%</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);text-align:center;font-family:var(--mono);font-weight:700;color:${dB.colour}">${h.discrim.toFixed(2)}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);text-align:center;color:var(--text-2);font-family:var(--mono);font-size:11px">${h.n}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>

    <!-- Actions -->
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;padding-top:14px;border-top:1.5px solid var(--border)">
      ${actions}
    </div>
  `;
}

/* ── Inline-from-results entry: builds detail from results data when no S.question exists ─── */

function psyOpenItemDetailFromResults(idx){
  const data = window._currentResultsData;
  if (!data) { toast('Results data not loaded','error'); return; }
  const rq = data.questions[idx];
  if (!rq || rq.discrimination === undefined) { toast('No psychometric data for this item','info'); return; }

  // Prefer the linked bank question (with its full administration history) when available
  const linked = rq.qId && S.questions.find(x => x.id === rq.qId);
  if (linked && linked.psychometrics) { psyOpenItemDetail(linked.id); return; }

  // Otherwise build a one-administration synthetic view from the results row
  const total = data.students.filter(s => !s.notSubmitted).length;
  const synthetic = {
    id:'_inline',
    stem: rq.q.replace(/^Q\d+ · /,''),
    type: 'MCQ',
    topic: '',
    diff: rq.authoredDiff,
    scope:'private',
    psychometrics:{
      administrations:1, observations:total,
      pValue: rq.pct/100, discrimination: rq.discrimination,
      schoolBenchmark: 0, outperformsSchool: false,
      distractors: rq.distractors || [],
      verdict: rq.discrimination < 0.20 ? 'revise' : rq.discrimination >= 0.40 ? 'keep' : 'keep',
      verdictReason: `Only 1 administration on file — directional signal only. Discrimination ${rq.discrimination.toFixed(2)} (${psyDiscrimBand(rq.discrimination).label.toLowerCase()}); ${rq.pct}% answered correctly.`,
      history: [{testName:data.testName, date:data.date, pct:rq.pct, discrim:rq.discrimination, n:total}],
    }
  };
  // Stash in a temporary slot so psyOpenItemDetail can reuse the same renderer
  psyOpenGenericModal(`Q${idx+1} · Psychometrics (single administration)`, psyBuildDetailHtml(synthetic), synthetic.stem);
}

/* ── Actions ─────────────────────────────────────────────────────── */

function psyPromote(qId, btn){
  const q = S.questions.find(x => x.id === qId);
  if (!q) { toast('Item not found','error'); return; }
  if (q.scope === 'school' || q.scope === 'system') { toast('Already in '+q.scope+' bank','info'); return; }
  q.scope = 'school';
  saveState(S);
  if (btn) { btn.textContent = '✓ Submitted'; btn.disabled = true; }
  toast(`Promoted — admin will review and publish to school bank`, 'success');
  if (typeof renderBank === 'function') renderBank();
}

function psyRetire(qId, btn){
  const q = S.questions.find(x => x.id === qId);
  if (!q) { toast('Item not found','error'); return; }
  q.retired = true;
  saveState(S);
  if (btn) { btn.textContent = '✓ Retired'; btn.disabled = true; }
  toast(`Item retired from your bank — won't appear in new tests`, 'success');
  if (typeof renderBank === 'function') renderBank();
}

function psyRevise(qId, btn){
  const q = S.questions.find(x => x.id === qId);
  if (!q) { toast('Item not found','error'); return; }
  toast(`✎ Opening "${q.stem.slice(0,40)}…" for revision (mock)`, 'info');
}

/* ── AI twin items generator (mock) ──────────────────────────────── */

const PSY_TWIN_TEMPLATES = {
  fractions: [
    {stem:'Which fraction is equivalent to ⅖?', diff:'Medium', why:'Same task structure, different numerator/denominator pair (2/5 = 4/10 = 6/15). Tests the equivalence relation without the specific values students may have memorised.'},
    {stem:'Maya cut a pizza into 8 equal slices and ate 6. Which fraction below represents the same amount of pizza eaten?', diff:'Medium', why:'Wraps the equivalence task in a word problem context — pulls students from rote pattern-matching into modelling.'},
  ],
  geography: [
    {stem:'Identify the capital of each country: France, Germany, Italy. Match.', diff:'Medium', why:'Lifts a pure recall item to a 3-way matching exercise — students who only know one capital cannot guess.'},
    {stem:'Paris is on the banks of which river, and in which country is it located?', diff:'Medium', why:'Two-part question prevents lucky guessing and probes adjacent geographical knowledge.'},
  ],
  numbers: [
    {stem:'The HCF of 24 and 36 is ____. (Choose: 4 / 6 / 12 / 18)', diff:'Medium', why:'Larger numbers (24,36) force students to do the prime factorisation rather than recognising 6 from a familiar pair.'},
    {stem:'Two numbers have HCF 6 and LCM 72. If one number is 18, what is the other?', diff:'Medium', why:'Inverts the task — students must apply HCF×LCM = product of two numbers, which is genuine application not recall.'},
  ],
  area:[
    {stem:'A right triangle has hypotenuse 10cm and one leg 6cm. What is its area?', diff:'Medium', why:'Forces students to derive the missing leg (Pythagoras → 8cm) before applying ½×b×h. Distractor 30 cm² traps students who skip Pythagoras.'},
    {stem:'Sketch a triangle with area 30cm² and base 12cm. What is its height?', diff:'Medium', why:'Inverse application — solve for h given area, base. Captures the same misconception (forgetting the ½) from the other direction.'},
  ],
  photosynthesis:[
    {stem:'A teacher places one plant in sunlight and one in a dark cupboard for a week. Both are watered equally. Describe what you would expect to observe and explain why, referring to photosynthesis.', diff:'Medium', why:'Splits the rubric into observation + explanation — easier to grade reliably than a single 2-3 sentence prompt.'},
    {stem:'List two raw materials and two products of photosynthesis.', diff:'Easy', why:'Tightens the rubric to four discrete items — graders can score against a checklist instead of a holistic judgement.'},
  ],
  default:[
    {stem:'(AI-suggested rewrite — same concept, fresh wording so students cannot recall the answer from memory.)', diff:'Medium', why:'Concept-preserving rewrite reduces item exposure and re-tests the underlying skill cleanly.'},
    {stem:'(AI-suggested word-problem variant — embeds the same skill in a real-world context.)', diff:'Medium', why:'Application-level variant lifts cognitive demand from recall to application; cleanly differentiates strong from weak students.'},
  ],
};

function psyTwinFor(q){
  const topic = (q.topic || '').toLowerCase();
  if (topic.includes('fraction')) return PSY_TWIN_TEMPLATES.fractions;
  if (topic.includes('area') || topic.includes('perimeter')) return PSY_TWIN_TEMPLATES.area;
  if (topic.includes('geography')) return PSY_TWIN_TEMPLATES.geography;
  if (topic.includes('number')) return PSY_TWIN_TEMPLATES.numbers;
  if (topic.includes('plant')) return PSY_TWIN_TEMPLATES.photosynthesis;
  return PSY_TWIN_TEMPLATES.default;
}

function psyGenerateTwins(qId, btn){
  const q = S.questions.find(x => x.id === qId);
  if (!q) { toast('Item not found','error'); return; }

  // loading state
  psyOpenGenericModal('✨ Generating twin items…',
    `<div style="text-align:center;padding:50px 20px">
      <div style="font-size:48px;margin-bottom:14px">✨</div>
      <div id="psy-twin-stage" style="font-family:var(--head);font-size:15px;font-weight:700;color:var(--text);margin-bottom:6px">🔍 Reading the original item…</div>
      <div style="font-size:12px;color:var(--text-2)">Analysing misconceptions and crafting reworked variants</div>
    </div>`, q.stem);
  setTimeout(() => {
    const el = document.getElementById('psy-twin-stage');
    if (el) el.textContent = '🧠 Drafting variants that preserve the underlying skill…';
  }, 900);
  setTimeout(() => {
    const variants = psyTwinFor(q);
    const html = `
      <div style="background:var(--green-l);border:1px solid #6EE7B7;border-radius:var(--r-md);padding:10px 14px;margin-bottom:14px;font-size:12px;color:#065F46">
        ✨ AI drafted ${variants.length} reworked variants that preserve the underlying concept. Review and keep the ones you like.
      </div>
      <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 14px;margin-bottom:18px">
        <div style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:5px">Original</div>
        <div style="font-size:13px;line-height:1.5;color:var(--text-2)">${q.stem}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        ${variants.map((v,i) => `
          <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 16px">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:10px;flex-wrap:wrap">
              <span style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--coral);font-family:var(--head)">✨ Variant ${i+1} · ${v.diff}</span>
              <div style="display:flex;gap:6px"><button class="btn btn-ghost btn-xs" onclick="toast('Variant ${i+1} dismissed','info'); this.closest('div.modal-body').querySelectorAll('div.modal-body > div > div')[${i+1}]?.remove();">✕ Skip</button><button class="btn btn-green btn-xs" onclick="psyAcceptTwin('${q.id}', ${i}, this)">＋ Keep variant</button></div>
            </div>
            <div style="font-size:13.5px;font-weight:600;line-height:1.55;margin-bottom:10px">${v.stem}</div>
            <div style="background:var(--bg);border-left:3px solid var(--coral);padding:8px 12px;border-radius:var(--r-sm);font-size:12px;color:var(--text-2);line-height:1.5"><strong style="color:var(--coral)">Why this works:</strong> ${v.why}</div>
          </div>`).join('')}
      </div>
      <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;padding-top:14px;border-top:1.5px solid var(--border)">
        <button class="btn btn-ghost btn-sm" onclick="closeModal('psy-modal')">Done</button>
      </div>`;
    psyOpenGenericModal('✨ AI-suggested twin items', html, q.stem);
  }, 1700);
}

function psyAcceptTwin(qId, variantIdx, btn){
  const orig = S.questions.find(x => x.id === qId);
  if (!orig) { toast('Item not found','error'); return; }
  const variants = psyTwinFor(orig);
  const v = variants[variantIdx];
  if (!v) return;
  const clone = {
    id:'q_twin_' + Date.now(),
    stem: v.stem,
    type: orig.type,
    diff: v.diff,
    topic: orig.topic,
    grade: orig.grade,
    subject: orig.subject,
    chapterId: orig.chapterId,
    tags: [...(orig.tags||[])],
    scope: 'private',
    version: 1,
    twinOf: orig.id,
  };
  S.questions.push(clone);
  saveState(S);
  if (btn) { btn.textContent = '✓ Added'; btn.disabled = true; btn.style.background = 'var(--green)'; btn.style.color = '#fff'; }
  toast(`Variant added to your private bank as a draft of "${orig.stem.slice(0,30)}…"`, 'success');
  if (typeof renderBank === 'function') renderBank();
}
