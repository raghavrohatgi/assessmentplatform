/* ══ INIT ══ */
renderSidebar();
updateNotifBadge();
if (typeof updateAnnBadge === 'function') updateAnnBadge();
if (typeof accApplyUserPrefs === 'function') accApplyUserPrefs();

const hash = window.location.hash.replace('#','');
const hashId = hash.split('?')[0];
const defaultScreen = getDefaultScreen();
const startScreen = (hashId && document.getElementById('screen-'+hashId)) ? hashId : defaultScreen;
navTo(startScreen);
