/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — END-OF-TERM OPERATIONS
   ────────────────────────────────────────────────────────────────────────
   Owns: renderYearOperations, promote-section flow (open/preview/execute),
         school-wide promote flow (plan/open/execute), rollOverYear.
   Constants: SCHOOL_GRADES_ORDERED.
   Helpers:   nextGrade, nextAcademicYear, planSchoolPromote.
   Cross-file: uses studentInitials from admin-students.js (call-time).
   These operations are forward-only — no undo. Each commit calls logActivity().
   ══════════════════════════════════════════════════════════════════════════ */

const SCHOOL_GRADES_ORDERED = ['Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8'];

function nextGrade(grade){
  const idx = SCHOOL_GRADES_ORDERED.indexOf(grade);
  if (idx === -1 || idx === SCHOOL_GRADES_ORDERED.length - 1) return null;
  return SCHOOL_GRADES_ORDERED[idx + 1];
}

function nextAcademicYear(yearStr){
  // "2025-26" → "2026-27"
  const m = (yearStr||'').match(/^(\d{4})-(\d{2})$/);
  if (!m) return yearStr;
  const startY = parseInt(m[1],10) + 1;
  return `${startY}-${String((startY+1)%100).padStart(2,'0')}`;
}

function renderYearOperations(){
  const root = document.getElementById('year-operations-root'); if (!root) return;
  const activeSections = (S.sections||[]).filter(s => !s.archived);
  const enrolledNonGrad = S.students.filter(s => s.status !== 'graduated');
  const gradCount = S.students.filter(s => s.status === 'graduated').length;
  const topGradeSections = activeSections.filter(s => !nextGrade(s.grade));
  const topGradeStudents = enrolledNonGrad.filter(st => topGradeSections.some(sec => sec.name === st.section));

  root.innerHTML = `
    <div class="page-hdr">
      <div>
        <div class="page-title">End of Term Operations</div>
        <div class="page-sub">Promote sections, advance the school year, graduate the senior cohort. Operations here are <strong>logged but not reversible</strong> — use them at end of academic year.</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-family:var(--head)">Current Academic Year</div>
        <div style="font-family:var(--head);font-size:22px;font-weight:800;color:var(--coral-d)">${S.academicYear}</div>
        ${S.academicYearHistory.length ? `<div style="font-size:10px;color:var(--muted);margin-top:2px">${S.academicYearHistory.length} prior year${S.academicYearHistory.length===1?'':'s'} on file</div>` : ''}
      </div>
    </div>

    <div class="callout warning"><span>⚠️</span><span><strong>These operations modify many records at once.</strong> Each operation shows a preview and asks for confirmation. Activity is logged so you can audit later.</span></div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:18px">
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:42px;height:42px;border-radius:var(--r-md);background:var(--blue-l);color:#1D4ED8;display:flex;align-items:center;justify-content:center;font-size:22px">🔼</div>
          <div><div style="font-family:var(--head);font-size:15px;font-weight:700">Promote a Section</div><div style="font-size:11px;color:var(--text-2)">Move all students from one section to another</div></div>
        </div>
        <div style="font-size:12px;color:var(--text-2);line-height:1.5">Pick source and target sections. Every enrolled student in the source moves to the target. Past section is recorded in each student's history.</div>
        <button class="btn btn-coral btn-sm" onclick="openPromoteSectionModal()" style="margin-top:auto">Open promote tool →</button>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:42px;height:42px;border-radius:var(--r-md);background:var(--coral-l);color:var(--coral-d);display:flex;align-items:center;justify-content:center;font-size:22px">🏫</div>
          <div><div style="font-family:var(--head);font-size:15px;font-weight:700">Promote Whole School</div><div style="font-size:11px;color:var(--text-2)">Advance every active grade by one level</div></div>
        </div>
        <div style="font-size:12px;color:var(--text-2);line-height:1.5">Grade 5A → Grade 6A, Grade 6A → Grade 7A, etc. Top-grade students (${topGradeStudents.length} in ${topGradeSections.map(s=>s.name).join(', ')||'no top grade yet'}) become <strong>graduated</strong>. Destination sections must already exist.</div>
        <button class="btn btn-coral btn-sm" onclick="openSchoolPromoteModal()" style="margin-top:auto">Open school promote tool →</button>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:42px;height:42px;border-radius:var(--r-md);background:var(--green-l);color:#065F46;display:flex;align-items:center;justify-content:center;font-size:22px">📅</div>
          <div><div style="font-family:var(--head);font-size:15px;font-weight:700">Roll Over Academic Year</div><div style="font-size:11px;color:var(--text-2)">Set the new year (${S.academicYear} → ${nextAcademicYear(S.academicYear)})</div></div>
        </div>
        <div style="font-size:12px;color:var(--text-2);line-height:1.5">Archives the current year value to history and sets the new one. Usually run together with Promote Whole School.</div>
        <button class="btn btn-ghost btn-sm" onclick="rollOverYear()" style="margin-top:auto">Roll over to ${nextAcademicYear(S.academicYear)} →</button>
      </div>
    </div>

    <div class="section-label" style="margin-top:22px">Snapshot</div>
    <div class="stats-row c4">
      <div class="stat-card blue"><div class="stat-icon">🎓</div><div class="stat-val">${enrolledNonGrad.length}</div><div class="stat-lbl">Enrolled Students</div></div>
      <div class="stat-card coral"><div class="stat-icon">🏫</div><div class="stat-val">${activeSections.length}</div><div class="stat-lbl">Active Sections</div></div>
      <div class="stat-card amber"><div class="stat-icon">🔝</div><div class="stat-val">${topGradeStudents.length}</div><div class="stat-lbl">In Top Grade${topGradeSections.length?` (${topGradeSections[0].grade})`:''}</div></div>
      <div class="stat-card green"><div class="stat-icon">📜</div><div class="stat-val">${gradCount}</div><div class="stat-lbl">Graduated (alumni)</div></div>
    </div>
  `;
}

function openPromoteSectionModal(){
  const sourceSel = document.getElementById('promote-source');
  const targetSel = document.getElementById('promote-target');
  const activeSections = (S.sections||[]).filter(s => !s.archived);
  if (activeSections.length < 2) { toast('Need at least two active sections to promote between','error'); return; }
  sourceSel.innerHTML = activeSections.map(s => {
    const count = S.students.filter(st => st.section===s.name && st.status!=='graduated').length;
    return `<option value="${s.name}">${s.name} (${count} students)</option>`;
  }).join('');
  targetSel.innerHTML = activeSections.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
  // Smart default: target = "next grade, same section letter" if it exists
  const source = activeSections[0];
  const nextG = nextGrade(source.grade);
  const suggestedTarget = nextG ? activeSections.find(s => s.grade === nextG && s.sectionLetter === source.sectionLetter) : null;
  if (suggestedTarget) targetSel.value = suggestedTarget.name;
  else if (activeSections[1]) targetSel.value = activeSections[1].name;
  document.getElementById('promote-modal').classList.add('open');
  updatePromotePreview();
}

function updatePromotePreview(){
  const source = document.getElementById('promote-source').value;
  const target = document.getElementById('promote-target').value;
  const previewBox = document.getElementById('promote-preview');
  const btn = document.getElementById('promote-execute-btn');

  if (source === target) {
    previewBox.innerHTML = `<div class="callout warning" style="margin-top:8px"><span>⚠️</span><span>Source and target are the same section. Pick different sections.</span></div>`;
    btn.disabled = true; btn.style.opacity = '.5';
    return;
  }

  const sourceStudents = S.students.filter(s => s.section === source && s.status !== 'graduated');
  const targetSec = (S.sections||[]).find(s => s.name === target);
  const currentTargetCount = S.students.filter(s => s.section === target && s.status !== 'graduated').length;
  const afterCount = currentTargetCount + sourceStudents.length;
  const overCapacity = targetSec && targetSec.capacity && afterCount > targetSec.capacity;

  if (!sourceStudents.length) {
    previewBox.innerHTML = `<div class="callout info" style="margin-top:8px"><span>ℹ️</span><span>No active students in <strong>${source}</strong> to promote.</span></div>`;
    btn.disabled = true; btn.style.opacity = '.5';
    return;
  }

  btn.disabled = false; btn.style.opacity = '1';
  previewBox.innerHTML = `
    <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:var(--r-md);padding:14px;margin-top:8px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">${sourceStudents.length} student${sourceStudents.length===1?'':'s'} will move <strong>${source}</strong> → <strong>${target}</strong></div>
      <div style="font-size:11px;color:var(--text-2);margin-bottom:10px">Target section will have <strong>${afterCount}</strong> students after promote${targetSec && targetSec.capacity ? ` (capacity ${targetSec.capacity})` : ''}.</div>
      ${overCapacity ? `<div class="callout warning" style="margin-bottom:10px"><span>⚠️</span><span><strong>${afterCount} exceeds ${target}'s capacity of ${targetSec.capacity}.</strong> Increase capacity or split the cohort first.</span></div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;max-height:160px;overflow-y:auto">
        ${sourceStudents.slice(0,30).map(s => `<div style="display:flex;align-items:center;gap:6px;padding:4px 8px;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md)">
          <div style="width:20px;height:20px;border-radius:50%;background:${s.color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700">${s.initials||studentInitials(s.name)}</div>
          <span style="font-size:11px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${s.name}</span>
        </div>`).join('')}
        ${sourceStudents.length > 30 ? `<div style="font-size:11px;color:var(--muted);padding:4px 8px;font-style:italic">+${sourceStudents.length-30} more</div>` : ''}
      </div>
    </div>`;
}

function executeSectionPromote(){
  const source = document.getElementById('promote-source').value;
  const target = document.getElementById('promote-target').value;
  if (source === target) return;
  const movers = S.students.filter(s => s.section === source && s.status !== 'graduated');
  if (!movers.length) { toast('No students to promote','error'); return; }
  if (!confirm(`Promote ${movers.length} student${movers.length===1?'':'s'} from ${source} → ${target}?`)) return;

  movers.forEach(s => {
    s.sectionHistory = s.sectionHistory || [];
    s.sectionHistory.push({academicYear: S.academicYear, section: source, movedAt: Date.now()});
    s.section = target;
  });
  logActivity('section.promote', `Promoted ${movers.length} student${movers.length===1?'':'s'} from ${source} to ${target}`, {source, target, count:movers.length, year:S.academicYear});
  saveState(S);
  closeModal('promote-modal');
  toast(`✓ Promoted ${movers.length} → ${target}`,'success');
  renderYearOperations();
}

function planSchoolPromote(){
  // Build a per-section promote plan: source → target. Returns {plans, graduates, missing}.
  const activeSections = (S.sections||[]).filter(s => !s.archived);
  const sectionByName = new Map(activeSections.map(s => [s.name, s]));
  const plans = [];
  const missing = [];
  const graduates = [];

  activeSections.forEach(src => {
    const enrolled = S.students.filter(st => st.section === src.name && st.status !== 'graduated');
    if (!enrolled.length) return;
    const nextG = nextGrade(src.grade);
    if (!nextG) {
      // Top grade → students graduate
      graduates.push({source:src.name, students:enrolled});
      return;
    }
    const targetName = src.sectionLetter.length === 1 ? `${nextG}${src.sectionLetter}` : `${nextG} ${src.sectionLetter}`;
    const targetSec = sectionByName.get(targetName);
    if (!targetSec) {
      missing.push({source:src.name, expectedTarget:targetName, count:enrolled.length});
    } else {
      const currentTargetCount = S.students.filter(st => st.section === targetName && st.status !== 'graduated').length;
      plans.push({source:src.name, target:targetName, students:enrolled, currentTargetCount, capacity:targetSec.capacity, overCapacity: targetSec.capacity && (currentTargetCount + enrolled.length) > targetSec.capacity});
    }
  });

  return {plans, graduates, missing};
}

function openSchoolPromoteModal(){
  const {plans, graduates, missing} = planSchoolPromote();
  const totalMoving = plans.reduce((a,p)=>a+p.students.length,0);
  const totalGrad = graduates.reduce((a,g)=>a+g.students.length,0);
  const anyMissing = missing.length > 0;
  const anyOverCap = plans.some(p => p.overCapacity);

  const previewBox = document.getElementById('school-promote-preview');
  previewBox.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">
      <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px;text-align:center">
        <div style="font-family:var(--head);font-size:22px;font-weight:800;color:var(--blue)">${totalMoving}</div>
        <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase">Will Move</div>
      </div>
      <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px;text-align:center">
        <div style="font-family:var(--head);font-size:22px;font-weight:800;color:#3730A3">${totalGrad}</div>
        <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase">Will Graduate</div>
      </div>
      <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 12px;text-align:center">
        <div style="font-family:var(--head);font-size:22px;font-weight:800;color:${anyMissing?'var(--red)':'var(--green)'}">${missing.length}</div>
        <div style="font-size:10px;color:var(--text-2);font-weight:700;text-transform:uppercase">Blocked</div>
      </div>
    </div>

    ${anyMissing ? `<div class="callout error" style="margin-bottom:12px"><span>⛔</span><span><strong>${missing.length} section${missing.length===1?'':'s'} cannot promote</strong> — destination doesn't exist yet:<br>${missing.map(m => `• <strong>${m.source}</strong> (${m.count} students) needs <strong>${m.expectedTarget}</strong>`).join('<br>')}<br><br><a onclick="closeModal('school-promote-modal');navTo('sections')" style="cursor:pointer;text-decoration:underline">Open Sections to create missing destinations →</a></span></div>` : ''}

    ${anyOverCap ? `<div class="callout warning" style="margin-bottom:12px"><span>⚠️</span><span>Some destination sections will exceed capacity after promote. Review each section's capacity before proceeding.</span></div>` : ''}

    <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-md);overflow:hidden">
      <div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em;font-family:var(--head);padding:10px 14px;background:var(--bg);border-bottom:1.5px solid var(--border)">Promote Plan</div>
      ${plans.length ? plans.map(p => `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--border)">
        <div style="flex:1"><strong>${p.source}</strong> <span style="color:var(--muted)">→</span> <strong>${p.target}</strong></div>
        <span style="font-size:12px;color:var(--text-2)">${p.students.length} student${p.students.length===1?'':'s'}</span>
        ${p.overCapacity?'<span style="background:var(--amber-l);color:#92400E;font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill)">⚠️ over capacity</span>':''}
      </div>`).join('') : '<div style="padding:14px;color:var(--muted);font-style:italic;font-size:12px">No movements planned.</div>'}
      ${graduates.map(g => `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--border);background:#F5F3FF">
        <div style="flex:1"><strong>${g.source}</strong> <span style="color:var(--muted)">→</span> <span style="font-weight:700;color:#3730A3">🎓 Graduated</span></div>
        <span style="font-size:12px;color:var(--text-2)">${g.students.length} student${g.students.length===1?'':'s'}</span>
      </div>`).join('')}
    </div>
  `;

  const btn = document.getElementById('school-promote-execute-btn');
  if (anyMissing) {
    btn.disabled = true; btn.style.opacity = '.5';
    btn.textContent = 'Resolve blocked sections first';
  } else if (totalMoving + totalGrad === 0) {
    btn.disabled = true; btn.style.opacity = '.5';
    btn.textContent = 'Nothing to promote';
  } else {
    btn.disabled = false; btn.style.opacity = '1';
    btn.textContent = `Promote ${totalMoving + totalGrad} student${(totalMoving+totalGrad)===1?'':'s'}`;
  }
  document.getElementById('school-promote-rollover').checked = false;
  document.getElementById('school-promote-modal').classList.add('open');
}

function executeSchoolPromote(){
  const {plans, graduates, missing} = planSchoolPromote();
  if (missing.length) { toast('Cannot promote — destination sections missing','error'); return; }
  const total = plans.reduce((a,p)=>a+p.students.length,0) + graduates.reduce((a,g)=>a+g.students.length,0);
  if (!total) { toast('Nothing to promote','error'); return; }
  const rollover = document.getElementById('school-promote-rollover').checked;

  // SM4: pre-flight check — if any tests still have pending evaluations,
  // surface it before the destructive rollover. Without this, teachers can
  // lose access to ungraded prior-year responses.
  if (rollover) {
    const pendingTests = (S.tests || []).filter(t => (t.stage === 'evaluating') || (t.pendingEval && t.pendingEval > 0));
    if (pendingTests.length) {
      const sample = pendingTests.slice(0,3).map(t => t.name).join(', ');
      const more = pendingTests.length > 3 ? ` and ${pendingTests.length-3} more` : '';
      const proceed = confirm(`⚠ ${pendingTests.length} test${pendingTests.length===1?'':'s'} still pending evaluation:\n  ${sample}${more}\n\nRolling over the year now will archive ${pendingTests.length===1?'it':'them'} alongside the prior year. Teachers may lose convenient access to ungraded responses.\n\nFinish evaluation first, or proceed anyway?`);
      if (!proceed) return;
    }
  }

  if (!confirm(`Promote ${total} student${total===1?'':'s'} across the whole school?${rollover?` Also roll over academic year ${S.academicYear} → ${nextAcademicYear(S.academicYear)}.`:''}`)) return;

  let moved = 0;
  plans.forEach(p => {
    p.students.forEach(s => {
      s.sectionHistory = s.sectionHistory || [];
      s.sectionHistory.push({academicYear:S.academicYear, section:p.source, movedAt:Date.now()});
      s.section = p.target;
      moved++;
    });
  });
  let gradCount = 0;
  graduates.forEach(g => {
    g.students.forEach(s => {
      s.sectionHistory = s.sectionHistory || [];
      s.sectionHistory.push({academicYear:S.academicYear, section:g.source, movedAt:Date.now()});
      s.status = 'graduated';
      s.graduatedAt = S.academicYear;
      gradCount++;
    });
  });

  logActivity('school.promote', `School-wide promote: ${moved} student${moved===1?'':'s'} advanced, ${gradCount} graduated`, {year:S.academicYear, moved, graduated:gradCount, plans:plans.map(p=>`${p.source}→${p.target}:${p.students.length}`).join('; ')});

  if (rollover) {
    const oldYear = S.academicYear;
    S.academicYearHistory.unshift(oldYear);
    S.academicYear = nextAcademicYear(oldYear);
    const archived = archiveTestsForYear(oldYear);
    logActivity('year.rollover', `Academic year rolled over: ${oldYear} → ${S.academicYear} · ${archived} test${archived===1?'':'s'} archived`,
      {from:oldYear, to:S.academicYear, archivedTests:archived});
  }

  saveState(S);
  closeModal('school-promote-modal');
  toast(`✓ ${moved} promoted · ${gradCount} graduated${rollover?` · year is now ${S.academicYear}`:''}`,'success');
  renderYearOperations();
}

function rollOverYear(){
  const newYear = nextAcademicYear(S.academicYear);
  // SM4: pre-flight pending evaluations before the year flips.
  const pendingTests = (S.tests || []).filter(t => (t.stage === 'evaluating') || (t.pendingEval && t.pendingEval > 0));
  if (pendingTests.length) {
    const sample = pendingTests.slice(0,3).map(t => t.name).join(', ');
    const more = pendingTests.length > 3 ? ` and ${pendingTests.length-3} more` : '';
    if (!confirm(`⚠ ${pendingTests.length} test${pendingTests.length===1?'':'s'} still pending evaluation:\n  ${sample}${more}\n\nRolling over will archive them under ${S.academicYear}. Continue?`)) return;
  }
  if (!confirm(`Roll over academic year from ${S.academicYear} to ${newYear}?\n\nThis changes the year label AND archives every existing test under ${S.academicYear} so My Tests stays focused on the new year. To advance student grades too, use "Promote Whole School" with the rollover checkbox.`)) return;
  const oldYear = S.academicYear;
  S.academicYearHistory.unshift(oldYear);
  S.academicYear = newYear;
  // SM5: stamp existing tests with the closing year so future My Tests
  // queries can filter to current-year by default. Idempotent — only
  // touches tests that don't already carry an academicYear field.
  const archived = archiveTestsForYear(oldYear);
  logActivity('year.rollover', `Academic year rolled over: ${oldYear} → ${newYear} · ${archived} test${archived===1?'':'s'} archived`,
    {from:oldYear, to:newYear, archivedTests:archived});
  saveState(S);
  toast(`✓ Academic year is now ${newYear}${archived?` · ${archived} test${archived===1?'':'s'} archived under ${oldYear}`:''}`,'success');
  renderYearOperations();
}

// SM5: stamp every test that doesn't already have an academicYear field
// with the year that's about to close. Returns the count touched. Idempotent
// — re-running the rollover later won't relabel tests already attributed.
function archiveTestsForYear(year){
  let count = 0;
  (S.tests || []).forEach(t => {
    if (!t.academicYear) {
      t.academicYear = year;
      count++;
    }
  });
  return count;
}
