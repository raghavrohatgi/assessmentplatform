/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — ANNOUNCEMENTS (compose · audience targeting · readers · recipient view)
   ────────────────────────────────────────────────────────────────────────
   Owns: audienceLabel / audienceReachCount / priorityChip helpers,
         renderAnnouncementsAdmin (admin list), openComposeAnnouncementModal
         (dual-purpose new/edit), postAnnouncement (with unparliamentary-word
         check), deleteAnnouncement, showAnnouncementReaders, resolveReaderName,
         renderMyAnnouncements (recipient inbox), announcementRecipientCard,
         markAnnouncementReadAndRefresh.
   Cross-file: relies on S, user, toast, navTo, closeModal, saveState,
               logActivity, roleLabel, formatRelativeTime,
               findUnparliamentaryWords, userAnnouncementId,
               markAnnouncementRead, announcementVisibleTo, renderSidebar,
               renderHome, renderStudentHome — all global.
   ══════════════════════════════════════════════════════════════════════════ */

function audienceLabel(audience){
  if (!audience) return 'Unknown';
  if (audience.type === 'all') return '🏫 Everyone in the school';
  if (audience.type === 'role') return `👥 ${(audience.roles||[]).map(r => roleLabel(r)).join(', ') || 'No roles selected'}`;
  if (audience.type === 'sections') return `📍 ${(audience.sections||[]).join(', ') || 'No sections selected'}`;
  return 'Unknown';
}

function audienceReachCount(audience){
  // Rough estimate of how many people the announcement targets.
  if (!audience) return 0;
  if (audience.type === 'all') {
    return S.teachers.length + S.students.filter(s=>s.status!=='graduated').length;
  }
  if (audience.type === 'role') {
    if ((audience.roles||[]).includes('teacher')) return S.teachers.length;
    if ((audience.roles||[]).includes('student')) return S.students.filter(s=>s.status!=='graduated').length;
    return 0;
  }
  if (audience.type === 'sections') {
    return S.students.filter(s => s.status!=='graduated' && (audience.sections||[]).includes(s.section)).length
      + S.teachers.filter(t => (t.assignments||[]).some(a => (a.sections||[]).some(sec => (audience.sections||[]).includes(`${a.grade}${sec.length===1?sec:' '+sec}`)))).length;
  }
  return 0;
}

function priorityChip(p){
  return p === 'urgent'
    ? `<span style="background:var(--red-l);color:var(--red);font-size:10px;font-weight:800;padding:2px 8px;border-radius:var(--r-pill)">🚨 Urgent</span>`
    : `<span style="background:var(--bg);color:var(--text-2);font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);border:1px solid var(--border)">Normal</span>`;
}

function renderAnnouncementsAdmin(){
  const root = document.getElementById('announcements-root'); if (!root) return;
  const all = (S.announcements||[]).slice().sort((a,b)=>b.postedAt-a.postedAt);
  const urgent = all.filter(a => a.priority === 'urgent').length;

  root.innerHTML = `
    <div class="page-hdr">
      <div><div class="page-title">Announcements</div><div class="page-sub">Post messages to the school · ${all.length} total · ${urgent} urgent</div></div>
      <button class="btn btn-coral btn-sm" onclick="openComposeAnnouncementModal()">+ New Announcement</button>
    </div>

    <div class="stats-row c4" style="margin-bottom:16px">
      <div class="stat-card blue"><div class="stat-icon">📣</div><div class="stat-val">${all.length}</div><div class="stat-lbl">Total Posted</div></div>
      <div class="stat-card red"><div class="stat-icon">🚨</div><div class="stat-val">${urgent}</div><div class="stat-lbl">Urgent</div></div>
      <div class="stat-card coral"><div class="stat-icon">👀</div><div class="stat-val">${all.reduce((a,x)=>a+(x.readBy||[]).length,0)}</div><div class="stat-lbl">Total Reads</div></div>
      <div class="stat-card green"><div class="stat-icon">📅</div><div class="stat-val">${all.filter(a => Date.now()-a.postedAt < 86400000).length}</div><div class="stat-lbl">Last 24h</div></div>
    </div>

    ${all.length ? `<div style="display:flex;flex-direction:column;gap:10px">
      ${all.map(a => {
        const reach = audienceReachCount(a.audience);
        const readPct = reach ? Math.round((a.readBy||[]).length / reach * 100) : 0;
        return `<div class="card" style="${a.priority==='urgent'?'border-left:4px solid var(--red);':''}">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px">
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap">
                ${priorityChip(a.priority)}
                <span style="font-size:11px;color:var(--text-2)">${audienceLabel(a.audience)}</span>
                ${a.editedAt ? `<span style="background:var(--bg);color:var(--text-2);font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);border:1px solid var(--border)" title="Edited ${formatRelativeTime(a.editedAt)}${a.editedBy?` by ${a.editedBy}`:''}${a.editCount>1?` · ${a.editCount} edits total`:''}">✏️ Edited ${formatRelativeTime(a.editedAt)}</span>` : ''}
              </div>
              <div style="font-family:var(--head);font-size:16px;font-weight:800;line-height:1.3">${a.title}</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0">
              <button class="btn btn-ghost btn-xs" onclick="showAnnouncementReaders('${a.id}')" title="See who read it">👀 ${(a.readBy||[]).length}</button>
              <button class="btn btn-ghost btn-xs" onclick="openComposeAnnouncementModal('${a.id}')" title="Edit">✏️</button>
              <button class="btn btn-ghost btn-xs" onclick="deleteAnnouncement('${a.id}')" title="Delete">🗑</button>
            </div>
          </div>
          <div style="font-size:13px;color:var(--text-2);line-height:1.5;white-space:pre-wrap;margin-bottom:10px">${a.body}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--muted);padding-top:8px;border-top:1px solid var(--border)">
            <span>Posted by <strong style="color:var(--text-2)">${a.authorName}</strong> · ${formatRelativeTime(a.postedAt)} · ${new Date(a.postedAt).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span>
            <span>${(a.readBy||[]).length} / ~${reach} read${reach?` (${readPct}%)`:''}</span>
          </div>
        </div>`;
      }).join('')}
    </div>` : `<div class="callout info"><span>📣</span><span>No announcements yet. Click <strong>+ New Announcement</strong> to post your first message.</span></div>`}
  `;
}

function openComposeAnnouncementModal(editId = null){
  const editing = !!editId;
  const a = editing ? (S.announcements||[]).find(x => x.id === editId) : null;
  if (editing && !a) { toast('Announcement not found','error'); return; }

  document.getElementById('ann-id').value = editing ? a.id : '';
  document.getElementById('ann-compose-title').textContent = editing ? 'Edit Announcement' : 'New Announcement';
  document.getElementById('ann-compose-sub').textContent = editing
    ? `Edit a posted announcement. Existing readers stay marked read; an "edited" tag will appear.`
    : `Post a message to the school. Recipients see it on their home screen.`;
  document.getElementById('ann-compose-save-btn').innerHTML = editing ? '💾 Save Changes' : '📣 Post Announcement';
  document.getElementById('ann-flag-warning').style.display = 'none';
  document.getElementById('ann-flag-warning').innerHTML = '';

  document.getElementById('ann-title').value = editing ? a.title : '';
  document.getElementById('ann-body').value = editing ? a.body : '';
  document.getElementById('ann-body-counter').textContent = editing ? a.body.length : '0';
  document.querySelector(`input[name="ann-priority"][value="${editing ? a.priority : 'normal'}"]`).checked = true;
  // Audience options
  const sections = (S.sections||[]).filter(s=>!s.archived);
  const totalTeachers = (S.teachers||[]).length;
  const totalStudents = (S.students||[]).filter(s => s.status !== 'graduated').length;
  const opts = document.getElementById('ann-audience-options');
  opts.innerHTML = `
    <label style="display:flex;gap:10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:var(--r-md);cursor:pointer">
      <input type="radio" name="ann-audience-type" value="all" checked onchange="updateAnnouncementSubAudience()" style="margin-top:2px;width:14px;height:14px;accent-color:var(--coral)">
      <div style="flex:1"><div style="font-size:13px;font-weight:700">🏫 Everyone in the school <span style="font-weight:600;color:var(--text-2);font-size:11px">· ~${totalTeachers + totalStudents} people</span></div><div style="font-size:11px;color:var(--text-2)">All teachers (${totalTeachers}), all students (${totalStudents}), and parents</div></div>
    </label>
    <label style="display:flex;gap:10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:var(--r-md);cursor:pointer">
      <input type="radio" name="ann-audience-type" value="role" onchange="updateAnnouncementSubAudience()" style="margin-top:2px;width:14px;height:14px;accent-color:var(--coral)">
      <div style="flex:1"><div style="font-size:13px;font-weight:700">👥 Specific roles</div><div style="font-size:11px;color:var(--text-2)">Reaches <strong>everyone</strong> with the picked role — across all sections. Use this for school-wide policy ("All teachers: PD on Friday").</div></div>
    </label>
    <div id="ann-role-picker" style="display:none;padding-left:30px;flex-wrap:wrap;gap:6px"></div>
    <label style="display:flex;gap:10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:var(--r-md);cursor:pointer">
      <input type="radio" name="ann-audience-type" value="sections" onchange="updateAnnouncementSubAudience()" style="margin-top:2px;width:14px;height:14px;accent-color:var(--coral)">
      <div style="flex:1"><div style="font-size:13px;font-weight:700">📍 Specific sections</div><div style="font-size:11px;color:var(--text-2)">Reaches <strong>only</strong> students enrolled in the picked sections + teachers assigned to them. Use this for class-scoped notes ("5A: field-trip note").</div></div>
    </label>
    <div id="ann-section-picker" style="display:none;padding-left:30px;flex-wrap:wrap;gap:6px"></div>
    <div id="ann-audience-count" style="margin-top:6px;font-size:12px;color:var(--text-2);background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:8px 12px">Reaches <strong style="color:var(--text)">${totalTeachers + totalStudents}</strong> people · everyone in the school</div>
  `;
  document.getElementById('ann-role-picker').innerHTML = ['teacher','student','parent'].map(r => `
    <label style="display:flex;align-items:center;gap:6px;padding:4px 10px;border:1px solid var(--border);border-radius:var(--r-pill);cursor:pointer;background:var(--surface)">
      <input type="checkbox" class="ann-role-cb" value="${r}" onchange="updateAudienceCount()" style="width:14px;height:14px;accent-color:var(--coral)">
      <span style="font-size:12px;font-weight:600">${roleLabel(r)}</span>
    </label>`).join('');
  document.getElementById('ann-section-picker').innerHTML = sections.map(sec => {
    const count = (S.students||[]).filter(s => s.section === sec.name && s.status !== 'graduated').length;
    return `
    <label style="display:flex;align-items:center;gap:6px;padding:4px 10px;border:1px solid var(--border);border-radius:var(--r-pill);cursor:pointer;background:var(--surface)">
      <input type="checkbox" class="ann-section-cb" value="${sec.name}" onchange="updateAudienceCount()" style="width:14px;height:14px;accent-color:var(--coral)">
      <span style="font-size:12px;font-weight:600">${sec.name} <span style="color:var(--muted)">· ${count}</span></span>
    </label>`;
  }).join('');
  document.getElementById('ann-preview').innerHTML = '';
  document.getElementById('ann-body').oninput = (e) => {
    document.getElementById('ann-body-counter').textContent = e.target.value.length;
  };

  // When editing, pre-select the existing audience type + sub-selections
  if (editing && a.audience) {
    const t = a.audience.type;
    const radio = document.querySelector(`input[name="ann-audience-type"][value="${t}"]`);
    if (radio) radio.checked = true;
    if (t === 'role') {
      (a.audience.roles || []).forEach(r => {
        const cb = document.querySelector(`.ann-role-cb[value="${r}"]`);
        if (cb) cb.checked = true;
      });
    } else if (t === 'sections') {
      (a.audience.sections || []).forEach(sec => {
        const cb = document.querySelector(`.ann-section-cb[value="${sec}"]`);
        if (cb) cb.checked = true;
      });
    }
    updateAnnouncementSubAudience();
  }

  document.getElementById('ann-compose-modal').classList.add('open');
  setTimeout(()=>document.getElementById('ann-title').focus(),50);
}

function updateAnnouncementSubAudience(){
  const type = document.querySelector('input[name="ann-audience-type"]:checked').value;
  document.getElementById('ann-role-picker').style.display = type === 'role' ? 'flex' : 'none';
  document.getElementById('ann-section-picker').style.display = type === 'sections' ? 'flex' : 'none';
  updateAudienceCount();
}

// Live "Reaches X people" line — re-computes whenever the type or sub-pickers
// change. Helps admins avoid the "I checked Teachers but forgot Students" trap.
function updateAudienceCount(){
  const out = document.getElementById('ann-audience-count');
  if (!out) return;
  const type = document.querySelector('input[name="ann-audience-type"]:checked').value;
  const allTeachers = (S.teachers||[]).length;
  const allStudents = (S.students||[]).filter(s => s.status !== 'graduated').length;
  let count = 0, label = '';
  if (type === 'all') {
    count = allTeachers + allStudents;
    label = 'everyone in the school';
  } else if (type === 'role') {
    const roles = Array.from(document.querySelectorAll('.ann-role-cb:checked')).map(c => c.value);
    if (!roles.length) {
      out.innerHTML = `<span style="color:var(--amber)">Pick at least one role above to see the reach</span>`;
      return;
    }
    const parts = [];
    if (roles.includes('teacher')) { count += allTeachers; parts.push(`${allTeachers} teachers (all)`); }
    if (roles.includes('student')) { count += allStudents; parts.push(`${allStudents} students (all)`); }
    if (roles.includes('parent'))  {                              parts.push(`all parents`); }
    label = parts.join(' · ');
  } else if (type === 'sections') {
    const secs = Array.from(document.querySelectorAll('.ann-section-cb:checked')).map(c => c.value);
    if (!secs.length) {
      out.innerHTML = `<span style="color:var(--amber)">Pick at least one section above to see the reach</span>`;
      return;
    }
    const studentsInSec = (S.students||[]).filter(s => secs.includes(s.section) && s.status !== 'graduated').length;
    const teachersInSec = (S.teachers||[]).filter(t => (t.assignments||[]).some(a => (a.sections||[]).some(sec => secs.includes(`${a.grade} ${sec}`) || secs.includes(`${a.grade}${sec}`) || secs.includes(`${a.grade}A`) || secs.includes(`${a.grade}B`)))).length;
    count = studentsInSec + teachersInSec;
    label = `${studentsInSec} students + ${teachersInSec} teachers across ${secs.length} section${secs.length===1?'':'s'}`;
  }
  out.innerHTML = `Reaches <strong style="color:var(--text)">${count}</strong> people · ${label}`;
}

function postAnnouncement(){
  const editId = document.getElementById('ann-id').value;
  const editing = !!editId;
  const title = document.getElementById('ann-title').value.trim();
  const body = document.getElementById('ann-body').value.trim();
  const priority = document.querySelector('input[name="ann-priority"]:checked').value;
  const audienceType = document.querySelector('input[name="ann-audience-type"]:checked').value;

  if (!title) { toast('Title is required','error'); return; }
  if (!body) { toast('Message body is required','error'); return; }

  // Unparliamentary-word check — blocks publish if any flagged words found
  const flagged = Array.from(new Set([...findUnparliamentaryWords(title), ...findUnparliamentaryWords(body)]));
  if (flagged.length) {
    const warn = document.getElementById('ann-flag-warning');
    warn.style.display = 'block';
    warn.innerHTML = `<div class="callout error" style="margin-bottom:14px"><span>🚫</span><span><strong>Cannot publish — flagged words detected:</strong> ${flagged.map(w=>`<code style="background:#FEE2E2;color:var(--red);padding:1px 6px;border-radius:3px;font-family:var(--mono);font-weight:700">${w}</code>`).join(' ')} <br><span style="font-size:11px">School announcements must avoid insults, demoralising language, and inappropriate terms. Please rephrase before posting.</span></span></div>`;
    toast(`🚫 Blocked: ${flagged.length} unparliamentary word${flagged.length===1?'':'s'}`,'error');
    return;
  }
  // Clear any previous warning if the user fixed their text
  document.getElementById('ann-flag-warning').style.display = 'none';

  let audience = {type: audienceType};
  if (audienceType === 'role') {
    audience.roles = Array.from(document.querySelectorAll('.ann-role-cb:checked')).map(c => c.value);
    if (!audience.roles.length) { toast('Pick at least one role','error'); return; }
  } else if (audienceType === 'sections') {
    audience.sections = Array.from(document.querySelectorAll('.ann-section-cb:checked')).map(c => c.value);
    if (!audience.sections.length) { toast('Pick at least one section','error'); return; }
  }

  if (editing) {
    const a = S.announcements.find(x => x.id === editId); if (!a) return;
    a.title = title; a.body = body; a.priority = priority; a.audience = audience;
    a.editedAt = Date.now();
    a.editedBy = user.name;
    a.editCount = (a.editCount || 0) + 1;
    // C2: if the edit changes the message materially, the admin may want
    // to re-broadcast — mark every prior reader as unread so they see the
    // bell badge again. Opt-in so trivial typo fixes don't ping everyone.
    const priorReaders = (a.readBy || []).length;
    let rebroadcast = false;
    if (priorReaders > 0) {
      rebroadcast = confirm(`${priorReaders} ${priorReaders===1?'person has':'people have'} already read this announcement.\n\nMark them all as UNREAD so they see the update in their bell badge?\n\nUse this only when the content changed enough that readers should re-read it. Cancel for a silent fix.`);
    }
    if (rebroadcast) {
      a.readBy = [];
      a.rebroadcastAt = Date.now();
      a.rebroadcastCount = (a.rebroadcastCount || 0) + 1;
    }
    logActivity('announcement.edit', `Edited announcement: "${title}"${rebroadcast?` · re-broadcast to ${priorReaders}`:''}`,
      {entityId:editId, audience:audienceLabel(audience), priority, rebroadcast, priorReaders});
    toast(rebroadcast ? `✓ Updated · re-broadcast to ${priorReaders} reader${priorReaders===1?'':'s'}` : `✓ Updated`, 'success');
  } else {
    const newId = 'ann' + Date.now().toString(36);
    S.announcements.unshift({
      id: newId, title, body,
      authorId: user.id || userAnnouncementId(user), authorName: user.name, authorRoles: user.roles || [],
      audience, priority,
      postedAt: Date.now(), readBy: [],
    });
    logActivity('announcement.post', `Posted announcement: "${title}"`, {entityId:newId, audience:audienceLabel(audience), priority});
    toast(`✓ Posted to ${audienceLabel(audience)}`,'success');
  }
  saveState(S);
  closeModal('ann-compose-modal');
  renderAnnouncementsAdmin();
  if (typeof renderSidebar === 'function') renderSidebar();
  if (typeof updateAnnBadge === 'function') updateAnnBadge();
}

function deleteAnnouncement(id){
  const a = (S.announcements||[]).find(x => x.id === id); if (!a) return;
  if (!confirm(`Delete "${a.title}"? Recipients who haven't read it will no longer see it.`)) return;
  S.announcements = S.announcements.filter(x => x.id !== id);
  logActivity('announcement.delete', `Deleted announcement: "${a.title}"`, {entityId:id});
  saveState(S);
  renderAnnouncementsAdmin();
  if (typeof renderSidebar === 'function') renderSidebar();
  if (typeof updateAnnBadge === 'function') updateAnnBadge();
  toast(`Deleted "${a.title}"`,'info');
}

function resolveReaderName(uid){
  // Stable IDs map to real records; legacy derived keys fall through.
  const t = S.teachers.find(x => x.id === uid);
  if (t) return {name: t.name, sub: (t.roles||['teacher']).map(roleLabel).join(' · '), initials: t.name.split(' ').map(p=>p[0]).join(''), color: 'var(--coral-l)', fg: 'var(--coral-d)'};
  const s = S.students.find(x => x.id === uid);
  if (s) return {name: s.name, sub: `Student · ${s.section}`, initials: s.initials || s.name.split(' ').map(p=>p[0]).join(''), color: s.color || '#6B7280', fg: '#fff'};
  if (uid === 'admin-nita') return {name: 'Nita Kapoor', sub: 'School Admin', initials: 'NK', color: 'var(--blue-l)', fg: '#1D4ED8'};
  if (uid === 'admin-priya') return {name: 'Priya Mathur', sub: 'System Admin', initials: 'PM', color: 'var(--green-l)', fg: '#065F46'};
  if (uid === 'tch-principal') return {name: 'Anil Verma', sub: 'Principal · Teacher', initials: 'AV', color: 'var(--coral-l)', fg: 'var(--coral-d)'};
  // Legacy derived key (e.g. "teacher::Raghav Rohatgi") — show as-is
  return {name: uid, sub: '(legacy reader key)', initials: '?', color: 'var(--bg)', fg: 'var(--muted)'};
}

function showAnnouncementReaders(id){
  const a = (S.announcements||[]).find(x => x.id === id); if (!a) return;
  const reach = audienceReachCount(a.audience);
  const reads = (a.readBy||[]).length;
  document.getElementById('ann-readers-title').textContent = `Read by — "${a.title}"`;
  document.getElementById('ann-readers-body').innerHTML = `
    <div style="display:flex;gap:14px;margin-bottom:14px;padding:12px;background:var(--bg);border-radius:var(--r-md)">
      <div style="flex:1"><div style="font-family:var(--head);font-size:22px;font-weight:800">${reads}</div><div style="font-size:11px;color:var(--text-2);font-weight:700;text-transform:uppercase">Reads</div></div>
      <div style="flex:1"><div style="font-family:var(--head);font-size:22px;font-weight:800">~${reach}</div><div style="font-size:11px;color:var(--text-2);font-weight:700;text-transform:uppercase">Audience</div></div>
      <div style="flex:1"><div style="font-family:var(--head);font-size:22px;font-weight:800;color:${reach && reads/reach>=0.5?'var(--green)':reach && reads/reach>=0.2?'var(--amber)':'var(--red)'}">${reach?Math.round(reads/reach*100):0}%</div><div style="font-size:11px;color:var(--text-2);font-weight:700;text-transform:uppercase">Reach</div></div>
    </div>
    ${reads ? `<div style="font-size:11px;font-weight:700;color:var(--text-2);text-transform:uppercase;letter-spacing:.05em;font-family:var(--head);margin-bottom:8px">Readers</div>
      <div style="display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto">
        ${(a.readBy||[]).map(uid => {
          const r = resolveReaderName(uid);
          return `<div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--bg);border-radius:var(--r-md)">
            <div style="width:30px;height:30px;border-radius:50%;background:${r.color};color:${r.fg};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0">${r.initials}</div>
            <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:700">${r.name}</div><div style="font-size:11px;color:var(--text-2)">${r.sub}</div></div>
          </div>`;
        }).join('')}
      </div>` : `<div style="font-size:13px;color:var(--muted);font-style:italic;text-align:center;padding:14px">Nobody has read this yet.</div>`}
  `;
  document.getElementById('ann-readers-modal').classList.add('open');
}

// Recipient view: announcements visible to the logged-in user, with read/unread state
function renderMyAnnouncements(){
  const root = document.getElementById('my-announcements-root'); if (!root) return;
  const uid = userAnnouncementId(user);
  const visible = (S.announcements||[]).filter(a => announcementVisibleTo(a, user)).slice().sort((a,b)=>b.postedAt-a.postedAt);
  const unread = visible.filter(a => !(a.readBy||[]).includes(uid));
  const read = visible.filter(a => (a.readBy||[]).includes(uid));

  root.innerHTML = `
    ${unread.length ? `<div class="section-label">Unread (${unread.length})</div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px">
        ${unread.map(a => announcementRecipientCard(a, false)).join('')}
      </div>` : ''}
    ${read.length ? `<div class="section-label">Earlier (${read.length})</div>
      <div style="display:flex;flex-direction:column;gap:10px;opacity:.75">
        ${read.map(a => announcementRecipientCard(a, true)).join('')}
      </div>` : ''}
    ${!visible.length ? `<div class="callout info"><span>📣</span><span>No announcements for you yet. The school admin's posts will appear here.</span></div>` : ''}
  `;
}

function announcementRecipientCard(a, isRead){
  return `<div class="card" style="${a.priority==='urgent'?'border-left:4px solid var(--red);':''}">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px">
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap">
          ${priorityChip(a.priority)}
          <span style="font-size:11px;color:var(--text-2)">${formatRelativeTime(a.postedAt)} · from ${a.authorName}</span>
          ${a.editedAt ? `<span style="background:var(--bg);color:var(--text-2);font-size:10px;font-weight:700;padding:2px 8px;border-radius:var(--r-pill);border:1px solid var(--border)" title="Edited ${formatRelativeTime(a.editedAt)}">✏️ edited</span>` : ''}
        </div>
        <div style="font-family:var(--head);font-size:15px;font-weight:800;line-height:1.3">${a.title}</div>
      </div>
      ${!isRead ? `<button class="btn btn-ghost btn-xs" onclick="markAnnouncementReadAndRefresh('${a.id}')">Mark read</button>` : ''}
    </div>
    <div style="font-size:13px;line-height:1.5;white-space:pre-wrap;color:var(--text-2)">${a.body}</div>
  </div>`;
}

function markAnnouncementReadAndRefresh(id){
  markAnnouncementRead(id);
  // Refresh current screen + sidebar badge + topbar badge
  const current = document.querySelector('.screen.active');
  const screenId = current ? current.id.replace('screen-','') : null;
  renderSidebar();
  if (typeof updateAnnBadge === 'function') updateAnnBadge();
  if (screenId === 'my-announcements') renderMyAnnouncements();
  else if (typeof renderHome === 'function' && screenId === 'home') renderHome();
  else if (typeof renderStudentHome === 'function' && screenId === 'student-home') renderStudentHome();
  toast('Marked as read','info');
}
