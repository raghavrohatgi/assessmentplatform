/* ══════════════════════════════════════════════════════════════════════════
   PROFILE — the logged-in user's own account screen
   ────────────────────────────────────────────────────────────────────────
   Adapts to the user's roles:
     - Teacher    → assignments, activity this month
     - School Admin → school summary
     - System Admin   → platform summary
     - Student    → section, roll no, recent results
     - Dual role  → both blocks render in order
   Read-only by design — edits go through the existing teacher/student CRUD
   modals managed by school admin.
   Cross-file: relies on S, user, hasRole, roleLabel, navTo, toast (all global).
   ══════════════════════════════════════════════════════════════════════════ */

function renderProfile(){
  const root = document.getElementById('profile-root'); if (!root) return;
  const teacherRec = (typeof isTeacher === 'function' && isTeacher())
    ? S.teachers.find(t => t.id === user.id) : null;
  const studentRec = (typeof isStudent === 'function' && isStudent())
    ? S.students.find(s => s.id === user.id) : null;
  const roles = user.roles || [];

  root.innerHTML = `
    ${profileHeaderHtml()}
    ${profileBasicsHtml()}
    ${teacherRec ? profileTeacherHtml(teacherRec) : ''}
    ${studentRec ? profileStudentHtml(studentRec) : ''}
    ${roles.includes('school_admin') ? profileSchoolAdminHtml() : ''}
    ${roles.includes('system_admin') ? profileEIAdminHtml() : ''}
    ${profileFooterHtml()}
  `;
}

function profileHeaderHtml(){
  const roles = (user.roles || []).map(r => `<span style="background:rgba(255,255,255,.18);color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:var(--r-pill);backdrop-filter:blur(8px)">${roleLabel(r)}</span>`).join(' ');
  return `
    <div style="background:${user.avatarGradient||'linear-gradient(135deg,var(--coral),var(--coral-d))'};border-radius:var(--r-xl);padding:24px 28px;color:#fff;display:flex;align-items:center;gap:18px;margin-bottom:18px">
      <div style="width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;display:flex;align-items:center;justify-content:center;font-family:var(--head);font-weight:800;font-size:26px;flex-shrink:0;border:3px solid rgba(255,255,255,.3)">${user.initials||'??'}</div>
      <div style="flex:1;min-width:0">
        <div style="font-family:var(--head);font-size:24px;font-weight:800;margin-bottom:4px">${user.name || 'User'}</div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${roles}</div>
        <div style="font-size:12px;color:rgba(255,255,255,.75);margin-top:6px">${user.school || ''}${S.academicYear?` · Academic Year ${S.academicYear}`:''}</div>
      </div>
      <button class="btn btn-ghost btn-sm" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)" onclick="logout()">🚪 Sign out</button>
    </div>`;
}

function profileBasicsHtml(){
  return `
    <div class="card" style="margin-bottom:14px">
      <div style="font-family:var(--head);font-size:14px;font-weight:800;margin-bottom:12px">Account Details</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px">
        ${[
          ['Full Name', user.name || '—'],
          ['User ID', user.id || '—', 'mono'],
          ['Roles', (user.roles||[]).map(r=>roleLabel(r)).join(', ') || '—'],
          ['School', user.school || '—'],
        ].map(([label,value,style]) => `
          <div>
            <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em;font-family:var(--head)">${label}</div>
            <div style="font-size:14px;font-weight:600;margin-top:3px${style==='mono'?';font-family:var(--mono)':''}">${value}</div>
          </div>`).join('')}
      </div>
      <div style="margin-top:14px;font-size:11px;color:var(--muted);padding-top:10px;border-top:1px dashed var(--border)">Account details are managed by your school administrator. Contact them to update name, email, or assignments.</div>
    </div>`;
}

function profileTeacherHtml(t){
  const daysElapsed = new Date().getDate();
  const daysActive = Math.min(t.daysActive||0, daysElapsed);
  return `
    <div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div style="font-family:var(--head);font-size:14px;font-weight:800">👩‍🏫 Teaching</div>
        <span style="font-size:11px;color:var(--text-2)">${(t.assignments||[]).length} assignment${(t.assignments||[]).length===1?'':'s'}</span>
      </div>

      ${(t.assignments||[]).length ? `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
        ${t.assignments.map(a => `<div style="display:flex;align-items:center;gap:12px;padding:10px 14px;background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md)">
          <div style="width:36px;height:36px;border-radius:var(--r-md);background:var(--coral-l);color:var(--coral-d);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">📚</div>
          <div style="flex:1"><div style="font-size:13px;font-weight:700">${a.grade}${(a.sections||[]).length?` · Sections ${a.sections.join(', ')}`:''}</div><div style="font-size:11px;color:var(--text-2);margin-top:2px">${a.subject}</div></div>
        </div>`).join('')}
      </div>` : `<div style="font-size:12px;color:var(--muted);font-style:italic;margin-bottom:14px">No teaching assignments. Ask your school admin to add some.</div>`}

      ${t.email ? `<div style="font-size:11px;color:var(--text-2);margin-bottom:12px"><strong>Email:</strong> <span style="font-family:var(--mono)">${t.email}</span></div>` : ''}

      <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);margin-bottom:10px;padding-top:14px;border-top:1px solid var(--border)">Activity this month</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
        ${[
          ['Tests', t.tests||0, ''],
          ['Questions', t.qs||0, `${Math.min(t.qsShared||0, t.qs||0)} in school bank`],
          ['Eval Pending', t.eval||0, ''],
          ['Days Active', `${daysActive} / ${daysElapsed}`, ''],
        ].map(([l,v,sub]) => `<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px"><div style="font-family:var(--head);font-size:16px;font-weight:800">${v}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-top:2px">${l}</div>${sub?`<div style="font-size:10px;color:var(--muted);margin-top:3px">${sub}</div>`:''}</div>`).join('')}
      </div>
    </div>`;
}

function profileStudentHtml(s){
  const history = (s.sectionHistory || []).slice().reverse();
  return `
    <div class="card" style="margin-bottom:14px">
      <div style="font-family:var(--head);font-size:14px;font-weight:800;margin-bottom:14px">🎓 Student Details</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:14px">
        ${[
          ['Current Section', s.section || '—'],
          ['Roll No.', s.rollNo || '—', 'mono'],
          ['Email', s.email || '—', 'mono'],
          ['Status', s.status === 'graduated' ? '🎓 Graduated' : (s.status||'—').replace('-att',' attention').replace('-',' ')],
        ].map(([label,value,style]) => `
          <div>
            <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em;font-family:var(--head)">${label}</div>
            <div style="font-size:14px;font-weight:600;margin-top:3px${style==='mono'?';font-family:var(--mono)':''}">${value}</div>
          </div>`).join('')}
      </div>

      <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);margin-bottom:10px;padding-top:14px;border-top:1px solid var(--border)">Performance</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">
        ${[
          ['Tests Taken', s.tests||0],
          ['Average', s.avg ? `${s.avg}%` : '—'],
          ['Last Scores', (s.scores||[]).filter(x=>x!=null).slice(-3).map(x=>`${x}%`).join(' · ') || '—'],
        ].map(([l,v]) => `<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px"><div style="font-family:var(--head);font-size:16px;font-weight:800">${v}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-top:2px">${l}</div></div>`).join('')}
      </div>

      ${history.length ? `<div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);margin-bottom:8px;padding-top:14px;border-top:1px solid var(--border)">Section History</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${history.map(h => `<div style="display:flex;align-items:center;gap:10px;padding:6px 10px;background:var(--bg);border-radius:var(--r-md);font-size:12px"><span style="font-family:var(--mono);font-size:11px;color:var(--text-2)">${h.academicYear||'—'}</span><span style="color:var(--muted)">·</span><span style="font-weight:600">${h.section}</span></div>`).join('')}
        </div>` : ''}
    </div>`;
}

function profileSchoolAdminHtml(){
  const teacherCount = S.teachers.length;
  const studentCount = S.students.filter(s=>s.status!=='graduated').length;
  const sectionCount = (S.sections||[]).filter(s=>!s.archived).length;
  const annCount = (S.announcements||[]).length;
  return `
    <div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div style="font-family:var(--head);font-size:14px;font-weight:800">🛡️ School Administration</div>
        <button class="btn btn-ghost btn-sm" onclick="navTo('school-home')">Go to Admin Home →</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
        ${[
          ['Teachers', teacherCount, '👩‍🏫', 'teachers'],
          ['Students', studentCount, '🎓', 'students-admin'],
          ['Sections', sectionCount, '🏫', 'sections'],
          ['Announcements', annCount, '📣', 'announcements'],
        ].map(([l,v,ic,target]) => `<div onclick="navTo('${target}')" style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:12px;cursor:pointer;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'"><div style="font-size:18px;margin-bottom:4px">${ic}</div><div style="font-family:var(--head);font-size:18px;font-weight:800">${v}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">${l}</div></div>`).join('')}
      </div>
    </div>`;
}

function profileEIAdminHtml(){
  return `
    <div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div style="font-family:var(--head);font-size:14px;font-weight:800">⚙️ Platform Administration</div>
        <button class="btn btn-ghost btn-sm" onclick="navTo('system-home')">Go to System Home →</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">
        ${[
          ['Feature Flags', (S.flags||[]).length, '🔒', 'flags'],
          ['System Bank', '2,847', '✅', 'system-bank'],
        ].map(([l,v,ic,target]) => `<div onclick="navTo('${target}')" style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:12px;cursor:pointer;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'"><div style="font-size:18px;margin-bottom:4px">${ic}</div><div style="font-family:var(--head);font-size:18px;font-weight:800">${v}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">${l}</div></div>`).join('')}
      </div>
    </div>`;
}

function profileFooterHtml(){
  return `
    <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;background:var(--bg)">
      <div>
        <div style="font-size:13px;font-weight:700">Need to make changes?</div>
        <div style="font-size:11px;color:var(--text-2);margin-top:2px">Profile fields are managed by school administration. Sign out to switch personas.</div>
      </div>
      <button class="btn btn-danger btn-sm" onclick="logout()">🚪 Sign out</button>
    </div>`;
}
