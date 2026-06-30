/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — ACTIVITY LOG (filterable audit feed)
   ────────────────────────────────────────────────────────────────────────
   Owns: ACTIVITY_ICONS + ACTIVITY_GROUPS maps, renderActivityLog.
   When a new feature adds a logActivity('foo.bar', …) call, register the
   icon here and (if it's a new namespace) add to ACTIVITY_GROUPS too.
   Cross-file: relies on S, formatRelativeTime, roleLabel (all global).
   ══════════════════════════════════════════════════════════════════════════ */

const ACTIVITY_ICONS = {
  'teacher.add':'👩‍🏫', 'teacher.edit':'✏️', 'teacher.remove':'🗑',
  'student.add':'🎓', 'student.edit':'✏️', 'student.remove':'🗑', 'student.transfer':'🔄', 'student.bulkImport':'📋',
  'section.add':'🏫', 'section.edit':'✏️', 'section.archive':'📦', 'section.promote':'🔼',
  'school.promote':'🏫', 'year.rollover':'📅',
  'announcement.post':'📣', 'announcement.edit':'✏️', 'announcement.delete':'🗑',
};
const ACTIVITY_GROUPS = {
  'teacher':{label:'Teachers',color:'var(--coral-l)'},
  'student':{label:'Students',color:'var(--blue-l)'},
  'section':{label:'Sections',color:'var(--green-l)'},
  'school':{label:'School',color:'#F5F3FF'},
  'year':{label:'Year',color:'var(--amber-l)'},
  'announcement':{label:'Announcements',color:'#FFE4D6'},
};

function renderActivityLog(){
  const root = document.getElementById('activity-log-root'); if (!root) return;
  const filter = window._activityFilter || '__all';
  const events = (S.activityLog || []).filter(e => filter === '__all' || e.action.startsWith(filter+'.'));

  root.innerHTML = `
    <div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap;padding:4px;background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-pill);width:fit-content">
      ${[['__all','All Activity',(S.activityLog||[]).length]].concat(Object.entries(ACTIVITY_GROUPS).map(([k,v])=>[k, v.label, (S.activityLog||[]).filter(e=>e.action.startsWith(k+'.')).length])).map(([k,label,n]) => {
        const active = filter===k;
        return `<button onclick="window._activityFilter='${k}';renderActivityLog()" style="padding:6px 14px;border-radius:var(--r-pill);font-size:12px;font-weight:700;cursor:pointer;border:none;background:${active?'var(--coral)':'transparent'};color:${active?'#fff':'var(--text-2)'};display:inline-flex;align-items:center;gap:6px;transition:all .12s">${label}<span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:var(--r-pill);background:${active?'rgba(255,255,255,.25)':'var(--surface)'};color:${active?'#fff':'var(--muted)'}">${n}</span></button>`;
      }).join('')}
    </div>

    ${events.length ? `<div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
      ${events.map((e,i) => {
        const grp = e.action.split('.')[0];
        const grpMeta = ACTIVITY_GROUPS[grp] || {color:'var(--bg)'};
        return `<div style="display:flex;align-items:flex-start;gap:12px;padding:14px 18px;${i<events.length-1?'border-bottom:1px solid var(--border)':''}">
          <div style="width:36px;height:36px;border-radius:var(--r-md);background:${grpMeta.color};display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">${ACTIVITY_ICONS[e.action]||'·'}</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:600;line-height:1.4">${e.summary}</div>
            <div style="font-size:11px;color:var(--text-2);margin-top:3px">
              <strong>${e.actor}</strong>${e.actorRoles && e.actorRoles.length?` · ${e.actorRoles.map(r=>roleLabel(r)).join(', ')}`:''} · ${formatRelativeTime(e.ts)}
              <span style="font-family:var(--mono);background:var(--bg);padding:1px 6px;border-radius:3px;margin-left:8px;color:var(--muted)">${e.action}</span>
            </div>
          </div>
          <div style="font-size:11px;color:var(--muted);white-space:nowrap;flex-shrink:0">${new Date(e.ts).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</div>
        </div>`;
      }).join('')}
    </div>` : `<div class="callout info"><span>📜</span><span>No activity yet${filter!=='__all'?' in this category':''}. Admin actions across teachers, students, and sections show up here.</span></div>`}

    ${events.length > 50 ? `<div style="font-size:11px;color:var(--muted);text-align:center;margin-top:12px">Showing ${events.length} of ${(S.activityLog||[]).length} events. Older events are pruned at 500.</div>` : ''}
  `;
}
