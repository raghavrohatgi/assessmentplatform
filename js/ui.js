/* ══ ICONS (P49) — inline-SVG helper, Lucide-style 24×24 stroke paths ══
   icon(name, size, cls) returns an <svg> string that inherits currentColor,
   so icons recolour with their parent (nav hover, active states, buttons). */
const ICONS = {
  home:'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  clipboard:'<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
  layout:'<rect width="18" height="7" x="3" y="3" rx="1"/><rect width="9" height="7" x="3" y="14" rx="1"/><rect width="5" height="7" x="16" y="14" rx="1"/>',
  book:'<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  'bar-chart':'<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  megaphone:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  list:'<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>',
  'grad-cap':'<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  building:'<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
  grid:'<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
  flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  'arrow-up-circle':'<circle cx="12" cy="12" r="10"/><path d="m16 12-4-4-4 4"/><path d="M12 16V8"/>',
  calendar:'<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  'file-text':'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  'trending-up':'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  'log-out':'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  accessibility:'<circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1"/><path d="m5 8 3-3 5.5 3-2.36 3.5"/><path d="M4.24 14.5a5 5 0 0 0 6.88 6"/><path d="M13.76 17.5a5 5 0 0 0-6.88-6"/>',
  'chevron-down':'<path d="m6 9 6 6 6-6"/>',
  check:'<polyline points="20 6 9 17 4 12"/>',
  sparkles:'<path d="m12 3-1.9 5.8a2 2 0 0 1-1.287 1.288L3 12l5.8 1.9a2 2 0 0 1 1.288 1.287L12 21l1.9-5.8a2 2 0 0 1 1.287-1.288L21 12l-5.8-1.9a2 2 0 0 1-1.288-1.287Z"/>',
};
function icon(name, size=16, cls='') {
  const p = ICONS[name];
  if (!p) return '';
  return `<svg class="icon${cls?' '+cls:''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

/* ══ MICRO-MOTION HELPERS ══ */
const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Animate a numeric element from 0 → its rendered value. Reads the value
// from textContent so renderers don't need changes; skips non-numeric text.
function countUp(el, duration=600) {
  if (REDUCED_MOTION) return;
  const m = (el.textContent||'').trim().match(/^(\d{1,5})(%?)$/);
  if (!m) return;
  const target = parseInt(m[1],10), suffix = m[2];
  if (!target) return;
  const t0 = performance.now();
  function tick(t) {
    const k = Math.min(1,(t-t0)/duration), eased = 1-Math.pow(1-k,3);
    el.textContent = Math.round(target*eased)+suffix;
    if (k<1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
// Run count-up across the stat numbers of a just-rendered screen.
function animateStatVals(root) {
  if (!root || REDUCED_MOTION) return;
  root.querySelectorAll('.stat-val, .inbox-tile-count, .archive-summary-n').forEach(el=>countUp(el));
}

// Progress ring — student-surface score display. Returns SVG markup; the
// fill sweeps in via the ring-sweep CSS animation on mount.
function ringHTML(pct, {size=96, stroke=7, color='var(--brand)', label=null, sub=''}={}) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const off = (c * (1 - p / 100)).toFixed(1);
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}">
      <circle class="ring-track" cx="${size/2}" cy="${size/2}" r="${r.toFixed(1)}" stroke-width="${stroke}"/>
      <circle class="ring-fill" cx="${size/2}" cy="${size/2}" r="${r.toFixed(1)}" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off}" style="--ring-c:${c.toFixed(1)}"/>
    </svg>
    <div class="ring-label"><span class="ring-label-val" style="color:${color}">${label != null ? label : p + '%'}</span>${sub ? `<span class="ring-label-sub">${sub}</span>` : ''}</div>
  </div>`;
}

// Celebration burst — used on student submit / personal best. Pure DOM+CSS,
// pieces remove themselves. No-op under prefers-reduced-motion.
function confettiBurst(count=90) {
  if (REDUCED_MOTION) return;
  const hues = ['var(--coral)','var(--amber)','var(--green)','var(--blue)','var(--purple)'];
  for (let i=0;i<count;i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    const drift = (Math.random()*240-120).toFixed(0);
    p.style.cssText = `left:${(Math.random()*100).toFixed(1)}vw;background:${hues[i%hues.length]};--cf-dur:${(2+Math.random()*1.6).toFixed(2)}s;--cf-delay:${(Math.random()*0.5).toFixed(2)}s;--cf-drift:${drift}px;--cf-spin:${(360+Math.random()*540).toFixed(0)}deg;width:${(6+Math.random()*5).toFixed(0)}px;height:${(9+Math.random()*6).toFixed(0)}px`;
    document.body.appendChild(p);
    setTimeout(()=>p.remove(), 4600);
  }
}

/* ══ TOPBAR SETUP ══ */
document.getElementById('user-name-top').textContent = user.name;
const avatarTop = document.getElementById('user-avatar-top');
avatarTop.style.background = user.avatarGradient;
avatarTop.textContent = user.initials;

/* ══ ROUTER ══ */
const SCREEN_META = {
  home:{label:'Home',parent:null},
  'my-tests':{label:'My Tests',parent:'home'},
  'create-test':{label:'Create a Test',parent:'my-tests'},
  templates:{label:'Blueprints',parent:'home'},
  bank:{label:'Question Bank',parent:'home'},
  'create-question':{label:'Create Question',parent:'bank'},
  results:{label:'Results & Analysis',parent:'home'},
  students:{label:'My Students',parent:'home'},
  'school-home':{label:'Home',parent:null},
  sections:{label:'Sections',parent:'school-home'},
  'section-detail':{label:'Section Detail',parent:'sections'},
  teachers:{label:'Teachers',parent:'school-home'},
  'students-admin':{label:'Students',parent:'school-home'},
  approvals:{label:'Approvals',parent:'school-home'},
  'school-reports':{label:'School Reports',parent:'school-home'},
  'activity-log':{label:'Activity Log',parent:'school-home'},
  'year-operations':{label:'End of Term',parent:'school-home'},
  announcements:{label:'Announcements',parent:'school-home'},
  'my-announcements':{label:'Announcements',parent:null},
  profile:{label:'My Profile',parent:null},
  'system-home':{label:'Home',parent:null},
  flags:{label:'Feature Flags',parent:'system-home'},
  'system-bank':{label:'System Bank',parent:'system-home'},
  'system-groups':{label:'Groups & Schools',parent:'system-home'},
  'test-detail':{label:'Test Detail',parent:'my-tests'},
  'eval-queue':{label:'Evaluation Queue',parent:'home'},
  'create-template':{label:'Blueprint Builder',parent:'templates'},
  'student-home':{label:'Home',parent:null},
  'student-tests':{label:'Tests to Take',parent:'student-home'},
  'student-reports':{label:'My Reports',parent:'student-home'},
  'student-report-detail':{label:'Report Detail',parent:'student-reports'},
  'student-topics':{label:'My Progress',parent:'student-home'},
  'student-topic-detail':{label:'Topic Detail',parent:'student-topics'},
  'student-retry':{label:'Retry',parent:'student-report-detail'},
  'student-retry-summary':{label:'Retry Summary',parent:'student-retry'},
  'test-runtime':{label:'Test in Progress',parent:null},
};

function navTo(id) {
  // Any navigation away from the test runtime tears down the immersive
  // takeover so the sidebar/topbar return.
  if (id !== 'test-runtime') document.body.classList.remove('taking-test');
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  const scr = document.getElementById('screen-'+id);
  if (scr) scr.classList.add('active');
  updateBreadcrumb(id);
  updateSidebarActive(id);
  history.pushState({screen:id},'','#'+id);
  closeNotif();
  window.scrollTo(0,0);
  // Render dynamic screens
  const renders = {
    home: renderHome,
    'my-tests': renderMyTests,
    templates: renderTemplates,
    bank: renderBank,
    results: loadResults,
    students: renderStudents,
    'school-home': renderSchoolHome,
    teachers: renderTeachers,
    'students-admin': renderStudentsAdmin,
    sections: renderSections,
    'section-detail': renderSectionDetail,
    'activity-log': renderActivityLog,
    'year-operations': renderYearOperations,
    announcements: renderAnnouncementsAdmin,
    'my-announcements': renderMyAnnouncements,
    profile: renderProfile,
    approvals: renderApprovals,
    'school-reports': renderSchoolReports,
    'system-home': renderSystemHome,
    flags: renderFlags,
    'system-bank': renderSystemBank,
    'system-groups': renderSystemGroups,
    'create-test': initCreateTest,
    'create-question': renderCreateQuestion,
    'translate': renderTranslate,
    'test-detail': ()=>{ renderTestDetail(); const t=S.tests.find(x=>x.id===currentTestId); if(t&&t.stage==='live') setTimeout(startDetailTimer,100); },
    'eval-queue': renderEvalQueue,
    'create-template': renderCreateTemplate,
    'student-home': renderStudentHome,
    'student-tests': renderStudentTestsScreen,
    'student-reports': renderStudentReportsScreen,
    'student-report-detail': renderStudentReportDetail,
    'student-topics': renderStudentTopicsScreen,
    'student-topic-detail': renderStudentTopicDetail,
    'student-retry': renderStudentRetryScreen,
    'student-retry-summary': renderStudentRetrySummary,
    'test-runtime': renderTestRuntime,
  };
  if (renders[id]) renders[id]();
  if (scr) animateStatVals(scr);
}

window.addEventListener('popstate', e => {
  const id = (e.state&&e.state.screen)||getDefaultScreen();
  navTo(id);
});

function getDefaultScreen() {
  if (isSystemAdmin())     return 'system-home';
  if (isSchoolAdmin()) return 'school-home';
  if (isStudent())     return 'student-home';
  return 'home'; // teacher (and fallback)
}

function updateBreadcrumb(id) {
  const bc = document.getElementById('breadcrumb');
  const meta = SCREEN_META[id];
  if (!meta) { bc.innerHTML = id; return; }
  const crumbs = [];
  let cur = id;
  while (cur) {
    const m = SCREEN_META[cur];
    if (!m) break;
    crumbs.unshift({id:cur,label:m.label});
    cur = m.parent;
  }
  bc.innerHTML = crumbs.map((c,i)=>
    i===crumbs.length-1
      ? `<span class="topbar-current">${c.label}</span>`
      : `<a onclick="navTo('${c.id}')">${c.label}</a><span class="topbar-sep"> › </span>`
  ).join('');
}

function updateSidebarActive(id) {
  document.querySelectorAll('.nav-item[data-screen]').forEach(el=>{
    el.classList.toggle('active', el.dataset.screen===id);
  });
}

/* ══ SIDEBAR RENDER ══ */
function renderSidebar() {
  const sb = document.getElementById('sidebar');
  const evalCount = S.tests.filter(t=>t.stage==='evaluating').reduce((a,t)=>a+(t.pendingEval||0),0);
  const myTestCount = S.tests.length;

  let nav = '';
  const navIcon = name => `<span class="nav-icon">${icon(name,16)}</span>`;
  if (isSystemAdmin()) {
    nav = `
      <div class="nav-item active" data-screen="system-home" onclick="navTo('system-home')">${navIcon('home')} Home</div>
      <div class="sidebar-section">Programme</div>
      <div class="nav-item" data-screen="school-reports" onclick="navTo('school-reports')">${navIcon('bar-chart')} Programme Reports</div>
      <div class="nav-item" data-screen="system-groups" onclick="navTo('system-groups')">${navIcon('building')} Groups & Schools</div>
      <div class="sidebar-section">Platform</div>
      <div class="nav-item" data-screen="system-bank" onclick="navTo('system-bank')">${navIcon('database')} System Bank<span class="nav-badge">2847</span></div>
      <div class="nav-item" data-screen="flags" onclick="navTo('flags')">${navIcon('flag')} Feature Flags<span class="nav-badge">${S.flags.length}</span></div>
    `;
  } else if (isSchoolAdmin()) {
    // Admin nav, plus a "Teaching" section if this user is also a teacher
    nav = `
      <div class="nav-item active" data-screen="school-home" onclick="navTo('school-home')">${navIcon('home')} Home</div>
      <div class="sidebar-section">School</div>
      <div class="nav-item" data-screen="sections" onclick="navTo('sections')">${navIcon('grid')} Sections<span class="nav-badge">${(S.sections||[]).filter(s=>!s.archived).length}</span></div>
      <div class="nav-item" data-screen="teachers" onclick="navTo('teachers')">${navIcon('users')} Teachers<span class="nav-badge">${S.teachers.length}</span></div>
      <div class="nav-item" data-screen="students-admin" onclick="navTo('students-admin')">${navIcon('grad-cap')} Students<span class="nav-badge">${S.students.length}</span></div>
      <div class="nav-item" data-screen="school-reports" onclick="navTo('school-reports')">${navIcon('bar-chart')} School Reports</div>
      <div class="sidebar-section">Management</div>
      ${(function(){
        const pending = (typeof pendingScopeRequests === 'function') ? pendingScopeRequests().length : 0;
        const badge = pending ? `<span class="nav-badge amber">${pending}</span>` : '';
        return `<div class="nav-item" data-screen="approvals" onclick="navTo('approvals')">${navIcon('arrow-up-circle')} Approvals${badge}</div>`;
      })()}
      ${(function(){
        const schoolBank = (S.questions||[]).filter(q => q.scope === 'school' && !q.retired).length;
        return `<div class="nav-item" data-screen="bank" onclick="navTo('bank')">${navIcon('book')} School Bank<span class="nav-badge">${schoolBank}</span></div>`;
      })()}
      <div class="nav-item" data-screen="announcements" onclick="navTo('announcements')">${navIcon('megaphone')} Announcements<span class="nav-badge">${(S.announcements||[]).length}</span></div>
      <div class="nav-item" data-screen="year-operations" onclick="navTo('year-operations')">${navIcon('calendar')} End of Term</div>
      <div class="nav-item" data-screen="activity-log" onclick="navTo('activity-log')">${navIcon('history')} Activity Log</div>
      ${isTeacher() ? `
        <div class="sidebar-section">My Teaching</div>
        <div class="nav-item" data-screen="my-tests" onclick="navTo('my-tests')">${navIcon('clipboard')} My Tests<span class="nav-badge">${myTestCount}</span></div>
        <div class="nav-item" data-screen="create-test" onclick="navTo('create-test')">${navIcon('plus')} Create a Test</div>
        <div class="nav-item" data-screen="results" onclick="navTo('results')">${navIcon('bar-chart')} My Results</div>
      ` : ''}
    `;
  } else if (isStudent()) {
    const unread = (typeof unreadAnnouncementsFor === 'function') ? unreadAnnouncementsFor(user).length : 0;
    nav = `
      <div class="nav-item active" data-screen="student-home" onclick="navTo('student-home')">${navIcon('home')} Home</div>
      <div class="sidebar-section">My Tests</div>
      <div class="nav-item" data-screen="student-tests" onclick="navTo('student-tests')">${navIcon('file-text')} Tests to Take</div>
      <div class="nav-item" data-screen="student-reports" onclick="navTo('student-reports')">${navIcon('bar-chart')} My Reports</div>
      <div class="nav-item" data-screen="student-topics" onclick="navTo('student-topics')">${navIcon('trending-up')} My Progress</div>
      <div class="sidebar-section">School</div>
      <div class="nav-item" data-screen="my-announcements" onclick="navTo('my-announcements')">${navIcon('megaphone')} Announcements${unread?`<span class="nav-badge" style="background:var(--coral)">${unread}</span>`:''}</div>
    `;
  } else {
    // Teacher (and fallback)
    const unread = (typeof unreadAnnouncementsFor === 'function') ? unreadAnnouncementsFor(user).length : 0;
    nav = `
      <div class="nav-item active" data-screen="home" onclick="navTo('home')">${navIcon('home')} Home</div>
      <div class="sidebar-section">My Work</div>
      <div class="nav-item" data-screen="my-tests" onclick="navTo('my-tests')">${navIcon('clipboard')} My Tests<span class="nav-badge">${myTestCount}</span></div>
      <div class="nav-item" data-screen="create-test" onclick="navTo('create-test')">${navIcon('plus')} Create a Test</div>
      <div class="nav-item" data-screen="templates" onclick="navTo('templates')">${navIcon('layout')} Blueprints<span class="nav-badge">${S.templates.length}</span></div>
      <div class="sidebar-section">My Class</div>
      <div class="nav-item" data-screen="students" onclick="navTo('students')">${navIcon('users')} My Students</div>
      <div class="nav-item" data-screen="results" onclick="navTo('results')">${navIcon('bar-chart')} Results & Analysis</div>
      <div class="sidebar-section">Resources</div>
      <div class="nav-item" data-screen="bank" onclick="navTo('bank')">${navIcon('book')} Question Bank<span class="nav-badge">${S.questions.length}</span></div>
      ${(function(){
        const txOpenCount = (S.translations||[]).filter(t => t.status !== 'published' && t.status !== 'rejected').length;
        return `<div class="nav-item" data-screen="translate" onclick="navTo('translate')">${navIcon('globe')} Translate${txOpenCount?`<span class="nav-badge" style="background:#7C3AED">${txOpenCount}</span>`:''}</div>`;
      })()}
      <div class="nav-item" data-screen="my-announcements" onclick="navTo('my-announcements')">${navIcon('megaphone')} Announcements${unread?`<span class="nav-badge" style="background:var(--coral)">${unread}</span>`:''}</div>
    `;
  }

  sb.innerHTML = `
    <div class="sidebar-logo">
      <div class="sidebar-logo-mark">M</div>
      <div><div class="sidebar-logo-text">Assessment Platform</div><div class="sidebar-logo-sub">${user.school}</div></div>
    </div>
    ${nav}
    <div class="sidebar-footer">
      <div class="sidebar-avatar" style="background:${user.avatarGradient}">${user.initials}</div>
      <div><div class="sidebar-name">${user.name}</div><div class="sidebar-role">${user.subject || (user.roles||[]).map(roleLabel).join(' · ')}</div></div>
      <span class="sidebar-logout" onclick="logout()" title="Sign out">${icon('log-out',14)}</span>
    </div>
  `;
}

/* ══ TOAST ══ */
let toastT;
function toast(msg,type='info') {
  const el=document.getElementById('toast-el');
  document.getElementById('toast-text').textContent=msg;
  el.className='toast '+type+' show';
  clearTimeout(toastT);
  toastT=setTimeout(()=>el.className='toast '+type,3400);
}

/* ══ MODAL ══ */
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
// Modals built dynamically (appended to body on open) can set
// data-removable="true" so Esc fully removes them instead of just hiding;
// static modals declared in app.html continue to use the .open toggle.
document.addEventListener('keydown',e=>{
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.modal-overlay.open').forEach(m => {
    if (m.dataset.removable === 'true') m.remove();
    else m.classList.remove('open');
  });
});

/* ══ NOTIFICATIONS ══ */
function toggleNotif() { document.getElementById('notif-dropdown').classList.toggle('open'); renderNotifList(); }
function closeNotif() { document.getElementById('notif-dropdown').classList.remove('open'); }
document.addEventListener('click',e=>{ const b=document.getElementById('notif-btn'),d=document.getElementById('notif-dropdown'); if(b&&d&&!b.contains(e.target)&&!d.contains(e.target)) d.classList.remove('open'); });

/* ══ USER MENU (topbar profile dropdown) ══ */
function toggleUserMenu(ev){
  if (ev) ev.stopPropagation();
  const dd = document.getElementById('user-dropdown');
  const willOpen = !dd.classList.contains('open');
  dd.classList.toggle('open');
  if (willOpen) {
    // Populate header with current persona
    const allRoles = (user.roles || []);
    const primary = user.primaryRole || allRoles[0] || 'teacher';
    const roleList = allRoles.map(r => (typeof roleLabel==='function'?roleLabel(r):r)).join(' · ');
    const switcherHTML = allRoles.length > 1 ? `
      <div style="padding:10px 16px;border-bottom:1.5px solid var(--border);background:var(--bg)">
        <div style="font-size:10px;font-weight:800;color:var(--text-2);text-transform:uppercase;letter-spacing:.07em;font-family:var(--head);margin-bottom:6px">Working as</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          ${allRoles.map(r => {
            const isActive = r === primary;
            return `<button onclick="switchPrimaryRole('${r}')" style="padding:5px 11px;border-radius:var(--r-pill);font-size:11px;font-weight:700;cursor:pointer;border:1.5px solid ${isActive?'var(--coral)':'var(--border)'};background:${isActive?'var(--coral-l)':'var(--surface)'};color:${isActive?'var(--coral-d)':'var(--text)'}">${isActive?'● ':''}${typeof roleLabel==='function'?roleLabel(r):r}</button>`;
          }).join('')}
        </div>
      </div>` : '';
    document.getElementById('user-dropdown-header').innerHTML = `
      <div style="width:40px;height:40px;border-radius:50%;background:${user.avatarGradient||'var(--coral)'};color:#fff;display:flex;align-items:center;justify-content:center;font-family:var(--head);font-weight:700;font-size:14px;flex-shrink:0">${user.initials||'??'}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${user.name||'User'}</div>
        <div style="font-size:11px;color:var(--text-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${roleList||'—'}</div>
      </div>`;
    // Inject the switcher right after the header — re-runs cheaply each open.
    const oldSwitcher = document.getElementById('user-dropdown-switcher');
    if (oldSwitcher) oldSwitcher.remove();
    if (switcherHTML) {
      const sw = document.createElement('div');
      sw.innerHTML = switcherHTML;
      const child = sw.firstElementChild;
      child.id = 'user-dropdown-switcher';
      document.getElementById('user-dropdown-header').insertAdjacentElement('afterend', child);
    }
  }
}

// C1: multi-role context switch. Re-orders user.roles so primary leads,
// then re-renders sidebar + lands on the new role's default screen. The
// user object lives in sessionStorage (separate from S in localStorage),
// so we persist it there too — survives reloads within the session.
function switchPrimaryRole(role){
  if (!user.roles || !user.roles.includes(role)) { toast('Role not held','error'); return; }
  user.primaryRole = role;
  user.roles = [role, ...user.roles.filter(r => r !== role)];
  try { sessionStorage.setItem('user', JSON.stringify(user)); } catch(_) {}
  closeUserMenu();
  if (typeof renderSidebar === 'function') renderSidebar();
  if (typeof getDefaultScreen === 'function') {
    navTo(getDefaultScreen());
  } else {
    navTo('home');
  }
  toast(`Now working as ${typeof roleLabel==='function'?roleLabel(role):role}`, 'success');
}
function closeUserMenu(){ document.getElementById('user-dropdown').classList.remove('open'); }
document.addEventListener('click',e=>{ const b=document.getElementById('user-btn'),d=document.getElementById('user-dropdown'); if(b&&d&&!b.contains(e.target)&&!d.contains(e.target)) d.classList.remove('open'); });

function renderNotifList() {
  const list = document.getElementById('notif-list');
  list.innerHTML = S.notifications.map(n=>`
    <div class="notif-item ${n.unread?'unread':''}" onclick="handleNotif('${n.id}')">
      <div style="font-size:16px;flex-shrink:0">${n.icon}</div>
      <div style="flex:1"><div class="notif-text">${n.text}</div><div class="notif-time">${n.time}</div></div>
      ${n.unread?'<div class="notif-dot"></div>':''}
    </div>`).join('');
}

function handleNotif(id) {
  const n=S.notifications.find(x=>x.id===id); if(!n)return;
  n.unread=false; saveState(S); updateNotifBadge(); closeNotif();
  if(n.screen) navTo(n.screen);
}

function markAllRead() { S.notifications.forEach(n=>n.unread=false); saveState(S); updateNotifBadge(); renderNotifList(); }

function updateNotifBadge() {
  const u=S.notifications.filter(n=>n.unread).length;
  const el=document.getElementById('notif-count');
  el.textContent=u; el.style.display=u?'flex':'none';
}

/* ══ ANNOUNCEMENTS — TOPBAR ══ */
function toggleAnn() {
  const dd = document.getElementById('ann-dropdown'); if (!dd) return;
  // Close notif if open
  const nd = document.getElementById('notif-dropdown'); if (nd) nd.classList.remove('open');
  dd.classList.toggle('open');
  if (dd.classList.contains('open')) renderAnnList();
}
function closeAnn() { const dd = document.getElementById('ann-dropdown'); if (dd) dd.classList.remove('open'); }
document.addEventListener('click',e=>{ const b=document.getElementById('ann-btn'),d=document.getElementById('ann-dropdown'); if(b&&d&&!b.contains(e.target)&&!d.contains(e.target)) d.classList.remove('open'); });

function renderAnnList() {
  const list = document.getElementById('ann-list'); if (!list) return;
  if (typeof unreadAnnouncementsFor !== 'function' || typeof announcementVisibleTo !== 'function') {
    list.innerHTML = '<div style="padding:24px;text-align:center;color:var(--muted);font-size:12px">No announcements.</div>';
    return;
  }
  const uid = userAnnouncementId(user);
  const visible = (S.announcements||[]).filter(a => announcementVisibleTo(a, user)).slice().sort((a,b)=>{
    // unread first, urgent on top within each bucket, then newest first
    const aRead = (a.readBy||[]).includes(uid), bRead = (b.readBy||[]).includes(uid);
    if (aRead !== bRead) return aRead ? 1 : -1;
    const aUrg = a.priority==='urgent', bUrg = b.priority==='urgent';
    if (aUrg !== bUrg) return aUrg ? -1 : 1;
    return b.postedAt - a.postedAt;
  }).slice(0, 8);

  if (!visible.length) {
    list.innerHTML = '<div style="padding:32px 16px;text-align:center;color:var(--muted);font-size:12px">No announcements yet.</div>';
    return;
  }
  list.innerHTML = visible.map(a => {
    const isRead = (a.readBy||[]).includes(uid);
    const cls = `ann-item ${isRead?'':'unread'} ${a.priority==='urgent'?'urgent':''}`;
    const urgentPill = a.priority==='urgent' ? '<span style="background:var(--red-l);color:var(--red);font-size:9px;font-weight:800;padding:1px 6px;border-radius:var(--r-pill);flex-shrink:0">🚨 URGENT</span>' : '';
    return `<div class="${cls}" onclick="handleAnnClick('${a.id}')">
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${urgentPill}<span class="ann-item-title">${a.title}</span></div>
        <div class="ann-item-body">${(a.body||'').slice(0,120)}${(a.body||'').length>120?'…':''}</div>
        <div class="ann-item-meta">${typeof formatRelativeTime==='function'?formatRelativeTime(a.postedAt):''} · ${a.authorName||'—'}${isRead?'':' · <span style="color:var(--coral);font-weight:700">● new</span>'}</div>
      </div>
    </div>`;
  }).join('');
}

function handleAnnClick(id) {
  if (typeof markAnnouncementRead === 'function') markAnnouncementRead(id);
  updateAnnBadge();
  renderAnnList();
  closeAnn();
  navTo('my-announcements');
}

function markAllAnnouncementsRead() {
  if (typeof userAnnouncementId !== 'function' || typeof announcementVisibleTo !== 'function') return;
  const uid = userAnnouncementId(user);
  (S.announcements||[]).forEach(a => {
    if (announcementVisibleTo(a, user)) {
      a.readBy = a.readBy || [];
      if (!a.readBy.includes(uid)) a.readBy.push(uid);
    }
  });
  if (typeof saveState === 'function') saveState(S);
  updateAnnBadge();
  renderAnnList();
  if (typeof renderSidebar === 'function') renderSidebar();
  // Refresh active home if shown
  const active = document.querySelector('.screen.active');
  if (active && active.id === 'screen-home' && typeof renderHome === 'function') renderHome();
  if (active && active.id === 'screen-student-home' && typeof renderStudentHome === 'function') renderStudentHome();
  if (typeof toast === 'function') toast('All announcements marked as read','info');
}

function updateAnnBadge() {
  const btn = document.getElementById('ann-btn'); const el = document.getElementById('ann-count');
  if (!btn || !el) return;
  if (typeof unreadAnnouncementsFor !== 'function') { el.style.display='none'; btn.classList.remove('has-urgent'); return; }
  const unread = unreadAnnouncementsFor(user);
  const hasUrgent = unread.some(a => a.priority === 'urgent');
  el.textContent = unread.length;
  el.style.display = unread.length ? 'flex' : 'none';
  btn.classList.toggle('has-urgent', hasUrgent);
}

