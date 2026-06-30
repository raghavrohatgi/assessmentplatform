/* ══ AUTH ══ */
const ROLES = {
  TEACHER:      'teacher',
  SCHOOL_ADMIN: 'school_admin',
  GROUP_ADMIN:  'group_admin',
  GCA:          'gca',           // Group Curriculum Admin — required for group-managed blueprints (ctp-02 §2.6)
  SYSTEM_ADMIN:     'system_admin',
  STUDENT:      'student',
  PARENT:       'parent',
  TRANSLATOR:   'translator', // can review/approve AI-drafted translations; can coexist with teacher
};

const user = (() => {
  const raw = JSON.parse(sessionStorage.getItem('ms_user') || 'null') || {
    roles: ['teacher'], name: 'Raghav Rohatgi', initials: 'RR',
    school: 'Springfield High School, Pune', subject: 'Grade 5 · Mathematics',
    sections: ['Grade 5A','Grade 5B'],
    avatarGradient: 'linear-gradient(135deg, #F47C57, #F9A826)',
  };
  // Migrate legacy single-role users coming from sessionStorage
  if (raw && !raw.roles && raw.role) raw.roles = [raw.role];
  if (raw && !Array.isArray(raw.roles)) raw.roles = raw.roles ? [raw.roles] : ['teacher'];
  return raw;
})();
// If opened directly without login, still works — defaults to teacher view

function hasRole(role){ return Array.isArray(user.roles) && user.roles.includes(role); }
function isTeacher(){     return hasRole(ROLES.TEACHER); }
function isSchoolAdmin(){ return hasRole(ROLES.SCHOOL_ADMIN); }
function isGroupAdmin(){  return hasRole(ROLES.GROUP_ADMIN); }
function isGCA(){         return hasRole(ROLES.GCA); }
function isSystemAdmin(){     return hasRole(ROLES.SYSTEM_ADMIN); }
function isStudent(){     return hasRole(ROLES.STUDENT); }
function isParent(){      return hasRole(ROLES.PARENT); }
function isTranslator(){  return hasRole(ROLES.TRANSLATOR); }
function canTranslate(){  return isTeacher() || isTranslator() || isSchoolAdmin() || isSystemAdmin(); }
// Primary role for default landing. Honours user.primaryRole when set
// (multi-role users can override via the topbar role-switcher); falls back
// to the precedence order system_admin > group_admin > gca > school_admin > teacher > student > parent.
function primaryRole(){
  if (user.primaryRole && hasRole(user.primaryRole)) return user.primaryRole;
  for (const r of [ROLES.SYSTEM_ADMIN, ROLES.GROUP_ADMIN, ROLES.GCA, ROLES.SCHOOL_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT]) {
    if (hasRole(r)) return r;
  }
  return ROLES.TEACHER;
}
function roleLabel(r){
  return {teacher:'Teacher', school_admin:'School Admin', group_admin:'Group Admin', gca:'Group Curriculum Admin', system_admin:'System Admin', student:'Student', parent:'Parent', translator:'Translator'}[r] || r;
}

function logout() { sessionStorage.clear(); window.location.href = 'index.html'; }

// Time-of-day greeting based on local clock. Buckets: 5–11 morning, 12–16 afternoon, 17–4 evening.
function timeOfDayGreeting(){
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  return 'Good evening';
}

/* ══ ACTIVITY LOG ══ */
// action: short verb like 'teacher.add', 'student.remove', 'section.archive'
// summary: human-readable one-liner
// meta: optional extra { entityId, entityName, ...anything }
function logActivity(action, summary, meta = {}) {
  if (!S.activityLog) S.activityLog = [];
  S.activityLog.unshift({
    id: 'evt' + Date.now().toString(36) + Math.random().toString(36).slice(2,6),
    ts: Date.now(),
    actor: user.name || 'Unknown',
    actorRoles: user.roles || [],
    action,
    summary,
    meta,
  });
  // Cap at 500 most recent
  if (S.activityLog.length > 500) S.activityLog.length = 500;
  saveState(S);
}

function formatRelativeTime(ts){
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff/86400)}d ago`;
  return new Date(ts).toLocaleDateString('en-IN', {day:'numeric', month:'short'});
}

/* ══ STATE ══ */
const SK = 'ms_app_v1';
// STATE_VERSION — bump ONLY for breaking schema changes. Additive seed data
// belongs in the S._migrations flag-map at the bottom of this file.
//
// Changelog (newest first; truncate at v15):
//   v23 — current. Includes scope-request seed migration (2026-05-20)
//         which puts q1/q6 into pending school-promotion state, and the
//         per-question scopeRequest / scopeRejection fields used by the
//         school-admin Approvals queue.
//   v22 — passages-leaves backfill + mixed-passage demo test (t52).
//   v21 — student revision-list demo marks + mastery red-tier demo seed.
//   v20 — topic-catalogue seed (V2 §7.1 mastery-grid prerequisite).
//   v19 — student-attempt .questions enrichment (per-Q response array).
//   v18 — student attempts gained .subject for filtering.
//   v17 — multi-live demo (multiple live tests at once for status pills).
//   v16 — first cut of S.studentAttempts (single-attempt per test, no .questions).
//   v15 and earlier — pre-history; treat as initial seed.
const STATE_VERSION = 23;

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(SK)) || {};
    // Version guard — clear stale state from old builds
    if (!raw._v || raw._v < STATE_VERSION) { localStorage.removeItem(SK); return {}; }
    return raw;
  } catch(e) { localStorage.removeItem(SK); return {}; }
}
function saveState(s) { try { s._v = STATE_VERSION; localStorage.setItem(SK, JSON.stringify(s)); } catch(e) {} }

let S = loadState();
if (!S.frameworks) S.frameworks = ['NCERT-LO-2017', 'CBSE-CBE-2024'];
if (!S.tests) S.tests = [
  // ── In-flight ──
  {id:'t1',name:'Gr5 Maths — Fortnightly #4',stage:'live',subject:'Mathematics',grade:'Grade 5A',qCount:15,duration:40,topics:['Fractions','Area'],chapterIds:['ncert-m5-ch3','ncert-m5-ch4'],submitted:12,total:28,inProgress:6,timeLeft:'28 min'},
  // Extra live tests (scale-test seeds — exercise the multi-live pill)
  {id:'t1b',name:'Gr5B Maths — Fortnightly #4',stage:'live',subject:'Mathematics',grade:'Grade 5B',qCount:15,duration:40,topics:['Fractions','Area'],chapterIds:['ncert-m5-ch3','ncert-m5-ch4'],submitted:18,total:26,inProgress:4,timeLeft:'22 min'},
  {id:'t1c',name:'Gr6 Maths — Decimals Test',stage:'live',subject:'Mathematics',grade:'Grade 6A',qCount:20,duration:45,topics:['Decimals'],chapterIds:['ncert-m6-ch1'],submitted:8,total:30,inProgress:14,timeLeft:'35 min'},
  {id:'t1d',name:'Gr5 Science — Plant Life',stage:'live',subject:'Science',grade:'Grade 5A',qCount:12,duration:30,topics:['Plants','Photosynthesis'],chapterIds:[],submitted:3,total:28,inProgress:21,timeLeft:'4 min'},
  {id:'t1e',name:'Gr5 English — Grammar #3',stage:'live',subject:'English',grade:'Grade 5A',qCount:10,duration:20,topics:['Tenses','Punctuation'],chapterIds:[],submitted:24,total:28,inProgress:2,timeLeft:'8 min'},
  {id:'t1f',name:'Gr6 Science — Motion',stage:'live',subject:'Science',grade:'Grade 6A',qCount:15,duration:35,topics:['Motion','Force'],chapterIds:[],submitted:11,total:30,inProgress:9,timeLeft:'17 min'},
  {id:'t1g',name:'Gr5B English — Reading Comp',stage:'live',subject:'English',grade:'Grade 5B',qCount:8,duration:25,topics:['Reading'],chapterIds:[],submitted:22,total:26,inProgress:3,timeLeft:'2 min'},
  {id:'t2',name:'Grade 6 Science — Unit Test',stage:'draft',subject:'Science',grade:'Grade 6A',qCount:10,totalNeeded:15,duration:45,topics:['Plants'],chapterIds:[],missingQ:5},
  {id:'t4',name:'Fractions Chapter Test',stage:'evaluating',subject:'Mathematics',grade:'Grade 5B',qCount:20,duration:50,topics:['Fractions'],chapterIds:['ncert-m5-ch3','cbse-m5-ch3'],pendingEval:12,aiDone:8,classAvg:68,date:'May 5'},
  {id:'t5',name:'Gr5B Fortnightly #4',stage:'scheduled',subject:'Mathematics',grade:'Grade 5B',qCount:15,duration:40,topics:['Area','Numbers'],chapterIds:['ncert-m5-ch4','ncert-m5-ch5'],scheduledAt:'May 19, 09:00'},
  {id:'t6',name:'Area & Perimeter Quiz',stage:'ready',subject:'Mathematics',grade:'Grade 5A',qCount:10,duration:20,topics:['Area','Perimeter'],chapterIds:['ncert-m5-ch4']},
  // Added drafts (the long tail — half-finished tests)
  {id:'t7',name:'Gr5 English — Comprehension Set 4',stage:'draft',subject:'English',grade:'Grade 5A',qCount:4,totalNeeded:12,duration:30,topics:['Reading'],chapterIds:[],missingQ:8},
  {id:'t8',name:'Gr6 Maths — Term 1 Recap',stage:'draft',subject:'Mathematics',grade:'Grade 6A',qCount:18,totalNeeded:25,duration:60,topics:['Decimals','Ratios'],chapterIds:[],missingQ:7},
  // Added ready
  {id:'t9',name:'Plants & Photosynthesis Quiz',stage:'ready',subject:'Science',grade:'Grade 5A',qCount:8,duration:15,topics:['Plants'],chapterIds:[]},
  // Added scheduled (this week + later)
  {id:'t10',name:'Gr5A Weekly Recap — May 20',stage:'scheduled',subject:'Mathematics',grade:'Grade 5A',qCount:10,duration:20,topics:['Decimals'],chapterIds:['ncert-m5-ch5'],scheduledAt:'May 20, 11:30'},
  {id:'t11',name:'Gr6 Science Unit 2',stage:'scheduled',subject:'Science',grade:'Grade 6A',qCount:20,duration:45,topics:['Motion'],chapterIds:[],scheduledAt:'May 24, 09:00'},
  {id:'t12',name:'Gr5B Mid-Term Mock',stage:'scheduled',subject:'Mathematics',grade:'Grade 5B',qCount:30,duration:90,topics:['Mixed'],chapterIds:[],scheduledAt:'May 28, 10:00'},
  // Added evaluating
  {id:'t13',name:'Gr6 English Essay Mock',stage:'evaluating',subject:'English',grade:'Grade 6A',qCount:6,duration:45,topics:['Writing'],chapterIds:[],pendingEval:18,aiDone:0,classAvg:0,date:'May 14'},
  // Done — wider archive (most volume sits here)
  {id:'t3',name:'Gr5 Maths — Fortnightly #3',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:15,duration:40,topics:['Fractions','Perimeter'],chapterIds:['ncert-m5-ch3','ncert-m5-ch4'],classAvg:72,submitted:26,total:28,date:'May 8',endedAt:Date.parse('2026-05-08')},
  {id:'t14',name:'Gr5A Weekly Recap — May 6',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:10,duration:20,topics:['Decimals'],chapterIds:['ncert-m5-ch5'],classAvg:78,submitted:27,total:28,date:'May 6',endedAt:Date.parse('2026-05-06')},
  {id:'t15',name:'Gr5B Area & Perimeter',stage:'done',subject:'Mathematics',grade:'Grade 5B',qCount:12,duration:25,topics:['Area','Perimeter'],chapterIds:['ncert-m5-ch4'],classAvg:65,submitted:24,total:26,date:'May 2',endedAt:Date.parse('2026-05-02')},
  {id:'t16',name:'Gr6 Science — Living World',stage:'done',subject:'Science',grade:'Grade 6A',qCount:18,duration:40,topics:['Cells'],chapterIds:[],classAvg:71,submitted:29,total:30,date:'Apr 28',endedAt:Date.parse('2026-04-28')},
  {id:'t17',name:'Gr5 English — Grammar #2',stage:'done',subject:'English',grade:'Grade 5A',qCount:15,duration:30,topics:['Tenses'],chapterIds:[],classAvg:81,submitted:28,total:28,date:'Apr 24',endedAt:Date.parse('2026-04-24')},
  {id:'t18',name:'Gr5 Maths — Fortnightly #2',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:15,duration:40,topics:['Fractions'],chapterIds:['ncert-m5-ch3'],classAvg:69,submitted:25,total:28,date:'Apr 22',endedAt:Date.parse('2026-04-22')},
  {id:'t19',name:'Gr5B Maths — Fortnightly #2',stage:'done',subject:'Mathematics',grade:'Grade 5B',qCount:15,duration:40,topics:['Fractions'],chapterIds:['ncert-m5-ch3'],classAvg:74,submitted:25,total:26,date:'Apr 22',endedAt:Date.parse('2026-04-22')},
  {id:'t20',name:'Gr6 Maths — Decimals Test',stage:'done',subject:'Mathematics',grade:'Grade 6A',qCount:20,duration:45,topics:['Decimals'],chapterIds:[],classAvg:58,submitted:28,total:30,date:'Apr 16',endedAt:Date.parse('2026-04-16')},
  {id:'t21',name:'Gr5A Weekly Recap — Apr 12',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:10,duration:20,topics:['Place Value'],chapterIds:['ncert-m5-ch5'],classAvg:76,submitted:26,total:28,date:'Apr 12',endedAt:Date.parse('2026-04-12')},
  {id:'t22',name:'Gr5 Science — Plants Quiz',stage:'done',subject:'Science',grade:'Grade 5A',qCount:8,duration:15,topics:['Plants'],chapterIds:[],classAvg:83,submitted:28,total:28,date:'Apr 9',endedAt:Date.parse('2026-04-09')},
  {id:'t23',name:'Gr5B Maths — Fortnightly #1',stage:'done',subject:'Mathematics',grade:'Grade 5B',qCount:15,duration:40,topics:['Fractions','Area'],chapterIds:['ncert-m5-ch3','ncert-m5-ch4'],classAvg:62,submitted:24,total:26,date:'Apr 5',endedAt:Date.parse('2026-04-05')},
  {id:'t24',name:'Gr5 Maths — Fortnightly #1',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:15,duration:40,topics:['Fractions','Area'],chapterIds:['ncert-m5-ch3','ncert-m5-ch4'],classAvg:70,submitted:27,total:28,date:'Apr 5',endedAt:Date.parse('2026-04-05')},
  {id:'t25',name:'Gr6 English — Essay #1',stage:'done',subject:'English',grade:'Grade 6A',qCount:5,duration:60,topics:['Writing'],chapterIds:[],classAvg:67,submitted:29,total:30,date:'Mar 28',endedAt:Date.parse('2026-03-28')},
  {id:'t26',name:'Gr5 Maths — Diagnostic',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:25,duration:60,topics:['Mixed'],chapterIds:[],classAvg:64,submitted:28,total:28,date:'Mar 14',endedAt:Date.parse('2026-03-14')},
  // ── Density seed (May 2026) — enough drafts/scheduled to demo column grouping; deeper archive to demo monthly buckets ──
  // Extra drafts — push column over the 8-card grouping threshold
  {id:'t27',name:'Gr7A Maths — Algebra Diagnostic',stage:'draft',subject:'Mathematics',grade:'Grade 7A',qCount:6,totalNeeded:20,duration:45,topics:['Algebra'],chapterIds:[],missingQ:14},
  {id:'t28',name:'Gr5A Maths — Rounding Quick Quiz',stage:'draft',subject:'Mathematics',grade:'Grade 5A',qCount:3,totalNeeded:10,duration:15,topics:['Rounding'],chapterIds:[],missingQ:7},
  {id:'t29',name:'Gr6B Science — Forces Unit',stage:'draft',subject:'Science',grade:'Grade 6B',qCount:8,totalNeeded:18,duration:40,topics:['Forces','Motion'],chapterIds:[],missingQ:10},
  {id:'t30',name:'Gr5B English — Vocabulary Set 3',stage:'draft',subject:'English',grade:'Grade 5B',qCount:7,totalNeeded:15,duration:25,topics:['Vocabulary'],chapterIds:[],missingQ:8},
  {id:'t31',name:'Gr6A Maths — Percentages',stage:'draft',subject:'Mathematics',grade:'Grade 6A',qCount:12,totalNeeded:15,duration:35,topics:['Percentages'],chapterIds:[],missingQ:3},
  {id:'t32',name:'Gr7A Science — Cells Refresher',stage:'draft',subject:'Science',grade:'Grade 7A',qCount:5,totalNeeded:12,duration:30,topics:['Cells'],chapterIds:[],missingQ:7},
  {id:'t33',name:'Gr5A Science — States of Matter',stage:'draft',subject:'Science',grade:'Grade 5A',qCount:2,totalNeeded:10,duration:20,topics:['States of Matter'],chapterIds:[],missingQ:8},
  // Extra scheduled — push column over threshold
  {id:'t34',name:'Gr6A English Comprehension Test',stage:'scheduled',subject:'English',grade:'Grade 6A',qCount:12,duration:35,topics:['Reading'],chapterIds:[],scheduledAt:'May 21, 10:30'},
  {id:'t35',name:'Gr7A Maths — Algebra Intro',stage:'scheduled',subject:'Mathematics',grade:'Grade 7A',qCount:15,duration:40,topics:['Algebra'],chapterIds:[],scheduledAt:'May 22, 09:00'},
  {id:'t36',name:'Gr5A Science Quick Check',stage:'scheduled',subject:'Science',grade:'Grade 5A',qCount:8,duration:15,topics:['Plants'],chapterIds:[],scheduledAt:'May 23, 11:00'},
  {id:'t37',name:'Gr6B Maths — Ratio Test',stage:'scheduled',subject:'Mathematics',grade:'Grade 6B',qCount:18,duration:45,topics:['Ratio'],chapterIds:[],scheduledAt:'May 26, 09:30'},
  {id:'t38',name:'Gr7A English — Reading Comprehension',stage:'scheduled',subject:'English',grade:'Grade 7A',qCount:10,duration:30,topics:['Reading'],chapterIds:[],scheduledAt:'May 27, 10:00'},
  {id:'t39',name:'Gr5B Maths — Mid-Term Recap',stage:'scheduled',subject:'Mathematics',grade:'Grade 5B',qCount:25,duration:60,topics:['Mixed'],chapterIds:[],scheduledAt:'May 29, 09:00'},
  // Deeper archive — span Feb-Mar so monthly buckets become visible
  {id:'t40',name:'Gr5A Maths — Mock #2',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:20,duration:50,topics:['Mixed'],chapterIds:[],classAvg:73,submitted:27,total:28,date:'Mar 8',endedAt:Date.parse('2026-03-08')},
  {id:'t41',name:'Gr5B Science — Ecosystems',stage:'done',subject:'Science',grade:'Grade 5B',qCount:15,duration:35,topics:['Ecosystems'],chapterIds:[],classAvg:69,submitted:25,total:26,date:'Mar 5',endedAt:Date.parse('2026-03-05')},
  {id:'t42',name:'Gr6A Maths — Mock #2',stage:'done',subject:'Mathematics',grade:'Grade 6A',qCount:25,duration:60,topics:['Mixed'],chapterIds:[],classAvg:66,submitted:28,total:30,date:'Mar 2',endedAt:Date.parse('2026-03-02')},
  {id:'t43',name:'Gr5 English — Grammar #1',stage:'done',subject:'English',grade:'Grade 5A',qCount:15,duration:30,topics:['Tenses'],chapterIds:[],classAvg:75,submitted:27,total:28,date:'Feb 26',endedAt:Date.parse('2026-02-26')},
  {id:'t44',name:'Gr5B Maths — Decimals Drill',stage:'done',subject:'Mathematics',grade:'Grade 5B',qCount:12,duration:25,topics:['Decimals'],chapterIds:[],classAvg:70,submitted:25,total:26,date:'Feb 20',endedAt:Date.parse('2026-02-20')},
  {id:'t45',name:'Gr6A Science — Light',stage:'done',subject:'Science',grade:'Grade 6A',qCount:18,duration:40,topics:['Light'],chapterIds:[],classAvg:72,submitted:29,total:30,date:'Feb 14',endedAt:Date.parse('2026-02-14')},
  {id:'t46',name:'Gr5A Maths — Mock #1',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:20,duration:50,topics:['Mixed'],chapterIds:[],classAvg:68,submitted:26,total:28,date:'Feb 7',endedAt:Date.parse('2026-02-07')},
  {id:'t47',name:'Gr6A English — Essay Draft',stage:'done',subject:'English',grade:'Grade 6A',qCount:5,duration:60,topics:['Writing'],chapterIds:[],classAvg:71,submitted:28,total:30,date:'Feb 3',endedAt:Date.parse('2026-02-03')},
  {id:'t48',name:'Gr5B Diagnostic — Term Start',stage:'done',subject:'Mathematics',grade:'Grade 5B',qCount:30,duration:90,topics:['Mixed'],chapterIds:[],classAvg:61,submitted:24,total:26,date:'Jan 28',endedAt:Date.parse('2026-01-28')},
  {id:'t49',name:'Gr5A Diagnostic — Term Start',stage:'done',subject:'Mathematics',grade:'Grade 5A',qCount:30,duration:90,topics:['Mixed'],chapterIds:[],classAvg:66,submitted:27,total:28,date:'Jan 26',endedAt:Date.parse('2026-01-26')},
  {id:'t50',name:'Gr6A Diagnostic — Term Start',stage:'done',subject:'Mathematics',grade:'Grade 6A',qCount:30,duration:90,topics:['Mixed'],chapterIds:[],classAvg:63,submitted:29,total:30,date:'Jan 22',endedAt:Date.parse('2026-01-22')},
];

/* ══ ONE-TIME MIGRATIONS ══
   Run idempotently on each page load. Each migration is keyed by name on
   S._migrations so it fires once per stored state. Use this when adding new
   seed data that needs to land in already-populated sessions without wiping
   user-created records. To force a re-run, delete the key:
     delete S._migrations['multi-live-2026-05-18']; saveState(S);              */
S._migrations = S._migrations || {};

// Inject 6 additional live tests so the multi-live pill can be exercised.
// Previously gated by `if (!S.tests) S.tests = [...]`, which skipped these for
// any session that already had tests in localStorage.
if (!S._migrations['multi-live-2026-05-18']) {
  const extraLive = [
    {id:'t1b',name:'Gr5B Maths — Fortnightly #4',stage:'live',subject:'Mathematics',grade:'Grade 5B',qCount:15,duration:40,topics:['Fractions','Area'],chapterIds:['ncert-m5-ch3','ncert-m5-ch4'],submitted:18,total:26,inProgress:4,timeLeft:'22 min'},
    {id:'t1c',name:'Gr6 Maths — Decimals Test',stage:'live',subject:'Mathematics',grade:'Grade 6A',qCount:20,duration:45,topics:['Decimals'],chapterIds:['ncert-m6-ch1'],submitted:8,total:30,inProgress:14,timeLeft:'35 min'},
    {id:'t1d',name:'Gr5 Science — Plant Life',stage:'live',subject:'Science',grade:'Grade 5A',qCount:12,duration:30,topics:['Plants','Photosynthesis'],chapterIds:[],submitted:3,total:28,inProgress:21,timeLeft:'4 min'},
    {id:'t1e',name:'Gr5 English — Grammar #3',stage:'live',subject:'English',grade:'Grade 5A',qCount:10,duration:20,topics:['Tenses','Punctuation'],chapterIds:[],submitted:24,total:28,inProgress:2,timeLeft:'8 min'},
    {id:'t1f',name:'Gr6 Science — Motion',stage:'live',subject:'Science',grade:'Grade 6A',qCount:15,duration:35,topics:['Motion','Force'],chapterIds:[],submitted:11,total:30,inProgress:9,timeLeft:'17 min'},
    {id:'t1g',name:'Gr5B English — Reading Comp',stage:'live',subject:'English',grade:'Grade 5B',qCount:8,duration:25,topics:['Reading'],chapterIds:[],submitted:22,total:26,inProgress:3,timeLeft:'2 min'},
  ];
  const existingIds = new Set((S.tests||[]).map(t => t.id));
  extraLive.forEach(t => { if (!existingIds.has(t.id)) S.tests.push(t); });
  S._migrations['multi-live-2026-05-18'] = true;
  saveState(S);
}

// Per-student attempt log — drives the student-home MY SCORES panel
// (avg, delta, sparkline). Seeded only for Ananya (s1) since she's the
// default student persona. Other students fall back to empty state.
if (!S.studentAttempts) S.studentAttempts = {};
if (!S._migrations['student-attempts-2026-05-18']) {
  S.studentAttempts.s1 = S.studentAttempts.s1 || [
    // Chronological — oldest first. pct is Ananya's score, classAvg from S.tests for context.
    { testId:'t24', testName:'Gr5 Maths — Fortnightly #1', subject:'Mathematics', date:'Apr 5',  endedAt:Date.parse('2026-04-05'), pct:74, score:11, total:15, classAvg:70, topic:'Fractions' },
    { testId:'t18', testName:'Gr5 Maths — Fortnightly #2', subject:'Mathematics', date:'Apr 22', endedAt:Date.parse('2026-04-22'), pct:80, score:12, total:15, classAvg:69, topic:'Fractions' },
    { testId:'t22', testName:'Gr5 Science — Plants Quiz',  subject:'Science',     date:'Apr 9',  endedAt:Date.parse('2026-04-09'), pct:88, score:7,  total:8,  classAvg:83, topic:'Plants' },
    { testId:'t21', testName:'Gr5A Weekly Recap',          subject:'Mathematics', date:'Apr 12', endedAt:Date.parse('2026-04-12'), pct:80, score:8,  total:10, classAvg:76, topic:'Place Value' },
    { testId:'t17', testName:'Gr5 English — Grammar #2',   subject:'English',     date:'Apr 24', endedAt:Date.parse('2026-04-24'), pct:87, score:13, total:15, classAvg:81, topic:'Tenses' },
    { testId:'t14', testName:'Gr5A Weekly Recap — May 6',  subject:'Mathematics', date:'May 6',  endedAt:Date.parse('2026-05-06'), pct:90, score:9,  total:10, classAvg:78, topic:'Decimals' },
    { testId:'t3',  testName:'Gr5 Maths — Fortnightly #3', subject:'Mathematics', date:'May 8',  endedAt:Date.parse('2026-05-08'), pct:93, score:14, total:15, classAvg:72, topic:'Fractions' },
  ];
  S._migrations['student-attempts-2026-05-18'] = true;
  saveState(S);
}

// Backfill subject onto attempts created before the per-subject split.
// Lookup via testId → S.tests; falls back to noop if testId no longer
// exists. Idempotent — safe to re-run.
if (!S._migrations['student-attempts-subject-2026-05-19']) {
  Object.values(S.studentAttempts || {}).forEach(attempts => {
    (attempts || []).forEach(a => {
      if (!a.subject) {
        const t = (S.tests || []).find(x => x.id === a.testId);
        if (t && t.subject) a.subject = t.subject;
      }
    });
  });
  S._migrations['student-attempts-subject-2026-05-19'] = true;
  saveState(S);
}

// Blueprints — ctp-02 §2.6 Blueprint Builder shape.
// Cached display fields (qCount, mix, topics) are derived on save by templates.js
// so legacy consumers (e.g. tests.js template picker) keep working.
if (!S.templates) S.templates = [
  {id:'bp1', name:'Fortnightly Maths — Term 1',
    purpose:'Formative', cadence:'Fortnightly', duration:30, placement:'Term 1, every other Friday',
    curriculum:'NCERT-LO-2017', grade:'Grade 5', subject:'Mathematics',
    scope:'private', sharing_model:'direct-copy',
    owner:'Raghav Rohatgi',
    cells:[
      {chapterId:'ncert-m5-ch3', topic:'Equivalent Fractions', subtopic:'', bloom:'Remember',   diff:'Easy',   type:'MCQ', marks:1, count:3},
      {chapterId:'ncert-m5-ch3', topic:'Fraction Operations',  subtopic:'', bloom:'Understand', diff:'Medium', type:'MCQ', marks:1, count:5},
      {chapterId:'ncert-m5-ch4', topic:'Area & Perimeter',     subtopic:'', bloom:'Apply',      diff:'Hard',   type:'MCQ', marks:1, count:2},
    ],
    qCount:10, mix:'Easy 30% / Med 50% / Hard 20%', topics:['Ch 3: Fractions','Ch 4: Geometry'], timesUsed:4, lastUsed:'May 8',
    bankSources:['private','school'], bilingualRequired:false, anchorSet:'none', crossGrade:'on-grade',
    version:1, versions:[], updatedAt:Date.parse('2026-05-08')},
  {id:'bp2', name:'Monthly Test — NCERT Grade 5 Maths',
    purpose:'Summative', cadence:'Monthly', duration:60, placement:'Term 1, last Friday',
    curriculum:'NCERT-LO-2017', grade:'Grade 5', subject:'Mathematics',
    scope:'school', sharing_model:'subscribe',
    owner:'Raghav Rohatgi',
    cells:[
      {chapterId:'ncert-m5-ch3', topic:'Equivalent Fractions', subtopic:'', bloom:'Understand', diff:'Easy',   type:'MCQ', marks:1, count:4},
      {chapterId:'ncert-m5-ch3', topic:'Fraction Operations',  subtopic:'', bloom:'Apply',      diff:'Medium', type:'MCQ', marks:1, count:6},
      {chapterId:'ncert-m5-ch4', topic:'Area & Perimeter',     subtopic:'', bloom:'Apply',      diff:'Medium', type:'MCQ', marks:1, count:5},
      {chapterId:'ncert-m5-ch5', topic:'Place Value & Decimals', subtopic:'', bloom:'Analyse',  diff:'Hard',   type:'MCQ', marks:1, count:5},
      {chapterId:'ncert-m5-ch5', topic:'HCF, LCM & Factors',   subtopic:'', bloom:'Apply',      diff:'Medium', type:'MCQ', marks:1, count:5},
    ],
    qCount:25, mix:'Easy 16% / Med 64% / Hard 20%', topics:['Ch 3: Fractions','Ch 4: Geometry','Ch 5: Numbers'], timesUsed:2, lastUsed:'May 5',
    bankSources:['private','school','system'], bilingualRequired:true, anchorSet:'none', crossGrade:'on-grade',
    version:3, versions:[
      {version:1, ts:Date.parse('2026-04-05'), author:'Raghav Rohatgi', note:'Initial draft', snapshot:{name:'Monthly Test — NCERT Grade 5 Maths', qCount:20, mix:'Easy 25% / Med 60% / Hard 15%', cells:[]}},
      {version:2, ts:Date.parse('2026-04-22'), author:'Raghav Rohatgi', note:'Added Ch 5 cells after term-2 planning meeting', snapshot:{name:'Monthly Test — NCERT Grade 5 Maths', qCount:22, mix:'Easy 18% / Med 64% / Hard 18%', cells:[]}},
    ],
    updatedAt:Date.parse('2026-05-05')},
  {id:'bp3', name:'Weekly Quiz — Recall',
    purpose:'Formative', cadence:'Weekly', duration:15, placement:'Every Monday',
    curriculum:'NCERT-LO-2017', grade:'Grade 5', subject:'Mathematics',
    scope:'private', sharing_model:'direct-copy',
    owner:'Raghav Rohatgi',
    cells:[
      {chapterId:'ncert-m5-ch3', topic:'Equivalent Fractions', subtopic:'', bloom:'',         diff:'Easy',   type:'MCQ', marks:1, count:5},
      {chapterId:'ncert-m5-ch4', topic:'Area & Perimeter',     subtopic:'', bloom:'',         diff:'Easy',   type:'MCQ', marks:1, count:3},
    ],
    qCount:8, mix:'Easy 100%', topics:['Ch 3: Fractions','Ch 4: Geometry'], timesUsed:6, lastUsed:'May 2',
    bankSources:['private'], bilingualRequired:false, anchorSet:'none', crossGrade:'on-grade',
    version:1, versions:[], updatedAt:Date.parse('2026-05-02')},
  {id:'bp4', name:'School Quarterly — Grade 5 Maths',
    purpose:'Summative', cadence:'Quarterly', duration:90, placement:'Term-end',
    curriculum:'NCERT-LO-2017', grade:'Grade 5', subject:'Mathematics',
    scope:'school', sharing_model:'subscribe',
    owner:'Nita Kapoor', sharedBy:'Nita Kapoor (School Admin)', subscribed:true,
    cells:[
      {chapterId:'ncert-m5-ch3', topic:'Equivalent Fractions', subtopic:'', bloom:'Understand', diff:'Easy',   type:'MCQ', marks:1, count:6},
      {chapterId:'ncert-m5-ch3', topic:'Fraction Operations',  subtopic:'', bloom:'Apply',      diff:'Medium', type:'MCQ', marks:1, count:8},
      {chapterId:'ncert-m5-ch4', topic:'Area & Perimeter',     subtopic:'', bloom:'Apply',      diff:'Medium', type:'MCQ', marks:1, count:10},
      {chapterId:'ncert-m5-ch4', topic:'Shapes & Properties',  subtopic:'', bloom:'Analyse',    diff:'Hard',   type:'MCQ', marks:1, count:8},
      {chapterId:'ncert-m5-ch5', topic:'Place Value & Decimals', subtopic:'', bloom:'Understand', diff:'Easy', type:'MCQ', marks:1, count:4},
      {chapterId:'ncert-m5-ch5', topic:'HCF, LCM & Factors',   subtopic:'', bloom:'Analyse',    diff:'Hard',   type:'MCQ', marks:1, count:4},
    ],
    qCount:40, mix:'Easy 25% / Med 45% / Hard 30%', topics:['Ch 3: Fractions','Ch 4: Geometry','Ch 5: Numbers'], timesUsed:0, lastUsed:'—',
    bankSources:['school','system'], bilingualRequired:true, anchorSet:'none', crossGrade:'on-grade',
    version:2, versions:[
      {version:1, ts:Date.parse('2026-03-12'), author:'Nita Kapoor', note:'Initial blueprint published', snapshot:{name:'School Quarterly — Grade 5 Maths', qCount:35, mix:'Easy 30% / Med 50% / Hard 20%', cells:[]}},
    ],
    updatedAt:Date.parse('2026-04-18')},
  {id:'bp5', name:'Group Monthly — Grade 5 Maths',
    purpose:'Summative', cadence:'Monthly', duration:60, placement:'Term 1 Month 1',
    curriculum:'NCERT-LO-2017', grade:'Grade 5', subject:'Mathematics',
    scope:'group', sharing_model:'group-managed',
    owner:'Podar Group HQ', sharedBy:'Podar Group HQ (Group Curriculum Admin)', locked:true,
    cells:[
      {chapterId:'ncert-m5-ch3', topic:'Equivalent Fractions', subtopic:'', bloom:'Understand', diff:'Medium', type:'MCQ', marks:1, count:6},
      {chapterId:'ncert-m5-ch3', topic:'Fraction Operations',  subtopic:'', bloom:'Apply',      diff:'Medium', type:'MCQ', marks:1, count:6},
      {chapterId:'ncert-m5-ch4', topic:'Area & Perimeter',     subtopic:'', bloom:'Apply',      diff:'Hard',   type:'MCQ', marks:1, count:7},
      {chapterId:'ncert-m5-ch5', topic:'HCF, LCM & Factors',   subtopic:'', bloom:'Analyse',    diff:'Hard',   type:'MCQ', marks:1, count:6},
    ],
    qCount:25, mix:'Easy 0% / Med 48% / Hard 52%', topics:['Ch 3: Fractions','Ch 4: Geometry','Ch 5: Numbers'], timesUsed:0, lastUsed:'—',
    bankSources:['system'], bilingualRequired:true, anchorSet:'baseline', crossGrade:'on-grade',
    version:4, versions:[
      {version:1, ts:Date.parse('2026-01-08'), author:'Podar Group HQ', note:'First publish to member schools', snapshot:{name:'Group Monthly — Grade 5 Maths', qCount:20, mix:'Easy 10% / Med 60% / Hard 30%', cells:[]}},
      {version:2, ts:Date.parse('2026-02-15'), author:'Podar Group HQ', note:'Bumped Apply cells per group academic council', snapshot:{name:'Group Monthly — Grade 5 Maths', qCount:22, mix:'Easy 5% / Med 55% / Hard 40%', cells:[]}},
      {version:3, ts:Date.parse('2026-03-20'), author:'Podar Group HQ', note:'Pinned Baseline anchors', snapshot:{name:'Group Monthly — Grade 5 Maths', qCount:24, mix:'Easy 0% / Med 50% / Hard 50%', cells:[]}},
    ],
    updatedAt:Date.parse('2026-04-30')},
];
if (!S.questions) S.questions = [
  {id:'q1',type:'MCQ',stem:'Which fraction is equivalent to ¾?',grade:'Grade 5',subject:'Mathematics',topic:'Fractions',diff:'Medium',scope:'private',version:2,chapterId:'ncert-m5-ch3',tags:[{framework:'NCERT-LO-2017',code:'M5.NS.4'},{framework:'CBSE-CBE-2024',code:'CBSE.M5.C4.1'}],
    psychometrics:{
      administrations:8, observations:218, pValue:0.78, discrimination:0.42,
      schoolBenchmark:0.66, outperformsSchool:true,
      distractors:[
        {label:'A. 6/9',   pct:5,  isCorrect:false, efficiency:'dead',    note:'<5% — non-functional'},
        {label:'B. 9/12',  pct:78, isCorrect:true},
        {label:'C. 5/8',   pct:12, isCorrect:false, efficiency:'working', note:'Captures simplification confusion'},
        {label:'D. 4/7',   pct:5,  isCorrect:false, efficiency:'dead',    note:'<5% — non-functional'},
      ],
      verdict:'promote',
      verdictReason:'Strong discrimination (0.42) across 8 administrations. Class average on this item is 12pp above the school benchmark for Fractions chapter items.',
      lastUsed:'May 8 · Fortnightly #3',
      history:[
        {testName:'Fortnightly #3', date:'May 8', pct:78, discrim:0.42, n:26},
        {testName:'Chapter Test — Fractions', date:'Apr 22', pct:82, discrim:0.38, n:27},
        {testName:'Fortnightly #2', date:'Apr 12', pct:76, discrim:0.44, n:28},
        {testName:'Pop Quiz', date:'Mar 28', pct:74, discrim:0.41, n:26},
      ],
    }},
  {id:'q2',type:'Fill in Blank',stem:'The capital of France is ______.',grade:'Grade 4',subject:'Social Studies',topic:'Geography',diff:'Easy',scope:'private',version:1,chapterId:null,tags:[],
    psychometrics:{
      administrations:4, observations:108, pValue:0.97, discrimination:0.06,
      schoolBenchmark:0.21, outperformsSchool:false,
      distractors:[],
      verdict:'retire',
      verdictReason:'97% answer correctly across 4 administrations — item no longer discriminates strong from weak students. Pure recall task; consider replacing with a richer Europe-geography prompt.',
      lastUsed:'Apr 18 · Geography Quick Check',
      history:[
        {testName:'Geography Quick Check', date:'Apr 18', pct:96, discrim:0.04, n:28},
        {testName:'Term 1 Recap', date:'Mar 30', pct:98, discrim:0.02, n:27},
        {testName:'Continents Quiz', date:'Mar 14', pct:97, discrim:0.08, n:26},
        {testName:'Onboarding Diagnostic', date:'Feb 28', pct:96, discrim:0.10, n:27},
      ],
    }},
  {id:'q3',type:'Match the Following',stem:'Match each planet with its position from the Sun.',grade:'Grade 6',subject:'Science',topic:'Solar System',diff:'Hard',scope:'school',version:3,chapterId:null,tags:[],
    psychometrics:{
      administrations:6, observations:168, pValue:0.54, discrimination:0.38,
      schoolBenchmark:0.34, outperformsSchool:true,
      distractors:[],
      verdict:'keep',
      verdictReason:'Healthy discrimination at hard difficulty. Working as intended — separates strong from weak students cleanly.',
      lastUsed:'May 2 · Solar System Test',
      history:[
        {testName:'Solar System Test', date:'May 2', pct:54, discrim:0.38, n:28},
        {testName:'Astronomy Unit', date:'Apr 15', pct:51, discrim:0.41, n:27},
        {testName:'Mid-term', date:'Mar 22', pct:57, discrim:0.36, n:28},
      ],
    }},
  {id:'q4',type:'Short Answer',stem:'Explain photosynthesis in 2–3 sentences.',grade:'Grade 6',subject:'Science',topic:'Plants',diff:'Medium',scope:'school',version:1,chapterId:null,tags:[],
    psychometrics:{
      administrations:5, observations:142, pValue:0.62, discrimination:0.18,
      schoolBenchmark:0.29, outperformsSchool:false,
      distractors:[],
      verdict:'revise',
      verdictReason:'Marginal discrimination (0.18) over 5 administrations. Students scoring 75–85% are receiving similar marks to those at 55–65% — the rubric may be too coarse. Suggest tightening rubric or splitting into two sub-prompts.',
      lastUsed:'Apr 26 · Plants Unit Test',
      history:[
        {testName:'Plants Unit Test', date:'Apr 26', pct:62, discrim:0.18, n:28},
        {testName:'Bio Mid-term', date:'Apr 5', pct:60, discrim:0.19, n:27},
        {testName:'Pop Quiz', date:'Mar 18', pct:64, discrim:0.16, n:28},
      ],
    }},
  {id:'q5',type:'True/False',stem:'The square root of 144 is 12.',grade:'Grade 5',subject:'Mathematics',topic:'Squares & Roots',diff:'Easy',scope:'system',version:4,chapterId:'ncert-m5-ch5',tags:[{framework:'NCERT-LO-2017',code:'M5.NS.1'}],
    psychometrics:{
      administrations:12, observations:340, pValue:0.91, discrimination:0.22,
      schoolBenchmark:0.20, outperformsSchool:true,
      distractors:[
        {label:'TRUE',  pct:91, isCorrect:true},
        {label:'FALSE', pct:9,  isCorrect:false, efficiency:'working'},
      ],
      verdict:'keep',
      verdictReason:'Authored as Easy and behaving like one — 91% correct with acceptable discrimination. Good warm-up item for the System bank.',
      lastUsed:'Apr 30 · Numbers Diagnostic',
      history:[
        {testName:'Numbers Diagnostic', date:'Apr 30', pct:91, discrim:0.22, n:28},
        {testName:'Term 1 Review', date:'Apr 10', pct:93, discrim:0.20, n:27},
        {testName:'Quick Recap', date:'Mar 25', pct:89, discrim:0.24, n:26},
      ],
    }},
  {id:'q6',type:'MCQ',stem:'What is the area of a triangle with base 8cm and height 5cm?',grade:'Grade 5',subject:'Mathematics',topic:'Area & Perimeter',diff:'Medium',scope:'private',version:1,chapterId:'ncert-m5-ch4',tags:[{framework:'NCERT-LO-2017',code:'M5.GM.1'},{framework:'CBSE-CBE-2024',code:'CBSE.M5.C5.1'}],
    psychometrics:{
      administrations:5, observations:137, pValue:0.71, discrimination:0.38,
      schoolBenchmark:0.27, outperformsSchool:true,
      distractors:[
        {label:'A. 20 cm²', pct:71, isCorrect:true},
        {label:'B. 40 cm²', pct:19, isCorrect:false, efficiency:'working', note:'Students skipped the ½ in ½×b×h'},
        {label:'C. 13 cm²', pct:6,  isCorrect:false, efficiency:'working', note:'Adding base + height instead of multiplying'},
        {label:'D. 26 cm²', pct:4,  isCorrect:false, efficiency:'dead',    note:'<5% — non-functional'},
      ],
      verdict:'promote',
      verdictReason:'Strong discrimination (0.38) and dominant distractor B surfaces the canonical ½×b×h misconception. Beats school benchmark by 11pp on Geometry items — promote candidate.',
      lastUsed:'May 8 · Fortnightly #3',
      history:[
        {testName:'Fortnightly #3', date:'May 8', pct:71, discrim:0.38, n:26},
        {testName:'Area Practice Quiz', date:'Apr 24', pct:68, discrim:0.40, n:28},
        {testName:'Geometry Spot-check', date:'Apr 8', pct:73, discrim:0.36, n:27},
      ],
    }},
  {id:'q7',type:'MCQ',stem:'Simplify 12/18 to its lowest terms.',grade:'Grade 5',subject:'Mathematics',topic:'Fractions',diff:'Medium',scope:'private',version:1,chapterId:'ncert-m5-ch3',tags:[{framework:'NCERT-LO-2017',code:'M5.NS.6'}],
    psychometrics:{
      administrations:3, observations:78, pValue:0.75, discrimination:0.31,
      schoolBenchmark:0.28, outperformsSchool:true,
      distractors:[
        {label:'A. 2/3',  pct:75, isCorrect:true},
        {label:'B. 4/6',  pct:15, isCorrect:false, efficiency:'working', note:'Stopped at first simplification step'},
        {label:'C. 6/9',  pct:7,  isCorrect:false, efficiency:'working'},
        {label:'D. 3/4',  pct:3,  isCorrect:false, efficiency:'dead',    note:'<5% — non-functional'},
      ],
      verdict:'keep',
      verdictReason:'Solid discrimination (0.31) after 3 administrations. Promote candidate once it crosses 5+ administrations.',
      lastUsed:'May 8 · Fortnightly #3',
      history:[
        {testName:'Fortnightly #3', date:'May 8', pct:75, discrim:0.31, n:26},
        {testName:'Fractions Warm-up', date:'Apr 18', pct:71, discrim:0.34, n:26},
        {testName:'Pop Quiz', date:'Mar 30', pct:79, discrim:0.28, n:26},
      ],
    }},
  {id:'q8',type:'MCQ',stem:'A rectangle has length 9 cm and width 4 cm. What is its perimeter?',grade:'Grade 5',subject:'Mathematics',topic:'Area & Perimeter',diff:'Easy',scope:'school',version:1,chapterId:'ncert-m5-ch4',tags:[{framework:'NCERT-LO-2017',code:'M5.GM.2'}],
    psychometrics:{
      administrations:7, observations:196, pValue:0.86, discrimination:0.28,
      schoolBenchmark:0.24, outperformsSchool:true,
      distractors:[
        {label:'A. 26 cm', pct:86, isCorrect:true},
        {label:'B. 36 cm', pct:9,  isCorrect:false, efficiency:'working', note:'Computed area instead of perimeter'},
        {label:'C. 18 cm', pct:3,  isCorrect:false, efficiency:'dead',    note:'<5% — non-functional'},
        {label:'D. 13 cm', pct:2,  isCorrect:false, efficiency:'dead',    note:'<5% — non-functional'},
      ],
      verdict:'keep',
      verdictReason:'Well-functioning easy item — dominant wrong-answer B (9%) cleanly surfaces the perimeter-vs-area confusion.',
      lastUsed:'May 8 · Fortnightly #3',
      history:[
        {testName:'Fortnightly #3', date:'May 8', pct:86, discrim:0.28, n:26},
        {testName:'Geometry Spot-check', date:'Apr 8', pct:88, discrim:0.26, n:27},
      ],
    }},
  {id:'q9',type:'True/False',stem:'The HCF of 12 and 18 is 6.',grade:'Grade 5',subject:'Mathematics',topic:'Numbers',diff:'Medium',scope:'private',version:1,chapterId:'ncert-m5-ch5',tags:[{framework:'NCERT-LO-2017',code:'M5.NS.11'}],
    psychometrics:{
      administrations:4, observations:108, pValue:0.89, discrimination:0.14,
      schoolBenchmark:0.26, outperformsSchool:false,
      distractors:[
        {label:'TRUE',  pct:89, isCorrect:true},
        {label:'FALSE', pct:11, isCorrect:false, efficiency:'working'},
      ],
      verdict:'revise',
      verdictReason:'Authored as Medium but 89% answered correctly across 4 administrations — observed difficulty matches an Easy item. Either re-classify to Easy or rewrite the stem (e.g., "The HCF of 24 and 36 is …") to lift the challenge.',
      lastUsed:'Apr 30 · Numbers Diagnostic',
      history:[
        {testName:'Numbers Diagnostic', date:'Apr 30', pct:89, discrim:0.14, n:28},
        {testName:'Term Revision', date:'Apr 12', pct:91, discrim:0.12, n:27},
        {testName:'Pop Quiz', date:'Mar 24', pct:87, discrim:0.16, n:26},
      ],
    }},
];
if (!S.students) S.students = [
  {id:'s1',name:'Ananya Sharma',initials:'AS',section:'Grade 5A',rollNo:'01',email:'ananya.sharma@springfield.edu',color:'#F47C57',status:'on-track',avg:87,tests:3,scores:[93,87,82]},
  {id:'s2',name:'Rohan Mehta',initials:'RM',section:'Grade 5A',rollNo:'02',email:'rohan.mehta@springfield.edu',color:'#4A8FE7',status:'on-track',avg:73,tests:3,scores:[67,73,79]},
  {id:'s3',name:'Priya Patel',initials:'PP',section:'Grade 5A',rollNo:'03',email:'priya.patel@springfield.edu',color:'#7C3AED',status:'needs-att',avg:60,tests:3,scores:[73,60,55]},
  {id:'s4',name:'Arjun Iyer',initials:'AI',section:'Grade 5A',rollNo:'04',email:'arjun.iyer@springfield.edu',color:'#10B981',status:'on-track',avg:71,tests:3,scores:[60,71,75]},
  {id:'s5',name:'Fatima Malik',initials:'FM',section:'Grade 5A',rollNo:'05',email:'fatima.malik@springfield.edu',color:'#F59E0B',status:'on-track',avg:87,tests:3,scores:[87,90,83]},
  {id:'s6',name:'Kavya Nair',initials:'KN',section:'Grade 5A',rollNo:'06',email:'kavya.nair@springfield.edu',color:'#EF4444',status:'at-risk',avg:53,tests:3,scores:[53,48,57]},
  {id:'s7',name:'Dev Sharma',initials:'DS',section:'Grade 5A',rollNo:'07',email:'dev.sharma@springfield.edu',color:'#8B5CF6',status:'at-risk',avg:40,tests:3,scores:[40,38,44]},
  {id:'s8',name:'Riya Gupta',initials:'RG',section:'Grade 5A',rollNo:'08',email:'riya.gupta@springfield.edu',color:'#6B7280',status:'needs-att',avg:0,tests:2,scores:[62,null],notSubmitted:true},
  {id:'s9',name:'Aditya Rao',initials:'AR',section:'Grade 5B',rollNo:'01',email:'aditya.rao@springfield.edu',color:'#F47C57',status:'on-track',avg:78,tests:3,scores:[78,82,74]},
  {id:'s10',name:'Sneha Joshi',initials:'SJ',section:'Grade 5B',rollNo:'02',email:'sneha.joshi@springfield.edu',color:'#10B981',status:'on-track',avg:82,tests:3,scores:[79,82,85]},
];
if (!S.resultsData) S.resultsData = {
  t3: {
    testName:'Gr5 Maths — Fortnightly #3', date:'May 8', classAvg:72, passRate:88, highest:93, lowest:40,
    students:[
      {id:'s1',name:'Ananya Sharma',score:14,total:15,pct:93,correct:14,wrong:0,skipped:1,time:'32 min'},
      {id:'s5',name:'Fatima Malik',score:13,total:15,pct:87,correct:13,wrong:1,skipped:1,time:'35 min'},
      {id:'s2',name:'Rohan Mehta',score:11,total:15,pct:73,correct:10,wrong:3,skipped:2,time:'41 min'},
      {id:'s4',name:'Arjun Iyer',score:9,total:15,pct:60,correct:9,wrong:4,skipped:2,time:'44 min'},
      {id:'s3',name:'Priya Patel',score:11,total:15,pct:73,correct:11,wrong:2,skipped:2,time:'38 min'},
      {id:'s6',name:'Kavya Nair',score:8,total:15,pct:53,correct:7,wrong:5,skipped:3,time:'47 min'},
      {id:'s7',name:'Dev Sharma',score:6,total:15,pct:40,correct:6,wrong:6,skipped:3,time:'50 min'},
      {id:'s8',name:'Riya Gupta',score:null,total:15,pct:null,correct:null,wrong:null,skipped:null,time:null,notSubmitted:true},
    ],
    questions:[
      {q:'Q1 · Which fraction is equivalent to ¾?',      pct:88, wrongChoice:'B (6/9)',        wrongPct:8,  avgTime:'1m 12s', avgTimeSecs:72,  misconception:'Confusing equivalence with simplification — 6/9 simplifies to 2/3, not 3/4. Students are checking if numerators/denominators share a factor rather than cross-multiplying to test equality.',      wrongStudents:['s7'], qId:'q1', bloom:'Apply',     authoredDiff:'Medium', discrimination:0.42, distractors:[{label:'A. 9/12', pct:88, isCorrect:true},{label:'B. 6/9',  pct:8, isCorrect:false, efficiency:'working', note:'Equivalence vs simplification confusion'},{label:'C. 1/2',  pct:3, isCorrect:false, efficiency:'dead', note:'<5% — non-functional'},{label:'D. 4/6',  pct:1, isCorrect:false, efficiency:'dead', note:'<5% — non-functional'}]},
      {q:'Q2 · Area of rectangle with l=8, b=5?',        pct:92, wrongChoice:'C (26)',          wrongPct:5,  avgTime:'0m 58s', avgTimeSecs:58,  misconception:'Confusing area with perimeter — 8+5+8+5=26 is perimeter. Students may not have a stable distinction between the two formulas.',                                      wrongStudents:['s7'], bloom:'Apply',     authoredDiff:'Easy',   discrimination:0.35, distractors:[{label:'A. 40 cm²', pct:92, isCorrect:true},{label:'B. 26 cm',  pct:5,  isCorrect:false, efficiency:'working', note:'Computed perimeter'},{label:'C. 13 cm²', pct:2, isCorrect:false, efficiency:'dead'},{label:'D. 18 cm²', pct:1, isCorrect:false, efficiency:'dead'}]},
      {q:'Q3 · Arrange fractions: ½ ¾ ⅛ ⅔',            pct:54, wrongChoice:'A (½ ¾ ⅛ ⅔)',    wrongPct:31, avgTime:'2m 40s', avgTimeSecs:160, misconception:'Ordering by numerator alone without converting to a common denominator. Students treating ½ > ⅛ by comparing 1 vs 1, not the actual values.',                            wrongStudents:['s6','s7'], bloom:'Analyse',  authoredDiff:'Hard',   discrimination:0.51, distractors:[{label:'A. ½ ¾ ⅛ ⅔', pct:31, isCorrect:false, efficiency:'working', note:'Ordering by numerator alone'},{label:'B. ⅛ ½ ⅔ ¾', pct:54, isCorrect:true},{label:'C. ⅛ ⅔ ½ ¾', pct:12, isCorrect:false, efficiency:'working'},{label:'D. ¾ ⅔ ½ ⅛', pct:3, isCorrect:false, efficiency:'dead'}]},
      {q:'Q4 · Simplify 12/18',                          pct:75, wrongChoice:'D (4/6)',          wrongPct:15, avgTime:'1m 30s', avgTimeSecs:90,  misconception:'Stopping at first simplification step — ÷3 gives 4/6, but 4/6 simplifies further to 2/3. Students not checking if the result is already in lowest terms.',               wrongStudents:['s7'], qId:'q7', bloom:'Apply',     authoredDiff:'Medium', discrimination:0.31, distractors:[{label:'A. 2/3', pct:75, isCorrect:true},{label:'B. 4/6', pct:15, isCorrect:false, efficiency:'working', note:'Stopped at first simplification step'},{label:'C. 6/9', pct:7, isCorrect:false, efficiency:'working'},{label:'D. 3/4', pct:3, isCorrect:false, efficiency:'dead'}]},
      {q:'Q5 · Mixed numbers: 2½ + 1¾',                 pct:46, wrongChoice:'C (4)',            wrongPct:38, avgTime:'3m 10s', avgTimeSecs:190, misconception:'Adding whole numbers and fractions independently — 2+1=3, ½+¾=1¼, so answer should be 4¼. Students who got 4 added correctly but dropped the fractional remainder.',   wrongStudents:['s4','s6','s7'], bloom:'Apply',  authoredDiff:'Hard',   discrimination:0.18, distractors:[{label:'A. 4¼', pct:46, isCorrect:true},{label:'B. 4',  pct:38, isCorrect:false, efficiency:'working', note:'Dropped fractional remainder'},{label:'C. 3¾', pct:12, isCorrect:false, efficiency:'working'},{label:'D. 3',  pct:4, isCorrect:false, efficiency:'dead'}]},
    ],
    topics:[
      {name:'Fractions',        pct:78, atRisk:2},
      {name:'Area & Perimeter', pct:85, atRisk:1},
      {name:'Mixed Operations', pct:52, atRisk:4},
      {name:'Ordering Numbers', pct:71, atRisk:2},
    ],
    trend:{
      tests:['Fortnightly #1', 'Fortnightly #2', 'Fortnightly #3'],
      classAvg:[76, 74, 72],
      topics:[
        {name:'Fractions',        scores:[82, 79, 78]},
        {name:'Area & Perimeter', scores:[88, 86, 85]},
        {name:'Mixed Operations', scores:[61, 58, 52]},
        {name:'Ordering Numbers', scores:[79, 74, 71]},
      ],
    },
  }
};
if (!S.teachers) S.teachers = [
  {id:'tch1',name:'Raghav Rohatgi',email:'raghav.rohatgi@springfield.edu',roles:['teacher','school_admin'],assignments:[{grade:'Grade 5',sections:['A','B'],subject:'Mathematics'}],tests:8,qs:47,qsShared:12,eval:12,last:'Today',daysActive:13},
  {id:'tch2',name:'Priya Singh',email:'priya.singh@springfield.edu',roles:['teacher'],assignments:[{grade:'Grade 5',sections:['A','B'],subject:'Science'}],tests:5,qs:23,qsShared:3,eval:0,last:'Yesterday',daysActive:9},
  {id:'tch3',name:'Amit Kumar',email:'amit.kumar@springfield.edu',roles:['teacher'],assignments:[{grade:'Grade 6',sections:['A','B'],subject:'Mathematics'},{grade:'Grade 5',sections:['B'],subject:'Mathematics'}],tests:6,qs:31,qsShared:8,eval:5,last:'Today',daysActive:12},
  {id:'tch4',name:'Sunita Rao',email:'sunita.rao@springfield.edu',roles:['teacher'],assignments:[{grade:'Grade 4',sections:['A'],subject:'English'},{grade:'Grade 5',sections:['A'],subject:'English'}],tests:3,qs:18,qsShared:5,eval:2,last:'2 days ago',daysActive:4},
  {id:'tch5',name:'Vikram Joshi',email:'vikram.joshi@springfield.edu',roles:['teacher'],assignments:[{grade:'Grade 6',sections:['A'],subject:'Science'}],tests:4,qs:26,qsShared:6,eval:8,last:'Today',daysActive:10},
];
if (!S.notifications) S.notifications = [
  {id:'n1',icon:'🎯',text:'12 responses in Fractions Chapter Test need your evaluation',time:'2 min ago',unread:true,screen:'results'},
  {id:'n2',icon:'🟢',text:'Fortnightly #4 is live — 12/28 students submitted so far',time:'1 hr ago',unread:true,screen:'my-tests'},
  {id:'n3',icon:'📅',text:'Fortnightly #5 (Grade 5B) is scheduled for tomorrow at 09:00',time:'3 hr ago',unread:true,screen:'my-tests'},
  {id:'n4',icon:'✅',text:'Area & Perimeter Quiz is ready — 10 questions assembled',time:'Yesterday',unread:false,screen:'my-tests'},
];
if (!S.testDrafts) S.testDrafts = {
  t2: [], // Grade 6 Science draft — empty, teacher needs to add
  t6: [   // Area & Perimeter Quiz — pre-seeded
    {id:'q6',type:'MCQ',stem:'What is the area of a triangle with base 8cm and height 5cm?',diff:'Medium',topic:'Area & Perimeter'},
    {id:'q1',type:'MCQ',stem:'Which fraction is equivalent to ¾?',diff:'Medium',topic:'Fractions'},
    {id:'q5',type:'True/False',stem:'The square root of 144 is 12.',diff:'Easy',topic:'Squares & Roots'},
  ],
};
if (!S.userPrefs) S.userPrefs = {dyslexia:false, contrast:false};
if (!S.parentShares) S.parentShares = [];
if (!S.sections) S.sections = [
  {id:'sec1',grade:'Grade 4',sectionLetter:'A',name:'Grade 4A',classTeacherId:'tch4',capacity:35,archived:false},
  {id:'sec2',grade:'Grade 5',sectionLetter:'A',name:'Grade 5A',classTeacherId:'tch1',capacity:32,archived:false},
  {id:'sec3',grade:'Grade 5',sectionLetter:'B',name:'Grade 5B',classTeacherId:'tch2',capacity:32,archived:false},
  {id:'sec4',grade:'Grade 6',sectionLetter:'A',name:'Grade 6A',classTeacherId:'tch3',capacity:34,archived:false},
  {id:'sec5',grade:'Grade 6',sectionLetter:'B',name:'Grade 6B',classTeacherId:'tch3',capacity:34,archived:false},
];
if (!S.activityLog) S.activityLog = [];
if (!S.academicYear) S.academicYear = '2025-26';
if (!S.academicYearHistory) S.academicYearHistory = [];
if (!S.announcements) S.announcements = [
  {id:'ann1',title:'Friday school closure — local festival',body:'School will be closed this Friday, May 16, for the Akshaya Tritiya local festival. Any tests scheduled for Friday have been moved to Monday. Please update your calendars and inform parents.',authorId:'admin',authorName:'Nita Kapoor',authorRoles:['school_admin'],audience:{type:'all'},priority:'normal',postedAt:Date.now()-86400000,readBy:[]},
  {id:'ann2',title:'Fortnightly test plans due today',body:'Reminder to all teachers: please submit your fortnightly test blueprints by EOD today. Tests are to be administered between May 14 and May 16. The blueprint template is on the school bank.',authorId:'admin',authorName:'Nita Kapoor',authorRoles:['school_admin'],audience:{type:'role',roles:['teacher']},priority:'urgent',postedAt:Date.now()-3600000,readBy:[]},
  {id:'ann3',title:'Grade 5A — Science project recognition',body:'Outstanding performance by Grade 5A in the recent water-cycle project — class average was 89%, the highest in Grade 5. Top three projects will be presented in tomorrow\'s assembly.',authorId:'admin',authorName:'Nita Kapoor',authorRoles:['school_admin'],audience:{type:'sections',sections:['Grade 5A']},priority:'normal',postedAt:Date.now()-7200000,readBy:[]},
];

/* ══ ANNOUNCEMENT HELPERS ══ */
function announcementVisibleTo(a, u){
  if (!a || !u) return false;
  // Admins always see everything (so they can manage)
  if ((u.roles||[]).includes('school_admin') || (u.roles||[]).includes('system_admin')) return true;
  if (a.audience.type === 'all') return true;
  if (a.audience.type === 'role') {
    return (a.audience.roles||[]).some(r => (u.roles||[]).includes(r));
  }
  if (a.audience.type === 'sections') {
    return (a.audience.sections||[]).some(sec => (u.sections||[]).includes(sec));
  }
  return false;
}

function userAnnouncementId(u){
  // Prefer the explicit persona id (PERSONAS in index.html now ship with one); fall back to a derived key for legacy sessions.
  return u.id || `${(u.roles||[]).join('+')}::${u.name||'anon'}`;
}

/* ══ UNPARLIAMENTARY WORD FILTER ══ */
// Curated list of words considered inappropriate for school-wide announcements.
// Tone: insults, mild profanity, demoralising language, and a few discriminatory terms.
// Match is word-boundary + optional plural suffix, so "stupid" / "stupids" match but "stupidity" does not.
const UNPARLIAMENTARY_WORDS = [
  'idiot', 'idiotic', 'stupid', 'dumb', 'loser', 'fool', 'moron', 'imbecile',
  'damn', 'hell', 'crap', 'bloody',
  'rascal', 'rogue', 'scumbag', 'liar', 'cheat', 'fraud',
  'useless', 'nonsense', 'rubbish', 'shameful', 'disgraceful', 'coward', 'pathetic',
  'racist', 'communal', 'sexist',
];
const UNPARLIAMENTARY_RX = new RegExp(`\\b(?:${UNPARLIAMENTARY_WORDS.join('|')})s?\\b`, 'gi');

function findUnparliamentaryWords(text){
  if (!text) return [];
  const matches = String(text).match(UNPARLIAMENTARY_RX) || [];
  // Lowercase + dedupe so the UI shows each flagged word once
  return Array.from(new Set(matches.map(m => m.toLowerCase())));
}

function unreadAnnouncementsFor(u){
  const uid = userAnnouncementId(u);
  return (S.announcements||[]).filter(a => announcementVisibleTo(a, u) && !(a.readBy||[]).includes(uid));
}

function markAnnouncementRead(announcementId){
  const a = (S.announcements||[]).find(x => x.id === announcementId);
  if (!a) return;
  a.readBy = a.readBy || [];
  const uid = userAnnouncementId(user);
  if (!a.readBy.includes(uid)) {
    a.readBy.push(uid);
    saveState(S);
  }
}
if (!S.flags) S.flags = [
  {id:'f1',name:'Auto-Assembly',module:'ctp-02',status:'enabled',pkg:'Extended',changed:'May 9'},
  {id:'f2',name:'AI Evaluation',module:'ctp-05',status:'enabled',pkg:'Extended',changed:'May 10'},
  {id:'f3',name:'Premium Proctoring',module:'ctp-04',status:'disabled',pkg:'Premium',changed:'May 10'},
  {id:'f4',name:'Bulk Approve Scores',module:'ctp-05',status:'enabled',pkg:'Extended',changed:'May 8'},
  {id:'f5',name:'Blueprint Builder',module:'ctp-02',status:'enabled',pkg:'Basic',changed:'Apr 28'},
  {id:'f6',name:'Offline PDF Mode',module:'ctp-04',status:'enabled',pkg:'Basic',changed:'Apr 20'},
  {id:'f7',name:'Offline Mobile',module:'ctp-04',status:'disabled',pkg:'Premium',changed:'Apr 20'},
  {id:'f8',name:'Logic-Driven Assignment',module:'ctp-03',status:'hidden',pkg:'Programme',changed:'Apr 15'},
  {id:'f9',name:'Anchor Questions',module:'ctp-02',status:'enabled',pkg:'Extended',changed:'Apr 10'},
  {id:'f10',name:'Cross-School Reports',module:'ctp-06',status:'disabled',pkg:'Group',changed:'Mar 30'},
  {id:'f11',name:'Bilingual Pairing',module:'ctp-01',status:'enabled',pkg:'Basic',changed:'Mar 15'},
  {id:'f12',name:'Programme Activation',module:'ctp-03',status:'enabled',pkg:'Programme',changed:'Feb 28'},
];

/* ══ STUDENT REPORT — DATA + HELPERS ══
   Lives at end of state.js so migrations can reference S.tests, S.resultsData
   etc. (all initialised above). Roadmap: specs/student-report-roadmap.md      */

// Mark-for-revision store. V1 writes here from the per-question expansion;
// V2 surfaces this as a dedicated "Revise" deck.
if (!S.studentRevisionList) S.studentRevisionList = {};

// Reading passages — shared across multiple questions in a comprehension test.
// V1 stores body as plain text with `\n\n` paragraph breaks; V2 migrates to
// Block[] (Pattern 36) once the rich content schema lands.
if (!S.passages) S.passages = [
  {
    id: 'p-lostnotebook',
    title: 'The Lost Notebook',
    source: 'Reading practice · Grade 5',
    wordCount: 178,
    body: "On a quiet Saturday morning, Riya was hurrying to her math class when she dropped her favourite notebook near the park bench. She didn't notice until she reached the gate. Worried, she ran back.\n\nUnder the bench, she saw the notebook — but next to it, an old man was sitting and reading it carefully. When Riya came close, the man smiled and said, \"These are wonderful drawings. You must love stories.\"\n\nRiya thanked him quietly and took the notebook back. She realised that her drawings, which she had thought were just doodles, could make a stranger smile.\n\nFrom that day, Riya started taking her notebook everywhere. She drew the park, the birds, and even the old man on the bench. Slowly, the notebook filled with little pictures and short stories — each one a memory of a small moment that made her notice the world.",
  },
  {
    id: 'p-leaves',
    title: 'Why Leaves Change Colour',
    source: 'Reading practice · Grade 5 Science',
    wordCount: 148,
    body: "In autumn, the leaves of many trees turn from green to bright yellow, orange, and red before falling to the ground.\n\nThe green colour in leaves comes from a substance called chlorophyll, which the plant uses to make food from sunlight. As the days grow shorter and the weather cools, trees stop making chlorophyll. The green colour fades, and other colours that were hidden in the leaf all along — yellow and orange — become visible.\n\nRed leaves are slightly different. They form from sugars trapped inside the leaf when the tree stops growing for the winter.\n\nOnce a leaf turns colour, it weakens at the stem and eventually falls. The fallen leaves return to the soil and become food for new plants. This is one of nature's quiet ways of recycling — nothing is wasted.",
  },
];

/* ── SVG figure helpers ──
   Trusted-content inline SVGs for geometry stems. Inserted into the renderer
   raw (not via escapeHtml) — only the seed library generates these strings.
   When Block[] question schema lands (Pattern 36 / roadmap V2), these graduate
   to `{type:'image', mediaId, alt}` blocks pointing at media-service assets. */
function svgRect(l, w, unit, color) {
  unit = unit || 'cm'; color = color || '#1D4ED8';
  const sc = 13;
  const W = Math.max(220, l * sc + 80), H = Math.max(110, w * sc + 60);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rectangle ${l} by ${w} ${unit}">
    <rect x="40" y="30" width="${l*sc}" height="${w*sc}" fill="none" stroke="${color}" stroke-width="2"/>
    <text x="${40 + l*sc/2}" y="22" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="${color}">${l} ${unit}</text>
    <text x="${50 + l*sc}" y="${33 + w*sc/2}" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="12" fill="${color}">${w} ${unit}</text>
  </svg>`;
}
function svgSquare(s, unit, color) { return svgRect(s, s, unit, color); }
function svgTriangle(b, h, unit, color) {
  unit = unit || 'cm'; color = color || '#1D4ED8';
  const sc = 13;
  const W = Math.max(240, b * sc + 90), H = Math.max(150, h * sc + 70);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Triangle base ${b} height ${h} ${unit}">
    <polygon points="40,${30+h*sc} ${40 + b*sc/2},30 ${40+b*sc},${30+h*sc}" fill="none" stroke="${color}" stroke-width="2"/>
    <line x1="${40 + b*sc/2}" y1="30" x2="${40 + b*sc/2}" y2="${30 + h*sc}" stroke="${color}" stroke-dasharray="3 3"/>
    <text x="${40 + b*sc/2}" y="${52 + h*sc}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="${color}">${b} ${unit}</text>
    <text x="${50 + b*sc/2}" y="${33 + h*sc/2}" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="12" fill="${color}">${h} ${unit}</text>
  </svg>`;
}
function svgFractionPie(parts, filled, color) {
  color = color || '#F47C57';
  const cx = 80, cy = 80, r = 60;
  const slices = [];
  for (let i = 0; i < parts; i++) {
    const a0 = (i / parts) * Math.PI * 2 - Math.PI/2;
    const a1 = ((i+1) / parts) * Math.PI * 2 - Math.PI/2;
    const large = (a1 - a0) > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const fill = i < filled ? color : '#fff';
    slices.push(`<path d="M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z" fill="${fill}" stroke="#374151" stroke-width="1.5"/>`);
  }
  return `<svg viewBox="0 0 160 160" role="img" aria-label="${filled} of ${parts} parts shaded">${slices.join('')}</svg>`;
}

/* ── Topic stem library ──
   Per-topic sample stems used by the Path 2 synthesizer (attempts without
   rich resultsData). Each entry is {stem, correct, distractors:[3], image?}.
   Renderer picks one deterministically per question slot. Topics not in the
   library fall back to the generic `${subject} · ${topic} — Question N`
   placeholder. NOT exhaustive — adding stems is cheap and demo-improving.
   See roadmap §6.12 for V2 plans (move out to fixtures, Block[] schema). */
const TOPIC_STEMS = {
  // ── Math ──
  'Fractions': [
    {stem:'Which fraction is equivalent to ¾?',           correct:'9/12', distractors:['6/9','2/3','4/5']},
    {stem:'Simplify 12/18 to its lowest terms.',          correct:'2/3',  distractors:['4/6','6/9','3/4']},
    {stem:'Add: 1/4 + 2/4 = ?',                            correct:'3/4',  distractors:['3/8','2/8','1/2']},
    {stem:'Convert 5/4 into a mixed number.',              correct:'1 1/4', distractors:['1 1/5','1 4/5','5/4']},
    {stem:'The shaded part of the figure shows what fraction of the whole?', image: svgFractionPie(4, 3), correct:'3/4', distractors:['1/4','2/3','4/3']},
  ],
  'Area': [
    {stem:'Find the area of the rectangle shown.', image: svgRect(8, 5), correct:'40 cm²', distractors:['26 cm²','13 cm²','18 cm²']},
    {stem:'The area of a square with side 6 cm is?', image: svgSquare(6), correct:'36 cm²', distractors:['24 cm²','12 cm²','18 cm²']},
    {stem:'What is the area of the triangle shown?', image: svgTriangle(10, 6), correct:'30 cm²', distractors:['60 cm²','16 cm²','20 cm²']},
    {stem:'A rectangle has area 48 cm² and length 8 cm. Find its width.', correct:'6 cm', distractors:['40 cm','4 cm','8 cm']},
  ],
  'Perimeter': [
    {stem:'The perimeter of the square shown is?', image: svgSquare(7), correct:'28 cm', distractors:['49 cm','14 cm','7 cm']},
    {stem:'Find the perimeter of the rectangle shown.', image: svgRect(9, 4), correct:'26 cm', distractors:['36 cm','13 cm','18 cm']},
    {stem:'A triangle has sides 5, 7, and 8 cm. What is its perimeter?', correct:'20 cm', distractors:['280 cm','18 cm','15 cm']},
  ],
  'Area & Perimeter': [
    {stem:'A rectangle is 10 cm long and 4 cm wide. Find its area.', image: svgRect(10, 4), correct:'40 cm²', distractors:['28 cm²','14 cm²','20 cm²']},
    {stem:'Find the perimeter of a square with side 9 cm.', image: svgSquare(9), correct:'36 cm', distractors:['81 cm','18 cm','27 cm']},
    {stem:'A square has perimeter 32 cm. What is its side length?', correct:'8 cm', distractors:['64 cm','16 cm','4 cm']},
  ],
  'Decimals': [
    {stem:'Add: 2.5 + 1.75',                       correct:'4.25', distractors:['3.25','4.5','4.20']},
    {stem:'Which decimal is the smallest: 0.3, 0.30, 0.03, 0.33?', correct:'0.03', distractors:['0.3','0.30','0.33']},
    {stem:'Convert 3/4 into a decimal.',           correct:'0.75', distractors:['0.34','0.43','0.25']},
    {stem:'Round 4.78 to the nearest whole number.', correct:'5', distractors:['4','4.8','4.7']},
  ],
  'Place Value': [
    {stem:'What is the place value of 7 in 4,762?',   correct:'Hundreds',     distractors:['Tens','Ones','Thousands']},
    {stem:'Write 5,348 in expanded form.',            correct:'5000 + 300 + 40 + 8', distractors:['5 + 3 + 4 + 8','5000 + 348','53 + 48']},
    {stem:'In which place is the digit 9 in 12,963?', correct:'Hundreds',     distractors:['Tens','Thousands','Ones']},
  ],
  'Numbers': [
    {stem:'Which of these is a prime number?',  correct:'13', distractors:['9','15','21']},
    {stem:'The HCF of 12 and 18 is?',           correct:'6',  distractors:['36','3','4']},
    {stem:'The LCM of 4 and 6 is?',             correct:'12', distractors:['24','10','4']},
  ],
  'Mixed': [
    {stem:'Evaluate: 8 + 5 × 2',     correct:'18', distractors:['26','13','10']},
    {stem:'Solve: (6 + 4) × 3',      correct:'30', distractors:['22','18','10']},
    {stem:'What is 36 ÷ 4 + 2?',     correct:'11', distractors:['9','13','16']},
  ],
  'Mixed Operations': [
    {stem:'Evaluate: 24 ÷ (4 + 2)',  correct:'4', distractors:['10','8','6']},
    {stem:'Solve: 7 × 3 − 5',         correct:'16', distractors:['26','15','21']},
  ],
  'Ordering Numbers': [
    {stem:'Arrange in ascending order: 0.5, 1/2, 0.45, 3/4', correct:'0.45, 0.5, 1/2, 3/4', distractors:['3/4, 1/2, 0.5, 0.45','0.5, 0.45, 1/2, 3/4','1/2, 0.5, 0.45, 3/4']},
    {stem:'Which is the largest: 0.7, 0.07, 0.77, 0.707?',   correct:'0.77', distractors:['0.707','0.7','0.07']},
  ],
  'Algebra': [
    {stem:'If x + 5 = 12, what is x?',     correct:'7',   distractors:['17','5','12']},
    {stem:'Simplify: 3a + 2a',              correct:'5a',  distractors:['6a²','32a','23a']},
  ],
  'Ratio': [
    {stem:'The ratio 6:9 in its simplest form is?',         correct:'2:3',   distractors:['3:2','6:9','1:2']},
    {stem:'If 4 pencils cost ₹20, how much do 6 pencils cost?', correct:'₹30', distractors:['₹24','₹40','₹15']},
  ],
  'Ratios': [
    {stem:'A recipe uses sugar and flour in the ratio 1:3. How much flour is needed with 4 cups of sugar?', correct:'12 cups', distractors:['7 cups','4 cups','3 cups']},
  ],
  'Percentages': [
    {stem:'What is 25% of 80?',           correct:'20',  distractors:['25','40','32']},
    {stem:'Convert 0.5 to a percentage.', correct:'50%', distractors:['5%','0.5%','500%']},
  ],
  'Rounding': [
    {stem:'Round 7,452 to the nearest hundred.', correct:'7,500', distractors:['7,400','7,450','7,000']},
    {stem:'Round 89 to the nearest ten.',         correct:'90',    distractors:['80','89','100']},
  ],
  'Squares & Roots': [
    {stem:'What is √144?',          correct:'12', distractors:['14','24','10']},
    {stem:'The square of 9 is?',    correct:'81', distractors:['18','90','99']},
  ],

  // ── Science ──
  'Plants': [
    {stem:'Which part of the plant absorbs water from the soil?', correct:'Roots',       distractors:['Stem','Leaves','Flowers']},
    {stem:'The green pigment in leaves is called?',                correct:'Chlorophyll', distractors:['Haemoglobin','Carotene','Xylem']},
    {stem:'Which of these plants reproduces using seeds?',         correct:'Mango tree',  distractors:['Mushroom','Fern','Moss']},
  ],
  'Photosynthesis': [
    {stem:'Plants use sunlight to make food. This process is called?', correct:'Photosynthesis', distractors:['Respiration','Transpiration','Digestion']},
    {stem:'What gas do plants take in during photosynthesis?',         correct:'Carbon dioxide', distractors:['Oxygen','Nitrogen','Hydrogen']},
    {stem:'Photosynthesis happens mainly in which part of the plant?', correct:'Leaves',         distractors:['Roots','Flowers','Stem']},
  ],
  'Motion': [
    {stem:'An object that does not change its position is said to be at?', correct:'Rest', distractors:['Motion','Speed','Force']},
    {stem:'Which of these is a unit of speed?',                            correct:'km/h', distractors:['kg','m²','°C']},
  ],
  'Force': [
    {stem:'A force can change the ___ of an object.',           correct:'Speed', distractors:['Colour','Mass','Smell']},
    {stem:'Which of these is a pulling force?',                  correct:'Gravity', distractors:['Push','Friction','Heat']},
  ],
  'Forces': [
    {stem:'Friction is a force that ___ motion.',                correct:'Opposes', distractors:['Speeds up','Has no effect on','Creates']},
    {stem:'When you push a swing, you are applying a ___ force.', correct:'Push',    distractors:['Pull','Magnetic','Electric']},
  ],
  'Cells': [
    {stem:'The basic unit of life is the?',                       correct:'Cell',   distractors:['Atom','Tissue','Organ']},
    {stem:'Which structure controls all activities of the cell?', correct:'Nucleus',distractors:['Cytoplasm','Cell wall','Vacuole']},
  ],
  'Light': [
    {stem:'Light travels in a ___ line.',                            correct:'Straight', distractors:['Curved','Wavy','Circular']},
    {stem:'We see objects because light ___ off them into our eyes.', correct:'Reflects', distractors:['Absorbs','Disappears','Vanishes']},
  ],
  'Solar System': [
    {stem:'Which planet is closest to the Sun?',                 correct:'Mercury', distractors:['Venus','Earth','Mars']},
    {stem:'The Earth revolves around the ___.',                  correct:'Sun',     distractors:['Moon','Mars','Jupiter']},
    {stem:'How many planets are there in our solar system?',     correct:'8',       distractors:['7','9','10']},
  ],
  'Ecosystems': [
    {stem:'An ecosystem includes both living and ___ things.',   correct:'Non-living', distractors:['Cooked','Imaginary','Coloured']},
    {stem:'Animals that eat only plants are called?',             correct:'Herbivores', distractors:['Carnivores','Omnivores','Decomposers']},
  ],
  'States of Matter': [
    {stem:'Ice melting into water is a change from solid to?',                          correct:'Liquid',     distractors:['Gas','Plasma','Vapour']},
    {stem:'Which state of matter has a definite volume but no definite shape?',         correct:'Liquid',     distractors:['Solid','Gas','Plasma']},
  ],
  'Living World': [
    {stem:'Which of these is a living thing?', correct:'Plant', distractors:['Rock','Pencil','Water bottle']},
    {stem:'Living things ___.',                 correct:'Grow and reproduce', distractors:['Stay the same size forever','Are always green','Never move']},
  ],

  // ── English ──
  'Tenses': [
    {stem:'Choose the correct form: She ___ to school every day.',                correct:'goes', distractors:['go','went','going']},
    {stem:'Identify the past tense of "run".',                                     correct:'ran',  distractors:['runs','running','runned']},
    {stem:'Which sentence is in the present continuous tense?',                     correct:'She is reading a book.', distractors:['She reads a book.','She read a book.','She will read a book.']},
    {stem:'Pick the future tense: They ___ visit Delhi next week.',                correct:'will', distractors:['are','have','went']},
  ],
  'Punctuation': [
    {stem:'Which sentence is correctly punctuated?', correct:'Where are you going?', distractors:['Where are you going','where are you going.','Where are you going,']},
    {stem:'Which mark ends a question?',              correct:'?', distractors:['.', '!', ',']},
  ],
  'Reading': [
    {stem:'What is the main idea of a paragraph?',  correct:'The central message the writer wants to convey', distractors:['The last sentence','A list of facts','The title only']},
    {stem:'A synonym for "happy" is?',               correct:'Joyful', distractors:['Sad','Angry','Tired']},
    {stem:'What does "rapidly" mean?',               correct:'Quickly', distractors:['Slowly','Carefully','Loudly']},
  ],
  'Writing': [
    {stem:'Which sentence is grammatically correct?', correct:'The cat is on the mat.', distractors:['The cat are on the mat.','Cat is on mat the.','Mat the cat is on.']},
    {stem:'A paragraph should usually have at least one ___.', correct:'Main idea', distractors:['Picture','Title','Footnote']},
  ],
  'Vocabulary': [
    {stem:'The opposite of "always" is?',  correct:'Never', distractors:['Sometimes','Often','Usually']},
    {stem:'Which word means "very small"?', correct:'Tiny',  distractors:['Huge','Wide','Heavy']},
  ],

  // Reading-comprehension stems — all reference the same passage so one test of
  // 6 questions ties to one passage (realistic comprehension cluster). The
  // renderer reads passageId and surfaces a 📖 affordance.
  'Comprehension': [
    {stem:'Where was Riya going when she dropped her notebook?',
     passageId:'p-lostnotebook',
     correct:'To her math class',
     distractors:['To the school library','To her dance lesson','To the market']},
    {stem:'Who found Riya\'s notebook?',
     passageId:'p-lostnotebook',
     correct:'An old man on the park bench',
     distractors:['A young child','Her mother','A stranger walking by']},
    {stem:'What did the old man say about Riya\'s drawings?',
     passageId:'p-lostnotebook',
     correct:'They were wonderful',
     distractors:['They were messy','They were funny','They were too small']},
    {stem:'According to the passage, what did Riya draw in her notebook?',
     passageId:'p-lostnotebook',
     correct:'The park, birds, and the old man',
     distractors:['Only animals','Maps of the city','Pictures of her family']},
    {stem:'What is the main lesson Riya learned?',
     passageId:'p-lostnotebook',
     correct:'Her small drawings could make others smile',
     distractors:['She should keep her notebook safe','Old people are friendly','Parks are quiet on Saturdays']},
    {stem:'What does the word "doodles" most likely mean in the passage?',
     passageId:'p-lostnotebook',
     correct:'Quick, simple drawings',
     distractors:['Long stories','Difficult problems','Bright colours']},
    // Stems referencing the second passage. When a test cycles through this
    // topic with enough questions, the picker may land on either passage —
    // that's the mixed-passage case the report sectioning handles.
    {stem:'What gives leaves their green colour, according to the passage?',
     passageId:'p-leaves',
     correct:'Chlorophyll',
     distractors:['Sunlight','Sugar','Water']},
    {stem:'Why do leaves stop being green in autumn?',
     passageId:'p-leaves',
     correct:'Trees stop making chlorophyll',
     distractors:['Animals eat the leaves','Rain washes the colour away','The days get longer']},
    {stem:'According to the passage, what causes red leaves?',
     passageId:'p-leaves',
     correct:'Sugars trapped inside the leaf',
     distractors:['Cold rain','Direct sunlight','Falling temperature alone']},
    {stem:'What happens to fallen leaves, according to the passage?',
     passageId:'p-leaves',
     correct:'They return to the soil as food for new plants',
     distractors:['They are collected by the trees','They turn back into chlorophyll','They float away on the wind']},
  ],
};

function _stemEntryFor(topic, idxSeed) {
  const entries = TOPIC_STEMS[topic];
  if (!entries || !entries.length) return null;
  return entries[Math.abs(idxSeed) % entries.length];
}

// Six-state attempt classification (Embibe-style). Thresholds per roadmap §7.6.
const ATTEMPT_FAST_RATIO = 0.40;  // actual < 40% of ideal = too fast
const ATTEMPT_SLOW_RATIO = 1.50;  // actual > 150% of ideal = overtime
const ATTEMPT_STATES = {
  perfect:            {label:'Perfect',           ic:'✓',  color:'var(--green-d)', bg:'var(--green-l)', tip:'Correct, answered in a healthy pace.'},
  'too-fast-correct': {label:'Lucky / fast',      ic:'⚡', color:'#0369A1',         bg:'#E0F2FE',         tip:'Right answer, but answered very quickly — worth double-checking your method.'},
  'overtime-correct': {label:'Slow but right',    ic:'⏱',  color:'#4338CA',         bg:'#E0E7FF',         tip:'You got it right, but spent more time than the ideal pace.'},
  careless:           {label:'Careless slip',     ic:'!',  color:'#92400E',         bg:'var(--amber-l)',  tip:'Wrong answer with normal time — likely a slip. Re-read the question.'},
  'overtime-wrong':   {label:'Struggled',         ic:'⏱',  color:'#B91C1C',         bg:'var(--red-l)',    tip:'Spent extra time but got it wrong — the concept needs another look.'},
  wasted:             {label:'Wasted (fast+wrong)', ic:'✗', color:'#7F1D1D',        bg:'var(--red-l)',    tip:'Wrong and answered very fast — avoid rushing on similar questions.'},
  unattempted:        {label:'Skipped',           ic:'—',  color:'var(--muted)',    bg:'var(--bg)',       tip:'No answer recorded.'},
};
function attemptClassification(correct, attempted, idealSec, actualSec) {
  if (!attempted) return 'unattempted';
  // Defensive: any missing / non-finite / non-positive timing collapses to the no-time axis.
  if (idealSec == null || actualSec == null || !isFinite(idealSec) || !isFinite(actualSec) || idealSec <= 0 || actualSec < 0) {
    return correct ? 'perfect' : 'careless';
  }
  const r = actualSec / idealSec;
  if (correct && r < ATTEMPT_FAST_RATIO) return 'too-fast-correct';
  if (correct && r > ATTEMPT_SLOW_RATIO) return 'overtime-correct';
  if (correct) return 'perfect';
  if (r < ATTEMPT_FAST_RATIO) return 'wasted';
  if (r > ATTEMPT_SLOW_RATIO) return 'overtime-wrong';
  return 'careless';
}

// Stable attempt id used by URL hash / deep-link from home → detail.
function attemptKey(studentId, testId) { return `${studentId}::${testId}`; }
function getAttemptById(key) {
  if (!key) return null;
  const [sid, tid] = key.split('::');
  return ((S.studentAttempts || {})[sid] || []).find(a => a.testId === tid) || null;
}

/* ── Topic mastery (V2 §7.1 — Khan-style five-tier spectrum) ──
   Computed from the student's correct/attempted question count per topic.
   Tier names retained from Khan because parents recognise the vocabulary;
   thresholds tunable here without touching the renderer. */
// Each tier carries a `glyph` so the spectrum is distinguishable for
// colour-blind students — colour alone isn't enough at Grade 5 reading
// level, and the glyph reinforces the meaning at a glance.
const MASTERY_TIERS = {
  'not-attempted': {label:'Not attempted', short:'New',       glyph:'○', color:'var(--muted)',    bg:'var(--bg)',      border:'var(--border)'},
  attempted:       {label:'Attempted',     short:'Started',   glyph:'△', color:'#991B1B',         bg:'var(--red-l)',   border:'#FCA5A5'},
  familiar:        {label:'Familiar',      short:'Familiar',  glyph:'◐', color:'#92400E',         bg:'var(--amber-l)', border:'#FCD34D'},
  proficient:      {label:'Proficient',    short:'Proficient',glyph:'◑', color:'#1D4ED8',         bg:'var(--blue-l)',  border:'#93C5FD'},
  mastered:        {label:'Mastered',      short:'Mastered',  glyph:'★', color:'var(--green-d)', bg:'var(--green-l)', border:'#6EE7B7'},
};
const MASTERY_TIER_ORDER = ['mastered','proficient','familiar','attempted','not-attempted'];

function topicMasteryTier(pct, n) {
  if (!n || n === 0) return 'not-attempted';
  if (pct < 50)  return 'attempted';
  if (pct < 70)  return 'familiar';
  if (pct < 90)  return 'proficient';
  return 'mastered';
}

// Compute a single topic's mastery for a given student. Subject is part of
// the canonical key so the same topic name under two subjects (e.g. 'Mixed'
// in Math vs English) does not merge into one inflated/deflated bucket.
function topicMastery(studentId, topicName, subject) {
  const attempts = (S.studentAttempts || {})[studentId] || [];
  let correct = 0, total = 0;
  attempts.forEach(a => {
    // Subject of this attempt — falls back to the test's subject, then 'Mixed'.
    const attemptSubject = a.subject || ((S.tests || []).find(t => t.id === a.testId) || {}).subject || 'Mixed';
    if (subject && attemptSubject !== subject) return;
    (a.questions || []).forEach(q => {
      if (q.topic === topicName && q.attempted) {
        total++;
        if (q.correct) correct++;
      }
    });
  });
  const pct = total > 0 ? Math.round(correct / total * 100) : null;
  return { tier: topicMasteryTier(pct == null ? 0 : pct, total), pct, n: total, correct };
}

// Subject resolver — unified to a single fallback so attempt-derived and
// catalogue-derived entries dedupe on the same composite key.
function _resolveSubject(raw, testId) {
  return raw || ((S.tests || []).find(t => t.id === testId) || {}).subject || 'Mixed';
}

// Returns [{name, subject, mastery}] for every topic this student has any
// exposure to PLUS every topic in S.topics they haven't touched yet.
// Caller groups/sorts as needed.
function studentTopicMastery(studentId) {
  const result = [];
  const seen = new Set();

  // 1) Topics the student has actually attempted — subject comes from attempt
  const attempts = (S.studentAttempts || {})[studentId] || [];
  attempts.forEach(a => {
    const subject = _resolveSubject(a.subject, a.testId);
    (a.questions || []).forEach(q => {
      if (!q.topic) return;
      const key = q.topic + '||' + subject;
      if (seen.has(key)) return;
      seen.add(key);
      result.push({ name: q.topic, subject, mastery: topicMastery(studentId, q.topic, subject) });
    });
  });

  // 2) Topics in the catalogue this student hasn't touched yet. Use the same
  // 'Mixed' fallback as Path 1 so a topic referenced under attempt subject
  // 'Math' isn't accidentally re-listed by a catalogue entry with subject=''.
  (S.topics || []).forEach(t => {
    const subject = t.subject || 'Mixed';
    const key = t.name + '||' + subject;
    if (seen.has(key)) return;
    seen.add(key);
    result.push({
      name: t.name,
      subject,
      mastery: { tier: 'not-attempted', pct: null, n: 0, correct: 0 },
    });
  });

  return result;
}

/* ── Socratic hint library (V2 §7.2 — Khanmigo-style cascade) ──
   Three hints per topic, ordered least → most specific. Surface reveals
   them one at a time on wrong retry attempts; final fallback is the
   question's existing explanation field as the full solution.
   Authored for the 6 topics that demo attempts touch; other topics fall
   through to a generic hint set + the question's explanation. */
const TOPIC_HINTS = {
  'Fractions': [
    'Re-read what the question is asking — is it about equivalence, simplification, or addition?',
    'Try cross-multiplying: if a/b = c/d, then a×d should equal b×c.',
    'Step through one option at a time. For 3/4 vs 9/12, check: does 3×12 equal 4×9?',
  ],
  'Area': [
    'Is the question asking for area or perimeter? They use different formulas.',
    'Area of a rectangle = length × width. Area of a square = side × side. Area of a triangle = ½ × base × height.',
    'Plug the numbers carefully and watch units — area uses squared units (cm²), not just cm.',
  ],
  'Perimeter': [
    'Perimeter is the total distance around the shape — add up every side.',
    'A square has 4 equal sides: perimeter = 4 × side. A rectangle: perimeter = 2 × (length + width).',
    'Make sure all sides are in the same unit before adding.',
  ],
  'Decimals': [
    'Line up the decimal points before adding, subtracting, or comparing.',
    'Compare digit-by-digit from the left after lining up: tens → ones → tenths → hundredths.',
    'Remember 0.30 equals 0.3 — trailing zeros after the decimal don\'t change the value.',
  ],
  'Plants': [
    'Think about which part of the plant has each job — roots take in, leaves make food.',
    'Chlorophyll is the green substance in leaves; it\'s what makes photosynthesis possible.',
    'Match the structure to its function: roots absorb water, leaves photosynthesize, stems transport.',
  ],
  'Tenses': [
    'First find the time clue: every day, yesterday, tomorrow, right now?',
    'Present: -s for he/she/it. Past: usually -ed. Future: "will" + verb. Present continuous: "is/are" + -ing.',
    'Read the sentence aloud — does it sound right? Trust your ear on the simple cases.',
  ],
  'Punctuation': [
    'What is the sentence doing — asking, exclaiming, listing, or just stating?',
    'Questions end with "?". Exclamations end with "!". Statements end with ".". Lists use commas between items.',
    'Sentences always start with a capital letter and end with a punctuation mark.',
  ],
  'Comprehension': [
    'Look back at the passage — the answer is usually stated directly or implied by one or two sentences.',
    'Find the specific paragraph that mentions what the question is asking about, then re-read carefully.',
    'Eliminate options that contradict the passage; the correct answer should match what the text actually says.',
  ],
};

// Generic fallback hints — used when the topic isn't in TOPIC_HINTS.
const GENERIC_HINTS = [
  'Re-read the question carefully — what exactly is being asked?',
  'Look at the options and try to eliminate the ones that seem clearly wrong first.',
  'Think about the method or formula you\'d use, then apply it step by step.',
];

function topicHints(topicName) {
  return (topicName && TOPIC_HINTS[topicName]) || GENERIC_HINTS;
}

// Append-only log of completed retry sessions (V2 §7.6). Each entry captures
// {attemptKey, startedAt, finishedAt, results:[{qId, originalCorrect, wrongTries, hintsRevealed, finalCorrect}]}.
if (!S.retrySessions) S.retrySessions = [];

// Count completed retry sessions for an attempt — used to label the entry button
// ("Retry 5 wrong" → "2nd retry · 5 wrong" after the first session).
function countRetrySessionsFor(attemptKey) {
  return (S.retrySessions || []).filter(r => r.attemptKey === attemptKey).length;
}

// Composite key for navigation: openTopicDetail(subject, topicName).
function topicKey(subject, name) { return `${subject||''}||${name||''}`; }
function parseTopicKey(key) {
  if (!key) return { subject:'', name:'' };
  const i = key.indexOf('||');
  return i < 0 ? { subject:'', name: key } : { subject: key.slice(0,i), name: key.slice(i+2) };
}

// Synthesise a Q-by-Q response array for an attempt. Uses S.resultsData[testId]
// when rich data exists (e.g. t3); otherwise distributes correctness across the
// test's topics proportional to the recorded pct so the screen always renders.
function buildAttemptQuestions(attempt, studentId) {
  const test = (S.tests || []).find(t => t.id === attempt.testId);
  const total = attempt.total || (test && test.qCount) || 10;
  const rd = (S.resultsData || {})[attempt.testId];

  // Path 1 — rich resultsData exists.
  if (rd && rd.questions && rd.questions.length) {
    const rdStudent = (rd.students || []).find(s => s.id === studentId);
    const wasNotSub = rdStudent && rdStudent.notSubmitted;
    // Widened perturb table — includes a 0.30 (fast) bucket so the six-state
    // legend can actually populate the fast / lucky / wasted cells for demos.
    const PERTURBS = [0.30, 0.55, 0.95, 1.10, 1.40, 1.70, 0.85];
    return rd.questions.map((q, idx) => {
      const wrongList = q.wrongStudents || [];
      const isWrong = wasNotSub || wrongList.includes(studentId);
      const attempted = !wasNotSub;
      const idealSec = q.avgTimeSecs || 60;
      const perturb = PERTURBS[(studentId.charCodeAt(0) + idx) % PERTURBS.length];
      const actualSec = Math.round(idealSec * perturb);
      const correctOpt = (q.distractors || []).find(d => d.isCorrect);
      const wrongOpts = (q.distractors || []).filter(d => !d.isCorrect).sort((a,b) => (b.pct||0) - (a.pct||0));
      const chosenWrong = wrongOpts[0];
      return {
        // Attempt-scoped qId so revision-list ★ doesn't bleed across attempts that
        // happen to reuse the same bank question (Pattern 17 + R11 from qa-test.md).
        idx: idx + 1,
        qId: attempt.testId + ':' + (q.qId || ('q' + (idx+1))),
        stem: q.q,
        image: null,     // Path 1 source (S.resultsData) doesn't carry images yet — shape parity with Path 2.
        passageId: null, // ditto for passage references — Path 1 fixtures don't have them yet.
        topic: (test && test.topics && test.topics[idx % test.topics.length]) || attempt.topic || 'General',
        bloom: q.bloom || '',
        difficulty: q.authoredDiff || '',
        options: (q.distractors || []).map(d => ({label:d.label, isCorrect:!!d.isCorrect, note:d.note||''})),
        correctLabel: correctOpt && correctOpt.label,
        chosenLabel: attempted ? (isWrong ? (chosenWrong && chosenWrong.label) : (correctOpt && correctOpt.label)) : null,
        correct: !isWrong,
        attempted,
        idealSec,
        actualSec: attempted ? actualSec : 0,
        explanation: q.misconception || '',
      };
    });
  }

  // Path 2 — synthesise from pct + test.topics.
  const correctCount = Math.round((attempt.pct || 0) / 100 * total);
  const topics = (test && test.topics) || [attempt.topic || 'General'];
  const subject = attempt.subject || (test && test.subject) || 'Mixed';
  const out = [];
  // Shuffle correctness so misses are interleaved through the paper rather than tail-bunched.
  // Seed from testId chars so the same attempt renders the same way each load.
  const seed = (attempt.testId || '').split('').reduce((a,c)=>a+c.charCodeAt(0),0);
  const slots = Array.from({length: total}, (_, i) => i);
  slots.sort((a, b) => (((a * 9301 + seed) % 233280) - ((b * 9301 + seed) % 233280)));
  const correctSet = new Set(slots.slice(0, correctCount));
  // Widened perturb table — includes 0.30 (fast) and 1.70 (slow) so all six
  // timed states reach the demo legend. Last slot is marked unattempted
  // (when total>=6) so the 'Skipped' state shows up on the detail screen too.
  const PERTURBS = [0.30, 0.55, 0.95, 1.10, 1.40, 1.70, 0.85];
  for (let i = 0; i < total; i++) {
    const topic = topics[i % topics.length];
    const correct = correctSet.has(i);
    const idealSec = 60;
    const actualSec = Math.round(idealSec * PERTURBS[(i + seed) % PERTURBS.length]);
    const isSkipped = (total >= 6 && i === total - 1);
    const wrongPicks = ['B', 'C', 'D'];
    const wrongPick = wrongPicks[(i + seed) % wrongPicks.length];
    // Pick a stem entry from TOPIC_STEMS deterministically; fall back to a
    // generic placeholder for topics not in the library (still readable).
    const entry = _stemEntryFor(topic, i + seed);
    const labels = entry
      ? { A: 'A. ' + entry.correct,
          B: 'B. ' + entry.distractors[0],
          C: 'C. ' + entry.distractors[1],
          D: 'D. ' + entry.distractors[2] }
      : { A: `A. ${topic} — correct option`,
          B: `B. ${topic} — option B`,
          C: `C. ${topic} — option C`,
          D: `D. ${topic} — option D` };
    const stem      = entry ? entry.stem  : `${subject} · ${topic} — Question ${i+1}`;
    const image     = entry ? (entry.image || null) : null;
    const passageId = entry ? (entry.passageId || null) : null;
    out.push({
      idx: i + 1,
      qId: attempt.testId + ':q' + (i+1),
      stem,
      image,            // optional raw SVG/HTML; trusted seed content (see svgRect/svgTriangle helpers)
      passageId,        // optional FK into S.passages — renderer surfaces a 📖 affordance
      topic,
      bloom: '',
      difficulty: '',
      options: [
        {label: labels.A, isCorrect: true},
        {label: labels.B, isCorrect: false},
        {label: labels.C, isCorrect: false},
        {label: labels.D, isCorrect: false},
      ],
      correctLabel: labels.A,
      chosenLabel:  isSkipped ? null : (correct ? labels.A : labels[wrongPick]),
      correct: isSkipped ? false : correct,
      attempted: !isSkipped,
      idealSec,
      actualSec: isSkipped ? 0 : actualSec,
      explanation: isSkipped ? `You didn't answer this one — try it now to lock in the method for ${topic}.`
                              : (correct ? '' : `Re-check the method for ${topic}. The right approach starts by identifying what's given and what's asked.`),
    });
  }
  return out;
}

// First-class topic catalogue (Pattern 17). V1 reads this; V2 mastery grid will
// cascade-rename through it. Derived from existing string references.
if (!S._migrations['topic-catalogue-2026-05-20']) {
  S.topics = S.topics || [];
  const seen = new Set(S.topics.map(t => t.name + '::' + (t.subject||'')));
  const slug = s => 'tp-' + String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const add = (name, subject, chapterId) => {
    if (!name) return;
    const k = name + '::' + (subject||'');
    if (seen.has(k)) return;
    seen.add(k);
    S.topics.push({id: slug(name), name, subject: subject || null, chapterId: chapterId || null});
  };
  (S.tests || []).forEach(t => (t.topics || []).forEach(n => add(n, t.subject, (t.chapterIds || [])[0])));
  Object.values(S.studentAttempts || {}).forEach(arr => (arr || []).forEach(a => add(a.topic, a.subject)));
  S._migrations['topic-catalogue-2026-05-20'] = true;
  saveState(S);
}

// Red-tier demo seed (V2 §7.1) — adds a low-scoring attempt so the mastery
// grid paints at least one topic in the "Attempted" (red) tier. Without
// this, Ananya's seed is all 74-93% which would only ever paint
// Familiar/Proficient/Mastered.
if (!S._migrations['mastery-red-tier-demo-2026-05-22']) {
  const existingIds = new Set((S.tests || []).map(t => t.id));
  if (!existingIds.has('t53')) {
    S.tests.push({
      id:'t53',
      name:'Gr5 English — Punctuation Diagnostic',
      stage:'done', subject:'English', grade:'Grade 5A',
      qCount:10, duration:20,
      topics:['Punctuation'], chapterIds:[],
      classAvg:55, submitted:25, total:28,
      date:'Mar 18', endedAt:Date.parse('2026-03-18'),
    });
  }
  S.studentAttempts = S.studentAttempts || {};
  S.studentAttempts.s1 = S.studentAttempts.s1 || [];
  if (!S.studentAttempts.s1.some(a => a.testId === 't53')) {
    S.studentAttempts.s1.push({
      testId:'t53',
      testName:'Gr5 English — Punctuation Diagnostic',
      subject:'English',
      date:'Mar 18',
      endedAt: Date.parse('2026-03-18'),
      pct: 40, score: 4, total: 10,
      classAvg: 55,
      topic: 'Punctuation',
    });
  }
  S._migrations['mastery-red-tier-demo-2026-05-22'] = true;
  saveState(S);
}

// Demo seed for the Mark-for-revision list (§7.7) — adds 3 sample marks for
// Ananya so the surface is populated on first visit. The qIds match
// questions she actually has in her seeded attempts; missing-FK marks are
// filtered at render time so this stays safe even if attempt structure drifts.
if (!S._migrations['revision-list-demo-2026-05-21']) {
  S.studentRevisionList = S.studentRevisionList || {};
  S.studentRevisionList.s1 = S.studentRevisionList.s1 || [];
  const demoMarks = ['t3:q3', 't51:q5', 't52:q5'];
  demoMarks.forEach(qId => {
    if (!S.studentRevisionList.s1.includes(qId)) S.studentRevisionList.s1.push(qId);
  });
  S._migrations['revision-list-demo-2026-05-21'] = true;
  saveState(S);
}

// Backfill the second passage for sessions that started before it was added
// to the S.passages seed. The `if (!S.passages)` guard above silently skipped
// new entries for already-populated sessions; this migration dedupes by id.
if (!S._migrations['passages-leaves-2026-05-21']) {
  S.passages = S.passages || [];
  if (!S.passages.find(p => p.id === 'p-leaves')) {
    S.passages.push({
      id:'p-leaves',
      title:'Why Leaves Change Colour',
      source:'Reading practice · Grade 5 Science',
      wordCount:148,
      body:"In autumn, the leaves of many trees turn from green to bright yellow, orange, and red before falling to the ground.\n\nThe green colour in leaves comes from a substance called chlorophyll, which the plant uses to make food from sunlight. As the days grow shorter and the weather cools, trees stop making chlorophyll. The green colour fades, and other colours that were hidden in the leaf all along — yellow and orange — become visible.\n\nRed leaves are slightly different. They form from sugars trapped inside the leaf when the tree stops growing for the winter.\n\nOnce a leaf turns colour, it weakens at the stem and eventually falls. The fallen leaves return to the soil and become food for new plants. This is one of nature's quiet ways of recycling — nothing is wasted.",
    });
  }
  S._migrations['passages-leaves-2026-05-21'] = true;
  saveState(S);
}

// Mid-term demo seed — adds a mixed-structure English test (2 passages + free
// questions on Tenses/Vocabulary). Demos the sectioned Q-by-Q layout where the
// report groups questions by passage and shows a standalone-questions section
// for items without a passage.
if (!S._migrations['mixed-passage-demo-2026-05-21']) {
  const existingIds = new Set((S.tests || []).map(t => t.id));
  if (!existingIds.has('t52')) {
    S.tests.push({
      id:'t52',
      name:'Gr5 English — Mid-term (Reading + Grammar)',
      stage:'done', subject:'English', grade:'Grade 5A',
      qCount:12, duration:45,
      // 'Comprehension' appears twice so the synthesizer weights ~half the
      // questions to passages; remaining 6 land on Tenses/Vocabulary.
      topics:['Comprehension','Comprehension','Tenses','Vocabulary'],
      chapterIds:[],
      classAvg:69, submitted:26, total:28,
      date:'May 12', endedAt:Date.parse('2026-05-12'),
    });
  }
  S.studentAttempts = S.studentAttempts || {};
  S.studentAttempts.s1 = S.studentAttempts.s1 || [];
  const hasAttempt = S.studentAttempts.s1.some(a => a.testId === 't52');
  if (!hasAttempt) {
    S.studentAttempts.s1.push({
      testId:'t52',
      testName:'Gr5 English — Mid-term',
      subject:'English',
      date:'May 12',
      endedAt: Date.parse('2026-05-12'),
      pct: 75, score: 9, total: 12,
      classAvg: 69,
      topic: 'Mixed',
    });
  }
  S._migrations['mixed-passage-demo-2026-05-21'] = true;
  saveState(S);
}

// Comprehension demo seed — adds one Reading Comp test for Grade 5A and an
// Ananya attempt. Lets the 📖 passage affordance render on the detail screen.
if (!S._migrations['comprehension-attempts-2026-05-20']) {
  const existingIds = new Set((S.tests || []).map(t => t.id));
  if (!existingIds.has('t51')) {
    S.tests.push({
      id:'t51',
      name:'Gr5 English — Reading Comprehension',
      stage:'done', subject:'English', grade:'Grade 5A',
      qCount:6, duration:25,
      topics:['Comprehension'], chapterIds:[],
      classAvg:74, submitted:27, total:28,
      date:'Apr 26', endedAt:Date.parse('2026-04-26'),
    });
  }
  S.studentAttempts = S.studentAttempts || {};
  S.studentAttempts.s1 = S.studentAttempts.s1 || [];
  const hasAttempt = S.studentAttempts.s1.some(a => a.testId === 't51');
  if (!hasAttempt) {
    S.studentAttempts.s1.push({
      testId:'t51',
      testName:'Gr5 English — Reading Comp',
      subject:'English',
      date:'Apr 26',
      endedAt: Date.parse('2026-04-26'),
      pct: 83, score: 5, total: 6,
      classAvg: 74,
      topic: 'Comprehension',
    });
  }
  S._migrations['comprehension-attempts-2026-05-20'] = true;
  saveState(S);
}

// Should this attempt carry a synthesized .questions array? Evaluating-stage
// attempts and ones with no recorded pct must not fabricate all-wrong rows.
function _attemptShouldHaveQuestions(a) {
  if (a.pct == null) return false;
  const t = (S.tests || []).find(x => x.id === a.testId);
  if (t && t.stage === 'evaluating') return false;
  return true;
}

// Enrich each existing attempt with a per-question response array.
// Idempotent: skips attempts that already carry .questions.
if (!S._migrations['student-attempt-questions-2026-05-20']) {
  Object.entries(S.studentAttempts || {}).forEach(([sid, attempts]) => {
    (attempts || []).forEach(a => {
      if ((!a.questions || !a.questions.length) && _attemptShouldHaveQuestions(a)) {
        a.questions = buildAttemptQuestions(a, sid);
      }
    });
  });
  S._migrations['student-attempt-questions-2026-05-20'] = true;
  saveState(S);
}

// Fix migration v6 — rebuilds .questions so the new t53 Punctuation Diagnostic
// gets synthesized questions (paints Punctuation as Attempted/red on the
// mastery grid). Bumped from -fix-v5-.
// History:
//   v1 (-fix-)    — first fix: chosen-also-correct flip on wrong answers
//   v2 (-fix-v2-) — attempt-scoped qIds + _attemptShouldHaveQuestions gate
//   v3 (-fix-v3-) — TOPIC_STEMS library + q.image field
//   v4 (-fix-v4-) — Comprehension topic + q.passageId field
//   v5 (-fix-v5-) — second passage (p-leaves) + mixed-passage demo test (t52)
//   v6 (-fix-v6-) — t53 Punctuation low-score attempt for mastery red tier
if (!S._migrations['student-attempt-questions-fix-v6-2026-05-22']) {
  Object.entries(S.studentAttempts || {}).forEach(([sid, attempts]) => {
    (attempts || []).forEach(a => {
      if (_attemptShouldHaveQuestions(a)) {
        a.questions = buildAttemptQuestions(a, sid);
      } else {
        delete a.questions;
      }
    });
  });
  S._migrations['student-attempt-questions-fix-v6-2026-05-22'] = true;
  saveState(S);
}

// Seed two pending scope-promotion requests so the school-admin Approvals
// screen has real state to walk through. Approve mutates q.scope and clears
// q.scopeRequest; reject just clears the request and logs the rejection.
if (!S._migrations['scope-request-seed-2026-05-20']) {
  const seeds = [
    {qId:'q1', requestedBy:'tch1', requestedByName:'Raghav Rohatgi', note:'Strong discriminator (0.42 across 8 administrations) — would help the Fractions chapter bank.'},
    {qId:'q6', requestedBy:'tch1', requestedByName:'Raghav Rohatgi', note:'Surfaces the canonical ½×b×h misconception cleanly. Promote candidate per psychometrics.'},
  ];
  seeds.forEach(s => {
    const q = (S.questions || []).find(x => x.id === s.qId);
    if (q && q.scope === 'private' && !q.scopeRequest) {
      q.scopeRequest = {
        from: 'private', to: 'school',
        requestedBy: s.requestedBy, requestedByName: s.requestedByName,
        requestedAt: Date.now() - 1000*60*60*2,  // ~2 hours ago
        note: s.note,
      };
    }
  });
  S._migrations['scope-request-seed-2026-05-20'] = true;
  saveState(S);
}

saveState(S);
