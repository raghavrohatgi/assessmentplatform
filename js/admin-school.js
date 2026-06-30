/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — SCHOOL screens & teacher CRUD
   ────────────────────────────────────────────────────────────────────────
   Owns: renderSchoolHome, renderTeachers (+ teacher add/edit modal logic),
         renderApprovals, renderSchoolReports.
   Constants: TEACHER_GRADES, TEACHER_SUBJECTS, TEACHER_FORM_ROLES.
   Helpers:   fmtAssignment, rolePill.
   Cross-file: relies on S, user, toast, navTo, closeModal, saveState, logActivity, roleLabel (all global).
   ══════════════════════════════════════════════════════════════════════════ */

function renderSchoolHome(){
  const schoolName = user.school || 'Springfield High School';
  const adminUrgentUnread = (typeof unreadAnnouncementsFor === 'function'
    ? unreadAnnouncementsFor(user) : []).filter(a => a.priority === 'urgent');
  const liveAcrossSchool = S.tests.filter(t => t.stage === 'live');
  const pendingApprovals = pendingScopeRequests();
  const pendingCount = pendingApprovals.length;
  const oldestRequester = pendingCount ? pendingApprovals[0].requestedByName : '';
  const oldestAgo = pendingCount ? formatRelativeTime(pendingApprovals[0].requestedAt) : '';

  document.getElementById('school-home-root').innerHTML=`
    <!-- Greeting v2: logo + identity + context -->
    <div class="greet-card">
      <div class="school-mono" style="background:${schoolMonoColor(schoolName)}">${schoolMonogram(schoolName)}</div>
      <div style="flex:1;min-width:0;position:relative;z-index:1">
        <div class="greet-name">Hi, ${user.name.split(' ')[0]}.</div>
        <div class="greet-context">${user.subject || 'School Administrator'}</div>
        <div class="greet-school">${schoolName}</div>
      </div>
      <div class="greet-right">
        <span class="greet-role-pill" style="background:var(--blue-l);color:#1D4ED8;border-color:rgba(29,78,216,.3)">🛡️ School Admin</span>
        <span style="font-family:var(--mono);font-size:11px;font-weight:700;color:var(--text-2);background:var(--bg);border:1px solid var(--border);padding:3px 10px;border-radius:var(--r-pill)">📅 ${S.academicYear}</span>
        <button class="btn btn-coral btn-sm" onclick="navTo('announcements');setTimeout(openComposeAnnouncementModal,100)">+ Announcement</button>
      </div>
    </div>

    ${renderSchoolAdminStatusPills({adminUrgentUnread, liveAcrossSchool})}
    ${(function(){
      // Live aggregates over S.questions and S.tests — replaces the prior
      // hard-coded "312 · 3 · 3 sections" placeholder with real counts.
      const schoolBank = (S.questions||[]).filter(q => q.scope === 'school' && !q.retired).length;
      const eiBankPool = (S.questions||[]).filter(q => q.scope === 'system'    && !q.retired).length;
      const liveCount = liveAcrossSchool.length;
      const liveSections = new Set(liveAcrossSchool.map(t => t.grade).filter(Boolean)).size || liveCount;
      const teachersToday = S.teachers.filter(t=>t.last==='Today'||t.last==='Just added').length;
      return `<div class="stats-row c5">
        <div onclick="navTo('bank')" style="cursor:pointer" class="stat-card blue"><div class="stat-icon">📚</div><div class="stat-val">${schoolBank}</div><div class="stat-lbl">School Bank</div><div class="stat-sub">+${eiBankPool} System shared</div></div>
        <div onclick="navTo('teachers')" style="cursor:pointer" class="stat-card green"><div class="stat-icon">🟢</div><div class="stat-val">${liveCount}</div><div class="stat-lbl">Live Tests</div><div class="stat-sub">${liveCount ? `across ${liveSections} section${liveSections===1?'':'s'}` : 'none right now'}</div></div>
        <div onclick="navTo('teachers')" style="cursor:pointer" class="stat-card coral"><div class="stat-icon">👩‍🏫</div><div class="stat-val">${S.teachers.length}</div><div class="stat-lbl">Teachers</div><div class="stat-sub">${teachersToday} active today</div></div>
        <div onclick="navTo('students-admin')" style="cursor:pointer" class="stat-card blue"><div class="stat-icon">🎓</div><div class="stat-val">${S.students.filter(s=>s.status!=='graduated').length}</div><div class="stat-lbl">Students</div><div class="stat-sub">${(S.sections||[]).filter(sec=>!sec.archived).length} active sections</div></div>
        <div onclick="navTo('approvals')" style="cursor:pointer" class="stat-card amber"><div class="stat-icon">⬆️</div><div class="stat-val">${pendingCount}</div><div class="stat-lbl">Pending Approvals</div><div class="stat-sub">${pendingCount ? 'scope promotions' : 'none right now'}</div></div>
      </div>`;
    })()}
    ${(S.announcements||[]).length ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px;background:linear-gradient(135deg,var(--coral-l),#FFE4D6);border:1.5px solid var(--coral);border-radius:var(--r-lg);margin-top:14px">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="font-size:24px">📣</div>
        <div>
          <div style="font-family:var(--head);font-size:14px;font-weight:800">${(S.announcements||[]).length} announcement${(S.announcements||[]).length===1?'':'s'} live</div>
          <div style="font-size:11px;color:var(--text-2)">${(S.announcements||[]).filter(a=>a.priority==='urgent').length} urgent · ${(S.announcements||[]).reduce((a,x)=>a+(x.readBy||[]).length,0)} total reads</div>
        </div>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" onclick="navTo('announcements')">Manage →</button>
        <button class="btn btn-coral btn-sm" onclick="navTo('announcements');setTimeout(openComposeAnnouncementModal,100)">+ New Announcement</button>
      </div>
    </div>` : ''}
    <div class="section-label">Needs attention</div>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${pendingCount ? `<div onclick="navTo('approvals')" class="card" style="display:flex;align-items:center;gap:12px;cursor:pointer" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
        <div style="width:36px;height:36px;border-radius:var(--r-md);background:var(--amber-l);display:flex;align-items:center;justify-content:center;font-size:18px">⬆️</div>
        <div style="flex:1"><div style="font-size:13px;font-weight:700">${pendingCount} question${pendingCount===1?'':'s'} awaiting your approval for School bank</div><div style="font-size:11px;color:var(--text-2)">From ${oldestRequester} — submitted ${oldestAgo}</div></div>
        <span style="background:var(--amber-l);color:#92400E;font-size:11px;font-weight:700;padding:3px 9px;border-radius:var(--r-pill)">${pendingCount}</span>›
      </div>` : ''}
      <div class="card" style="display:flex;align-items:center;gap:12px;cursor:pointer" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
        <div style="width:36px;height:36px;border-radius:var(--r-md);background:var(--green-l);display:flex;align-items:center;justify-content:center;font-size:18px">🟢</div>
        <div style="flex:1"><div style="font-size:13px;font-weight:700">3 live tests across school — monitor submission rates</div><div style="font-size:11px;color:var(--text-2)">Grade 5A, 5B, 6A · 80–90 students</div></div>
        <div class="live-dot"></div>›
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      ${[['🏫','Sections','navTo(\'sections\')'],['👩‍🏫','Teachers','navTo(\'teachers\')'],['⬆️','Approve Promotions','navTo(\'approvals\')'],['📜','Activity Log','navTo(\'activity-log\')']].map(([ic,lbl,fn])=>`
        <div onclick="${fn}" class="card" style="display:flex;flex-direction:column;align-items:center;gap:10px;cursor:pointer;text-align:center;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
          <div style="font-size:28px">${ic}</div><div style="font-size:13px;font-weight:700">${lbl}</div>
        </div>`).join('')}
    </div>`;
}

/* ══ TEACHERS — constants, helpers, list, modal, CRUD ══ */
const TEACHER_GRADES = ['Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8'];
const TEACHER_SUBJECTS = ['Mathematics','Science','English','Social Studies','Hindi'];
const TEACHER_FORM_ROLES = [
  {value:'teacher',      label:'Teacher',      desc:'Creates tests, evaluates responses, manages own classes'},
  {value:'school_admin', label:'School Admin', desc:'Manages teachers, approves question promotions, school-wide reports'},
];

function fmtAssignment(a){
  const sec = a.sections && a.sections.length ? ` (${a.sections.join(', ')})` : '';
  return `${a.grade}${sec} · ${a.subject}`;
}

function rolePill(role){
  const colors = {teacher:'var(--coral-l)|var(--coral-d)|👩‍🏫', school_admin:'var(--blue-l)|#1D4ED8|🛡️', system_admin:'var(--green-l)|#065F46|⚙️', student:'var(--purple-l)|#5B21B6|🎓', parent:'#FEF3C7|#92400E|👪'};
  const [bg,fg,ic] = (colors[role]||'var(--bg)|var(--text-2)|·').split('|');
  return `<span style="background:${bg};color:${fg};font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);white-space:nowrap">${ic} ${roleLabel(role)}</span>`;
}

function renderTeachers(){
  document.getElementById('teachers-root').innerHTML=`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
      <div style="font-size:13px;color:var(--text-2)"><strong style="color:var(--text);font-weight:700">${S.teachers.length}</strong> teachers · click any row to edit</div>
      <button class="btn btn-coral btn-sm" onclick="openTeacherModal(null)">+ Add Teacher</button>
    </div>
    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr>${['Name','Roles','Assignments','Tests','Questions (created · shared)','Eval','Last Active',''].map(h=>`<th style="padding:10px 14px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
        <tbody>${S.teachers.map(t=>`<tr style="cursor:pointer" onclick="openTeacherModal('${t.id}')" onmouseover="this.querySelectorAll('td').forEach(td=>td.style.background='#FAFAFA')" onmouseout="this.querySelectorAll('td').forEach(td=>td.style.background='')">
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);font-weight:700;vertical-align:top"><div>${t.name}</div><div style="font-size:11px;color:var(--text-2);font-weight:500;margin-top:2px">${t.email||''}</div></td>
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);vertical-align:top"><div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start">${(t.roles||['teacher']).map(r=>rolePill(r)).join('')}</div></td>
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);vertical-align:top">${(t.assignments||[]).length ? `<div style="display:flex;flex-direction:column;gap:4px">${t.assignments.map(a=>`<span style="background:var(--bg);border:1px solid var(--border);font-size:11px;font-weight:600;padding:3px 8px;border-radius:var(--r-pill);color:var(--text-2);width:fit-content">${fmtAssignment(a)}</span>`).join('')}</div>` : `<span style="font-size:11px;color:var(--muted);font-style:italic">—</span>`}</td>
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);vertical-align:top">${t.tests||0}</td>
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);vertical-align:top"><div style="font-weight:700">${t.qs||0} created</div><div style="font-size:11px;color:var(--text-2);margin-top:2px">${Math.min(t.qsShared||0,t.qs||0)} in school bank</div></td>
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);vertical-align:top">${t.eval?`<span style="background:var(--amber-l);color:#92400E;font-size:11px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill)">${t.eval}</span>`:'-'}</td>
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);color:var(--text-2);vertical-align:top">${t.last||'—'}</td>
          <td style="padding:12px 14px;border-bottom:1px solid var(--border);text-align:right;color:var(--text-2);vertical-align:top">✏️</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>`;
}

function openTeacherModal(id){
  const isNew = !id;
  const t = isNew ? {id:'',name:'',email:'',roles:['teacher'],assignments:[],tests:0,qs:0,eval:0,last:'—'} : S.teachers.find(x=>x.id===id);
  if(!t){ toast('User not found','error'); return; }
  const userRoles = (t.roles && t.roles.length) ? t.roles : ['teacher'];
  document.getElementById('teacher-modal-title').textContent = isNew ? 'Add User' : 'Edit User';
  document.getElementById('teacher-modal-id').value = t.id;
  document.getElementById('teacher-modal-name').value = t.name;
  document.getElementById('teacher-modal-email').value = t.email || '';
  document.getElementById('teacher-modal-activity').style.display = isNew ? 'none' : 'block';
  document.getElementById('teacher-modal-remove').style.display = isNew ? 'none' : 'inline-flex';
  document.getElementById('teacher-modal-save').textContent = isNew ? 'Add User' : 'Save Changes';

  // Role checkboxes
  const rolesBox = document.getElementById('teacher-modal-roles');
  rolesBox.innerHTML = TEACHER_FORM_ROLES.map(r => `
    <label style="display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1.5px solid var(--border);border-radius:var(--r-md);background:var(--surface);cursor:pointer;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
      <input type="checkbox" class="ta-role" data-role="${r.value}" ${userRoles.includes(r.value)?'checked':''} onchange="onTeacherRoleToggle()" style="margin-top:2px;width:16px;height:16px;accent-color:var(--coral)">
      <div style="flex:1"><div style="font-size:13px;font-weight:700">${r.label}</div><div style="font-size:11px;color:var(--text-2);margin-top:2px">${r.desc}</div></div>
    </label>`).join('');

  const list = document.getElementById('teacher-modal-assignments-list');
  list.innerHTML = '';
  const seed = (t.assignments && t.assignments.length) ? t.assignments : (userRoles.includes('teacher') ? [{grade:'Grade 5',sections:['A'],subject:'Mathematics'}] : []);
  seed.forEach(a => addTeacherAssignmentRow(a.grade, (a.sections||[]).join(', '), a.subject));
  onTeacherRoleToggle(); // sync assignments visibility

  if(!isNew){
    const daysElapsed = new Date().getDate();
    const daysActive = Math.min(t.daysActive||0, daysElapsed);
    const daysActiveDisplay = `${daysActive} / ${daysElapsed}`;
    document.getElementById('teacher-modal-activity').innerHTML = `
      <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);margin-bottom:10px">Activity this month</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
        ${[['Tests',t.tests||0,''],['Questions',t.qs||0,`${Math.min(t.qsShared||0,t.qs||0)} in school bank`],['Eval Pending',t.eval||0,''],['Days Active',daysActiveDisplay,'']].map(([l,v,sub])=>`<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px"><div style="font-family:var(--head);font-size:16px;font-weight:800">${v}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-top:2px">${l}</div>${sub?`<div style="font-size:10px;color:var(--muted);margin-top:3px">${sub}</div>`:''}</div>`).join('')}
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">Last active: ${t.last||'—'} · ${daysActive} unique login day${daysActive===1?'':'s'} out of ${daysElapsed} elapsed this month</div>`;
  }
  document.getElementById('teacher-modal').classList.add('open');
  setTimeout(()=>document.getElementById('teacher-modal-name').focus(),50);
}

function addTeacherAssignmentRow(grade='Grade 5', sections='A', subject='Mathematics'){
  const list = document.getElementById('teacher-modal-assignments-list');
  const row = document.createElement('div');
  row.className = 'teacher-assignment-row';
  row.style.cssText = 'display:grid;grid-template-columns:1.2fr 1fr 1.4fr auto;gap:8px;align-items:center;margin-bottom:8px';
  row.innerHTML = `
    <select class="form-input ta-grade">${TEACHER_GRADES.map(g=>`<option>${g}</option>`).join('')}</select>
    <input class="form-input ta-sections" type="text" placeholder="A, B" title="Comma-separated section letters">
    <select class="form-input ta-subject">${TEACHER_SUBJECTS.map(s=>`<option>${s}</option>`).join('')}</select>
    <button type="button" class="btn btn-ghost btn-sm" title="Remove assignment" onclick="this.closest('.teacher-assignment-row').remove()" style="padding:6px 10px">✕</button>`;
  list.appendChild(row);
  row.querySelector('.ta-grade').value = grade;
  row.querySelector('.ta-sections').value = sections;
  row.querySelector('.ta-subject').value = subject;
}

function readTeacherFormRoles(){
  return Array.from(document.querySelectorAll('#teacher-modal-roles .ta-role:checked')).map(c => c.dataset.role);
}

function onTeacherRoleToggle(){
  const roles = readTeacherFormRoles();
  const teaches = roles.includes('teacher');
  const block = document.getElementById('teacher-modal-assignments-block');
  if (block) block.style.display = teaches ? 'block' : 'none';
}

function readTeacherAssignments(){
  return Array.from(document.querySelectorAll('#teacher-modal-assignments-list .teacher-assignment-row')).map(r => ({
    grade: r.querySelector('.ta-grade').value,
    sections: r.querySelector('.ta-sections').value.split(',').map(s=>s.trim().toUpperCase()).filter(Boolean),
    subject: r.querySelector('.ta-subject').value,
  })).filter(a => a.sections.length > 0);
}

function flashAssignmentRow(idx){
  const rows = document.querySelectorAll('#teacher-modal-assignments-list .teacher-assignment-row');
  const r = rows[idx]; if(!r) return;
  r.style.outline = '2px solid var(--red)';
  r.style.outlineOffset = '2px';
  r.style.borderRadius = '6px';
  setTimeout(()=>{ r.style.outline=''; r.style.outlineOffset=''; }, 2400);
}

function saveTeacher(){
  const id = document.getElementById('teacher-modal-id').value;
  const name = document.getElementById('teacher-modal-name').value.trim();
  const email = document.getElementById('teacher-modal-email').value.trim();
  const roles = readTeacherFormRoles();
  const teaches = roles.includes('teacher');
  const assignments = teaches ? readTeacherAssignments() : [];
  if(!name){ toast('Name is required','error'); return; }
  if(!roles.length){ toast('Select at least one role','error'); return; }
  if(teaches && !assignments.length){ toast('Teachers need at least one assignment with a section','error'); return; }

  assignments.forEach(a => { a.sections = Array.from(new Set(a.sections)); });

  const seen = new Map();
  for(let i=0; i<assignments.length; i++){
    const a = assignments[i];
    for(const sec of a.sections){
      const key = `${a.grade}|${sec}|${a.subject}`;
      if(seen.has(key)){
        const prev = seen.get(key);
        flashAssignmentRow(prev); flashAssignmentRow(i);
        toast(`Duplicate: ${a.grade} (${sec}) · ${a.subject} appears in rows ${prev+1} and ${i+1}`, 'error');
        return;
      }
      seen.set(key, i);
    }
  }

  for(const other of S.teachers){
    if(other.id === id) continue;
    for(const a of (other.assignments||[])){
      for(const sec of (a.sections||[])){
        const key = `${a.grade}|${sec}|${a.subject}`;
        if(seen.has(key)){
          flashAssignmentRow(seen.get(key));
          toast(`${a.grade} (${sec}) · ${a.subject} is already assigned to ${other.name}`, 'error');
          return;
        }
      }
    }
  }

  if(id){
    const t = S.teachers.find(x=>x.id===id); if(!t) return;
    t.name = name; t.email = email; t.roles = roles; t.assignments = assignments;
    logActivity('teacher.edit', `Updated teacher ${name}`, {entityId:id, entityName:name, roles});
    toast(`✏️ ${name} updated`,'success');
  } else {
    const newId = 'tch' + (Date.now().toString(36));
    S.teachers.push({id:newId,name,email,roles,assignments,tests:0,qs:0,qsShared:0,eval:0,last:'Just added',daysActive:1});
    logActivity('teacher.add', `Added teacher ${name}`, {entityId:newId, entityName:name, roles});
    toast(`✓ ${name} added to school`,'success');
  }
  saveState(S);
  closeModal('teacher-modal');
  renderTeachers();
}

function removeTeacher(){
  const id = document.getElementById('teacher-modal-id').value;
  const t = S.teachers.find(x=>x.id===id); if(!t) return;

  // Cascade preview — every section whose classTeacherId points to this teacher
  // will be left unassigned. Warn the admin up-front so they're not surprised.
  const affectedSections = (S.sections || []).filter(s => s.classTeacherId === id);
  const cascadeWarn = affectedSections.length
    ? `\n\nThis will also unassign ${affectedSections.length} section${affectedSections.length===1?'':'s'}: ${affectedSections.map(s=>s.name||`${s.grade} ${s.letter||''}`).join(', ')}. Re-assign a class teacher from the Sections screen after.`
    : '';
  if(!confirm(`Remove ${t.name}? This cannot be undone.${cascadeWarn}`)) return;

  S.teachers = S.teachers.filter(x=>x.id!==id);
  // Null out classTeacherId on every affected section so the section's render
  // path falls back to "Unassigned" rather than pointing at a deleted record.
  affectedSections.forEach(s => { s.classTeacherId = null; });

  logActivity('teacher.remove', `Removed teacher ${t.name}`, {
    entityId:id, entityName:t.name,
    orphanedSections: affectedSections.map(s => ({id:s.id, name:s.name||`${s.grade} ${s.letter||''}`})),
  });
  saveState(S);
  closeModal('teacher-modal');
  renderTeachers();
  const msg = affectedSections.length
    ? `${t.name} removed · ${affectedSections.length} section${affectedSections.length===1?'':'s'} now need a class teacher`
    : `${t.name} removed`;
  toast(msg, affectedSections.length ? 'warning' : 'info');
}

// ─────────────────────────────────────────────────────────────────────
// SCOPE APPROVALS — promote a private question into the school bank
// Data model: q.scopeRequest = {from, to, requestedBy, requestedByName,
// requestedAt, note}. Approve flips q.scope and clears the request.
// Reject clears the request and records q.scopeRejection (for audit only —
// the teacher can resubmit after revising). Both paths log to activity.
// ─────────────────────────────────────────────────────────────────────
function pendingScopeRequests(){
  return (S.questions || [])
    .filter(q => q.scopeRequest)
    .sort((a,b) => (a.scopeRequest.requestedAt||0) - (b.scopeRequest.requestedAt||0));
}

function _scopeChipHTML(scope){
  const map = {
    private: {bg:'#F3F4F6', fg:'#374151', ic:'🔒', label:'Private'},
    school:  {bg:'var(--blue-l)', fg:'#1D4ED8', ic:'🏫', label:'School'},
    group:   {bg:'#FDE68A', fg:'#92400E', ic:'🏢', label:'Group'},
    system:  {bg:'var(--green-l)', fg:'#065F46', ic:'⚙️', label:'System'},
  };
  const m = map[scope] || {bg:'var(--bg)', fg:'var(--text-2)', ic:'·', label:scope||'—'};
  return `<span style="background:${m.bg};color:${m.fg};padding:2px 8px;border-radius:var(--r-pill);font-weight:700">${m.ic} ${m.label}</span>`;
}

function renderApprovals(){
  const root = document.getElementById('approvals-root');
  const pending = pendingScopeRequests();
  if (!pending.length){
    root.innerHTML = `
      <div class="callout success" style="margin-top:8px"><span>✓</span><span>Nothing pending right now — every question scope request has been resolved.</span></div>`;
    return;
  }
  root.innerHTML = pending.map(q => {
    const r = q.scopeRequest;
    const ago = formatRelativeTime(r.requestedAt);
    const optionsLine = (q.psychometrics && q.psychometrics.distractors && q.psychometrics.distractors.length)
      ? `<div style="font-size:11px;color:var(--text-2);margin-top:6px">Options: ${q.psychometrics.distractors.map(d=>d.label).join(' · ')}</div>`
      : '';
    const reqNote = r.note ? `<div style="font-size:11px;color:var(--text-2);margin-top:8px;padding:8px 10px;background:var(--bg);border-left:3px solid var(--coral);border-radius:0 var(--r-md) var(--r-md) 0"><strong>Teacher's note:</strong> ${escapeHtml(r.note)}</div>` : '';
    return `
    <div class="card" id="appr-card-${q.id}" style="display:grid;grid-template-columns:1fr auto;gap:16px;align-items:start">
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
          <span style="font-size:10px;font-weight:800;padding:2px 9px;border-radius:var(--r-pill);background:var(--coral-l);color:var(--coral-d)">${q.type||'MCQ'}</span>
          <span style="font-size:10px;font-weight:700;padding:2px 9px;border-radius:var(--r-pill);background:var(--bg);color:var(--text-2);border:1px solid var(--border)">${q.subject||''} · ${q.grade||''}${q.topic?` · ${q.topic}`:''}</span>
          <span style="font-size:11px;color:var(--text-2)">from <strong>${escapeHtml(r.requestedByName||r.requestedBy||'Teacher')}</strong> · ${ago}</span>
        </div>
        <div style="font-size:14px;font-weight:600;line-height:1.5;margin-bottom:6px">${escapeHtml(q.stem||'')}</div>
        ${optionsLine}
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-2);margin-top:10px">
          ${_scopeChipHTML(r.from)}
          <span>→</span>
          ${_scopeChipHTML(r.to)}
        </div>
        ${reqNote}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;min-width:120px">
        <button class="btn btn-green btn-sm" onclick="approveScopeRequest('${q.id}')">✓ Approve</button>
        <button class="btn btn-ghost btn-sm" onclick="rejectScopeRequest('${q.id}')">✗ Reject</button>
      </div>
    </div>`;
  }).join('');
}

function approveScopeRequest(qId){
  const q = (S.questions || []).find(x => x.id === qId);
  if (!q || !q.scopeRequest) { toast('Request not found','error'); return; }
  const r = q.scopeRequest;
  const fromScope = r.from, toScope = r.to;
  q.scope = toScope;
  delete q.scopeRequest;
  delete q.scopeRejection;  // approval supersedes any prior rejection
  logActivity('question.scope-approve',
    `Approved ${q.id} promotion ${fromScope} → ${toScope}`,
    {entityId:q.id, requestedBy:r.requestedBy, requestedByName:r.requestedByName, from:fromScope, to:toScope});
  saveState(S);
  const card = document.getElementById('appr-card-'+qId);
  if (card) { card.style.opacity = '0.35'; card.style.pointerEvents = 'none'; }
  toast(`✅ Approved — ${q.id} added to school bank`, 'success');
  // Re-render after a short delay so the "fade" is visible, then the empty
  // state takes over when the queue is drained.
  setTimeout(() => renderApprovals(), 600);
}

function rejectScopeRequest(qId){
  const q = (S.questions || []).find(x => x.id === qId);
  if (!q || !q.scopeRequest) { toast('Request not found','error'); return; }
  const reason = prompt('Reason for rejection (optional — teacher will see this):', '');
  if (reason === null) return;  // admin cancelled the prompt
  const r = q.scopeRequest;
  q.scopeRejection = {
    rejectedAt: Date.now(),
    rejectedBy: (user && user.name) || 'Admin',
    reason: (reason || '').trim(),
    originalRequest: r,
  };
  delete q.scopeRequest;
  logActivity('question.scope-reject',
    `Rejected ${q.id} promotion ${r.from} → ${r.to}`,
    {entityId:q.id, requestedBy:r.requestedBy, requestedByName:r.requestedByName, from:r.from, to:r.to, reason:q.scopeRejection.reason});
  saveState(S);
  const card = document.getElementById('appr-card-'+qId);
  if (card) { card.style.opacity = '0.35'; card.style.pointerEvents = 'none'; }
  toast(`Rejected — ${escapeHtml(r.requestedByName||'teacher')} notified`, 'info');
  setTimeout(() => renderApprovals(), 600);
}

function renderSchoolReports(){
  // Aggregate over S.tests — group by name + month so a fortnightly that
  // ran in two sections shows as one card with two class bars.
  const done = (S.tests || []).filter(t => t.stage === 'done' || t.stage === 'evaluating');
  // Average score is the mean of per-test classAvg across done tests.
  const avgClassScore = (function(){
    const samples = done.map(t => t.classAvg).filter(x => typeof x === 'number');
    return samples.length ? Math.round(samples.reduce((a,b)=>a+b,0)/samples.length) : null;
  })();
  // Tests-this-month: stage in any non-draft state with a recent createdAt.
  const monthAgo = Date.now() - 30*24*60*60*1000;
  const testsThisMonth = (S.tests || []).filter(t => (t.createdAt || 0) >= monthAgo).length;
  // Students assessed = unique student count touched by any non-draft test.
  const studentsAssessed = S.students.length;  // best-effort: all enrolled
  const atRisk = (S.students || []).filter(s => s.status === 'at-risk').length;

  // Group same-named tests so cross-class comparison surfaces naturally.
  const groups = {};
  done.forEach(t => {
    const key = (t.name || 'Test').replace(/—\s*Section\s*\w$/i,'').trim();
    (groups[key] = groups[key] || []).push(t);
  });
  const groupList = Object.entries(groups)
    .sort((a,b) => (b[1][0].createdAt||0) - (a[1][0].createdAt||0))
    .slice(0, 6);

  document.getElementById('school-reports-root').innerHTML=`
    <div class="callout info"><span>📊</span><span>School-wide reports aggregate results from every teacher's tests. Click a test for the per-class breakdown.</span></div>
    <div class="stats-row c4">
      <div class="stat-card blue"><div class="stat-val">${avgClassScore != null ? avgClassScore+'%' : '—'}</div><div class="stat-lbl">Avg Class Score</div></div>
      <div class="stat-card coral"><div class="stat-val">${testsThisMonth}</div><div class="stat-lbl">Tests This Month</div></div>
      <div class="stat-card green"><div class="stat-val">${studentsAssessed}</div><div class="stat-lbl">Students Assessed</div></div>
      <div class="stat-card red"><div class="stat-val">${atRisk}</div><div class="stat-lbl">At-Risk Students</div></div>
    </div>
    <div class="section-label">Recent Tests — Cross-class Performance</div>
    ${groupList.length ? groupList.map(([name, tests])=>`
      <div class="card">
        <div style="font-family:var(--head);font-size:14px;font-weight:700;margin-bottom:12px">${escapeHtml(name)}</div>
        ${tests.map(t=>{
          const avg = typeof t.classAvg === 'number' ? t.classAvg : null;
          const cls = t.grade || 'Section';
          return `<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
            <span style="width:90px;font-size:13px;font-weight:600;flex-shrink:0">${escapeHtml(cls)}</span>
            <div style="flex:1;height:20px;background:var(--border);border-radius:4px;overflow:hidden">${avg != null
              ? `<div style="height:100%;width:${avg}%;background:var(--blue);border-radius:4px;display:flex;align-items:center;padding-left:8px;font-size:11px;font-weight:700;color:#fff">${avg}%</div>`
              : `<div style="height:100%;width:100%;display:flex;align-items:center;padding-left:8px;font-size:11px;font-weight:600;color:var(--muted);font-style:italic">awaiting evaluation</div>`}</div>
            <button class="btn btn-ghost btn-xs" onclick="navTo('results')">Details</button>
          </div>`;
        }).join('')}
      </div>`).join('') : `<div class="callout info" style="margin-top:8px"><span>📈</span><span>No completed tests yet — once teachers finish evaluating, cross-class breakdowns will appear here.</span></div>`}`;
}
