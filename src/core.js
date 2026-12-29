// Dates, schedules, one-line entry, review intervals and zip files. No page or storage code here.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LONG = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Dates are always local and written YYYY-MM-DD.
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
const gap = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const monday = s => add(s, -((D(s).getDay() + 6) % 7));
const monthEnd = s => { const d = D(s); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const monthStart = (s, n = 0) => { const d = D(s); return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
const compact = s => s.replaceAll('-', '');
const expand = s => s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8);

/* A task's timing is one of:
   none | date {date} | range {start,end} | days {days,every} | month {day: 1-31 or 'lastsun'} | times {n} (per week) */
const isOnce = t => ['none', 'date', 'range'].includes(t.timing.type);

// Does the regular schedule land on this day, before any single day is moved?
function lands(t, d) {
  const w = t.timing;
  if (d < t.from || (t.until && d > t.until)) return false;
  if (t.paused && d >= (t.pausedAt || t.from) && d < t.paused) return false;
  if (w.type === 'days') return w.days.includes(D(d).getDay()) && Math.round(gap(monday(t.from), monday(d)) / 7) % (w.every || 1) === 0;
  if (w.type === 'month') {
    if (w.day === 'lastsun') return D(d).getDay() === 0 && add(d, 7).slice(0, 7) !== d.slice(0, 7);
    return D(d).getDate() === Math.min(w.day, D(monthEnd(d)).getDate());
  }
  return false;
}

// Original dates of a repeating task that fall on day d once single-day moves are applied.
function originals(t, d) {
  const mv = t.moves || {}, out = [];
  if (lands(t, d) && !mv[d]) out.push(d);
  for (const [o, to] of Object.entries(mv)) if (to === d && lands(t, o)) out.push(o);
  return out;
}

// Instructions rotate: each time the task comes round it uses the next line.
function instruction(t, d) {
  const p = t.steps || [];
  if (!p.length) return '';
  if (isOnce(t)) return p.join('\n');
  let n = 0;
  if (t.timing.type === 'times') n = Math.max(0, Math.floor(gap(monday(t.from), monday(d)) / 7));
  else for (let x = t.from; x < d; x = add(x, 1)) if (lands({ ...t, paused: null }, x)) n++;
  return p[n % p.length];
}

function timingText(t, fmt) {
  const w = t.timing, at = t.time ? ' at ' + clockText(t.time) : '';
  if (w.type === 'none') return 'Someday';
  if (w.type === 'date') return fmt(w.date) + at;
  if (w.type === 'range') return fmt(w.start) + ' to ' + fmt(w.end);
  if (w.type === 'times') return w.n + (w.n === 1 ? ' time' : ' times') + ' a week';
  if (w.type === 'month') return (w.day === 'lastsun' ? 'Last Sunday of the month' : 'Monthly on day ' + w.day) + at;
  const s = [...w.days].sort((a, b) => (a || 7) - (b || 7)), k = s.join();
  const names = s.length === 7 ? 'Every day' : k === '1,2,3,4,5' ? 'Weekdays' : s.map(d => DAYS[d]).join(', ');
  return names + ((w.every || 1) > 1 ? ', every ' + w.every + ' weeks' : '') + at;
}
const clockText = s => { const [h, m] = s.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm'); };

/* One typed line, such as "swim every Saturday 9am, gym" */
function parseLine(line, spaces, today) {
  let s = ' ' + line.trim() + ' ';
  const out = { timing: { type: 'none' }, mins: null, time: '', space: '' };
  const take = (re, fn) => { const m = s.match(re); if (m && fn(m) !== false) { s = s.replace(m[0], ' '); return true; } return false; };
  const dayRe = '(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*', dayNo = x => DAYS.findIndex(d => x.toLowerCase().startsWith(d.toLowerCase()));
  const find = x => { x = x.trim().toLowerCase(); return x.length > 1 && spaces.find(p => p.name.toLowerCase() === x || p.name.toLowerCase().split(/\s+/).some(w => w === x) || p.name.toLowerCase().startsWith(x)); };
  take(/#([\w-]+)\s/, m => { const p = find(m[1].replace(/-/g, ' ')); if (!p) return false; out.space = p.id; });
  if (!out.space) take(/,\s*([^,]+?)\s*$/, m => { const p = find(m[1]); if (!p) return false; out.space = p.id; });
  take(/\s(?:for\s+)?(\d+(?:\.\d+)?)\s*(minutes?|mins?|hours?|hrs?|h)\b/i, m => { out.mins = Math.round(m[1] * (/^h/i.test(m[2]) ? 60 : 1)); });
  take(/\s(?:at\s+)?(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/i, m => { const h = +m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0); out.time = String(h).padStart(2, '0') + ':' + (m[2] || '00'); })
    || take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/, m => { out.time = m[1].padStart(2, '0') + ':' + m[2]; });
  const num = { other: 2, two: 2, three: 3, four: 4 };
  const rep =
    take(new RegExp('\\severy\\s+(\\d+|other|two|three|four)\\s+weeks?(?:\\s+on)?(?:\\s+(' + dayRe + '))?\\b', 'i'), m => { out.timing = { type: 'days', days: [m[2] ? dayNo(m[2]) : D(today).getDay()], every: num[m[1].toLowerCase()] || +m[1] }; }) ||
    take(/\s(\d+|once|twice)\s*(?:x|times)?\s*(?:a|per)\s*week\b/i, m => { out.timing = { type: 'times', n: m[1] === 'once' ? 1 : m[1] === 'twice' ? 2 : Math.min(7, Math.max(1, +m[1])) }; }) ||
    take(/\s(every\s*day|daily)\b/i, () => { out.timing = { type: 'days', days: [0, 1, 2, 3, 4, 5, 6], every: 1 }; }) ||
    take(/\s(?:every\s+|on\s+)?weekdays?\b/i, () => { out.timing = { type: 'days', days: [1, 2, 3, 4, 5], every: 1 }; }) ||
    take(/\s(monthly|every\s+month)\b/i, () => { out.timing = { type: 'month', day: D(today).getDate() }; }) ||
    take(new RegExp('\\severy\\s+(' + dayRe + '(?:\\s*(?:,|and|&|\\s)\\s*' + dayRe + ')*)\\b', 'i'), m => { out.timing = { type: 'days', days: [...new Set(m[1].match(new RegExp(dayRe, 'gi')).map(dayNo))].sort(), every: 1 }; });
  if (!rep) {
    let by = false, date = '';
    const next = n => { let d = add(today, 1); while (D(d).getDay() !== n) d = add(d, 1); return d; };
    const md = (mon, day) => { const m = MON.indexOf(mon.slice(0, 3).toLowerCase()), y = D(today).getFullYear(); let d = ymd(new Date(y, m, +day)); if (d < today) d = ymd(new Date(y + 1, m, +day)); return d; };
    const pre = '\\s(by\\s+|on\\s+|due\\s+|next\\s+|this\\s+)?', set = (m, d) => { by = /^by/i.test(m[1] || ''); date = d; };
    const mons = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
    take(new RegExp(pre + '(\\d{4}-\\d\\d-\\d\\d)\\b', 'i'), m => set(m, m[2])) ||
    take(new RegExp(pre + mons + '\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b', 'i'), m => set(m, md(m[2], m[3]))) ||
    take(new RegExp(pre + '(\\d{1,2})(?:st|nd|rd|th)?\\s+' + mons + '\\b', 'i'), m => set(m, md(m[3], m[2]))) ||
    take(new RegExp(pre + 'today\\b', 'i'), m => set(m, today)) ||
    take(new RegExp(pre + 'tomorrow\\b', 'i'), m => set(m, add(today, 1))) ||
    take(new RegExp(pre + '(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tue|tues|wed|thu|thurs|fri|sat)\\b', 'i'), m => set(m, next(dayNo(m[2]))));
    if (date) out.timing = by ? { type: 'range', start: today, end: date } : { type: 'date', date };
  }
  const t = s.replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/^[\s,]+|[\s,]+$/g, '');
  out.title = t.charAt(0).toUpperCase() + t.slice(1);
  return out;
}

/* Concepts come back after 1, 7 and 30 days. Passing again after the 30-day wait means mastered. */
const WAIT = [1, 7, 30];
function nextStage(stage, passed) {
  if (passed) return stage >= 3 ? { stage: 4, wait: null } : { stage: stage + 1, wait: WAIT[stage] };
  return { stage: Math.max(0, Math.min(stage, 3) - 1), wait: 1 };
}

/* A small zip writer (no compression) so notes download as separate Markdown files */
function zip(files) {
  const enc = new TextEncoder(), tbl = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tbl[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const x of b) c = tbl[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const parts = [], dir = []; let at = 0;
  const rec = (len, fill) => { const b = new Uint8Array(len); fill(new DataView(b.buffer)); return b; };
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.text), c = crc(data), here = at;
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 33, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, name.length, true); };
    parts.push(rec(30, v => { v.setUint32(0, 0x04034b50, true); common(v, 4); }), name, data);
    dir.push(rec(46, v => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, here, true); }), name);
    at += 30 + name.length + data.length;
  }
  const size = dir.reduce((n, b) => n + b.length, 0);
  const end = rec(22, v => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); });
  const out = new Uint8Array(at + size + 22); let p = 0;
  for (const b of [...parts, ...dir, end]) { out.set(b, p); p += b.length; }
  return out;
}
