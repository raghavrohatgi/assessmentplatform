/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — System (Platform Administrator) screens
   ────────────────────────────────────────────────────────────────────────
   Owns: renderSystemHome, renderFlags + cycleFlag, renderSystemBank.
   Cross-file: relies on S, user, toast, navTo, saveState (all global).
   ══════════════════════════════════════════════════════════════════════════ */

function renderSystemHome(){
  document.getElementById('system-home-root').innerHTML=`
    <div style="background:linear-gradient(135deg,var(--navy),#16213E);border-radius:var(--r-xl);padding:22px 28px;color:#fff">
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:rgba(255,255,255,.4);font-family:var(--head);margin-bottom:4px">System Platform · ${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</div>
      <div style="font-family:var(--head);font-size:22px;font-weight:800">${timeOfDayGreeting()}, ${user.name.split(' ')[0]}!</div>
      <div style="font-size:13px;color:rgba(255,255,255,.6);margin-top:3px">Platform Administrator · All Programmes</div>
    </div>
    <div style="background:linear-gradient(135deg,#1A1A2E,#16213E);border-radius:var(--r-xl);padding:20px 24px;display:grid;grid-template-columns:repeat(5,1fr);gap:16px">
      ${[['🏢','6','Groups'],['🏫','48','Schools'],['👩‍🎓','1,240','Students'],['🟢','4','Live Tests'],['🎯','892','Pending Evals']].map(([ic,v,l])=>`<div style="text-align:center"><div style="font-size:18px;margin-bottom:4px">${ic}</div><div style="font-family:var(--head);font-size:22px;font-weight:800;color:#fff">${v}</div><div style="font-size:10px;color:rgba(255,255,255,.45);font-weight:700;text-transform:uppercase;letter-spacing:.07em">${l}</div></div>`).join('')}
    </div>
    <div class="callout error"><span>🔒</span><span><strong>2 feature flags recently toggled</strong> — review recommended before next programme activation.</span></div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      ${[['🔒','Feature Flags','flags'],['✅','System Bank','system-bank'],['📊','Programme Reports','school-reports'],['⚓','Anchor Audit','bank']].map(([ic,lbl,sc])=>`
        <div onclick="navTo('${sc}')" class="card" style="display:flex;flex-direction:column;align-items:center;gap:10px;cursor:pointer;text-align:center;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
          <div style="font-size:28px">${ic}</div><div style="font-size:13px;font-weight:700">${lbl}</div>
        </div>`).join('')}
    </div>`;
}

function renderFlags(){
  const colors={enabled:'green',disabled:'amber',hidden:'var(--muted)'};
  const bgMap={enabled:'var(--green-l)',disabled:'var(--amber-l)',hidden:'#F3F4F6'};
  document.getElementById('flags-root').innerHTML=`
    <div class="callout warning"><span>⚠️</span><span><strong>2 flags changed in the last 48 hours</strong> — Premium Proctoring and Offline Mobile. Review before the May 15 programme activation.</span></div>
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr>${['Flag Name','Module','Status','Package','Last Changed'].map(h=>`<th style="padding:10px 14px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
        <tbody>${S.flags.map(f=>`
          <tr onmouseover="this.querySelectorAll('td').forEach(td=>td.style.background='#FAFAFA')" onmouseout="this.querySelectorAll('td').forEach(td=>td.style.background='')">
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-weight:700">${f.name}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2);font-family:var(--mono);font-size:12px">${f.module}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border)"><span onclick="cycleFlag('${f.id}')" style="background:${bgMap[f.status]};color:${f.status==='enabled'?'#065F46':f.status==='disabled'?'#92400E':'var(--muted)'};font-size:11px;font-weight:700;padding:4px 11px;border-radius:var(--r-pill);cursor:pointer">${f.status==='enabled'?'✅ Enabled':f.status==='disabled'?'⊘ Disabled':'👁 Hidden'}</span></td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2);font-size:12px">${f.pkg}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${f.changed}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function cycleFlag(id){
  const f=S.flags.find(x=>x.id===id); if(!f)return;
  const order=['enabled','disabled','hidden'];
  f.status=order[(order.indexOf(f.status)+1)%3]; f.changed='Today';
  saveState(S); renderFlags();
  toast(`Flag "${f.name}" → ${f.status}`,'info');
}

function renderSystemBank(){
  document.getElementById('system-bank-root').innerHTML=`
    <div class="stats-row c4">
      ${[['Total Questions','2,847','green'],['Bilingual Pairs','312','blue'],['Anchor Questions','148','amber'],['Missing Bilingual','31','red']].map(([l,v,c])=>`<div class="stat-card ${c}"><div class="stat-val">${v}</div><div class="stat-lbl">${l}</div></div>`).join('')}
    </div>
    <div class="callout warning"><span>⚠️</span><span>31 System Bank questions are missing their Hindi bilingual pair. Consider batch import to close this gap.</span></div>
    <div class="filter-bar">
      <div class="search-box"><span>🔍</span><input type="text" placeholder="Search System Bank…"></div>
      <select class="filter-select"><option>All Grades</option><option>Grade 3</option><option>Grade 4</option><option>Grade 5</option><option>Grade 6</option></select>
      <select class="filter-select"><option>All Subjects</option><option>Mathematics</option><option>Science</option><option>English</option></select>
    </div>
    ${S.questions.slice(0,4).map(q=>`<div class="card" style="display:grid;grid-template-columns:1fr auto;gap:16px;align-items:start">
      <div>
        <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px"><span style="font-size:10px;font-weight:800;padding:2px 9px;border-radius:var(--r-pill);background:var(--green-l);color:#065F46">✅ System Bank</span><span style="font-size:10px;padding:2px 7px;border-radius:var(--r-pill);background:var(--bg);color:var(--text-2);border:1px solid var(--border)">${q.diff}</span></div>
        <div style="font-size:14px;font-weight:600;line-height:1.5;margin-bottom:8px">${q.stem}</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px"><span class="tag">${q.grade}</span><span class="tag">${q.subject}</span><span class="tag">${q.topic}</span></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <button class="btn btn-ghost btn-xs" onclick="toast('Editing System Bank question…','info')">✏️ Edit</button>
        <button class="btn btn-ghost btn-xs" onclick="toast('Add Hindi bilingual pair','info')">🌏 Add Hindi</button>
      </div>
    </div>`).join('')}`;
}

// CM1: Groups & Schools oversight surface for System Admin. Full group-management
// flows are deferred to the Common Login spec (Group Admin / GCA roles).
// This shell stands the screen up so System Admin's sidebar has a real destination
// rather than a dead link — surfaces the three locked group tiers and lists
// the demo schools/groups already in S so the page isn't empty.
function renderSystemGroups(){
  const root = document.getElementById('system-groups-root'); if (!root) return;
  // Per CLAUDE.md: v1 = school chains; v2 = System-curated networks; v3 = boards.
  const tiers = [
    {id:'chain',  label:'School chains',         desc:'Multi-school operators (e.g., Podar, DPS). Group Admin manages members; GCA authors group-managed blueprints.', count:1, status:'v1 — live'},
    {id:'network',label:'System-curated networks',   desc:'Schools curated by System into a programme (e.g., Pilot Reading, NEP cohorts). Curation tooling parks for v2.', count:0, status:'v2 — planned'},
    {id:'board',  label:'Boards',                desc:'CBSE, ICSE, CAIE, CAPS, CBC, IB. Board-level publishing surfaces for v3.', count:0, status:'v3 — planned'},
  ];
  // Demo single-group inferred from the seeded templates' Group Curriculum
  // Admin blueprints — keeps the screen non-empty without inventing data.
  const demoGroups = (S.templates || [])
    .filter(t => t.scope === 'group')
    .reduce((acc, t) => {
      const key = t.sharedBy || t.owner || 'Demo Group';
      if (!acc[key]) acc[key] = {name:key, schools:3, blueprints:0};
      acc[key].blueprints++;
      return acc;
    }, {});
  const groupRows = Object.values(demoGroups);

  root.innerHTML = `
    <div class="callout info" style="margin-bottom:14px"><span>🏢</span><span>System Admin oversight surface for groups. Group Admin and Group Curriculum Admin roles are defined in the Common Login spec (locked 2026-05-16); their dedicated dashboards land in a future iteration.</span></div>

    <div class="section-label">Group tiers</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:24px">
      ${tiers.map(t => `
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
            <span style="font-family:var(--head);font-size:14px;font-weight:800">${t.label}</span>
            <span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:var(--r-pill);background:${t.id==='chain'?'var(--green-l)':'var(--bg)'};color:${t.id==='chain'?'#065F46':'var(--text-2)'};border:1px solid var(--border)">${t.status}</span>
          </div>
          <div style="font-size:12px;color:var(--text-2);line-height:1.5;margin-bottom:10px">${t.desc}</div>
          <div style="font-size:11px;color:var(--muted)">${t.count} active</div>
        </div>`).join('')}
    </div>

    <div class="section-label">Live group accounts</div>
    ${groupRows.length ? `
      <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr>${['Group','Tier','Schools','Group-managed blueprints',''].map(h => `<th style="padding:10px 14px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
          <tbody>${groupRows.map(g => `
            <tr>
              <td style="padding:12px 14px;border-bottom:1px solid var(--border);font-weight:700">${escapeHtml(g.name)}</td>
              <td style="padding:12px 14px;border-bottom:1px solid var(--border)"><span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:var(--r-pill);background:var(--green-l);color:#065F46">School chain</span></td>
              <td style="padding:12px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${g.schools}</td>
              <td style="padding:12px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${g.blueprints}</td>
              <td style="padding:12px 14px;border-bottom:1px solid var(--border);text-align:right"><button class="btn btn-ghost btn-xs" onclick="toast('Group detail surface comes with Group Admin role','info')">View</button></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>` : `<div class="callout info"><span>📭</span><span>No live groups yet — when school chains onboard via the Common Login spec, they'll appear here.</span></div>`}`;
}
