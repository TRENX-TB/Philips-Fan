'use strict';
/* Calendar helpers shared by Usage (energy.js) and History (climate.js): dates as YYYY-MM-DD, and the title and the
   neighbouring dates of a day, a week (Monday first), a month or a year. */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// midnight of YYYY-MM-DD, or of today when s is missing or not a date
function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// { title, prev, next } for the `view` (day | week | month | year) that contains the day d
function nav(view, d) {
  const y = d.getFullYear(), mo = d.getMonth(), da = d.getDate();
  if (view === 'day') return { title: +d === +parseDate() ? 'Today' : `${DOW[d.getDay()]} ${da} ${MON[mo]} ${y}`, prev: ymd(new Date(y, mo, da - 1)), next: ymd(new Date(y, mo, da + 1)) };
  if (view === 'week') {
    const off = (d.getDay() + 6) % 7, s = new Date(y, mo, da - off), e = new Date(y, mo, da - off + 6);
    return { title: `${s.getDate()} ${s.getMonth() !== e.getMonth() ? MON[s.getMonth()] + ' ' : ''}– ${e.getDate()} ${MON[e.getMonth()]} ${e.getFullYear()}`, prev: ymd(new Date(y, mo, da - 7)), next: ymd(new Date(y, mo, da + 7)) };
  }
  if (view === 'month') return { title: `${MONL[mo]} ${y}`, prev: ymd(new Date(y, mo - 1, 1)), next: ymd(new Date(y, mo + 1, 1)) };
  return { title: String(y), prev: ymd(new Date(y - 1, 0, 1)), next: ymd(new Date(y + 1, 0, 1)) };
}

/* a name in a spreadsheet file: quoted, and never read as a formula */
const csvText = (s) => `"${String(s).replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;

module.exports = { csvText, MON, DOW, pad, ymd, parseDate, nav };
