/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — SECTIONS (first-class entity for class groupings)
   ────────────────────────────────────────────────────────────────────────
   Owns: renderSections (card grid), renderSectionDetail (drill-down),
         openSectionModal + saveSection + archiveSection (CRUD),
         openSectionFromCard (jumps to students-admin filtered).
   Helpers exposed for other modules:
         teachersInSection, studentsInSection, testsInSection.
   Cross-file: uses studentInitials, openStudentModal from admin-students.js
               (resolved at call time, not load time).
   ══════════════════════════════════════════════════════════════════════════ */

let _currentSectionId = null;

function teachersInSection(sectionName){
  // Returns [{teacher, subjects:[...]}] for teachers whose assignments include sectionName.
  const out = [];
  S.teachers.forEach(t => {
    const subjects = [];
    (t.assignments||[]).forEach(a => {
      (a.sections||[]).forEach(letter => {
        if (`${a.grade}${letter}` === sectionName) subjects.push(a.subject);
      });
    });
    if (subjects.length) out.push({teacher:t, subjects:Array.from(new Set(subjects))});
  });
  return out;
}

function studentsInSection(sectionName){
  return S.students.filter(s => s.section === sectionName);
}

function testsInSection(sectionName){
  return S.tests.filter(t => t.grade === sectionName);
}

function renderSections(){
  const root = document.getElementById('sections-root'); if (!root) return;
  const showArchived = window._sectionsShowArchived || false;
  const visible = (S.sections||[]).filter(s => showArchived || !s.archived);
  const active = (S.sections||[]).filter(s => !s.archived);
  const archived = (S.sections||[]).filter(s => s.archived);

  root.innerHTML = `
    <div class="stats-row c4" style="margin-bottom:16px">
      <div class="stat-card blue"><div class="stat-icon">🏫</div><div class="stat-val">${active.length}</div><div class="stat-lbl">Active Sections</div></div>
      <div class="stat-card coral"><div class="stat-icon">🎓</div><div class="stat-val">${S.students.filter(s=>active.some(sec=>sec.name===s.section)).length}</div><div class="stat-lbl">Enrolled Students</div></div>
      <div class="stat-card green"><div class="stat-icon">📋</div><div class="stat-val">${S.tests.filter(t=>active.some(sec=>sec.name===t.grade)).length}</div><div class="stat-lbl">Tests in Flight</div></div>
      <div class="stat-card amber"><div class="stat-icon">📦</div><div class="stat-val">${archived.length}</div><div class="stat-lbl">Archived</div></div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text-2);cursor:pointer">
        <input type="checkbox" ${showArchived?'checked':''} onchange="window._sectionsShowArchived=this.checked;renderSections()" style="width:16px;height:16px;accent-color:var(--coral)">
        Show archived sections
      </label>
      <button class="btn btn-coral btn-sm" onclick="openSectionModal(null)">+ Add Section</button>
    </div>

    ${visible.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px">
      ${visible.map(sec => {
        const ct = sec.classTeacherId ? S.teachers.find(t=>t.id===sec.classTeacherId) : null;
        const subTeachers = teachersInSection(sec.name);
        const studentCount = studentsInSection(sec.name).length;
        const liveTests = testsInSection(sec.name).filter(t=>t.stage==='live'||t.stage==='scheduled').length;
        const fill = sec.capacity ? Math.round(studentCount/sec.capacity*100) : 0;
        return `<div class="card" style="display:flex;flex-direction:column;gap:12px;cursor:pointer;${sec.archived?'opacity:.6':''}" onclick="navToSectionDetail('${sec.id}')" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
            <div>
              <div style="font-family:var(--head);font-size:18px;font-weight:800">${sec.name}</div>
              <div style="font-size:11px;color:var(--text-2);margin-top:2px">${sec.archived?'<span style="background:#F3F4F6;color:#374151;padding:2px 8px;border-radius:var(--r-pill);font-weight:700;font-size:10px">📦 Archived</span>':`${sec.grade} · Section ${sec.sectionLetter}`}</div>
            </div>
            <button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();openSectionModal('${sec.id}')">✏️ Edit</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--bg);border-radius:var(--r-md)">
            <div style="width:28px;height:28px;border-radius:50%;background:${ct?'var(--coral-l)':'#F3F4F6'};color:var(--coral-d);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700">${ct?ct.name.split(' ').map(p=>p[0]).join(''):'?'}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:11px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Class Teacher</div>
              <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ct?ct.name:'Unassigned'}</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
            <div><div style="font-family:var(--head);font-size:18px;font-weight:800">${studentCount}${sec.capacity?`<span style="font-size:11px;color:var(--text-2);font-weight:600">/${sec.capacity}</span>`:''}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase">Students</div></div>
            <div><div style="font-family:var(--head);font-size:18px;font-weight:800">${subTeachers.length}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase">Teachers</div></div>
            <div><div style="font-family:var(--head);font-size:18px;font-weight:800">${liveTests}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase">Tests</div></div>
          </div>
          ${sec.capacity?`<div style="height:6px;background:var(--border);border-radius:3px;overflow:hidden"><div style="height:100%;width:${Math.min(fill,100)}%;background:${fill>90?'var(--red)':fill>75?'var(--amber)':'var(--green)'}"></div></div>`:''}
          <div style="display:flex;gap:8px;margin-top:auto">
            <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();navToSectionDetail('${sec.id}')" style="flex:1">View details →</button>
            <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();openSectionFromCard('${sec.name}')" title="Filter Students list to this section">🎓 Roster</button>
          </div>
        </div>`;
      }).join('')}
    </div>` : `<div class="callout info"><span>🏫</span><span>No sections yet. Use <strong>+ Add Section</strong> to create one.</span></div>`}`;
}

function navToSectionDetail(id){ _currentSectionId = id; navTo('section-detail'); }

// Section card → students-admin filtered to that section
function openSectionFromCard(sectionName){
  window._studentFilterSection = sectionName;
  navTo('students-admin');
}

function renderSectionDetail(){
  const root = document.getElementById('section-detail-root'); if (!root) return;
  const sec = S.sections.find(s=>s.id===_currentSectionId);
  if (!sec) { root.innerHTML = `<div class="callout error" style="margin:24px"><span>⚠️</span><span>Section not found. <a onclick="navTo('sections')" style="cursor:pointer;text-decoration:underline">Back to Sections</a></span></div>`; return; }

  const ct = sec.classTeacherId ? S.teachers.find(t=>t.id===sec.classTeacherId) : null;
  const subTeachers = teachersInSection(sec.name);
  const students = studentsInSection(sec.name);
  const tests = testsInSection(sec.name);
  const liveTests = tests.filter(t=>t.stage==='live'||t.stage==='scheduled');
  const pastTests = tests.filter(t=>t.stage==='done'||t.stage==='evaluating');
  const avgPerf = students.filter(s=>s.avg).length ? Math.round(students.filter(s=>s.avg).reduce((a,s)=>a+s.avg,0)/students.filter(s=>s.avg).length) : null;
  const atRisk = students.filter(s=>s.status==='at-risk').length;

  root.innerHTML = `
    <div class="page-hdr">
      <div>
        <div class="page-title">${sec.name}${sec.archived?' <span style="background:#F3F4F6;color:#374151;padding:3px 10px;border-radius:var(--r-pill);font-size:11px;font-weight:700;margin-left:8px">📦 Archived</span>':''}</div>
        <div class="page-sub">${sec.grade} · Section ${sec.sectionLetter}${sec.capacity?` · Capacity ${sec.capacity}`:''}</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="openSectionModal('${sec.id}')">✏️ Edit Section</button>
    </div>

    <div class="stats-row c4">
      <div class="stat-card blue"><div class="stat-icon">🎓</div><div class="stat-val">${students.length}</div><div class="stat-lbl">Students</div>${sec.capacity?`<div class="stat-sub">${sec.capacity-students.length} seats free</div>`:''}</div>
      <div class="stat-card coral"><div class="stat-icon">👩‍🏫</div><div class="stat-val">${subTeachers.length}</div><div class="stat-lbl">Subject Teachers</div></div>
      <div class="stat-card green"><div class="stat-icon">📊</div><div class="stat-val">${avgPerf?avgPerf+'%':'—'}</div><div class="stat-lbl">Class Avg</div></div>
      <div class="stat-card ${atRisk?'red':'green'}"><div class="stat-icon">${atRisk?'⚠️':'✅'}</div><div class="stat-val">${atRisk}</div><div class="stat-lbl">At-Risk</div></div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px">
      <div class="card" style="display:flex;flex-direction:column;gap:10px">
        <div style="font-family:var(--head);font-size:14px;font-weight:700">Teaching Team</div>
        ${ct ? `<div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--coral-l);border-radius:var(--r-md)">
          <div style="width:36px;height:36px;border-radius:50%;background:var(--coral);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700">${ct.name.split(' ').map(p=>p[0]).join('')}</div>
          <div style="flex:1"><div style="font-size:13px;font-weight:700">${ct.name}</div><div style="font-size:11px;color:var(--coral-d);font-weight:700">⭐ Class Teacher</div></div>
        </div>` : '<div style="font-size:12px;color:var(--muted);font-style:italic;padding:8px">No class teacher assigned</div>'}
        ${subTeachers.filter(t=>t.teacher.id!==sec.classTeacherId).map(({teacher,subjects}) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--r-md)">
          <div style="width:32px;height:32px;border-radius:50%;background:var(--blue-l);color:#1D4ED8;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700">${teacher.name.split(' ').map(p=>p[0]).join('')}</div>
          <div style="flex:1"><div style="font-size:13px;font-weight:600">${teacher.name}</div><div style="font-size:11px;color:var(--text-2)">${subjects.join(' · ')}</div></div>
        </div>`).join('')}
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="font-family:var(--head);font-size:14px;font-weight:700">Recent Tests</div>
          <span style="font-size:11px;color:var(--text-2)">${liveTests.length} active · ${pastTests.length} past</span>
        </div>
        ${tests.length ? tests.slice(0,5).map(t => `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--r-md)">
          <span class="stage-badge ${t.stage}" style="flex-shrink:0">${t.stage}</span>
          <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.name}</div><div style="font-size:10px;color:var(--text-2)">${t.qCount} questions · ${t.duration} min</div></div>
        </div>`).join('') : '<div style="font-size:12px;color:var(--muted);font-style:italic;padding:8px">No tests yet</div>'}
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div style="font-family:var(--head);font-size:14px;font-weight:700">Roster (${students.length})</div>
        <button class="btn btn-ghost btn-sm" onclick="window._studentFilterSection='${sec.name}';navTo('students-admin')">Manage roster →</button>
      </div>
      ${students.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px">
        ${students.map(s => `<div onclick="openStudentModal('${s.id}')" style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--r-md);cursor:pointer" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
          <div style="width:28px;height:28px;border-radius:50%;background:${s.color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0">${s.initials||studentInitials(s.name)}</div>
          <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${s.name}</div><div style="font-size:10px;color:var(--text-2);font-family:var(--mono)">${s.rollNo?'#'+s.rollNo+' · ':''}${s.avg?s.avg+'%':'—'}</div></div>
        </div>`).join('')}
      </div>` : '<div class="callout info"><span>🎓</span><span>No students enrolled yet.</span></div>'}
    </div>
  `;
}

function openSectionModal(id){
  const isNew = !id;
  const sec = isNew ? {id:'',grade:'Grade 5',sectionLetter:'',classTeacherId:'',capacity:32,archived:false} : S.sections.find(x=>x.id===id);
  if (!sec) { toast('Section not found','error'); return; }
  document.getElementById('section-modal-title').textContent = isNew ? 'Add Section' : (sec.archived?'Edit Archived Section':'Edit Section');
  document.getElementById('section-modal-id').value = sec.id;
  document.getElementById('section-modal-grade').value = sec.grade;
  document.getElementById('section-modal-letter').value = sec.sectionLetter;
  document.getElementById('section-modal-capacity').value = sec.capacity || '';
  const teacherSel = document.getElementById('section-modal-teacher');
  teacherSel.innerHTML = `<option value="">— Unassigned —</option>` + S.teachers.filter(t=>(t.roles||['teacher']).includes('teacher')).map(t => `<option value="${t.id}" ${t.id===sec.classTeacherId?'selected':''}>${t.name}</option>`).join('');
  document.getElementById('section-modal-archive').style.display = (isNew || sec.archived) ? 'none' : 'inline-flex';
  document.getElementById('section-modal-save').textContent = isNew ? 'Add Section' : 'Save Changes';

  const meta = document.getElementById('section-modal-meta');
  if (isNew) {
    meta.style.display = 'none';
  } else {
    const studentCount = studentsInSection(sec.name).length;
    const teacherCount = teachersInSection(sec.name).length;
    meta.style.display = 'block';
    meta.innerHTML = `
      <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);margin-bottom:10px">Current Stats</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${[['Students',studentCount],['Teachers',teacherCount],['Tests',testsInSection(sec.name).length]].map(([l,v])=>`<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px"><div style="font-family:var(--head);font-size:16px;font-weight:800">${v}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-top:2px">${l}</div></div>`).join('')}
      </div>`;
  }
  document.getElementById('section-modal').classList.add('open');
  setTimeout(()=>document.getElementById('section-modal-letter').focus(),50);
}

function saveSection(){
  const id = document.getElementById('section-modal-id').value;
  const grade = document.getElementById('section-modal-grade').value;
  const rawLetter = document.getElementById('section-modal-letter').value.trim().replace(/\s+/g, ' ');
  const classTeacherId = document.getElementById('section-modal-teacher').value || null;
  const capacityRaw = document.getElementById('section-modal-capacity').value;
  const capacity = capacityRaw ? parseInt(capacityRaw,10) : null;
  if (!rawLetter) { toast('Section name is required','error'); return; }
  // Allow 1 to 2 alphanumeric "words" — e.g. "A", "5A", "AA", "Blue Hawks"
  if (!/^[A-Za-z0-9]+( [A-Za-z0-9]+)?$/.test(rawLetter)) { toast('Section name must be 1–2 words (letters/numbers), e.g. "A" or "Blue Hawks"','error'); return; }
  if (rawLetter.length > 25) { toast('Section name too long (max 25 characters)','error'); return; }
  if (capacity !== null && (isNaN(capacity) || capacity < 1 || capacity > 60)) { toast('Capacity must be between 1 and 60','error'); return; }

  // Single-word identifier → uppercase ("A", "AA", "5A"); multi-word → preserve as typed ("Blue Hawks")
  const letter = rawLetter.includes(' ') ? rawLetter : rawLetter.toUpperCase();
  // Single letter joins directly ("Grade 5A"); anything longer gets a space ("Grade 5 AA", "Grade 5 Blue Hawks")
  const name = letter.length === 1 ? `${grade}${letter}` : `${grade} ${letter}`;
  const dup = S.sections.find(x => x.id!==id && x.name.toLowerCase()===name.toLowerCase());
  if (dup) { toast(`Section "${name}" already exists`,'error'); return; }

  if (id) {
    const sec = S.sections.find(x=>x.id===id); if (!sec) return;
    const oldName = sec.name;
    sec.grade = grade; sec.sectionLetter = letter; sec.name = name; sec.classTeacherId = classTeacherId; sec.capacity = capacity;
    // Cascade rename: students + tests referencing the old name move to the new name
    if (oldName !== name) {
      S.students.forEach(s => { if (s.section === oldName) s.section = name; });
      S.tests.forEach(t => { if (t.grade === oldName) t.grade = name; });
    }
    logActivity('section.edit', `Updated section ${name}${oldName!==name?` (renamed from ${oldName})`:''}`, {entityId:id, entityName:name});
    toast(`✏️ ${name} updated`,'success');
  } else {
    const newId = 'sec' + Date.now().toString(36);
    S.sections.push({id:newId, grade, sectionLetter:letter, name, classTeacherId, capacity, archived:false});
    logActivity('section.add', `Created section ${name}`, {entityId:newId, entityName:name});
    toast(`✓ ${name} created`,'success');
  }
  saveState(S);
  closeModal('section-modal');
  renderSections();
}

function archiveSection(){
  const id = document.getElementById('section-modal-id').value;
  const sec = S.sections.find(x=>x.id===id); if (!sec) return;
  const studentCount = studentsInSection(sec.name).length;
  const msg = studentCount
    ? `Archive ${sec.name}?\n\n${studentCount} student${studentCount===1?' is':'s are'} still enrolled. After archiving:\n  • Their records stay intact (no data loss)\n  • ${sec.name} disappears from filters, dropdowns, and stats by default\n  • You can unarchive any time to bring it back\n\nIf you meant to move them first, cancel and use Bulk Transfer.`
    : `Archive ${sec.name}?\n\nThe section has no enrolled students. You can unarchive it later if needed.`;
  if (!confirm(msg)) return;
  sec.archived = true;
  logActivity('section.archive', `Archived section ${sec.name}`, {entityId:id, entityName:sec.name, studentCount});
  saveState(S);
  closeModal('section-modal');
  renderSections();
  toast(studentCount
    ? `📦 ${sec.name} archived · ${studentCount} student${studentCount===1?'':'s'} kept on roster (hidden from active views)`
    : `📦 ${sec.name} archived`, 'info');
}
