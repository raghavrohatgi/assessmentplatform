/* ══ RESULTS & ANALYSIS ══ */
function loadResults(){
  // TM4: hash-router check — if the URL carries ?student=X&test=Y, swap the
  // results selector to that test and queue the modal to auto-open after the
  // table renders.
  const deepLink = (function(){
    const h = window.location.hash || '';
    const q = h.indexOf('?');
    if (q < 0) return null;
    try {
      const params = new URLSearchParams(h.slice(q+1));
      const student = params.get('student'), test = params.get('test');
      return (student && test) ? {student, test} : null;
    } catch (_) { return null; }
  })();
  if (deepLink) {
    const sel = document.getElementById('results-test-select');
    if (sel && sel.value !== deepLink.test) sel.value = deepLink.test;
  }
  const testId = document.getElementById('results-test-select')?.value||'t3';
  const data = S.resultsData[testId]||S.resultsData['t3'];
  const root = document.getElementById('results-root');
  const avg = data.classAvg;
  window._currentResultsData = data; // expose for question popup
  window._currentTestId = testId;

  root.innerHTML = `
    <!-- Summary stats -->
    <div class="stats-row c4">
      <div class="stat-card green"><div class="stat-icon">📊</div><div class="stat-val">${data.classAvg}%</div><div class="stat-lbl">Class Average</div><div class="stat-sub">${data.students.filter(s=>!s.notSubmitted).length} students scored</div></div>
      <div class="stat-card blue"><div class="stat-icon">✅</div><div class="stat-val">${data.passRate}%</div><div class="stat-lbl">Pass Rate</div><div class="stat-sub">Above 60% threshold</div></div>
      <div class="stat-card coral"><div class="stat-icon">🏆</div><div class="stat-val">${data.highest}%</div><div class="stat-lbl">Highest Score</div></div>
      <div class="stat-card red"><div class="stat-icon">⚠️</div><div class="stat-val">${data.students.filter(s=>s.pct!==null&&s.pct<50).length}</div><div class="stat-lbl">At-Risk Students</div><div class="stat-sub">Scored below 50%</div></div>
    </div>

    <!-- Tabs — Action Plan is the default -->
    <div class="results-tabs">
      <div class="res-tab active" onclick="switchResTab('plan',this)">📋 Action Plan</div>
      <div class="res-tab" onclick="switchResTab('overview',this)">📊 Overview</div>
      <div class="res-tab" onclick="switchResTab('students',this)">👩‍🎓 Students</div>
      <div class="res-tab" onclick="switchResTab('questions',this)">📝 Questions</div>
      <div class="res-tab" onclick="switchResTab('topics',this)">📚 Topics</div>
      <div class="res-tab" onclick="switchResTab('coverage',this)">🎯 Coverage</div>
    </div>

    <!-- ACTION PLAN panel (default active) -->
    <div class="res-panel active" id="res-plan">
      ${renderActionPlan(data)}
    </div>

    <!-- Overview Panel -->
    <div class="res-panel" id="res-overview">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <div class="panel">
          <div class="panel-hdr"><div class="panel-title">Score Distribution</div></div>
          <div style="padding:16px 18px;display:flex;flex-direction:column;gap:10px">
            ${[['80–100%','var(--green)',data.students.filter(s=>s.pct>=80).length],['60–79%','var(--blue)',data.students.filter(s=>s.pct>=60&&s.pct<80).length],['40–59%','var(--amber)',data.students.filter(s=>s.pct>=40&&s.pct<60).length],['0–39%','var(--red)',data.students.filter(s=>s.pct!==null&&s.pct<40).length]].map(([label,color,count])=>`
              <div style="display:flex;align-items:center;gap:10px;font-size:12.5px">
                <span style="width:56px;color:var(--text-2);font-weight:600;text-align:right;flex-shrink:0">${label}</span>
                <div style="flex:1;height:24px;background:var(--border);border-radius:4px;overflow:hidden"><div style="height:100%;background:${color};width:${Math.round(count/data.students.length*100)}%;border-radius:4px;display:flex;align-items:center;padding-left:8px;font-size:11px;font-weight:700;color:#fff">${count>0?count:''}</div></div>
                <span style="width:28px;font-size:12px;font-weight:700;color:${color}">${count}</span>
              </div>`).join('')}
          </div>
        </div>
        <div class="panel">
          <div class="panel-hdr"><div class="panel-title">At-Risk Students</div><span style="font-size:11px;color:var(--muted)">Need support</span></div>
          <div>
            ${data.students.filter(s=>s.pct!==null&&s.pct<60).map(s=>`
              <div style="display:flex;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid var(--border);cursor:pointer" onclick="openResponseModal('${s.id}','${testId}')" onmouseover="this.style.background='var(--bg)'" onmouseout="this.style.background=''">
                <div style="width:34px;height:34px;border-radius:50%;background:${s.pct<50?'var(--red-l)':'var(--amber-l)'};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:${s.pct<50?'var(--red)':'#92400E'};flex-shrink:0">${s.name.split(' ').map(n=>n[0]).join('')}</div>
                <div style="flex:1"><div style="font-size:13px;font-weight:700">${s.name}</div><div style="font-size:11px;color:var(--text-2)">${s.correct} correct · ${s.wrong} wrong · ${s.skipped} skipped</div></div>
                <span style="font-family:var(--mono);font-size:16px;font-weight:800;color:${s.pct<50?'var(--red)':'var(--amber)'}">${s.pct}%</span>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>

    <!-- Students Panel -->
    <div class="res-panel" id="res-students">
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px">
        ${[['all','All Students'],['above','Above Average'],['below','Below Average'],['risk','At Risk'],['nosub','Not Submitted']].map(([v,l])=>`<button class="btn btn-ghost btn-xs" onclick="filterStudentTable('${v}')">${l}</button>`).join('')}
      </div>
      <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
        <table class="stu-table">
          <thead><tr><th>#</th><th>Student</th><th>Score</th><th>%</th><th>Correct</th><th>Wrong</th><th>Skipped</th><th>Time</th><th>Action</th></tr></thead>
          <tbody id="stu-table-body">
            ${data.students.map((s,i)=>{
              const aboveAvg=s.pct!==null&&s.pct>=avg, atRisk=s.pct!==null&&s.pct<50, notSub=s.notSubmitted;
              return `<tr class="${aboveAvg?'above-avg':s.pct!==null&&s.pct<avg?'below-avg':notSub?'not-sub':''}" data-pct="${s.pct||0}" data-risk="${atRisk?1:0}" data-nosub="${notSub?1:0}" onclick="openResponseModal('${s.id}','${testId}')" onmouseover="this.querySelectorAll('td').forEach(td=>td.style.background='#FAFAFA')" onmouseout="this.querySelectorAll('td').forEach(td=>td.style.background='')">
                <td style="color:var(--muted);font-family:var(--mono);font-size:12px">${i+1}</td>
                <td><div style="display:flex;align-items:center;gap:8px">
                  <div style="width:30px;height:30px;border-radius:50%;background:${notSub?'#F3F4F6':aboveAvg?'var(--green-l)':atRisk?'var(--red-l)':'var(--blue-l)'};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:${notSub?'var(--muted)':aboveAvg?'#065F46':atRisk?'var(--red)':'#1D4ED8'};flex-shrink:0">${s.name.split(' ').map(n=>n[0]).join('')}</div>
                  <div><div style="font-weight:700;font-size:13px">${s.name}</div>${atRisk?'<span class="at-risk-badge">AT RISK</span>':''}${notSub?'<span class="not-sub-badge">NOT SUBMITTED</span>':''}</div>
                </div></td>
                <td style="font-family:var(--mono);font-weight:700">${s.notSubmitted?'—':`${s.score}/${s.total}`}</td>
                <td>${s.notSubmitted?'<span style="color:var(--muted)">—</span>':`<div class="score-bar-wrap"><div class="score-bar-track"><div class="score-bar-fill" style="width:${s.pct}%;background:${s.pct>=avg?'var(--green)':s.pct<50?'var(--red)':'var(--amber)'}"></div></div><span style="font-family:var(--mono);font-size:12px;font-weight:700;color:${s.pct>=avg?'var(--green)':s.pct<50?'var(--red)':'var(--amber)'}">${s.pct}%</span></div>`}</td>
                <td style="color:var(--green);font-weight:700">${s.correct??'—'}</td>
                <td style="color:var(--red);font-weight:700">${s.wrong??'—'}</td>
                <td style="color:var(--muted)">${s.skipped??'—'}</td>
                <td style="color:var(--text-2)">${s.time||'—'}</td>
                <td><button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();openResponseModal('${s.id}','${testId}')">📋 View</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <div class="callout info"><span>💡</span><span>Click any student row to see their full question-by-question response sheet.</span></div>
    </div>

    <!-- Questions Panel + Misconceptions -->
    <div class="res-panel" id="res-questions">
      ${typeof psyRenderBlueprintHealth === 'function' ? psyRenderBlueprintHealth(data.questions) : ''}
      <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr>${['#','Question','% Correct','Discrim.','Most-Chosen Wrong','Avg Time',''].map(h=>`<th style="padding:9px 14px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${data.questions.map((q,i)=>{
              const dBand = q.discrimination !== undefined && typeof psyDiscrimBand === 'function' ? psyDiscrimBand(q.discrimination) : null;
              return `
              <tr onmouseover="this.querySelectorAll('td').forEach(td=>td.style.background='#FAFAFA')" onmouseout="this.querySelectorAll('td').forEach(td=>td.style.background='')">
                <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--muted);font-family:var(--mono)">${i+1}</td>
                <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-weight:600;max-width:300px;cursor:pointer" onclick="event.stopPropagation();openQuestionDetail(${i})" title="Click to see full breakdown">
                  <span style="color:var(--coral);text-decoration:underline;text-underline-offset:3px;text-decoration-style:dotted">${q.q}</span>
                </td>
                <td style="padding:10px 14px;border-bottom:1px solid var(--border)">
                  <div class="score-bar-wrap">
                    <div class="score-bar-track" style="width:80px"><div class="score-bar-fill" style="width:${q.pct}%;background:${q.pct>=70?'var(--green)':q.pct>=40?'var(--amber)':'var(--red)'}"></div></div>
                    <span style="font-family:var(--mono);font-size:12px;font-weight:700;color:${q.pct>=70?'var(--green)':q.pct>=40?'var(--amber)':'var(--red)'}">${q.pct}%</span>
                  </div>
                </td>
                <td style="padding:10px 14px;border-bottom:1px solid var(--border)">
                  ${dBand ? `<span title="${dBand.label} discrimination" style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;font-family:var(--mono);color:${dBand.colour}"><span style="width:8px;height:8px;border-radius:50%;background:${dBand.colour};box-shadow:0 0 0 2px ${dBand.bg}"></span>${q.discrimination.toFixed(2)}</span>` : `<span style="color:var(--muted);font-size:11px">—</span>`}
                </td>
                <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-size:12px">
                  <span style="color:var(--red)">${q.wrongChoice}</span>
                  ${q.wrongPct?`<span style="font-size:10px;color:var(--muted);margin-left:4px">(${q.wrongPct}% chose this)</span>`:''}
                </td>
                <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2);font-family:var(--mono);font-size:12px">${q.avgTime}</td>
                <td style="padding:10px 14px;border-bottom:1px solid var(--border);text-align:right">
                  ${q.discrimination !== undefined ? `<button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();psyOpenItemDetailFromResults(${i})" title="Cross-administration history + distractor breakdown">📊 History</button>` : ''}
                </td>
              </tr>`;}).join('')}
          </tbody>
        </table>
      </div>
      ${renderMisconceptions(data)}
    </div>

    <!-- Topics Panel + Trend -->
    <div class="res-panel" id="res-topics">
      <div class="panel">
        <div class="panel-hdr"><div class="panel-title">Topic-wise Class Accuracy</div><span style="font-size:11px;color:var(--muted)">Based on questions in this test</span></div>
        <div style="padding:16px 18px;display:flex;flex-direction:column;gap:12px">
          ${data.topics.map(t=>`
            <div style="display:flex;align-items:center;gap:14px">
              <div style="width:140px;font-size:13px;font-weight:600;flex-shrink:0">${t.name}</div>
              <div style="flex:1;height:28px;background:var(--border);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${t.pct}%;background:${t.pct>=70?'var(--green)':t.pct>=50?'var(--amber)':'var(--red)'};border-radius:4px;display:flex;align-items:center;padding-left:10px;font-size:12px;font-weight:700;color:#fff">${t.pct}%</div>
              </div>
              <div style="width:100px;text-align:right;font-size:12px;color:${t.atRisk>0?'var(--red)':'var(--muted)'}">${t.atRisk>0?`⚠ ${t.atRisk} students below 60%`:''}</div>
            </div>`).join('')}
        </div>
      </div>
      ${data.topics.find(t=>t.pct<60)?`<div class="callout warning"><span>⚠️</span><span>Mixed Operations is the weakest topic across the class. Consider a focused revision session or a follow-up quiz on this topic.</span></div>`:''}
      ${renderTrend(data)}
    </div>

    <!-- COVERAGE panel — curriculum LO × test heatmap -->
    <div class="res-panel" id="res-coverage"></div>`;

  // TM4: if the URL had a deep link, auto-open the student response modal
  // once the table is in place. setTimeout because we just wrote innerHTML.
  if (deepLink) {
    setTimeout(() => openResponseModal(deepLink.student, deepLink.test), 80);
  }
}

/* ── Action Plan ── */
function renderActionPlan(data) {
  const reteach   = data.topics.filter(t => t.pct < 60);
  const revise    = data.topics.filter(t => t.pct >= 60 && t.pct < 80);
  const strong    = data.topics.filter(t => t.pct >= 80);
  const hardest   = [...data.questions].sort((a,b) => a.pct - b.pct).slice(0, 5);
  const needs1on1 = data.students.filter(s => s.pct !== null && s.pct < 60);
  const notSub    = data.students.filter(s => s.notSubmitted);

  const reteachMin = reteach.length * 15;
  const reviseMin  = revise.length * 7;
  const weakNames  = reteach.concat(revise).map(t => t.name).join(' + ') || 'weak topics';

  const classBlocks = [
    reteach.length ? ['🔴', `Re-teach: ${reteach.map(t=>t.name).join(', ')}`, reteachMin+'m'] : null,
    revise.length  ? ['🟡', `Revision: ${revise.map(t=>t.name).join(', ')}`,  reviseMin+'m']  : null,
    ['📝', `Follow-up mini-quiz on ${weakNames}`, '10m'],
    (needs1on1.length||notSub.length) ? ['👤', `1:1 check-in: ${needs1on1.concat(notSub).map(s=>s.name.split(' ')[0]).join(', ')}`, 'break'] : null,
  ].filter(Boolean);

  return `
    <div class="callout info" style="margin-bottom:14px;display:flex;align-items:center;gap:10px">
      <span style="font-size:18px">🧭</span>
      <span style="font-size:12.5px">Each block below is labelled with its audience — <strong>For you</strong> means actions for the teacher, <strong>For students</strong> shows what they'll see in their reports, <strong>For parents</strong> are messages you can send home.</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start">

      <!-- Left col: what to teach + suggested structure + individual flags -->
      <div style="display:flex;flex-direction:column;gap:12px">
        <div style="font-family:var(--head);font-size:15px;font-weight:700;display:flex;align-items:center;gap:8px">📋 What to do in your next class
          <span style="font-size:9.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--coral);background:var(--coral-l);padding:2px 8px;border-radius:var(--r-pill)">For you</span>
        </div>

        ${reteach.length ? `
        <div style="background:var(--red-l);border:1.5px solid #FCA5A5;border-radius:var(--r-lg);padding:14px 16px">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--red);margin-bottom:10px;font-family:var(--head)">🔴 Re-teach — class is struggling</div>
          ${reteach.map(t=>`
            <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px">
              <span style="font-family:var(--mono);font-size:14px;font-weight:800;color:var(--red);width:38px;flex-shrink:0">${t.pct}%</span>
              <div><div style="font-size:13px;font-weight:700">${t.name}</div>
              <div style="font-size:11px;color:var(--red);margin-top:1px">Only ${t.pct}% correct · ${t.atRisk} student${t.atRisk===1?'':'s'} below 60%</div></div>
              <span style="margin-left:auto;font-size:11px;font-weight:700;color:var(--red);white-space:nowrap;flex-shrink:0">~15 min</span>
            </div>`).join('')}
        </div>` : ''}

        ${revise.length ? `
        <div style="background:var(--amber-l);border:1.5px solid #FCD34D;border-radius:var(--r-lg);padding:14px 16px">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#92400E;margin-bottom:10px;font-family:var(--head)">🟡 Quick revision needed</div>
          ${revise.map(t=>`
            <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px">
              <span style="font-family:var(--mono);font-size:14px;font-weight:800;color:#92400E;width:38px;flex-shrink:0">${t.pct}%</span>
              <div><div style="font-size:13px;font-weight:700">${t.name}</div>
              <div style="font-size:11px;color:#92400E;margin-top:1px">${t.atRisk} student${t.atRisk===1?'':'s'} below 60%</div></div>
              <span style="margin-left:auto;font-size:11px;font-weight:700;color:#92400E;white-space:nowrap;flex-shrink:0">~7 min</span>
            </div>`).join('')}
        </div>` : ''}

        ${strong.length ? `
        <div style="background:var(--green-l);border:1.5px solid #6EE7B7;border-radius:var(--r-lg);padding:12px 16px">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#065F46;margin-bottom:8px;font-family:var(--head)">✅ Acknowledge class strength</div>
          ${strong.map(t=>`
            <div style="display:flex;align-items:center;gap:10px">
              <span style="font-family:var(--mono);font-size:13px;font-weight:800;color:var(--green);width:38px">${t.pct}%</span>
              <span style="font-size:13px;font-weight:600">${t.name}</span>
            </div>`).join('')}
        </div>` : ''}

        <!-- Suggested class structure -->
        <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 16px">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2);margin-bottom:10px;font-family:var(--head)">Suggested next class (40 min)</div>
          ${classBlocks.map(([ic,text,dur])=>`
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
              <span style="font-size:16px;flex-shrink:0;width:22px">${ic}</span>
              <span style="flex:1;font-size:13px">${text}</span>
              <span style="font-size:11px;font-weight:700;color:var(--muted);font-family:var(--mono);flex-shrink:0">${dur}</span>
            </div>`).join('')}
        </div>

        ${(needs1on1.length||notSub.length) ? `
        <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px 16px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:6px">
            <div style="display:flex;align-items:center;gap:8px"><div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--text-2);font-family:var(--head)">Follow up individually</div><span style="font-size:9.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#1D4ED8;background:var(--blue-l);padding:2px 8px;border-radius:var(--r-pill)">For parents</span></div>
            <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:linear-gradient(135deg,var(--coral),var(--amber));color:#fff">✨ AI parent-message drafts</span>
          </div>
          ${needs1on1.map(s=>{
            const severe = s.pct < 50;
            const lblColor = severe ? 'var(--red)' : '#92400E';
            const bgColor  = severe ? 'var(--red-l)' : 'var(--amber-l)';
            const lbl      = severe ? 'at risk' : 'needs attention';
            return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
              <div style="width:28px;height:28px;border-radius:50%;background:${bgColor};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:${lblColor};flex-shrink:0">${s.name.split(' ').map(n=>n[0]).join('')}</div>
              <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:700">${s.name}</div><div style="font-size:11px;color:${lblColor};font-family:var(--mono)">${s.pct}% · ${lbl}</div></div>
              <button class="btn btn-coral btn-xs" onclick="aiDraftForAtRiskStudent('${s.id}', window._currentTestId || 't3')" title="AI drafts a message you can review and send" style="flex-shrink:0">💬 Draft message</button>
            </div>`;
          }).join('')}
          ${notSub.map(s=>`
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
              <div style="width:28px;height:28px;border-radius:50%;background:#F3F4F6;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:var(--muted);flex-shrink:0">${s.name.split(' ').map(n=>n[0]).join('')}</div>
              <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:700">${s.name}</div><div style="font-size:11px;color:var(--muted)">Did not submit</div></div>
              <span style="font-size:11px;font-weight:700;color:var(--muted);flex-shrink:0">No score yet</span>
            </div>`).join('')}
        </div>` : ''}
      </div>

      <!-- Right col: Top 5 hardest questions -->
      <div style="display:flex;flex-direction:column;gap:12px">
        <div style="font-family:var(--head);font-size:15px;font-weight:700;display:flex;align-items:center;gap:8px">🎯 Top 5 Hardest Questions
          <span style="font-size:9.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#1D4ED8;background:var(--blue-l);padding:2px 8px;border-radius:var(--r-pill)">For you · also visible to students</span>
        </div>
        ${hardest.map((q,i) => {
          const secs = q.avgTimeSecs || 0;
          const isConcept = q.pct < 65 && secs > 130;
          const isGuess   = q.pct < 65 && secs <= 100;
          const signal = q.pct >= 82
            ? {label:'Most students got this',   col:'#065F46',      bg:'var(--green-l)'}
            : q.pct >= 68
            ? {label:'Needs attention',           col:'#1D4ED8',      bg:'var(--blue-l)'}
            : isConcept
            ? {label:'Conceptually hard',         col:'var(--red)',   bg:'var(--red-l)'}
            : {label:'Students likely guessed',   col:'#92400E',     bg:'var(--amber-l)'};
          return `
            <div style="background:var(--surface);border:1.5px solid ${q.pct<55?'#FCA5A5':q.pct<70?'#FCD34D':'var(--border)'};border-radius:var(--r-lg);padding:13px 15px">
              <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px">
                <span style="font-family:var(--mono);font-size:11px;color:var(--muted);width:20px;flex-shrink:0;padding-top:2px">#${i+1}</span>
                <div style="flex:1;font-size:13px;font-weight:600;line-height:1.4">${q.q.replace(/^Q\d+ · /,'')}</div>
                <span style="font-family:var(--mono);font-size:17px;font-weight:800;color:${q.pct<55?'var(--red)':q.pct<70?'var(--amber)':'var(--text-2)'};flex-shrink:0">${q.pct}%</span>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <div style="flex:1;height:5px;background:var(--border);border-radius:3px;overflow:hidden;min-width:60px">
                  <div style="height:100%;width:${q.pct}%;background:${q.pct<55?'var(--red)':q.pct<70?'var(--amber)':'var(--green)'};border-radius:3px"></div>
                </div>
                <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);background:${signal.bg};color:${signal.col};white-space:nowrap">${signal.label}</span>
                <span style="font-size:11px;color:var(--muted);font-family:var(--mono)">${q.avgTime}</span>
              </div>
            </div>`;
        }).join('')}
      </div>

    </div>`;
}

/* ── Common Misconceptions ── */
function renderMisconceptions(data) {
  const flagged = data.questions.filter(q => q.misconception && q.wrongPct >= 8);
  if (!flagged.length) return '';

  return `
    <div style="margin-top:20px">
      <div style="font-family:var(--head);font-size:15px;font-weight:700;margin-bottom:12px">🔍 Common Misconceptions</div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${flagged.map(q => `
          <div style="background:var(--surface);border:1.5px solid #FCD34D;border-radius:var(--r-lg);padding:14px 16px">
            <div style="display:flex;align-items:flex-start;gap:12px">
              <div style="width:36px;height:36px;border-radius:var(--r-md);background:var(--amber-l);display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0">💭</div>
              <div style="flex:1">
                <div style="font-size:11px;font-weight:700;color:var(--text-2);margin-bottom:3px">${q.q}</div>
                <div style="font-size:13px;font-weight:700;color:var(--text);margin-bottom:8px;line-height:1.5">${q.misconception}</div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                  <span style="font-size:11px;font-weight:700;padding:2px 9px;border-radius:var(--r-pill);background:var(--amber-l);color:#92400E;border:1px solid #FCD34D">${q.wrongPct}% chose "${q.wrongChoice}"</span>
                  <span style="font-size:11px;color:var(--muted)">${100-q.pct}% got this question wrong overall</span>
                </div>
                ${q.wrongStudents?.length ? `<div style="font-size:12px;color:var(--text-2);margin-top:6px"><span style="font-weight:700">Who got it wrong:</span> ${q.wrongStudents.map(id=>S.students.find(s=>s.id===id)?.name||id).join(', ')}</div>` : ''}
              </div>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
}

/* ── Performance Trend ── */
function renderTrend(data) {
  if (!data.trend) return '';
  const {tests, classAvg, topics} = data.trend;

  const declining = topics.filter(t => t.scores[t.scores.length-1] < t.scores[0]);

  return `
    <div style="margin-top:20px">
      <div class="panel">
        <div class="panel-hdr">
          <div class="panel-title">📈 Performance Trend</div>
          <span style="font-size:11px;color:var(--muted)">Last ${tests.length} fortnightlies</span>
        </div>
        <div style="padding:0 18px 16px">
          <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;font-size:13px">
              <thead><tr>
                <th style="padding:10px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left;width:150px">Topic</th>
                ${tests.map(t=>`<th style="padding:10px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:center">${t}</th>`).join('')}
                <th style="padding:10px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;font-family:var(--head);text-align:center;width:80px">Change</th>
              </tr></thead>
              <tbody>
                <tr style="background:#FAFAFA">
                  <td style="padding:10px 12px;border-bottom:2px solid var(--border-2);font-weight:800;font-family:var(--head);font-size:12px">Class Average</td>
                  ${classAvg.map(v=>`<td style="padding:10px 12px;border-bottom:2px solid var(--border-2);text-align:center;font-family:var(--mono);font-size:15px;font-weight:800;color:${v>=75?'var(--green)':v>=60?'var(--amber)':'var(--red)'}">${v}%</td>`).join('')}
                  <td style="padding:10px 12px;border-bottom:2px solid var(--border-2);text-align:center">${trendArrow(classAvg)}</td>
                </tr>
                ${topics.map(t=>`
                  <tr>
                    <td style="padding:9px 12px;border-bottom:1px solid var(--border);font-weight:600">${t.name}</td>
                    ${t.scores.map(v=>`<td style="padding:9px 12px;border-bottom:1px solid var(--border);text-align:center;font-family:var(--mono);font-size:13px;font-weight:700;color:${v>=75?'var(--green)':v>=55?'var(--amber)':'var(--red)'}">${v}%</td>`).join('')}
                    <td style="padding:9px 12px;border-bottom:1px solid var(--border);text-align:center">${trendArrow(t.scores)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
          ${declining.length ? `
          <div class="callout warning" style="margin-top:14px">
            <span>⚠️</span>
            <span>${declining.map(t=>`<strong>${t.name}</strong> has dropped ${t.scores[0]-t.scores[t.scores.length-1]}pp over ${tests.length} tests`).join(' · ')}. This needs dedicated re-teaching before the next assessment.</span>
          </div>` : `
          <div class="callout success" style="margin-top:14px"><span>📈</span><span>All topics are holding steady or improving. Keep the current approach.</span></div>`}
        </div>
      </div>
    </div>`;
}

function trendArrow(scores) {
  const delta = scores[scores.length-1] - scores[scores.length-2];
  if (delta > 3)  return `<span style="color:var(--green);font-size:15px;font-weight:700">↑</span> <span style="font-size:11px;font-weight:700;color:var(--green)">+${delta}pp</span>`;
  if (delta < -3) return `<span style="color:var(--red);font-size:15px;font-weight:700">↓</span> <span style="font-size:11px;font-weight:700;color:var(--red)">${delta}pp</span>`;
  return `<span style="color:var(--muted);font-size:15px">→</span>`;
}

function openQuestionDetail(idx) {
  const data = window._currentResultsData;
  if (!data) return;
  const q = data.questions[idx];
  if (!q) return;

  const total  = data.students.filter(s => !s.notSubmitted).length;
  const nRight = Math.round(q.pct / 100 * total);
  const hasDistractors = Array.isArray(q.distractors) && q.distractors.length;
  const dBand = q.discrimination !== undefined && typeof psyDiscrimBand === 'function' ? psyDiscrimBand(q.discrimination) : null;
  const observedDiff = q.pct !== undefined && typeof psyDiffBandFromP === 'function' ? psyDiffBandFromP(q.pct/100) : null;
  const driftWarn = q.authoredDiff && observedDiff && observedDiff !== q.authoredDiff;

  document.getElementById('response-modal-title').textContent = `Q${idx+1} — Question Breakdown`;
  document.getElementById('response-modal-sub').textContent   = `${data.testName} · ${data.date} · ${total} students`;

  // Distractor bars take priority — full breakdown when available
  const distractorBars = hasDistractors ? q.distractors.map(d => {
    const n = Math.round(d.pct/100 * total);
    const col = d.isCorrect ? 'var(--green)' : d.efficiency === 'dead' ? 'var(--muted)' : 'var(--red)';
    return {
      label: (d.isCorrect?'✅ ':'✗ ') + d.label,
      pct: d.pct,
      n,
      col,
      isCorrect: d.isCorrect,
      isDim: d.efficiency === 'dead',
      isDead: d.efficiency === 'dead' && !d.isCorrect,
      note: d.note || '',
    };
  }) : [
    {label:'✅ Correct response',   pct: q.pct,           n: nRight,                                          col:'var(--green)', isCorrect: true},
    {label:`✗ ${q.wrongChoice}`,    pct: q.wrongPct || 0, n: Math.round((q.wrongPct||0)/100 * total),         col:'var(--red)'},
    {label:'✗ Other wrong answers', pct: Math.max(0,100-q.pct-(q.wrongPct||0)), n: Math.max(0, total - nRight - Math.round((q.wrongPct||0)/100 * total)), col:'var(--muted)', isDim: true},
  ].filter(b => b.pct > 0);

  const deadCount = hasDistractors ? q.distractors.filter(d => d.efficiency === 'dead' && !d.isCorrect).length : 0;

  document.getElementById('response-modal-body').innerHTML = `
    <!-- Full question -->
    <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:16px 18px;margin-bottom:18px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;flex-wrap:wrap">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);font-family:var(--head)">Question ${idx+1}${q.bloom?` · Bloom: ${q.bloom}`:''}${q.authoredDiff?` · Authored: ${q.authoredDiff}`:''}</div>
        ${q.discrimination !== undefined ? `<button class="btn btn-ghost btn-xs" onclick="closeModal('response-modal'); setTimeout(()=>psyOpenItemDetailFromResults(${idx}), 80)">📊 Cross-administration history →</button>` : ''}
      </div>
      <div style="font-size:15px;font-weight:600;line-height:1.6;color:var(--text)">${q.q.replace(/^Q\d+ · /,'')}</div>
    </div>

    <!-- Key metrics -->
    <div style="display:grid;grid-template-columns:repeat(${dBand?4:3},1fr);gap:12px;margin-bottom:18px">
      <div style="background:${q.pct>=70?'var(--green-l)':q.pct>=50?'var(--amber-l)':'var(--red-l)'};border-radius:var(--r-lg);padding:14px;text-align:center">
        <div style="font-family:var(--head);font-size:26px;font-weight:800;color:${q.pct>=70?'var(--green)':q.pct>=50?'var(--amber)':'var(--red)'}">${q.pct}%</div>
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-2)">Class Accuracy</div>
        ${observedDiff?`<div style="font-size:10px;color:var(--muted);margin-top:2px;font-family:var(--mono)">${observedDiff}</div>`:''}
      </div>
      ${dBand ? `<div style="background:${dBand.bg};border-radius:var(--r-lg);padding:14px;text-align:center">
        <div style="font-family:var(--head);font-size:26px;font-weight:800;color:${dBand.colour}">${q.discrimination.toFixed(2)}</div>
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-2)">Discrimination</div>
        <div style="font-size:10px;color:var(--muted);margin-top:2px;font-family:var(--mono)">${dBand.label}</div>
      </div>` : ''}
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px;text-align:center">
        <div style="font-family:var(--mono);font-size:22px;font-weight:800;color:var(--text)">${q.avgTime}</div>
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-2)">Avg Time</div>
      </div>
      <div style="background:var(--red-l);border-radius:var(--r-lg);padding:14px;text-align:center">
        <div style="font-family:var(--head);font-size:26px;font-weight:800;color:var(--red)">${total - nRight}</div>
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-2)">Students Wrong</div>
      </div>
    </div>

    ${driftWarn ? `
    <div style="background:var(--amber-l);border:1.5px solid #FCD34D;border-radius:var(--r-md);padding:10px 14px;margin-bottom:18px;display:flex;align-items:center;gap:10px">
      <span style="font-size:16px">📊</span>
      <div style="flex:1;font-size:12.5px;color:#7C2D12"><strong>Difficulty drift</strong> — authored as <span style="font-family:var(--mono);font-weight:700">${q.authoredDiff}</span> but observed performance matches <span style="font-family:var(--mono);font-weight:700">${observedDiff}</span>.</div>
    </div>` : ''}

    <!-- Answer distribution with distractor efficiency -->
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:6px">
      <div style="font-size:13px;font-weight:700;font-family:var(--head)">${hasDistractors?'Distractor analysis':'Answer Distribution'}</div>
      ${deadCount?`<span style="font-size:10.5px;font-weight:700;padding:2px 9px;border-radius:var(--r-pill);background:var(--bg);color:var(--text-2);border:1px solid var(--border)">${deadCount} dead-weight distractor${deadCount===1?'':'s'} flagged</span>`:''}
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:${hasDistractors?'12px':'20px'}">
      ${distractorBars.map(b => `
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:140px;font-size:12px;font-weight:${b.isCorrect?'700':'600'};color:${b.isCorrect?'var(--green)':b.isDim?'var(--muted)':'var(--text)'};flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:var(--mono)" title="${b.label}">${b.label}</div>
          <div style="flex:1;height:22px;background:var(--border);border-radius:4px;overflow:hidden">
            <div style="height:100%;width:${b.pct}%;background:${b.col};border-radius:4px;display:flex;align-items:center;padding-left:${b.pct>8?'8px':'0'};font-size:11px;font-weight:700;color:#fff;transition:width .4s">${b.pct>8?b.pct+'%':''}</div>
          </div>
          <div style="width:200px;text-align:right;font-size:11.5px;color:${b.isCorrect?'var(--green)':b.isDim?'var(--muted)':'var(--text-2)'};flex-shrink:0">${b.pct}% · ${b.n} students${b.isDead?' · <strong style="color:var(--red)">DEAD WEIGHT</strong>':b.note?' · '+b.note:''}</div>
        </div>`).join('')}
    </div>
    ${deadCount ? `<div style="background:var(--bg);border:1.5px dashed var(--border);border-radius:var(--r-md);padding:10px 14px;margin-bottom:18px;font-size:12px;color:var(--text-2)">💡 <strong>Distractor efficiency:</strong> options chosen by &lt;5% are doing no work — replace with stronger distractors that capture common misconceptions to lift discrimination.</div>` : ''}

    <!-- Misconception -->
    ${q.misconception ? `
    <div style="background:var(--amber-l);border:1.5px solid #FCD34D;border-radius:var(--r-lg);padding:14px 16px">
      <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#92400E;font-family:var(--head);margin-bottom:6px">💭 Likely Misconception</div>
      <div style="font-size:13px;line-height:1.6;color:var(--text)">${q.misconception}</div>
    </div>` : ''}
  `;

  document.getElementById('response-modal').classList.add('open');
}

function switchResTab(id,el){
  document.querySelectorAll('.res-tab').forEach(t=>t.classList.remove('active')); el.classList.add('active');
  document.querySelectorAll('.res-panel').forEach(p=>p.classList.remove('active'));
  document.getElementById('res-'+id).classList.add('active');
  if (id === 'coverage' && typeof curriRenderHeatmap === 'function') curriRenderHeatmap('res-coverage');
}

function filterStudentTable(filter){
  const currentData = window._currentResultsData || S.resultsData['t3'];
  document.querySelectorAll('#stu-table-body tr').forEach(row=>{
    const pct=parseInt(row.dataset.pct||0); const avg=currentData.classAvg;
    const show = filter==='all' || (filter==='above'&&pct>=avg) || (filter==='below'&&pct<avg&&!parseInt(row.dataset.nosub)) || (filter==='risk'&&parseInt(row.dataset.risk)) || (filter==='nosub'&&parseInt(row.dataset.nosub));
    row.style.display=show?'':'none';
  });
}

function openResponseModal(studentId,testId){
  const data=S.resultsData[testId]||S.resultsData['t3'];
  const s=data.students.find(x=>x.id===studentId); if(!s)return;
  // TM4: persist the open response sheet in the URL hash so it survives a
  // refresh and a teacher can paste the URL to a peer. Format: #results?student=ID&test=ID
  try {
    const params = new URLSearchParams();
    params.set('student', studentId);
    params.set('test', testId);
    history.replaceState(history.state, '', '#results?' + params.toString());
  } catch (_) {}
  document.getElementById('response-modal-title').textContent=`${s.name} — Response Sheet`;
  document.getElementById('response-modal-sub').textContent=`${data.testName} · ${data.date}${s.notSubmitted?' · Not submitted':' · Score: '+s.score+'/'+s.total} · 🔗 URL bookmarkable`;
  document.getElementById('response-modal-body').innerHTML = s.notSubmitted ? `<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-title">Not submitted</div><div class="empty-sub">This student did not submit the test.</div></div>` : `
    <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-bottom:14px">
      <button class="btn btn-coral btn-sm" onclick="shareWithParentFromResponse('${s.id}','${testId}')">📤 Share with Parent</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px">
      <div style="background:var(--green-l);border-radius:var(--r-lg);padding:14px;text-align:center"><div style="font-family:var(--head);font-size:28px;font-weight:800;color:var(--green)">${s.correct}</div><div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#065F46">Correct</div></div>
      <div style="background:var(--red-l);border-radius:var(--r-lg);padding:14px;text-align:center"><div style="font-family:var(--head);font-size:28px;font-weight:800;color:var(--red)">${s.wrong}</div><div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--red)">Wrong</div></div>
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px;text-align:center"><div style="font-family:var(--head);font-size:28px;font-weight:800;color:var(--muted)">${s.skipped}</div><div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--muted)">Skipped</div></div>
    </div>
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
      <table style="width:100%;border-collapse:collapse;font-size:12.5px">
        <thead><tr>${['Q#','Question','Answer Given','Correct Answer','Result','Time'].map(h=>`<th style="padding:8px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${data.questions.map((q,i)=>{
            const isRight=Math.random()>0.3, isSk=Math.random()<0.1;
            return `<tr style="${isSk?'':'background:'+(isRight?'#F0FDF4':'#FFF5F5')}">
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);color:var(--muted);font-family:var(--mono)">${i+1}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);font-weight:600;max-width:200px;font-size:12px">${q.q.replace(/Q\d+ · /,'')}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);font-size:12px">${isSk?'<span style="color:var(--muted)">—</span>':isRight?'Option A (correct)':'Option B (wrong)'}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);font-size:12px;color:var(--green);font-weight:600">Option A</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border)">${isSk?'<span style="color:var(--muted)">–</span>':isRight?'<span style="color:var(--green);font-weight:700">✓</span>':'<span style="color:var(--red);font-weight:700">✗</span>'}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border);font-family:var(--mono);font-size:11px;color:var(--text-2)">${Math.floor(Math.random()*3)+1}m ${Math.floor(Math.random()*59)+1}s</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
  document.getElementById('response-modal').classList.add('open');
}

/* ══ STUDENTS ══ */
function renderStudents(){
  const sections=['Grade 5A','Grade 5B'];
  const tabsEl=document.getElementById('students-tabs');
  tabsEl.innerHTML=sections.map((s,i)=>`<div class="tab ${i===0?'active':''}" onclick="showStudentSection('${s}',this)">${s} · ${S.students.filter(x=>x.section===s).length} students</div>`).join('');
  showStudentSection('Grade 5A',tabsEl.querySelector('.tab.active'));
}

function getStudentViewPref(){ try { return localStorage.getItem('ms_students_view') || 'cards'; } catch(e) { return 'cards'; } }
function getStudentSortPref(){ try { return localStorage.getItem('ms_students_sort') || 'default'; } catch(e) { return 'default'; } }
function setStudentView(v){ try { localStorage.setItem('ms_students_view', v); } catch(e) {} renderStudentsBody(); }
function setStudentSort(v){ try { localStorage.setItem('ms_students_sort', v); } catch(e) {} renderStudentsBody(); }

function sortStudents(list, mode){
  const arr = list.slice();
  const rank = {'at-risk':0,'needs-att':1,'on-track':2};
  switch(mode){
    case 'risk':      arr.sort((a,b)=>(rank[a.status]??3)-(rank[b.status]??3) || (a.avg||0)-(b.avg||0)); break;
    case 'avg-asc':   arr.sort((a,b)=>(a.avg??999)-(b.avg??999)); break;
    case 'avg-desc':  arr.sort((a,b)=>(b.avg??-1)-(a.avg??-1)); break;
    case 'name':      arr.sort((a,b)=>a.name.localeCompare(b.name)); break;
    case 'tests-desc':arr.sort((a,b)=>(b.tests||0)-(a.tests||0)); break;
  }
  return arr;
}

function showStudentSection(section,el){
  document.querySelectorAll('#students-tabs .tab').forEach(t=>t.classList.remove('active')); if(el)el.classList.add('active');
  window._currentStudentSection = section;
  renderStudentsBody();
}

function renderStudentsBody(){
  const section = window._currentStudentSection || 'Grade 5A';
  const view = getStudentViewPref();
  const sort = getStudentSortPref();
  const students = sortStudents(S.students.filter(s=>s.section===section), sort);

  const controls = `
    <div class="students-controls-bar">
      <div class="seg-toggle" role="tablist" aria-label="View">
        <button class="seg-btn ${view==='cards'?'active':''}" onclick="setStudentView('cards')" aria-pressed="${view==='cards'}">🃏 Cards</button>
        <button class="seg-btn ${view==='table'?'active':''}" onclick="setStudentView('table')" aria-pressed="${view==='table'}">📋 Table</button>
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:11px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Sort</span>
        <select class="filter-select" onchange="setStudentSort(this.value)">
          <option value="default"    ${sort==='default'?'selected':''}>Default</option>
          <option value="risk"       ${sort==='risk'?'selected':''}>At-risk first</option>
          <option value="avg-asc"    ${sort==='avg-asc'?'selected':''}>Lowest average</option>
          <option value="avg-desc"   ${sort==='avg-desc'?'selected':''}>Highest average</option>
          <option value="name"       ${sort==='name'?'selected':''}>Name (A–Z)</option>
          <option value="tests-desc" ${sort==='tests-desc'?'selected':''}>Most tests taken</option>
        </select>
        <span style="font-size:12px;color:var(--text-2);margin-left:6px">${students.length} student${students.length===1?'':'s'}</span>
      </div>
    </div>`;

  const body = view === 'table' ? renderStudentsTable(students) : renderStudentsCards(students);
  document.getElementById('students-root').innerHTML = controls + body;
}

function renderStudentsCards(students){
  return `
    <div class="student-grid">
      ${students.map(s=>`
        <div class="student-card" onclick="openStudentDetail('${s.id}')">
          <div class="student-avatar" style="background:${s.color}">${s.initials}</div>
          <div class="student-name">${s.name}</div>
          <div class="student-meta">${s.tests} tests · Avg ${s.avg||'—'}%</div>
          <div style="display:flex;gap:3px;margin:2px 0">
            ${s.scores.map(sc=>sc!==null?`<div style="width:18px;height:${Math.max(4,Math.round((sc/100)*28))}px;border-radius:2px;background:${sc>=70?'var(--green)':sc<50?'var(--red)':'var(--amber)'}"></div>`:`<div style="width:18px;height:4px;border-radius:2px;background:var(--border)"></div>`).join('')}
          </div>
          <span class="student-status ${s.status}">${s.status==='on-track'?'On Track':s.status==='needs-att'?'Needs Attention':'At Risk'}</span>
        </div>`).join('')}
    </div>`;
}

function renderStudentsTable(students){
  return `
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
      <table class="students-table">
        <thead><tr>
          <th>Student</th>
          <th style="text-align:center">Tests</th>
          <th style="text-align:center">Avg</th>
          <th>Trend</th>
          <th style="text-align:center">Latest</th>
          <th>Status</th>
        </tr></thead>
        <tbody>
          ${students.length ? students.map(s=>{
            const taken = (s.scores||[]).filter(x=>x!==null);
            const latest = taken.length ? taken[taken.length-1] : null;
            const latestColor = latest==null ? 'var(--muted)' : latest>=70?'var(--green)':latest<50?'var(--red)':'var(--amber)';
            return `<tr onclick="openStudentDetail('${s.id}')">
              <td>
                <div style="display:flex;align-items:center;gap:10px">
                  <div style="width:32px;height:32px;border-radius:50%;background:${s.color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0">${s.initials}</div>
                  <div style="font-weight:700">${s.name}</div>
                </div>
              </td>
              <td style="text-align:center;font-family:var(--mono);color:var(--text-2)">${s.tests}</td>
              <td style="text-align:center;font-weight:700">${s.avg?s.avg+'%':'—'}</td>
              <td>
                <div style="display:flex;gap:2px;align-items:flex-end;height:22px">
                  ${s.scores.map(sc=>sc!==null?`<div style="width:8px;height:${Math.max(3,Math.round((sc/100)*22))}px;border-radius:1px;background:${sc>=70?'var(--green)':sc<50?'var(--red)':'var(--amber)'}"></div>`:`<div style="width:8px;height:3px;border-radius:1px;background:var(--border)"></div>`).join('')}
                </div>
              </td>
              <td style="text-align:center;color:${latestColor};font-weight:700">${latest==null?'—':latest+'%'}</td>
              <td><span class="student-status ${s.status}">${s.status==='on-track'?'On Track':s.status==='needs-att'?'Needs Attention':'At Risk'}</span></td>
            </tr>`;
          }).join('') : `<tr><td colspan="6" style="padding:32px;text-align:center;color:var(--muted);font-style:italic">No students in this section.</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

function openStudentDetail(id){
  const s=S.students.find(x=>x.id===id); if(!s)return;
  document.getElementById('student-detail-title').textContent=s.name;
  document.getElementById('student-detail-body').innerHTML=`
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px">
      <div style="width:60px;height:60px;border-radius:50%;background:${s.color};display:flex;align-items:center;justify-content:center;font-family:var(--head);font-weight:800;font-size:22px;color:#fff;flex-shrink:0">${s.initials}</div>
      <div>
        <div style="font-family:var(--head);font-size:20px;font-weight:800">${s.name}</div>
        <div style="font-size:13px;color:var(--text-2);margin-top:2px">${s.section} · ${S.tests.length} tests assigned</div>
        <span class="student-status ${s.status}" style="display:inline-block;margin-top:6px">${s.status==='on-track'?'On Track':s.status==='needs-att'?'Needs Attention':'At Risk'}</span>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px">
      <div class="stat-card green"><div class="stat-val" style="font-size:22px">${s.avg||'—'}%</div><div class="stat-lbl">Average Score</div></div>
      <div class="stat-card blue"><div class="stat-val" style="font-size:22px">${s.tests}</div><div class="stat-lbl">Tests Taken</div></div>
      <div class="stat-card ${s.status==='at-risk'?'red':s.status==='needs-att'?'amber':'green'}"><div class="stat-val" style="font-size:22px">${Math.max(...s.scores.filter(x=>x))||'—'}%</div><div class="stat-lbl">Best Score</div></div>
    </div>
    <div style="font-size:13px;font-weight:700;margin-bottom:10px">Test History</div>
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden;margin-bottom:16px">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr>${['Test','Score','%','Status'].map(h=>`<th style="padding:8px 12px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${S.tests.filter(t=>t.stage==='done'||t.stage==='evaluating').map((t,i)=>{
            const sc=s.scores[i]; const sub=sc!==null;
            return `<tr><td style="padding:9px 12px;border-bottom:1px solid var(--border);font-weight:600">${t.name}</td><td style="padding:9px 12px;border-bottom:1px solid var(--border);font-family:var(--mono)">${sub?`${Math.round((sc/100)*t.qCount)}/${t.qCount}`:'—'}</td><td style="padding:9px 12px;border-bottom:1px solid var(--border);color:${!sub?'var(--muted)':sc>=70?'var(--green)':sc<50?'var(--red)':'var(--amber)'};font-weight:700">${sub?sc+'%':'Not submitted'}</td><td style="padding:9px 12px;border-bottom:1px solid var(--border)"><span class="stage-badge done">DONE</span></td></tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
    <div style="font-size:13px;font-weight:700;margin-bottom:8px">Teacher Notes</div>
    <textarea class="form-input" style="min-height:80px" placeholder="Add notes about this student's progress…" onblur="toast('Notes saved','success')">${s.notes||''}</textarea>
    <div style="margin-top:16px;padding-top:14px;border-top:1.5px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div style="font-size:11px;color:var(--text-2)">Send the most recent test summary home — one-page card, translatable to the family's home language.</div>
      <button class="btn btn-coral btn-sm" onclick="shareLatestWithParent('${s.id}')">📤 Share latest test with parent</button>
    </div>`;
  document.getElementById('student-detail-modal').classList.add('open');
}

/* ── Parent-loop entry points (handlers wired into the modals above) ── */
function shareWithParentFromResponse(studentId, testId){
  const data = S.resultsData[testId] || S.resultsData['t3'];
  const s = data && data.students.find(x => x.id === studentId);
  if (!s) { toast('Student record not found','error'); return; }
  parentOpenSummary(s, data);
}

function aiDraftForAtRiskStudent(studentId, testId){
  const data = S.resultsData[testId] || S.resultsData['t3'];
  const s = data && data.students.find(x => x.id === studentId);
  if (!s) { toast('Student record not found','error'); return; }
  parentOpenAICompose(s, data);
}

function shareLatestWithParent(studentId){
  const stu = S.students.find(x => x.id === studentId);
  if (!stu) { toast('Student not found','error'); return; }
  const built = parentSummaryForRosterStudent(stu);
  if (!built) return;
  parentOpenSummary(built.studentResult, built.testData);
}
