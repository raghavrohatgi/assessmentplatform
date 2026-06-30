/* ══ HOME — TEACHER ══ */
function renderHome() {
  try {
  if(isSystemAdmin()){renderSystemHome();document.getElementById('screen-system-home').classList.add('active');document.getElementById('screen-home').classList.remove('active');return;}
  if(isSchoolAdmin()){renderSchoolHome();document.getElementById('screen-school-home').classList.add('active');document.getElementById('screen-home').classList.remove('active');return;}
  if(isStudent()){renderStudentHome();document.getElementById('screen-student-home').classList.add('active');document.getElementById('screen-home').classList.remove('active');return;}

  const liveTests = S.tests.filter(t=>t.stage==='live');
  const evalCount = S.tests.filter(t=>t.stage==='evaluating').reduce((a,t)=>a+(t.pendingEval||0),0);
  const draftTests = S.tests.filter(t=>t.stage==='draft');
  const scheduledTests = S.tests.filter(t=>t.stage==='scheduled');

  const unreadAnns = (typeof unreadAnnouncementsFor === 'function') ? unreadAnnouncementsFor(user) : [];
  const urgentUnread = unreadAnns.filter(a => a.priority === 'urgent');
  const visibleAnns = (typeof announcementVisibleTo === 'function')
    ? (S.announcements||[]).filter(a => announcementVisibleTo(a, user)) : [];

  const sectionCount = (user.sections||[]).length;
  const sectionLabel = sectionCount ? `${sectionCount} section${sectionCount===1?'':'s'}` : '';
  const subjectLine = [user.subject, sectionLabel].filter(Boolean).join(' · ');

  document.getElementById('home-root').innerHTML = `
    <!-- Greeting v2: logo + identity + context -->
    <div class="greet-card">
      <div class="school-mono" style="background:${schoolMonoColor(user.school)}">${schoolMonogram(user.school)}</div>
      <div style="flex:1;min-width:0;position:relative;z-index:1">
        <div class="greet-name">Hi, ${user.name.split(' ')[0]}.</div>
        ${subjectLine ? `<div class="greet-context">${subjectLine}</div>` : ''}
        ${user.school ? `<div class="greet-school">${user.school}</div>` : ''}
      </div>
      <div class="greet-right">
        <span class="greet-role-pill">👩‍🏫 Teacher</span>
        <button class="btn btn-coral btn-sm" onclick="navTo('create-test')">➕ Create a Test</button>
      </div>
    </div>

    ${renderStatusPills({urgentUnread, liveTests})}

    ${renderAttentionBlock({evalCount, draftTests, scheduledTests})}

    <!-- My Tests at a glance -->
    <div>
      <div class="section-label">My tests</div>
      <div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:4px">
        ${S.tests.map(t=>`
          <div onclick="openTestDetail('${t.id}')" style="background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:14px;min-width:180px;cursor:pointer;flex-shrink:0;transition:all .12s" onmouseover="this.style.borderColor='var(--coral)'" onmouseout="this.style.borderColor='var(--border)'">
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;line-height:1.3">${t.name}</div>
            <div style="font-size:11px;color:var(--text-2);margin-bottom:8px">${t.grade}</div>
            <span class="stage-badge ${t.stage}">${t.stage.toUpperCase()}</span>
          </div>`).join('')}
      </div>
    </div>

    ${visibleAnns.length ? `
    <!-- Quiet footer link (full inbox lives in topbar 📣) -->
    <div class="ann-footer-link" onclick="navTo('my-announcements')">
      <span>📣 ${visibleAnns.length} announcement${visibleAnns.length===1?'':'s'}${unreadAnns.length?` · <strong style="color:var(--coral)">${unreadAnns.length} unread</strong>`:' · all read'}</span>
      <span style="color:var(--muted)">View inbox →</span>
    </div>` : ''}

  `;

  // Stop the legacy clock interval if it was running from a prior render
  if (window._hclock) { clearInterval(window._hclock); window._hclock = null; }
  } catch(err) {
    const root = document.getElementById('home-root');
    if(root) root.innerHTML = `<div class="callout error" style="margin:24px"><span>⚠️</span><span><strong>Rendering error:</strong> ${err.message}<br><small style="opacity:.7">Open browser console (F12) for details. Try: <code>localStorage.removeItem('ms_app_v1')</code> then refresh.</small></span></div>`;
    console.error('renderHome failed:', err);
  }
}

/* ══ HOME — STUDENT (dashboard layout) ══
   Compact greeting strip → 2×2 dashboard panels (TESTS / THIS WEEK /
   MY SCORES / ANNOUNCEMENTS) → tests-waiting list → recent results.
   Each panel deep-links to the relevant screen so it's both insight
   AND action — the student can scan or drill in. */
function renderStudentHome() {
  const root = document.getElementById('student-home-root');
  if (!root) return;
  const mySection = (user.sections && user.sections[0]) || 'Grade 5A';

  const sectionTests = S.tests.filter(t => t.grade === mySection);
  const live       = sectionTests.filter(t => t.stage === 'live');
  const upcoming   = sectionTests.filter(t => t.stage === 'scheduled' || t.stage === 'ready');
  const past       = sectionTests.filter(t => t.stage === 'done' || t.stage === 'evaluating');

  const unreadAnns   = (typeof unreadAnnouncementsFor === 'function') ? unreadAnnouncementsFor(user) : [];
  const urgentUnread = unreadAnns.filter(a => a.priority === 'urgent');
  const visibleAnns  = (typeof announcementVisibleTo === 'function')
    ? (S.announcements||[]).filter(a => announcementVisibleTo(a, user)) : [];

  const myAttempts = ((S.studentAttempts || {})[user.id] || []).slice().sort((a,b)=>a.endedAt - b.endedAt);
  const cal = getStudentCal();
  const isMonth = cal.view === 'month';

  // In month mode CAL is rendered FIRST in the DOM so it cleanly occupies
  // row 1; the three smaller panels then auto-place into row 2.
  // In week mode order is the natural TESTS / CAL / MY SCORES / ANN 2×2.
  const panelsHTML = isMonth
    ? [
        panelCalendar(sectionTests),
        panelTests({live}),
        panelMyScores(myAttempts),
        panelAnnouncements({visibleAnns, unreadAnns, urgentUnread}),
      ].join('')
    : [
        panelTests({live}),
        panelCalendar(sectionTests),
        panelMyScores(myAttempts),
        panelAnnouncements({visibleAnns, unreadAnns, urgentUnread}),
      ].join('');

  root.innerHTML = `
    ${renderCompactGreeting()}
    ${renderStatusPills({urgentUnread, liveTests: live})}
    <div class="dash-grid${isMonth ? ' month-mode' : ''}">
      ${panelsHTML}
    </div>
    ${renderTestsWaitingList({live, upcoming})}
    ${renderRecentResultsList({past, myAttempts})}
  `;
}

/* ── Compact greeting strip ─────────────────────────────────────────
   Single-row identity surface. Time-of-day greeting + name (first-name),
   section + school. Role pill on the right. No CTA — CTAs live in panels. */
function renderCompactGreeting(){
  const mySection = (user.sections && user.sections[0]) || 'Grade 5A';
  const greeting = (typeof timeOfDayGreeting === 'function') ? timeOfDayGreeting() : 'Hi';
  return `
    <div class="greet-card-compact">
      <div class="school-mono" style="background:${schoolMonoColor(user.school)}">${schoolMonogram(user.school)}</div>
      <div class="greet-name-row">
        <div class="hello">${greeting}, ${user.name.split(' ')[0]}.</div>
        <div class="where">${mySection}${user.school ? ' · ' + user.school : ''}</div>
      </div>
      <span class="role-pill">🎓 Student</span>
    </div>
  `;
}

/* ── Panel: LIVE TESTS ─────────────────────────────────────────────
   Lists every test currently live for the student's section. Each row
   gets a green highlight + inline Start button. Empty state when none.
   Upcoming and past counts are intentionally NOT shown here — the
   calendar and recent-results section already cover those. */
function panelTests({live}){
  const liveTests = Array.isArray(live) ? live : (live ? [live] : []);
  const body = liveTests.length
    ? liveTests.map(t => `
        <div class="dash-row dash-row-live" onclick="event.stopPropagation();launchTest('${t.id}')">
          <span class="dash-row-icon">🟢</span>
          <span class="dash-row-strong">${escapeHtml(t.name)}</span>
          <span class="dash-row-action"><button class="btn btn-green btn-sm" onclick="event.stopPropagation();launchTest('${t.id}')">Start →</button></span>
        </div>`).join('')
    : `<div class="dash-empty">Nothing live right now. Check your calendar for the next one — and use a quiet moment to revisit a weak topic.</div>`;

  return `
    <div class="dash-panel" onclick="navTo('student-tests')">
      <div class="dash-panel-hdr">
        <span class="dash-panel-title">Live tests${liveTests.length>1?` · ${liveTests.length}`:''}</span>
        <span class="dash-panel-chev">›</span>
      </div>
      <div class="dash-panel-body">
        ${body}
      </div>
    </div>`;
}

/* ── Panel: CALENDAR (week + month, navigable) ─────────────────────
   Unified panel — toggle between Week and Month views, navigate prev/
   next, jump-to-today. View + anchor persist in S.studentCalendar so
   the choice survives page reloads. The two views share a single
   bucketTestsByDay() so test markers are consistent across both. */
function getStudentCal(){
  if (!S.studentCalendar) {
    S.studentCalendar = { view:'week', anchorYMD: ymd(new Date()) };
    saveState(S);
  }
  // Defensive: in case of a partial state object
  if (!S.studentCalendar.view) S.studentCalendar.view = 'week';
  if (!S.studentCalendar.anchorYMD) S.studentCalendar.anchorYMD = ymd(new Date());
  return S.studentCalendar;
}

function ymd(d){
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function fromYMD(s){
  const [y,m,d] = s.split('-').map(Number);
  const r = new Date(y, m-1, d);
  r.setHours(0,0,0,0);
  return r;
}
function startOfWeek(d){
  const dow = (d.getDay() + 6) % 7;   // Monday-first
  const r = new Date(d);
  r.setDate(d.getDate() - dow);
  r.setHours(0,0,0,0);
  return r;
}
function startOfDay(d){ const r = new Date(d); r.setHours(0,0,0,0); return r; }
function monthName(d, full){
  const names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const short = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return (full ? names : short)[d.getMonth()];
}
function parseScheduledAtToDay(s){
  if (!s) return null;
  const m = String(s).match(/^(\w+)\s+(\d+)/);
  if (!m) return null;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const mi = months.indexOf(m[1].slice(0,3));
  if (mi < 0) return null;
  const d = new Date(new Date().getFullYear(), mi, parseInt(m[2], 10));
  d.setHours(0,0,0,0);
  return d.getTime();
}

function bucketTestsByDay(sectionTests){
  const today = startOfDay(new Date()).getTime();
  const m = new Map();
  sectionTests.forEach(t => {
    let ts = null;
    if (t.stage === 'live') ts = today;
    else if (t.scheduledAt) ts = parseScheduledAtToDay(t.scheduledAt);
    else if (t.endedAt)     ts = startOfDay(new Date(t.endedAt)).getTime();
    if (ts == null) return;
    if (!m.has(ts)) m.set(ts, []);
    m.get(ts).push(t);
  });
  return m;
}

function generateDays(start, count, today, testsByDay, currentMonth){
  const todayMs = today.getTime();
  const out = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    d.setHours(0,0,0,0);
    out.push({
      date: d,
      isToday: d.getTime() === todayMs,
      tests: testsByDay.get(d.getTime()) || [],
      inMonth: currentMonth == null || d.getMonth() === currentMonth,
    });
  }
  return out;
}

function panelCalendar(sectionTests){
  const cal = getStudentCal();
  const anchor = fromYMD(cal.anchorYMD);
  const today = startOfDay(new Date());
  const testsByDay = bucketTestsByDay(sectionTests);

  let body, label, countFutureToday;

  if (cal.view === 'week') {
    const weekStart = startOfWeek(anchor);
    const days = generateDays(weekStart, 7, today, testsByDay);
    body = weekStripHTML(days);
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
    const sameMonth = weekStart.getMonth() === weekEnd.getMonth();
    label = sameMonth
      ? `${monthName(weekStart)} ${weekStart.getDate()}–${weekEnd.getDate()}`
      : `${monthName(weekStart)} ${weekStart.getDate()} – ${monthName(weekEnd)} ${weekEnd.getDate()}`;
    countFutureToday = days.reduce((a,d) => a + d.tests.filter(t => t.stage==='live'||t.stage==='scheduled'||t.stage==='ready').length, 0);
  } else {
    const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const monthStart = startOfWeek(firstOfMonth);
    const days = generateDays(monthStart, 42, today, testsByDay, anchor.getMonth());
    body = monthGridHTML(days);
    label = `${monthName(anchor, true)} ${anchor.getFullYear()}`;
    countFutureToday = days.reduce((a,d) => a + (d.inMonth ? d.tests.filter(t => t.stage==='live'||t.stage==='scheduled'||t.stage==='ready').length : 0), 0);
  }

  const anchorWeekStart = startOfWeek(anchor).getTime();
  const todayWeekStart  = startOfWeek(today).getTime();
  const showJump = (cal.view === 'week'  && anchorWeekStart !== todayWeekStart) ||
                   (cal.view === 'month' && (anchor.getMonth() !== today.getMonth() || anchor.getFullYear() !== today.getFullYear()));

  const footerCount = countFutureToday
    ? `${countFutureToday} test${countFutureToday===1?'':'s'} ${cal.view==='week'?'this week':'this month'}`
    : (cal.view==='week' ? 'No tests this week' : 'No upcoming tests this month');

  return `
    <div class="dash-panel cal-panel" id="cal-panel">
      <div class="cal-hdr">
        <button class="cal-nav" onclick="studentCalNav(-1)" aria-label="Previous ${cal.view}">‹</button>
        <span class="cal-anchor">${label}</span>
        <button class="cal-nav" onclick="studentCalNav(1)" aria-label="Next ${cal.view}">›</button>
        <span class="cal-view-switch" role="tablist">
          <button class="cal-view-btn ${cal.view==='week'?'active':''}" onclick="studentCalSetView('week')" role="tab" aria-selected="${cal.view==='week'}">Week</button>
          <button class="cal-view-btn ${cal.view==='month'?'active':''}" onclick="studentCalSetView('month')" role="tab" aria-selected="${cal.view==='month'}">Month</button>
        </span>
      </div>
      <div class="cal-body">${body}</div>
      <div class="cal-footer">
        <span>${footerCount}${countFutureToday ? ' · tap a day to open' : ''}</span>
        ${showJump ? `<span class="cal-jump" onclick="studentCalJumpToday()">Jump to today</span>` : '<span></span>'}
      </div>
    </div>`;
}

// Week strip renderer — unchanged visual from the v1 dashboard.
function weekStripHTML(days){
  const dayNames = ['M','T','W','T','F','S','S'];
  return `<div class="week-strip">${days.map((d, i) => {
    const liveCount = d.tests.filter(t => t.stage === 'live').length;
    const schedCount = d.tests.filter(t => t.stage === 'scheduled' || t.stage === 'ready').length;
    const marker = liveCount ? '🟢' : schedCount ? '📝' : '';
    const cls = ['week-day'];
    if (d.isToday) cls.push('today');
    if (d.tests.length) cls.push('has-test');
    return `
      <div class="${cls.join(' ')}" ${onClickForDay(d)} title="${escapeHtml(d.tests.map(t=>t.name).join(', '))}">
        <span class="week-day-name">${dayNames[i]}</span>
        <span class="week-day-num">${d.date.getDate()}</span>
        <span class="week-day-marker">${marker}</span>
      </div>`;
  }).join('')}</div>`;
}

// Month grid renderer — 7 col × 6 rows, with Mon-start header.
function monthGridHTML(days){
  const dayNames = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const headers = dayNames.map(n => `<span class="month-dow">${n}</span>`).join('');
  const cells = days.map(d => {
    const cls = ['month-day'];
    if (d.isToday)         cls.push('today');
    if (!d.inMonth)        cls.push('other-month');
    if (d.tests.length)    cls.push('has-test');
    const dotColor = d.tests.some(t => t.stage==='live')                              ? 'live'
                   : d.tests.some(t => t.stage==='scheduled' || t.stage==='ready')   ? 'scheduled'
                   : d.tests.length                                                  ? 'past'
                   : '';
    return `
      <div class="${cls.join(' ')}" ${d.inMonth ? onClickForDay(d) : ''} title="${escapeHtml(d.tests.map(t=>t.name).join(', '))}">
        <span class="month-day-num">${d.date.getDate()}</span>
        ${dotColor ? `<span class="month-day-dot ${dotColor}"></span>` : ''}
      </div>`;
  }).join('');
  return `
    <div class="month-grid">
      <div class="month-dow-row">${headers}</div>
      <div class="month-cells">${cells}</div>
    </div>`;
}

// Single click handler for any day cell — launch if a live test is there,
// otherwise jump to the tests-to-take screen (and remember which day so
// the tests landing can scroll to it).
function onClickForDay(d){
  if (!d.tests.length) return '';
  const live = d.tests.find(t => t.stage === 'live');
  if (live) return `onclick="event.stopPropagation();launchTest('${live.id}')" style="cursor:pointer"`;
  const ymdStr = ymd(d.date);
  return `onclick="event.stopPropagation();window._studentTestsFocusDay='${ymdStr}';navTo('student-tests')" style="cursor:pointer"`;
}

// Partial re-render of just the calendar panel — avoids resetting scroll
// position by not redoing the whole student home.
function rerenderCalendarPanel(){
  const node = document.getElementById('cal-panel');
  if (!node) return;
  const mySection = (user.sections && user.sections[0]) || 'Grade 5A';
  const sectionTests = S.tests.filter(t => t.grade === mySection);
  const wrap = document.createElement('div');
  wrap.innerHTML = panelCalendar(sectionTests);
  node.replaceWith(wrap.firstElementChild);
}

window.studentCalNav = function(delta){
  const cal = getStudentCal();
  const d = fromYMD(cal.anchorYMD);
  if (cal.view === 'week') d.setDate(d.getDate() + delta*7);
  else                     d.setMonth(d.getMonth() + delta);
  cal.anchorYMD = ymd(d);
  saveState(S);
  rerenderCalendarPanel();
};
window.studentCalSetView = function(v){
  const cal = getStudentCal();
  if (cal.view === v) return;
  cal.view = v;
  // When switching views, snap anchor back to today so the user doesn't
  // land on a random month/week from a previous session.
  cal.anchorYMD = ymd(new Date());
  saveState(S);
  // View change alters the dash-grid topology (2-col ↔ 3-col with CAL
  // spanning) — needs a full re-render, not just the panel.
  renderStudentHome();
};
window.studentCalJumpToday = function(){
  const cal = getStudentCal();
  cal.anchorYMD = ymd(new Date());
  saveState(S);
  rerenderCalendarPanel();
};

/* ── Panel: MY SCORES (per-subject) ────────────────────────────────
   One row per subject (Math, English, Science…) with that subject's
   recent score %, delta vs prior trailing average, and a tiny per-
   subject sparkline. Averaging across subjects would hide which
   subject the student should actually focus on. */
function panelMyScores(attempts){
  if (!attempts.length) {
    return `
      <div class="dash-panel" onclick="navTo('student-reports')">
        <div class="dash-panel-hdr"><span class="dash-panel-title">My scores</span><span class="dash-panel-chev">›</span></div>
        <div class="dash-panel-body">
          <div class="dash-empty">
            <div style="font-size:30px;margin-bottom:6px">📈</div>
            <div style="font-weight:700;color:var(--text);margin-bottom:4px">Your scoreboard is waiting</div>
            <div style="font-size:12px">Take your first test and your trend, strongest topic, and weakest spot will appear here automatically.</div>
          </div>
        </div>
      </div>`;
  }

  // Defensive backfill: if migration didn't catch this record, look up
  // subject from the source test. Falls back to 'Other' if test is gone.
  const enriched = attempts.map(a => a.subject ? a : ({
    ...a,
    subject: ((S.tests || []).find(t => t.id === a.testId) || {}).subject || 'Other',
  }));

  // Group by subject; sort subjects by most-recent attempt within each
  // so the subject the student is currently working on bubbles to the top.
  const groups = {};
  enriched.forEach(a => { (groups[a.subject] = groups[a.subject] || []).push(a); });
  const subjects = Object.keys(groups).sort((a, b) => {
    const lastA = Math.max(...groups[a].map(x => x.endedAt));
    const lastB = Math.max(...groups[b].map(x => x.endedAt));
    return lastB - lastA;
  });

  return `
    <div class="dash-panel" onclick="navTo('student-reports')">
      <div class="dash-panel-hdr"><span class="dash-panel-title">My scores</span><span class="dash-panel-chev">›</span></div>
      <div class="dash-panel-body score-by-subject">
        ${subjects.map(s => subjectScoreRow(s, groups[s])).join('')}
      </div>
    </div>`;
}

function subjectScoreRow(subject, attempts){
  const sorted = attempts.slice().sort((a, b) => a.endedAt - b.endedAt);
  // Split chronologically into trailing-half vs prior-half so delta stays
  // meaningful for small subject groups (taking trailing-5 vs prior leaves
  // prior empty when total ≤ 5).
  const recentN = Math.ceil(sorted.length / 2);
  const recent = sorted.slice(-recentN);
  const recentAvg = Math.round(recent.reduce((s, a) => s + a.pct, 0) / recent.length);
  const prior = sorted.slice(0, sorted.length - recentN);
  const priorAvg = prior.length ? Math.round(prior.reduce((s, a) => s + a.pct, 0) / prior.length) : null;
  const delta = priorAvg != null ? recentAvg - priorAvg : null;
  const deltaCls = delta == null ? 'empty' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const deltaLabel = delta == null
    ? (sorted.length === 1 ? '1st test' : '—')
    : delta > 0 ? `↑ +${delta}pp`
    : delta < 0 ? `↓ ${delta}pp`
    : 'flat';

  // Use data-subject + delegated handler instead of inline JS-string
  // interpolation — subjects with apostrophes / quotes survive the round-trip
  // because the browser decodes the attribute back to the raw string.
  return `
    <div class="score-row" style="cursor:pointer" data-subject="${escapeHtml(subject)}" onclick="openReportsFilteredBySubject(event,this)" title="${escapeHtml(subject)} · ${sorted.length} test${sorted.length===1?'':'s'} · avg ${recentAvg}% — click to open My Reports">
      <span class="score-row-label">${escapeHtml(subjectShort(subject))}</span>
      <span class="score-row-val">${recentAvg}%</span>
      <span class="score-row-delta ${deltaCls}">${deltaLabel}</span>
      <span class="score-row-spark">${sparklineSVG(sorted)}</span>
    </div>`;
}

// Delegated handler for subject score-row clicks in panelMyScores.
// Reads the raw subject from the data attribute (apostrophe-safe), sets the
// reports filter, and navigates. Stops propagation so the parent panel's
// onclick doesn't fire a second time.
function openReportsFilteredBySubject(ev, el) {
  if (ev) ev.stopPropagation();
  const subject = (el && el.dataset && el.dataset.subject) || 'all';
  if (typeof setStudentReportsFilter === 'function') setStudentReportsFilter(subject);
  navTo('student-reports');
}

// Display-friendly short labels — keeps the narrow stacked panel readable.
function subjectShort(s){
  return ({ 'Mathematics':'Math', 'Science':'Science', 'English':'English', 'Social Studies':'Social' }[s]) || s;
}
// Sparkline with independent x and y axes:
//   x = time (endedAt timestamp, linearly mapped to viewBox width)
//   y = score (pct, linearly mapped to viewBox height)
// Equal-spacing-by-index would tie x to the count of data points — fine
// only when sampling is uniform, which student attempts are not.
function sparklineSVG(attempts){
  if (!attempts || !attempts.length) return '';
  const w = 240, h = 30, pad = 2;

  // Single attempt: render a centered dot rather than computing a
  // degenerate range (which would land the point in a corner).
  if (attempts.length === 1) {
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <line x1="${pad}" y1="${h/2}" x2="${w-pad}" y2="${h/2}" stroke="var(--coral-l)" stroke-width="1.5" stroke-dasharray="2 3"/>
      <circle cx="${w/2}" cy="${h/2}" r="3" fill="var(--coral)"/>
    </svg>`;
  }

  const values = attempts.map(a => a.pct);
  const times  = attempts.map(a => a.endedAt);
  const vMin = Math.min(...values), vMax = Math.max(...values);
  const tMin = Math.min(...times),  tMax = Math.max(...times);
  const vRange = Math.max(1, vMax - vMin);
  const tRange = Math.max(1, tMax - tMin);

  const xOf = t => pad + ((t - tMin) / tRange) * (w - pad*2);
  const yOf = v => pad + (1 - (v - vMin) / vRange) * (h - pad*2);

  const pts = attempts.map(a => `${xOf(a.endedAt).toFixed(1)},${yOf(a.pct).toFixed(1)}`);
  const line = pts.join(' ');
  // Area fill: close the polyline down to the baseline at the first/last x.
  const area = `${xOf(times[0]).toFixed(1)},${h-pad} ${pts.join(' ')} ${xOf(times[times.length-1]).toFixed(1)},${h-pad}`;
  const last = attempts[attempts.length - 1];

  return `
    <svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="${area}" fill="var(--coral-l)" opacity="0.6"/>
      <polyline points="${line}" fill="none" stroke="var(--coral)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${xOf(last.endedAt).toFixed(1)}" cy="${yOf(last.pct).toFixed(1)}" r="3" fill="var(--coral)"/>
    </svg>`;
}

/* ── Panel: ANNOUNCEMENTS ─────────────────────────────────────────
   Urgent unread surface in red; below it the total + unread counts. */
function panelAnnouncements({visibleAnns, unreadAnns, urgentUnread}){
  if (!visibleAnns.length) {
    return `
      <div class="dash-panel" onclick="navTo('my-announcements')">
        <div class="dash-panel-hdr"><span class="dash-panel-title">Announcements</span><span class="dash-panel-chev">›</span></div>
        <div class="dash-panel-body">
          <div class="dash-empty">All quiet here. New posts from your teachers and admin will show up automatically.</div>
        </div>
      </div>`;
  }
  const urgentFirst = urgentUnread[0];
  return `
    <div class="dash-panel" onclick="navTo('my-announcements')">
      <div class="dash-panel-hdr"><span class="dash-panel-title">Announcements</span><span class="dash-panel-chev">›</span></div>
      <div class="dash-panel-body">
        ${urgentFirst ? `
          <div class="ann-urgent" title="${escapeHtml(urgentFirst.title)}">
            <span>🚨</span>
            <span class="ann-urgent-title">${escapeHtml(urgentFirst.title)}</span>
          </div>` : ''}
        <div class="ann-line">
          <span>📣</span>
          <span><strong>${visibleAnns.length}</strong> total</span>
          <span class="ann-line-mute">·</span>
          <span class="ann-line-mute">${unreadAnns.length ? `<strong style="color:var(--coral)">${unreadAnns.length} unread</strong>` : 'all read'}</span>
        </div>
      </div>
    </div>`;
}

/* ── Sections below the dashboard ─────────────────────────────────── */
function renderTestsWaitingList({live, upcoming}){
  const all = [...live, ...upcoming];
  if (!all.length) return '';
  return `
    <div class="section-label">Tests waiting for you</div>
    ${all.map(t => `
      <div class="card" style="display:flex;align-items:center;gap:14px">
        <div style="width:42px;height:42px;border-radius:var(--r-md);background:${t.stage==='live'?'var(--green-l)':'var(--blue-l)'};display:flex;align-items:center;justify-content:center;font-size:20px">${t.stage==='live'?'🟢':'📅'}</div>
        <div style="flex:1">
          <div style="font-family:var(--head);font-size:14px;font-weight:700">${escapeHtml(t.name)}</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">${t.qCount} questions · ${t.duration} min${t.scheduledAt?` · scheduled ${t.scheduledAt}`:''}${t.stage==='live'&&t.timeLeft?` · ${t.timeLeft} left`:''}</div>
        </div>
        <span class="stage-badge ${t.stage}">${t.stage.toUpperCase()}</span>
        ${t.stage==='live'
          ? `<button class="btn btn-coral btn-sm" onclick="launchTest('${t.id}')">Start →</button>`
          : `<button class="btn btn-ghost btn-sm" onclick="toast('Opens when the test window starts','info')">View</button>`}
      </div>`).join('')}
  `;
}

function renderRecentResultsList({past, myAttempts}){
  // Prefer per-student attempt log; fall back to section tests
  const rows = myAttempts.length
    ? myAttempts.slice().reverse().slice(0, 4).map(a => ({
        id: a.testId, name: a.testName, date: a.date,
        mine: `${a.pct}%`, classAvg: a.classAvg,
        outperforms: a.classAvg != null && a.pct > a.classAvg,
      }))
    : past.slice(0, 4).map(t => ({
        id: t.id, name: t.name, date: t.date || '',
        mine: null, classAvg: t.classAvg, outperforms: false,
      }));

  if (!rows.length) return `<div class="section-label">Recent results</div><div style="font-size:13px;color:var(--text-2);padding:14px 0">No results yet.</div>`;

  const sid = (user && user.id) || 's1';
  return `
    <div class="section-label">Recent results</div>
    ${rows.map(r => {
      const hasAttempt = myAttempts.some(a => a.testId === r.id);
      const openExpr = hasAttempt
        ? `openStudentReport('${sid}::${r.id}')`
        : `navTo('student-reports')`;
      return `
      <div class="card" style="display:flex;align-items:center;gap:14px;cursor:pointer" onclick="${openExpr}">
        <div style="width:42px;height:42px;border-radius:var(--r-md);background:var(--bg);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:20px">📊</div>
        <div style="flex:1">
          <div style="font-family:var(--head);font-size:14px;font-weight:700">${escapeHtml(r.name)}</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">${escapeHtml(r.date || '')}${r.classAvg!=null?` · class avg ${r.classAvg}%`:''}</div>
        </div>
        ${r.mine ? `
          <div style="text-align:right;margin-right:6px">
            <div style="font-family:var(--head);font-size:18px;font-weight:800;color:${r.outperforms?'var(--green-d)':'var(--text)'}">${r.mine}</div>
            <div style="font-size:10px;color:var(--text-2);text-transform:uppercase;font-weight:700;letter-spacing:.05em">my score</div>
          </div>` : ''}
        <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();${openExpr}">View report →</button>
      </div>`;
    }).join('')}
  `;
}

// Local escapeHtml — home.js may be loaded before student-test.js IIFE has run
function escapeHtml(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* ══ SCHOOL MONOGRAM — placeholder logo ══
   Deterministic 2–3 letter initials from the school name, with a colour
   derived from a name hash so each school gets a stable identity tile. */
function schoolMonogram(name){
  if (!name) return '?';
  const parts = String(name).split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return parts.map(w => w[0]).join('').toUpperCase().slice(0,3);
}
function schoolMonoColor(name){
  // Pick from a small curated palette; hash by name so the same school keeps the same colour.
  const palette = ['#1D4ED8','#7C3AED','#0E7490','#B45309','#15803D','#BE185D','#4338CA','#9F1239'];
  if (!name) return palette[0];
  let h = 0; for (let i=0;i<name.length;i++) h = (h*31 + name.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

/* ══ STATUS PILL ROW — urgent · live ══
   One-line strip of real-time alerts above the attention block.
   Renders nothing when there's no urgent announcement and no live test.
   Multiple live tests collapse to a single count pill — v2 may rank by urgency. */
function renderStatusPills({urgentUnread, liveTests}){
  const pills = [];
  if (urgentUnread && urgentUnread.length) {
    const first = urgentUnread[0];
    const label = urgentUnread.length === 1
      ? `Urgent · ${first.title}`
      : `${urgentUnread.length} urgent announcements`;
    pills.push(`<div class="status-pill status-pill-urgent" onclick="navTo('my-announcements')" title="Open announcements inbox">
      <span class="pill-icon">🚨</span>
      <span style="max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${label}</span>
    </div>`);
  }
  const live = liveTests || [];
  if (live.length === 1) {
    const t = live[0];
    const pct = Math.round((t.submitted/t.total)*100);
    pills.push(`<div class="status-pill status-pill-live" onclick="openTestDetail('${t.id}')" title="Open the live monitor for this test">
      <span class="pill-dot"></span>
      <span>LIVE · ${t.name}</span>
      <span class="pill-meta">${t.timeLeft} left · ${pct}% submitted · 📡 Monitor →</span>
    </div>`);
  } else if (live.length > 1) {
    const totalStudents = live.reduce((a,t)=>a+(t.total||0),0);
    const totalSubmitted = live.reduce((a,t)=>a+(t.submitted||0),0);
    pills.push(`<div class="status-pill status-pill-live" onclick="navTo('my-tests')" title="Monitor live tests in the Live column">
      <span class="pill-dot"></span>
      <span>${live.length} LIVE tests</span>
      <span class="pill-meta">${totalSubmitted}/${totalStudents} submitted · 📡 Monitor →</span>
    </div>`);
  }
  if (!pills.length) return '';
  return `<div class="status-pills">${pills.join('')}</div>`;
}

/* ══ STATUS PILL ROW — SCHOOL ADMIN variant ══
   School admins see school-wide signals: urgent announcements they need to read
   (or that need attention as posters), plus a count of all live tests across
   sections (vs a teacher who only sees their own live test). */
function renderSchoolAdminStatusPills({adminUrgentUnread, liveAcrossSchool}){
  const pills = [];
  if (adminUrgentUnread && adminUrgentUnread.length) {
    const label = adminUrgentUnread.length === 1
      ? `Urgent · ${adminUrgentUnread[0].title}`
      : `${adminUrgentUnread.length} urgent announcements`;
    pills.push(`<div class="status-pill status-pill-urgent" onclick="navTo('my-announcements')" title="Open announcements inbox">
      <span class="pill-icon">🚨</span>
      <span style="max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${label}</span>
    </div>`);
  }
  if (liveAcrossSchool && liveAcrossSchool.length) {
    const sections = new Set(liveAcrossSchool.map(t => t.grade)).size;
    // One live test → jump straight to its detail; multiple → list view
    const handler = liveAcrossSchool.length === 1
      ? `openTestDetail('${liveAcrossSchool[0].id}')`
      : `navTo('my-tests')`;
    pills.push(`<div class="status-pill status-pill-live" onclick="${handler}" title="${liveAcrossSchool.length===1?'Open test detail':'Monitor live tests'}">
      <span class="pill-dot"></span>
      <span>${liveAcrossSchool.length} LIVE test${liveAcrossSchool.length===1?'':'s'}</span>
      <span class="pill-meta">across ${sections} section${sections===1?'':'s'}</span>
    </div>`);
  }
  if (!pills.length) return '';
  return `<div class="status-pills">${pills.join('')}</div>`;
}

/* ══ ATTENTION BLOCK — hero + secondary tiles ══
   Priority order: eval queue (time-pressured) > draft (incomplete) > scheduled (upcoming).
   Top-priority item renders as a large hero card; the rest fall into footnote chips.
   Multiple drafts/scheduled collapse to a count chip — v2 may surface individual cards. */
function renderAttentionBlock({evalCount, draftTests, scheduledTests}){
  const items = [];
  const drafts = draftTests || [];
  const scheduled = scheduledTests || [];

  if (evalCount) items.push({
    key:'eval', icon:'🎯',
    title:`${evalCount} response${evalCount===1?'':'s'} to review`,
    cta:'Review responses',
    action:"navTo('results')",
    btn:'btn-coral',
    accent:'var(--coral)',
    accentSoft:'var(--coral-l)',
  });
  if (drafts.length === 1) items.push({
    key:'draft', icon:'📝',
    title:`Draft · ${drafts[0].name}`,
    cta:'Finish setup',
    action:`openTestDetail('${drafts[0].id}')`,
    btn:'btn-ghost',
    accent:'var(--amber)',
    accentSoft:'var(--amber-l)',
  });
  else if (drafts.length > 1) items.push({
    key:'draft', icon:'📝',
    title:`${drafts.length} drafts in progress`,
    cta:'Open drafts',
    action:`navTo('my-tests')`,
    btn:'btn-ghost',
    accent:'var(--amber)',
    accentSoft:'var(--amber-l)',
  });
  if (scheduled.length === 1) items.push({
    key:'scheduled', icon:'📅',
    title:`${scheduled[0].name} · ${scheduled[0].scheduledAt}`,
    cta:'Open',
    action:`openTestDetail('${scheduled[0].id}')`,
    btn:'btn-ghost',
    accent:'#7C3AED',
    accentSoft:'var(--purple-l)',
  });
  else if (scheduled.length > 1) items.push({
    key:'scheduled', icon:'📅',
    title:`${scheduled.length} tests scheduled`,
    cta:'Open',
    action:`navTo('my-tests')`,
    btn:'btn-ghost',
    accent:'#7C3AED',
    accentSoft:'var(--purple-l)',
  });

  if (!items.length) return '';

  const hero = items[0];
  const rest = items.slice(1);

  const heroHTML = `
    <div onclick="${hero.action}" style="
      background:linear-gradient(135deg, var(--surface) 0%, ${hero.accentSoft} 100%);
      border:1.5px solid ${hero.accent};
      border-radius:var(--r-xl);
      padding:14px 18px;
      display:flex;align-items:center;gap:14px;
      cursor:pointer;
      transition:transform .15s, box-shadow .15s;
      box-shadow:0 1px 0 rgba(0,0,0,.04);
    " onmouseover="this.style.transform='translateY(-1px)';this.style.boxShadow='var(--sh-md)'"
      onmouseout="this.style.transform='translateY(0)';this.style.boxShadow='0 1px 0 rgba(0,0,0,.04)'">
      <div style="width:40px;height:40px;border-radius:var(--r-md);background:#fff;border:1.5px solid ${hero.accent};display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">${hero.icon}</div>
      <div style="font-family:var(--head);font-size:18px;font-weight:800;line-height:1.2;color:var(--text);flex:1;min-width:0">${hero.title}</div>
      <button class="btn ${hero.btn}"
        style="font-size:13px;padding:9px 20px;font-weight:700;white-space:nowrap;flex-shrink:0"
        onclick="event.stopPropagation();${hero.action}">${hero.cta} →</button>
    </div>`;

  const footnoteHTML = !rest.length ? '' : `
    <div style="display:flex;align-items:center;gap:10px;margin-top:10px;padding:8px 14px;font-size:12px;color:var(--text-2);flex-wrap:wrap">
      <span style="text-transform:uppercase;font-family:var(--head);font-size:10px;font-weight:800;letter-spacing:.08em;color:var(--muted)">Also</span>
      ${rest.map(s => `<span onclick="${s.action}" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;padding:3px 0;border-bottom:1px dashed transparent;transition:all .12s;color:var(--text-2)" onmouseover="this.style.color='${s.accent}';this.style.borderBottomColor='${s.accent}'" onmouseout="this.style.color='var(--text-2)';this.style.borderBottomColor='transparent'"><span style="font-size:13px">${s.icon}</span><span style="font-weight:600">${s.title}</span></span>`).join('<span style="color:var(--muted);font-size:11px">·</span>')}
    </div>`;

  return `
    <div>
      <div class="section-label">Needs your attention</div>
      ${heroHTML}
      ${footnoteHTML}
    </div>`;
}

function renderStudentTestsScreen(){
  const root = document.getElementById('student-tests-root'); if (!root) return;
  const mySection = (user.sections && user.sections[0]) || 'Grade 5A';
  const live      = S.tests.filter(t => t.grade === mySection && t.stage === 'live');
  const scheduled = S.tests.filter(t => t.grade === mySection && (t.stage === 'scheduled' || t.stage === 'ready'));

  function card(t, isLive){
    return `
      <div class="card" style="display:flex;align-items:center;gap:14px">
        <div style="width:42px;height:42px;border-radius:var(--r-md);background:${isLive?'var(--green-l)':'var(--blue-l)'};display:flex;align-items:center;justify-content:center;font-size:20px">${isLive?'🟢':'📅'}</div>
        <div style="flex:1">
          <div style="font-family:var(--head);font-size:14px;font-weight:700">${t.name}</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">${t.qCount} questions · ${t.duration} min${t.scheduledAt?` · scheduled ${t.scheduledAt}`:''}${isLive&&t.timeLeft?` · ${t.timeLeft} left`:''}</div>
        </div>
        <span class="stage-badge ${t.stage}">${t.stage.toUpperCase()}</span>
        ${isLive
          ? `<button class="btn btn-coral btn-sm" onclick="launchTest('${t.id}')">Start →</button>`
          : `<button class="btn btn-ghost btn-sm" onclick="toast('Opens when the test window starts','info')">View</button>`}
      </div>`;
  }

  root.innerHTML = `
    ${live.length ? `
      <div class="section-label">Live now</div>
      ${live.map(t => card(t, true)).join('')}
    ` : ''}
    ${scheduled.length ? `
      <div class="section-label" style="margin-top:18px">Coming up</div>
      ${scheduled.map(t => card(t, false)).join('')}
    ` : ''}
    ${!live.length && !scheduled.length ? `<div class="callout info"><span>✨</span><span>No tests scheduled for ${mySection} right now.</span></div>` : ''}
  `;
}

