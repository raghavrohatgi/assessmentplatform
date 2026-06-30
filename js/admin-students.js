/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — STUDENTS (roster management for school admin)
   ────────────────────────────────────────────────────────────────────────
   Owns: renderStudentsAdmin (with section-context banner when filtered),
         openStudentModal + saveStudent + removeStudent (CRUD),
         openBulkImportModal + parseBulkRoster + runBulkImport.
   Constants: STUDENT_COLOR_PALETTE.
   Helpers:   studentInitials, allSchoolSections.
   Cross-file: uses teachersInSection / testsInSection from admin-sections.js
               (resolved at call time, not load time).
   ══════════════════════════════════════════════════════════════════════════ */

const STUDENT_COLOR_PALETTE = ['#F47C57','#4A8FE7','#7C3AED','#10B981','#F59E0B','#EF4444','#8B5CF6','#6B7280','#0EA5E9','#EC4899'];

function studentInitials(name){
  const parts = (name||'').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '??';
  if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
}

function allSchoolSections(){
  // Sections derived from teacher assignments + existing student records, deduped.
  const set = new Set();
  S.teachers.forEach(t => (t.assignments||[]).forEach(a => (a.sections||[]).forEach(s => set.add(`${a.grade}${s}`))));
  S.students.forEach(s => s.section && set.add(s.section));
  return Array.from(set).sort();
}

function renderStudentsAdmin(){
  const root = document.getElementById('students-admin-root'); if (!root) return;
  const sections = allSchoolSections();
  const currentFilter = window._studentFilterSection || '__all';
  const showGraduated = !!window._studentShowGraduated;
  const focusedSection = currentFilter === '__all' ? null : (S.sections||[]).find(s => s.name === currentFilter);
  const studentsAfterGradFilter = showGraduated ? S.students : S.students.filter(s => s.status !== 'graduated');
  const visible = currentFilter === '__all' ? studentsAfterGradFilter : studentsAfterGradFilter.filter(s => s.section === currentFilter);
  const bySection = sections.reduce((m,sec) => (m[sec] = studentsAfterGradFilter.filter(s=>s.section===sec).length, m), {});
  const gradCount = S.students.filter(s=>s.status==='graduated').length;

  // Section context header (shown only when filtered to a specific section)
  let sectionContextHtml = '';
  if (focusedSection) {
    const ct = focusedSection.classTeacherId ? S.teachers.find(t=>t.id===focusedSection.classTeacherId) : null;
    const subTeachers = teachersInSection(focusedSection.name);
    const tests = testsInSection(focusedSection.name);
    const liveTests = tests.filter(t=>t.stage==='live'||t.stage==='scheduled').length;
    const fill = focusedSection.capacity ? Math.round(visible.length/focusedSection.capacity*100) : 0;
    sectionContextHtml = `
      <div style="background:linear-gradient(135deg,var(--coral-l),var(--blue-l));border:1.5px solid var(--border);border-radius:var(--r-lg);padding:18px 22px;margin-bottom:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
          <div style="flex:1;min-width:200px">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">
              <span style="font-family:var(--head);font-size:20px;font-weight:800">${focusedSection.name}</span>
              ${focusedSection.archived?'<span style="background:#F3F4F6;color:#374151;padding:2px 8px;border-radius:var(--r-pill);font-weight:700;font-size:10px">📦 Archived</span>':''}
            </div>
            <div style="font-size:12px;color:var(--text-2)">${focusedSection.grade} · Section ${focusedSection.sectionLetter}${focusedSection.capacity?` · ${visible.length}/${focusedSection.capacity} enrolled (${fill}% full)`:''}</div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="window._studentFilterSection='__all';renderStudentsAdmin()">← All sections</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:14px">
          <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px">
            <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Class Teacher</div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
              <div style="width:26px;height:26px;border-radius:50%;background:${ct?'var(--coral)':'var(--muted)'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;flex-shrink:0">${ct?ct.name.split(' ').map(p=>p[0]).join(''):'?'}</div>
              <div style="font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ct?ct.name:'Unassigned'}</div>
            </div>
          </div>
          <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px">
            <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Subject Teachers</div>
            <div style="font-family:var(--head);font-size:16px;font-weight:800;margin-top:4px">${subTeachers.length}</div>
            <div style="font-size:10px;color:var(--text-2);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${subTeachers.slice(0,3).map(t=>t.teacher.name.split(' ')[0]).join(', ')}${subTeachers.length>3?` +${subTeachers.length-3}`:''}</div>
          </div>
          <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px">
            <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Tests</div>
            <div style="font-family:var(--head);font-size:16px;font-weight:800;margin-top:4px">${tests.length}</div>
            <div style="font-size:10px;color:var(--text-2);margin-top:2px">${liveTests} live/scheduled · ${tests.length-liveTests} past</div>
          </div>
          <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px">
            <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Performance</div>
            <div style="font-family:var(--head);font-size:16px;font-weight:800;margin-top:4px">${(()=>{const w=visible.filter(s=>s.avg);return w.length?Math.round(w.reduce((a,s)=>a+s.avg,0)/w.length)+'%':'—';})()}</div>
            <div style="font-size:10px;color:var(--text-2);margin-top:2px">${visible.filter(s=>s.status==='at-risk').length} at-risk · ${visible.filter(s=>s.status==='needs-att').length} needs attention</div>
          </div>
        </div>
      </div>
    `;
  }

  root.innerHTML = `
    ${focusedSection ? sectionContextHtml : `<div class="stats-row c4" style="margin-bottom:16px">
      <div class="stat-card blue"><div class="stat-icon">🎓</div><div class="stat-val">${S.students.length}</div><div class="stat-lbl">Total Students</div></div>
      <div class="stat-card coral"><div class="stat-icon">🏫</div><div class="stat-val">${sections.length}</div><div class="stat-lbl">Sections</div></div>
      <div class="stat-card amber"><div class="stat-icon">⚠️</div><div class="stat-val">${S.students.filter(s=>s.status==='at-risk').length}</div><div class="stat-lbl">At-Risk</div></div>
      <div class="stat-card green"><div class="stat-icon">✅</div><div class="stat-val">${S.students.filter(s=>s.email).length}</div><div class="stat-lbl">With Login</div></div>
    </div>`}

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;gap:12px;flex-wrap:wrap">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <select class="filter-select" onchange="window._studentFilterSection=this.value;renderStudentsAdmin()">
          <option value="__all" ${currentFilter==='__all'?'selected':''}>All Sections (${S.students.length})</option>
          ${sections.map(sec => `<option value="${sec}" ${currentFilter===sec?'selected':''}>${sec} (${bySection[sec]||0})</option>`).join('')}
        </select>
        <span style="font-size:12px;color:var(--text-2)">Showing <strong style="color:var(--text)">${visible.length}</strong> student${visible.length===1?'':'s'}${focusedSection?` in <strong style="color:var(--text)">${focusedSection.name}</strong>`:''}</span>
        ${gradCount ? `<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-2);cursor:pointer;padding-left:8px;border-left:1px solid var(--border);margin-left:4px">
          <input type="checkbox" ${showGraduated?'checked':''} onchange="window._studentShowGraduated=this.checked;renderStudentsAdmin()" style="width:14px;height:14px;accent-color:var(--coral)">
          Show graduated (${gradCount})
        </label>`:''}
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" onclick="toggleBulkTransferMode()" id="bulk-xfer-btn">${window._bulkXferMode ? '✕ Cancel transfer' : '↔ Bulk Transfer'}</button>
        <button class="btn btn-ghost btn-sm" onclick="openBulkImportModal()">📋 Bulk Import${focusedSection?` to ${focusedSection.name}`:''}</button>
        <button class="btn btn-coral btn-sm" onclick="openStudentModal(null)">+ Add Student${focusedSection?` to ${focusedSection.name}`:''}</button>
      </div>
    </div>

    ${window._bulkXferMode ? renderBulkTransferBar(visible, sections, currentFilter) : ''}

    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);overflow:hidden">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr>${(window._bulkXferMode ? ['','Student','Section','Roll No.','Email','Avg','Status'] : ['Student','Section','Roll No.','Email','Avg','Status','']).map(h=>`<th style="padding:10px 14px;background:var(--bg);border-bottom:2px solid var(--border);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);text-align:left">${h}</th>`).join('')}</tr></thead>
        <tbody>${visible.length ? visible.map(s => {
          const checked = (window._bulkXferSel || new Set()).has(s.id);
          if (window._bulkXferMode) {
            return `<tr>
              <td style="padding:10px 14px;border-bottom:1px solid var(--border);width:30px"><input type="checkbox" data-sid="${s.id}" ${checked?'checked':''} onchange="toggleBulkXferRow(this)" style="width:16px;height:16px;accent-color:var(--coral)"></td>
              <td style="padding:10px 14px;border-bottom:1px solid var(--border)"><div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:50%;background:${s.color||'#6B7280'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0">${s.initials||studentInitials(s.name)}</div><div style="font-weight:700">${s.name}</div></div></td>
              <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${s.section||'—'}</td>
              <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-family:var(--mono);font-size:12px;color:var(--text-2)">${s.rollNo||'—'}</td>
              <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-size:12px;color:var(--text-2)">${s.email||'<span style="color:var(--muted);font-style:italic">no login</span>'}</td>
              <td style="padding:10px 14px;border-bottom:1px solid var(--border)">${s.avg ? `<span style="font-weight:700">${s.avg}%</span>` : '—'}</td>
              <td style="padding:10px 14px;border-bottom:1px solid var(--border)">${s.status === 'graduated' ? `<span style="background:#E0E7FF;color:#3730A3;font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill)">🎓 Graduated</span>` : s.status ? `<span class="student-status ${s.status}">${s.status.replace('-att',' attention').replace('-',' ')}</span>` : '—'}</td>
            </tr>`;
          }
          return `<tr style="cursor:pointer" onclick="openStudentModal('${s.id}')" onmouseover="this.querySelectorAll('td').forEach(td=>td.style.background='#FAFAFA')" onmouseout="this.querySelectorAll('td').forEach(td=>td.style.background='')">
            <td style="padding:10px 14px;border-bottom:1px solid var(--border)"><div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:50%;background:${s.color||'#6B7280'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0">${s.initials||studentInitials(s.name)}</div><div style="font-weight:700">${s.name}</div></div></td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text-2)">${s.section||'—'}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-family:var(--mono);font-size:12px;color:var(--text-2)">${s.rollNo||'—'}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);font-size:12px;color:var(--text-2)">${s.email||'<span style="color:var(--muted);font-style:italic">no login</span>'}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border)">${s.avg ? `<span style="font-weight:700">${s.avg}%</span>` : '—'}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border)">${s.status === 'graduated' ? `<span style="background:#E0E7FF;color:#3730A3;font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill)">🎓 Graduated</span>` : s.status ? `<span class="student-status ${s.status}">${s.status.replace('-att',' attention').replace('-',' ')}</span>` : '—'}</td>
            <td style="padding:10px 14px;border-bottom:1px solid var(--border);text-align:right;color:var(--text-2)">✏️</td>
          </tr>`;
        }).join('') : `<tr><td colspan="${window._bulkXferMode?7:7}" style="padding:32px;text-align:center;color:var(--muted);font-style:italic">No students in this section yet. Use <strong style="color:var(--text)">+ Add Student</strong> or <strong style="color:var(--text)">Bulk Import</strong> to get started.</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

// Bulk-transfer mode: an admin checks a set of student rows and picks a
// target section. Validation borrows the same capacity check used by
// section-promote. Logged as student.bulkTransfer for the activity log.
function renderBulkTransferBar(visible, sections, currentFilter){
  const sel = window._bulkXferSel || new Set();
  const selCount = sel.size;
  return `
    <div style="background:linear-gradient(135deg,var(--coral-l),#FFF8F5);border:1.5px solid var(--coral);border-radius:var(--r-lg);padding:12px 16px;margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:200px;font-size:13px"><strong>${selCount}</strong> selected${currentFilter !== '__all' ? ` in ${currentFilter}` : ''} · pick a destination section to move them</div>
      <select id="bulk-xfer-target" class="filter-select">
        <option value="">— Move to… —</option>
        ${sections.filter(s => s !== currentFilter || currentFilter === '__all').map(s => `<option value="${s}">${s}</option>`).join('')}
      </select>
      <button class="btn btn-ghost btn-sm" onclick="selectAllBulkXfer()">Select all visible</button>
      <button class="btn btn-coral btn-sm" onclick="executeBulkTransfer()" ${selCount===0?'disabled':''}>Move ${selCount}</button>
    </div>`;
}

function toggleBulkTransferMode(){
  window._bulkXferMode = !window._bulkXferMode;
  window._bulkXferSel = new Set();
  renderStudentsAdmin();
}

function toggleBulkXferRow(cb){
  if (!window._bulkXferSel) window._bulkXferSel = new Set();
  const sid = cb.dataset.sid;
  if (cb.checked) window._bulkXferSel.add(sid); else window._bulkXferSel.delete(sid);
  // Cheap full re-render so the counter + button-enable state stay in sync.
  // Re-render preserves the checkbox state from the Set, so no visual flicker.
  renderStudentsAdmin();
}

function selectAllBulkXfer(){
  if (!window._bulkXferSel) window._bulkXferSel = new Set();
  document.querySelectorAll('input[type=checkbox][data-sid]').forEach(cb => {
    window._bulkXferSel.add(cb.dataset.sid);
  });
  renderStudentsAdmin();
}

function executeBulkTransfer(){
  const target = document.getElementById('bulk-xfer-target').value;
  if (!target) { toast('Pick a destination section','warning'); return; }
  const sel = window._bulkXferSel || new Set();
  if (!sel.size) { toast('No students selected','warning'); return; }

  // Capacity guard — same logic as section-promote. Warn but allow override
  // (admin may want to over-allocate temporarily during a transfer window).
  const targetSec = (S.sections || []).find(s => s.name === target);
  const targetCurrent = S.students.filter(s => s.section === target).length;
  if (targetSec && targetSec.capacity) {
    const projected = targetCurrent + sel.size;
    if (projected > targetSec.capacity) {
      if (!confirm(`${target} has capacity ${targetSec.capacity}; this transfer will leave it at ${projected}. Continue anyway?`)) return;
    }
  }

  const moved = [];
  S.students.forEach(s => {
    if (sel.has(s.id)) {
      const from = s.section;
      s.section = target;
      moved.push({id:s.id, name:s.name, from});
    }
  });
  logActivity('student.bulkTransfer', `Moved ${moved.length} student${moved.length===1?'':'s'} to ${target}`,
    {target, count:moved.length, moved});
  saveState(S);
  window._bulkXferMode = false;
  window._bulkXferSel = new Set();
  renderStudentsAdmin();
  toast(`✓ Moved ${moved.length} student${moved.length===1?'':'s'} to ${target}`, 'success');
}

function openStudentModal(id){
  const isNew = !id;
  // When adding from a filtered students-admin view, default the section to the filter.
  const filterCtx = (window._studentFilterSection && window._studentFilterSection !== '__all') ? window._studentFilterSection : null;
  const defaultSection = filterCtx || allSchoolSections()[0] || 'Grade 5A';
  const s = isNew ? {id:'',name:'',section:defaultSection,rollNo:'',email:''} : S.students.find(x=>x.id===id);
  if(!s){ toast('Student not found','error'); return; }
  document.getElementById('student-modal-title').textContent = isNew ? 'Add Student' : 'Edit Student';
  document.getElementById('student-modal-id').value = s.id;
  document.getElementById('student-modal-name').value = s.name;
  document.getElementById('student-modal-roll').value = s.rollNo || '';
  document.getElementById('student-modal-email').value = s.email || '';
  document.getElementById('student-modal-remove').style.display = isNew ? 'none' : 'inline-flex';
  document.getElementById('student-modal-save').textContent = isNew ? 'Add Student' : 'Save Changes';

  const sectionSel = document.getElementById('student-modal-section');
  const sections = allSchoolSections();
  sectionSel.innerHTML = sections.map(sec => `<option ${sec===s.section?'selected':''}>${sec}</option>`).join('');
  if (!sections.length) sectionSel.innerHTML = `<option>Grade 5A</option>`;

  const meta = document.getElementById('student-modal-meta');
  if (isNew) {
    meta.style.display = 'none';
  } else {
    meta.style.display = 'block';
    meta.innerHTML = `
      <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.06em;font-family:var(--head);margin-bottom:10px">Performance summary</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${[['Tests',s.tests||0],['Average',s.avg?s.avg+'%':'—'],['Status',(s.status||'—').replace('-att',' attention').replace('-',' ')]].map(([l,v])=>`<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px"><div style="font-family:var(--head);font-size:16px;font-weight:800">${v}</div><div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-top:2px">${l}</div></div>`).join('')}
      </div>`;
  }
  document.getElementById('student-modal').classList.add('open');
  setTimeout(()=>document.getElementById('student-modal-name').focus(),50);
}

function saveStudent(){
  const id = document.getElementById('student-modal-id').value;
  const name = document.getElementById('student-modal-name').value.trim();
  const section = document.getElementById('student-modal-section').value.trim();
  const rollNo = document.getElementById('student-modal-roll').value.trim();
  const email = document.getElementById('student-modal-email').value.trim();

  if(!name){ toast('Name is required','error'); return; }
  if(!section){ toast('Section is required','error'); return; }
  if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ toast('Invalid email format','error'); return; }

  // Context mismatch warning: user is filtered to one section but saving to a different one
  const filterCtx = (window._studentFilterSection && window._studentFilterSection !== '__all') ? window._studentFilterSection : null;
  if (filterCtx && section !== filterCtx) {
    if (!confirm(`You're viewing ${filterCtx} but this form has section set to ${section}. Continue saving to ${section}?`)) return;
  }

  // Uniqueness checks (excluding self when editing)
  if (rollNo) {
    const clash = S.students.find(x => x.id!==id && x.section===section && x.rollNo===rollNo);
    if (clash) { toast(`Roll No. ${rollNo} already used in ${section} by ${clash.name}`, 'error'); return; }
  }
  if (email) {
    const clash = S.students.find(x => x.id!==id && x.email && x.email.toLowerCase()===email.toLowerCase());
    if (clash) { toast(`Email already used by ${clash.name}`, 'error'); return; }
  }

  if(id){
    const st = S.students.find(x=>x.id===id); if(!st) return;
    const sectionChanged = st.section !== section;
    st.name = name; st.section = section; st.rollNo = rollNo; st.email = email;
    st.initials = studentInitials(name);
    logActivity(sectionChanged?'student.transfer':'student.edit', sectionChanged?`Transferred ${name} to ${section}`:`Updated student ${name}`, {entityId:id, entityName:name, section});
    toast(`✏️ ${name} updated`,'success');
  } else {
    const newId = 's' + (Date.now().toString(36));
    S.students.push({
      id:newId, name, section, rollNo, email,
      initials: studentInitials(name),
      color: STUDENT_COLOR_PALETTE[S.students.length % STUDENT_COLOR_PALETTE.length],
      status: 'on-track', avg: 0, tests: 0, scores: [],
    });
    logActivity('student.add', `Added student ${name} to ${section}`, {entityId:newId, entityName:name, section});
    toast(`✓ ${name} added to ${section}`,'success');
  }
  saveState(S);
  closeModal('student-modal');
  renderStudentsAdmin();
}

function removeStudent(){
  const id = document.getElementById('student-modal-id').value;
  const s = S.students.find(x=>x.id===id); if(!s) return;
  if(!confirm(`Remove ${s.name} from ${s.section}? This cannot be undone.`)) return;
  S.students = S.students.filter(x=>x.id!==id);
  logActivity('student.remove', `Removed ${s.name} from ${s.section}`, {entityId:id, entityName:s.name, section:s.section});
  saveState(S);
  closeModal('student-modal');
  renderStudentsAdmin();
  toast(`${s.name} removed`,'info');
}

function openBulkImportModal(){
  const sectionSel = document.getElementById('bulk-section');
  const sections = allSchoolSections();
  const filterCtx = (window._studentFilterSection && window._studentFilterSection !== '__all') ? window._studentFilterSection : null;
  sectionSel.innerHTML = sections.length
    ? sections.map(sec => `<option ${filterCtx===sec?'selected':''}>${sec}</option>`).join('')
    : `<option>Grade 5A</option>`;
  document.getElementById('bulk-text').value = '';
  document.getElementById('bulk-preview').innerHTML = filterCtx
    ? `<div class="callout info" style="margin-top:10px"><span>📍</span><span>Importing into <strong>${filterCtx}</strong> by default. Change the dropdown above if you meant a different section.</span></div>`
    : '';
  document.getElementById('student-bulk-modal').classList.add('open');
  setTimeout(()=>document.getElementById('bulk-text').focus(),50);
}

function parseBulkRoster(text, section){
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const rows = [];
  const errors = [];
  const seenRollLocal = new Set();
  const seenEmailLocal = new Set();
  const existingRoll = new Set(S.students.filter(s=>s.section===section && s.rollNo).map(s=>s.rollNo));
  const existingEmail = new Set(S.students.filter(s=>s.email).map(s=>s.email.toLowerCase()));

  lines.forEach((line, i) => {
    const parts = line.split(',').map(p => p.trim());
    const [name, rollNo='', email=''] = parts;
    if (!name) { errors.push(`Line ${i+1}: name missing`); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { errors.push(`Line ${i+1} (${name}): invalid email "${email}"`); return; }
    if (rollNo) {
      if (existingRoll.has(rollNo) || seenRollLocal.has(rollNo)) { errors.push(`Line ${i+1} (${name}): roll no. ${rollNo} already used in ${section}`); return; }
      seenRollLocal.add(rollNo);
    }
    if (email) {
      const k = email.toLowerCase();
      if (existingEmail.has(k) || seenEmailLocal.has(k)) { errors.push(`Line ${i+1} (${name}): email ${email} already in use`); return; }
      seenEmailLocal.add(k);
    }
    rows.push({name, rollNo, email});
  });
  return {rows, errors};
}

function runBulkImport(){
  const section = document.getElementById('bulk-section').value;
  const text = document.getElementById('bulk-text').value;
  if (!text.trim()) { toast('Paste at least one student','error'); return; }

  // Context mismatch warning: user is viewing one section but importing into a different one.
  const filterCtx = (window._studentFilterSection && window._studentFilterSection !== '__all') ? window._studentFilterSection : null;
  if (filterCtx && section !== filterCtx) {
    if (!confirm(`You're viewing ${filterCtx} but importing into ${section}. Continue importing into ${section}?`)) return;
  }

  const {rows, errors} = parseBulkRoster(text, section);
  const preview = document.getElementById('bulk-preview');

  if (!rows.length) {
    preview.innerHTML = `<div class="callout error" style="margin-top:10px"><span>⚠️</span><span><strong>No valid rows to import.</strong><br>${errors.join('<br>')}</span></div>`;
    return;
  }

  const importedNames = [];
  rows.forEach((r, i) => {
    const newId = 's' + (Date.now().toString(36)) + i;
    S.students.push({
      id:newId, name:r.name, section, rollNo:r.rollNo, email:r.email,
      initials: studentInitials(r.name),
      color: STUDENT_COLOR_PALETTE[(S.students.length + i) % STUDENT_COLOR_PALETTE.length],
      status: 'on-track', avg: 0, tests: 0, scores: [],
    });
    importedNames.push(r.name);
  });
  logActivity('student.bulkImport', `Bulk imported ${rows.length} student${rows.length===1?'':'s'} into ${section}`, {section, count:rows.length, skipped:errors.length});
  saveState(S);
  closeModal('student-bulk-modal');
  renderStudentsAdmin();

  // Surface a summary screen instead of a silent toast — admins shouldn't
  // have to manually diff the student list to learn which lines failed.
  showBulkImportSummary({section, imported: importedNames, errors});
}

// Modal summary after a bulk import — surfaces successes + skipped rows
// with reasons so the admin can copy-paste the failures and retry.
function showBulkImportSummary({section, imported, errors}){
  let modal = document.getElementById('bulk-summary-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'bulk-summary-modal';
    modal.className = 'modal-overlay';
    modal.dataset.removable = 'true';
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
  }
  const importedList = imported.length
    ? `<div style="background:var(--green-l);border:1.5px solid #6EE7B7;border-radius:var(--r-md);padding:10px 14px;margin-bottom:10px">
        <div style="font-size:11px;font-weight:800;color:#065F46;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">✓ Imported · ${imported.length}</div>
        <div style="font-size:12px;color:#065F46;line-height:1.6">${imported.map(n => escapeHtml(n)).join(', ')}</div>
      </div>`
    : '';
  const errorList = errors.length
    ? `<div style="background:var(--amber-l);border:1.5px solid #FCD34D;border-radius:var(--r-md);padding:10px 14px">
        <div style="font-size:11px;font-weight:800;color:#92400E;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">⚠ Skipped · ${errors.length}</div>
        <ul style="font-size:12px;color:#92400E;line-height:1.5;margin:0;padding-left:18px">${errors.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul>
        <div style="font-size:11px;color:#92400E;margin-top:8px;font-style:italic">Fix these rows in your roster and re-run Bulk Import to add them.</div>
      </div>`
    : '';
  modal.innerHTML = `
    <div class="modal" style="width:560px;max-width:96vw;max-height:88vh;display:flex;flex-direction:column">
      <div class="modal-hdr">
        <div>
          <div class="modal-title">Bulk Import — ${escapeHtml(section)}</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">${imported.length} imported · ${errors.length} skipped</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('bulk-summary-modal').remove()">✕ Close</button>
      </div>
      <div class="modal-body" style="overflow-y:auto">
        ${importedList}
        ${errorList}
      </div>
      <div class="modal-footer">
        <div style="flex:1"></div>
        <button class="btn btn-coral btn-sm" onclick="document.getElementById('bulk-summary-modal').remove()">Got it</button>
      </div>
    </div>`;
  modal.classList.add('open');
}
