{
const $ = id => document.getElementById(id), KEY = 'feynman-lesson', PAST = 'feynman-past', UI = 'feynman-ui';
const PENS = [['white', '#ffffff'], ['yellow', '#ffd84d'], ['pink', '#ff9d9d'], ['blue', '#8fd0ff']];
// A narrow screen gets a tall board, so chalk text stays readable. A lesson keeps the board it was drawn on.
const newBoard = () => innerWidth < 560 ? { w: 750, h: 900 } : { w: 1200, h: 750 };
const blank = () => ({ ...newBoard(), id: Date.now(), topic: '', level: 'student', src: '', focus: '', t0: Date.now(), last: 0, page: 0, strokes: [], ops: [], log: [], asked: -1, report: null });
let S = blank();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.strokes) { S = { ...blank(), w: 1200, h: 750, ...o, t0: Date.now() - o.last }; if (!S.report?.j?.verdict) S.report = null; } } catch {}
const stored = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let ui = stored(UI, navigator.language?.startsWith('vi') ? 'vi' : 'en'), T = STRINGS[ui] || STRINGS.en;
let saveT, W = S.w, H = S.h;
const now = () => S.last = Date.now() - S.t0;
const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 500); };
const flush = () => { if (!S.demo) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { note(T.noSave); } };
addEventListener('pagehide', flush);
const note = t => $('note').textContent = t;

// ---- Board ----
const cv = $('cv'), top = $('top'), g = cv.getContext('2d'), tg = top.getContext('2d');
let tool = 'pen', color = 0, cur = null, trail = [], hit = null, sawPen = false;
const live = () => S.strokes.filter(s => s.page === S.page && !s.gone);
const FONT = '600 32px Mali, cursive';
const seg = (c, s, i) => {
  const p = s.p, a = p[i - 2] || p[i - 1], b = p[i - 1], d = p[i];
  c.strokeStyle = c.fillStyle = PENS[s.c][1]; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (!b) { c.arc(d[0], d[1], 2.5, 0, 7); c.fill(); return; }
  c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.quadraticCurveTo(b[0], b[1], (b[0] + d[0]) / 2, (b[1] + d[1]) / 2); c.stroke();
};
const stroke = (c, s) => {
  c.strokeStyle = c.fillStyle = PENS[s.c][1]; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round';
  if (s.tx) { c.font = FONT; c.textAlign = 'left'; c.textBaseline = 'top'; return c.fillText(s.tx, s.p[0][0], s.p[0][1] + 8); }
  if (s.sh) { c.beginPath(); s.p.forEach(p => c.lineTo(p[0], p[1])); return c.stroke(); }
  s.p.forEach((_, i) => seg(c, s, i));
  const n = s.p.length; if (n > 1) { const a = s.p[n - 2], b = s.p[n - 1]; c.beginPath(); c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.lineTo(b[0], b[1]); c.stroke(); }
};
// The student points back: a dashed ring around the group its question is about.
let ringG = null;
const ring = () => {
  const ss = live().filter(s => s.g === ringG), r = $('ring'); r.hidden = !ss.length; if (!ss.length) return;
  const b = groupBox(ss), x = Math.max(0, b[0] - 18), y = Math.max(0, b[1] - 18), pc = (v, m) => v / m * 100 + '%';
  Object.assign(r.style, { left: pc(x, W), top: pc(y, H), width: pc(Math.min(W, b[2] + 18) - x, W), height: pc(Math.min(H, b[3] + 18) - y, H) });
};
const redraw = () => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); live().forEach(s => stroke(g, s));
  ring(); $('hint').hidden = S.strokes.length > 0; $('demo').hidden = S.strokes.length + S.log.length > 0; $('undo').disabled = !S.ops.length;
};
const FLAT = matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:560px)'); // a phone on its side: the tray stands beside the board
const size = () => {
  if (!S.strokes.length) Object.assign(S, newBoard()); W = S.w; H = S.h;
  const f = $('left'), flat = FLAT.matches, rest = $('tools').offsetHeight + $('live').offsetHeight + 60;
  const room = flat ? document.documentElement.clientHeight - 28 : innerWidth <= 900 ? 1e4 : f.clientHeight - rest;
  const w = Math.max(200, Math.min(f.clientWidth - 20 - (flat ? $('tools').offsetWidth : 0), room * W / H));
  $('wrap').style.width = w + 'px'; $('wrap').style.height = w * H / W + 'px'; $('tools').style.width = flat ? '' : w + 20 + 'px';
  for (const c of [cv, top]) { c.width = Math.round(w * devicePixelRatio); c.height = Math.round(w * H / W * devicePixelRatio); }
  redraw();
};
// Chalk grain: a noise mask over the canvases, so live strokes have it too and the picture Claude gets stays clean.
{
  const n = document.createElement('canvas'), x = n.getContext('2d'); n.width = n.height = 256; const d = x.createImageData(256, 256);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.random() < .2 ? 70 : 215 + Math.random() * 40;
  x.putImageData(d, 0, 0); document.documentElement.style.setProperty('--grain', `url(${n.toDataURL()})`);
}
const sizer = new ResizeObserver(size); sizer.observe($('left')); sizer.observe($('tools'));
// The student's eyes follow your hand.
addEventListener('pointermove', e => {
  const b = $('stu').lastElementChild.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, l = Math.hypot(x, y) || 1;
  $('stu').style.setProperty('--ex', (x / l * 5).toFixed(1) + 'px'); $('stu').style.setProperty('--ey', (y / l * 5).toFixed(1) + 'px');
});
const box = ps => { const x = ps.map(p => p[0]), y = ps.map(p => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map(Math.round); };
const groupBox = ss => { const b = ss.map(s => s.b); return [Math.min(...b.map(k => k[0])), Math.min(...b.map(k => k[1])), Math.max(...b.map(k => k[2])), Math.max(...b.map(k => k[3]))]; };
const inside = (p, b, pad) => p[0] > b[0] - pad && p[1] > b[1] - pad && p[0] < b[2] + pad && p[1] < b[3] + pad;
const near = (p, s) => s.tx ? inside(p, s.b, 4) : s.p.some((b, i) => {
  const a = s.p[i - 1] || b, dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy) < 16;
});
const pos = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)]; };
// Strokes close in time and place form one numbered "group", so Claude can refer to them.
const groupFor = (p, t) => {
  const l = S.strokes.at(-1);
  if (l && l.page === S.page && !l.gone && t - l.t1 < 1500 && inside(p, groupBox(S.strokes.filter(s => s.g === l.g)), 200)) return l.g;
  const n = (l?.g || 0) + 1; S.log.push({ t, k: 'draw', g: n }); return n;
};
const shape = (k, a, b) => {
  if (k === 'box') return [a, [b[0], a[1]], b, [a[0], b[1]], a];
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), h = d => [Math.round(b[0] - 24 * Math.cos(t + d)), Math.round(b[1] - 24 * Math.sin(t + d))];
  return [a, b, h(.5), b, h(-.5)];
};
const add = s => { s.t1 = now(); s.id = S.strokes.length; S.strokes.push(s); S.ops.push({ k: 'pen', ids: [s.id] }); };
const label = p => {
  const i = document.createElement('input'); i.id = 'lab'; i.maxLength = 80; i.setAttribute('aria-label', T.text);
  const room = $('wrap').clientWidth; i.style.left = Math.max(0, Math.min(p[0] / W * room, room - 240)) + 'px'; i.style.top = p[1] / H * 100 + '%'; $('wrap').append(i); i.focus();
  let over = false;
  const end = keep => {
    if (over) return; over = true; const tx = i.value.trim(); i.remove(); if (!keep || !tx) return;
    const t = now(); g.font = FONT; const w = Math.ceil(g.measureText(tx).width), q = [Math.max(0, Math.min(p[0], W - w)), Math.min(p[1], H - 56)];
    const s = { t, page: S.page, c: color, p: [q], tx, b: [q[0], q[1], q[0] + w, q[1] + 50] }; s.g = groupFor(q, t); add(s); redraw(); save(); poke();
  };
  i.oninput = poke; i.onblur = () => end(true); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); };
};
const eraseAt = p => { for (const s of live()) if (near(p, s)) { s.gone = true; s.x = now(); hit.push(s.id); redraw(); } };
const laser = () => {
  const t = performance.now(); trail = trail.filter(p => t - p[2] < 600);
  tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, top.width, top.height); tg.setTransform(top.width / W, 0, 0, top.height / H, 0, 0);
  for (const p of trail) { tg.globalAlpha = 1 - (t - p[2]) / 600; tg.fillStyle = '#ff4d3d'; tg.beginPath(); tg.arc(p[0], p[1], 9, 0, 7); tg.fill(); }
  if (trail.length) requestAnimationFrame(laser);
};
const shine = p => { trail.push([...p, performance.now()]); if (trail.length === 1) requestAnimationFrame(laser); };
cv.onpointerdown = e => {
  if (e.pointerType === 'pen') sawPen = true;
  if (cur || e.button || !e.isPrimary || (sawPen && e.pointerType === 'touch')) return;
  const p = pos(e), t = now(); poke();
  if (tool === 'text') { e.preventDefault(); $('lab') ? $('lab').blur() : label(p); return; }
  cv.setPointerCapture(e.pointerId);
  cur = { t, page: S.page, c: color, p: [p], tool };
  if (tool === 'erase') { hit = []; eraseAt(p); } else if (tool === 'point') shine(p);
  else if (tool === 'arrow' || tool === 'box') return;
  else { cur.g = groupFor(p, t); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); seg(g, cur, 0); $('hint').hidden = $('demo').hidden = true; }
};
cv.onpointermove = e => {
  if (!cur) return; poke();
  for (const v of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
    const p = pos(v), l = cur.p.at(-1);
    if (cur.tool === 'arrow' || cur.tool === 'box') { cur.p[1] = p; tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, top.width, top.height); tg.setTransform(top.width / W, 0, 0, top.height / H, 0, 0); tg.globalAlpha = 1; stroke(tg, { sh: 1, c: cur.c, p: shape(cur.tool, cur.p[0], p) }); continue; } if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) continue;
    cur.p.push(p);
    if (cur.tool === 'erase') eraseAt(p); else if (cur.tool === 'point') shine(p); else seg(g, cur, cur.p.length - 1);
  }
};
cv.onpointerup = cv.onpointercancel = () => {
  if (!cur) return; const { tool: k, ...s } = cur, t = now(); cur = null; s.b = box(s.p);
  if (k === 'erase') { if (hit.length) { S.ops.push({ k, ids: hit }); wiped(hit); } }
  else if (k === 'point') {
    const gs = [...new Set(live().map(x => x.g))].filter(n => { const b = groupBox(live().filter(x => x.g === n)); return s.p.some(p => inside(p, b, 25)); });
    S.log.push({ t: s.t, k, gs, b: s.b, p: s.p, d: t - s.t });
  } else if (k === 'arrow' || k === 'box') {
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, top.width, top.height); const [a, b] = s.p;
    if (b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 12) { s.g = groupFor(a, s.t); s.p = shape(k, a, b); s.b = box(s.p); s.sh = k; add(s); }
  } else add(s);
  redraw(); save(); poke();
};
const wiped = ids => S.log.push({ t: now(), k: 'erase', gs: [...new Set(ids.map(i => S.strokes[i].g))] });
const undo = () => {
  const o = S.ops.pop(); if (!o || cur) return;
  if (o.k === 'clear') { S.page--; S.log.push({ t: now(), k: 'unclear' }); }
  else { for (const i of o.ids) { const s = S.strokes[i]; s.gone = o.k === 'pen'; s.x = s.gone ? now() : undefined; } if (o.k === 'pen') wiped(o.ids); else S.log.push({ t: now(), k: 'restore', gs: [...new Set(o.ids.map(i => S.strokes[i].g))] }); }
  redraw(); save();
};
$('undo').onclick = undo;
$('clear').onclick = () => { if (!live().length) return; S.page++; S.ops.push({ k: 'clear' }); S.log.push({ t: now(), k: 'clear' }); redraw(); save(); };
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA/.test(e.target.tagName) && !e.target.isContentEditable && $('rep').hidden && $('past').hidden) { e.preventDefault(); undo(); } });
$('pens').innerHTML = PENS.map(([, c], i) => `<button class="dot" data-c="${i}"><i style="--c:${c}"></i></button>`).join('');
const pick = (t, c = color) => {
  tool = t; color = c;
  for (const b of document.querySelectorAll('[data-c]')) b.setAttribute('aria-pressed', +b.dataset.c === c);
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === t);
  cv.style.cursor = t === 'text' ? 'text' : 'crosshair';
};
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-c],[data-tool]'); if (b) b.dataset.tool ? pick(b.dataset.tool === tool ? 'pen' : b.dataset.tool) : pick(/text|arrow|box/.test(tool) ? tool : 'pen', +b.dataset.c); });
pick('pen');

// ---- The transcript Claude reads ----
const mmss = t => new Date(t).toISOString().slice(t >= 36e5 ? 11 : 14, 19);
const names = gs => gs.length ? 'group ' + gs.join(', ') : 'an empty area';
const line = e => {
  if (e.k === 'say') return `TEACHER says: "${e.text}"`;
  if (e.k === 'stu') return `STUDENT (${e.m})${e.g ? ` pointing at group ${e.g}` : ''}: "${e.text}"`;
  if (e.k === 'point') return `points at ${names(e.gs)} (x ${e.b[0]}-${e.b[2]}, y ${e.b[1]}-${e.b[3]})`;
  if (e.k === 'erase') return `erases strokes of ${names(e.gs)}`;
  if (e.k === 'restore') return `restores strokes of ${names(e.gs)}`;
  if (e.k === 'clear') return 'turns to a new, empty board';
  if (e.k === 'unclear') return 'returns to the previous board';
  const ss = S.strokes.filter(s => s.g === e.g); if (!ss.length) return '';
  const b = groupBox(ss), parts = ss.slice(0, 8).map(s => s.tx ? `text "${s.tx}"` : s.sh === 'box' ? 'box' : s.sh ? `arrow (${s.p[0]})→(${s.p[1]})` : `stroke (${s.p[0]})→(${s.p.at(-1)})`).join(', ');
  return `draws group ${e.g} on board ${ss[0].page + 1} in ${PENS[ss[0].c][0]}, x ${b[0]}-${b[2]}, y ${b[1]}-${b[3]}, in this order: ${parts}${ss.length > 8 ? `, and ${ss.length - 8} more strokes` : ''}`;
};
const script = (from = -1) => {
  let cut = false;
  return [...S.log].sort((a, b) => a.t - b.t).map(e => {
    const l = line(e); if (!l) return ''; const mark = from >= 0 && !cut && e.t > from; if (mark) cut = true;
    return (mark ? '--- NEW PART ---\n' : '') + mmss(e.t) + ' ' + l + '\n';
  }).join('');
};
const pages = () => [...new Set(S.strokes.filter(s => !s.gone).map(s => s.page))];
// Several boards go into one picture, laid out close to a square because AI apps shrink long pictures.
const picture = (...ps) => new Promise(ok => {
  const c = document.createElement('canvas'), x = c.getContext('2d'), n = Math.max(1, Math.round(Math.sqrt(ps.length * H / W))), many = ps.length > 1;
  c.width = Math.min(n, ps.length) * (W + 20) - 20; c.height = Math.ceil(ps.length / n) * (H + 20) - 20;
  ps.forEach((page, i) => {
    const ss = S.strokes.filter(s => s.page === page && !s.gone); x.setTransform(1, 0, 0, 1, i % n * (W + 20), Math.floor(i / n) * (H + 20));
    x.fillStyle = '#204b3f'; x.fillRect(0, 0, W, H); ss.forEach(s => stroke(x, s));
    x.font = '600 18px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; if (many) x.fillText(`board ${page + 1}`, W - 50, H - 20);
    for (const n of new Set(ss.map(s => s.g))) {
      const b = groupBox(ss.filter(s => s.g === n)), px = Math.max(14, b[0] - 14), py = Math.max(14, b[1] - 14);
      x.fillStyle = '#d92c20'; x.beginPath(); x.arc(px, py, 13, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillText(n, px, py + 1);
    }
  });
  c.toBlob(ok, 'image/png');
});
const about = () => `The board is ${W}x${H} with the origin at the top left. The numbers in red circles on the image are group numbers in drawing order; the teacher did not draw those circles. Speech was transcribed by a machine, so it can contain misheard words and mangled technical terms: read them by context and never treat a transcription slip as the teacher's mistake.`;
const lesson = from => `Topic: ${S.topic || '(not given)'}\n${about()}\n\n<transcript>\n${script(from)}</transcript>`;
const LEVEL = { kid: 'a curious 12-year-old', student: 'a bright first-year university student', peer: 'a smart professional from an unrelated field' };
const STUDENT = () => `You play ${LEVEL[S.level] || LEVEL.student} who knows NOTHING about this topic and is listening to a lesson. You know only everyday life and exactly what the transcript and the board image contain.
- Never use expert knowledge you happen to have. If the teacher says something you suspect is wrong by the textbook, do not correct it and do not hint at it: understand it exactly as it was taught.
- Notice: words nobody explained, skipped steps, an "it" or "this" with no clear referent, speech that contradicts the drawing or something taught earlier, a drawing order that is hard to follow.
- Do not ask again about something already answered. Speak the teacher's language, casually, as a classmate (in Vietnamese: "mình" and "bạn"). No polite praise.`;

// ---- Student ----
const cap = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
let sample = null, canSee = 0, busy = null, idle, lastAsk = 0;
const DEAD = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
const why = e => {
  if (DEAD.includes(e?.code)) { sample = null; ready(); return T.err.dead; }
  return (T.err[e?.code] || T.err.other) + (e?.detail ? ` (${e.detail})` : '');
};
let settled = false;
const ready = () => { $('ask').disabled = $('retry').disabled = !sample; $('done').disabled = !settled; };
const mood = (m, t) => { $('stu').dataset.m = m; $('mood').textContent = t; };
const addLine = e => {
  if (e.k !== 'say' && e.k !== 'stu') return; const p = document.createElement('p'), b = document.createElement('time'), s = document.createElement('span'), n = document.createElement('i');
  p.className = e.k === 'stu' ? 's' : ''; n.className = 'sr'; n.textContent = e.k === 'stu' ? T.pupil : T.you; b.textContent = mmss(e.t); b.append(n); s.textContent = e.text; p.append(b, s); $('log').append(p); $('log').scrollTop = 1e9;
  if (e.k !== 'say') return;
  s.contentEditable = 'true'; s.title = T.fix; s.setAttribute('role', 'textbox'); s.setAttribute('aria-label', T.fix); s.oninput = poke;
  s.onkeydown = v => { if (v.key === 'Enter') { v.preventDefault(); s.blur(); } };
  s.onblur = () => { const t = s.textContent.trim(); if (t) e.text = t; else { S.log = S.log.filter(x => x !== e); p.remove(); } s.textContent = t; save(); };
};
const speak = (text, t = now()) => { text = text.trim(); if (!text) return; const e = { t, k: 'say', text }; S.log.push(e); addLine(e); save(); poke(); };
const fresh = () => S.log.reduce((n, e) => n + (e.k === 'say' && e.t > S.asked ? e.text.length : 0), 0);
// Unprompted reactions: only after a pause, only with new speech, at most one per GAP ms.
let GAP = 15000;
const poke = () => {
  clearTimeout(idle);
  idle = setTimeout(() => { if ($('auto').checked && sample && !busy && !cur && $('rep').hidden && $('past').hidden && fresh() >= 40) ask(); }, Math.max(2500, lastAsk + GAP - Date.now()));
};
const ask = async () => {
  if (!sample || busy) return; if (!S.log.length) return note(T.teachFirst);
  const ctl = busy = new AbortController(), from = S.asked, until = now(), lesson0 = S; $('ask').disabled = true; note(''); ringG = null; ring(); mood('think', T.thinking);
  try {
    const images = canSee ? [await picture(S.page)] : undefined;
    const r = await sample.json(`${STUDENT()}\n\n${lesson(from)}\n\nReact to the NEW PART the way you would in class. Reply with only this JSON:\n{"mood":"ok"|"hmm"|"ask","text":"one short sentence, at most 25 words","group":number or null}\n"ok": you follow; say briefly what you just understood, in your own words. "hmm": something feels off; say exactly what. "ask": you cannot follow further without an answer; ask exactly one question.\n"group": the group number on the board your sentence is about, or null.`, { images, signal: ctl.signal, cache: false, effort: 'low' });
    if (S !== lesson0) return;
    const m = ['ok', 'hmm', 'ask'].includes(r?.mood) ? r.mood : 'hmm', text = String(r?.text || '').trim(); if (!text) throw {};
    const e = { t: now(), k: 'stu', m, text }; if (S.strokes.some(s => s.g === r.group)) e.g = r.group;
    S.asked = until; S.log.push(e); addLine(e); mood(m, text); ringG = m === 'ok' ? null : e.g; ring(); save(); if (m !== 'ok') aloud(text);
  } catch (e) {
    if (S === lesson0) mood('idle', T.listening);
    if (e?.code !== 'cancelled') { note(why(e)); if (e?.code === 'rate_limited') $('auto').checked = false; }
  } finally { busy = null; lastAsk = Date.now(); ready(); poke(); }
};
$('ask').onclick = ask;
$('say').onsubmit = e => { e.preventDefault(); speak($('txt').value); $('txt').value = ''; };
$('txt').oninput = poke;
for (const k of ['topic', 'level', 'src']) $(k).oninput = () => { S[k] = $(k).value; if (k === 'topic') S.focus = ''; $('stu').dataset.l = S.level; save(); };
const fields = () => { for (const k of ['topic', 'level', 'src']) $(k).value = S[k]; $('stu').dataset.l = S.level; };

// ---- The student's voice ----
const tts = window.speechSynthesis, norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
let heard = { t: 0, w: [] };
const voice = () => tts?.getVoices().find(v => v.lang.toLowerCase().startsWith($('lang').value));
const voices = () => { $('aloudL').hidden = !voice(); };
const aloud = text => {
  const v = voice(); if (!v || !$('aloud').checked) return;
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; heard = { t: Infinity, w: norm(text).split(' ') };
  u.onend = u.onerror = () => { heard.t = Date.now() + 3000; }; tts.cancel(); tts.speak(u);
};
// The mic also hears the student. Drop a phrase only when nearly all of it is what the student just said.
const echo = text => { const w = norm(text).split(' '); return Date.now() < heard.t && w.length > 2 && w.filter(x => heard.w.includes(x)).length / w.length > .8; };
$('aloud').checked = stored('feynman-aloud', false);
$('aloud').onchange = () => { try { localStorage.setItem('feynman-aloud', $('aloud').checked); } catch {} if (!$('aloud').checked) tts.cancel(); };
$('lang').onchange = voices; tts?.addEventListener?.('voiceschanged', voices);

// ---- Mic ----
let mic = null, micState = 'idle', phraseAt = null;
$('mic').onclick = () => {
  if (micState !== 'idle') return mic.stop().catch(() => {});
  note(''); mic.start({ language: $('lang').value }).catch(e => note(T.micErr[e?.code] || ''));
};
const noMic = () => { if (mic === false) { $('live').textContent = window.SpeechRecognition || window.webkitSpeechRecognition ? T.noMic : T.noMicTry; $('live').removeAttribute('aria-hidden'); } };
if (innerWidth <= 900 || FLAT.matches) $('say').after($('langL')); // no room for it in a phone's tray
cap('dictation').then(d => {
  if (!(mic = d || false)) return noMic(); $('mic').hidden = $('langL').hidden = false;
  d.onPartial(({ text }) => { if (text && phraseAt === null) phraseAt = now(); $('live').textContent = text.slice(-160); if (text) poke(); });
  d.onFinal(({ text }) => { if (!echo(text)) speak(text, phraseAt ?? now()); phraseAt = null; $('live').textContent = ''; });
  d.onState(({ state, reason }) => {
    micState = state; $('mic').className = state === 'listening' ? 'on' : ''; $('lang').disabled = state !== 'idle';
    $('mic').textContent = T.mic[state];
    if (state === 'idle') { phraseAt = null; $('live').textContent = ''; if (T.micErr[reason]) note(T.micErr[reason]); }
  });
});
cap('sample').then(async s => {
  settled = true; if (!s) { ready(); $('react').hidden = true; if (!S.log.some(e => e.k === 'stu')) mood('idle', hello()); return; }
  canSee = (await s.limits().catch(() => null))?.images?.maxCount || 0; sample = s; GAP = s.gap || GAP; ready(); poke();
});
ready();

// ---- Examiner ----
const el = (tag, text, ...kids) => { const n = document.createElement(tag); if (text) n.textContent = text; n.append(...kids); return n; };
const arr = v => Array.isArray(v) ? v.filter(Boolean) : [];
const str = v => typeof v === 'string' ? v : '';
const block = (into, title, items, cls) => { if (!items.length) return; const d = el('div', '', el('h2', title), el('ul', '', ...items)); d.className = cls || ''; $(into).append(d); };
const item = (q, ...rest) => el('li', '', ...(str(q) ? [el('q', q)] : []), ...rest.filter(str).map(t => el('span', t)));
const act = (t, f) => { const n = el('button', t); n.onclick = () => f(n); return n; };
// Replay: the board, pointer and words as they happened, faster than life and without the silences.
const film = { t: 0, marks: [], last: 0, rec: null };
const lasts = e => e.text ? Math.max(1500, e.text.length * 70) : e.d || 600;
const filmEnd = () => Math.max(1, ...film.marks.map(m => m[1]));
const frame = () => {
  const c = $('film').getContext('2d'), t = film.t, log = S.log.filter(e => e.t <= t).sort((a, b) => a.t - b.t);
  const page = log.reduce((n, e) => n + (e.k === 'clear') - (e.k === 'unclear'), 0);
  c.fillStyle = '#204b3f'; c.fillRect(0, 0, W, H);
  for (const s of S.strokes) {
    if (s.page !== page || s.t > t || (s.gone && !(s.x > t))) continue;
    if (s.tx || s.sh) { if (s.t1 <= t) stroke(c, s); } else stroke(c, { ...s, p: s.p.slice(0, Math.max(1, Math.ceil(s.p.length * (t - s.t) / (s.t1 - s.t || 1)))) });
  }
  const p = log.findLast(e => e.k === 'point' && e.p && t < e.t + e.d + 500);
  if (p) { const q = p.p[Math.min(p.p.length - 1, Math.floor(p.p.length * (t - p.t) / (p.d || 1)))]; c.fillStyle = '#ff4d3d'; c.beginPath(); c.arc(q[0], q[1], 12, 0, 7); c.fill(); }
  const w = log.findLast(e => e.k === 'say' || e.k === 'stu');
  $('cap').textContent = w ? `${w.k === 'stu' ? T.pupil : T.you}: ${w.text}` : ''; $('seek').value = t; $('clock').textContent = mmss(Math.max(0, t)); $('seek').setAttribute('aria-valuetext', $('clock').textContent);
  if (film.rec) { shoot(w); reel(); }
};
const halt = () => { cancelAnimationFrame(film.on); film.on = 0; $('play').textContent = T.play; if (film.rec) { film.rec.done = film.t >= filmEnd() + HOLD; film.rec.stop(); film.rec = null; reel(); } };
const seek = t => { film.t = Math.max(0, t); $('shot').hidden = true; $('film').hidden = $('cap').hidden = false; frame(); };
const tick = n => {
  if ($('rep').hidden) return halt();
  const end = filmEnd() + (film.rec ? HOLD : 0);
  let t = film.t + Math.min(100, n - film.last) * (film.rec ? 1.2 : 2); film.last = n;
  if (t > 0 && !film.marks.some(m => m[0] <= t && t < m[1])) t = Math.max(t, Math.min(...film.marks.map(m => m[0]).filter(x => x > t), filmEnd()) - 300);
  film.t = Math.min(t, end); frame();
  if (film.t >= end) return halt(); film.on = requestAnimationFrame(tick);
};
const play = () => { halt(); if (film.t >= filmEnd()) film.t = 0; seek(film.t); film.last = performance.now(); film.on = requestAnimationFrame(tick); $('play').textContent = T.pause; };
$('play').onclick = () => film.on ? halt() : play();
$('seek').oninput = () => { halt(); seek(+$('seek').value); };
// The lesson as a silent video to post: topic, board, captions.
// shortcut: MediaRecorder films in real time, so 5 minutes of teaching take about 4; use WebCodecs if people find that long.
const HOLD = 1800, VIDEO = window.MediaRecorder && window.Intl?.Segmenter && HTMLCanvasElement.prototype.captureStream && ['video/mp4;codecs=avc1.42E028', 'video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
let saver = null, clip = null;
const fold = (x, text, max) => {
  const out = [''];
  for (const { segment: s } of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)) { if (/[\p{L}\p{N}]/u.test(s) && x.measureText(out.at(-1) + s).width > max) out.push(''); out[out.length - 1] += s; }
  return out.map(l => l.trim());
};
const big = () => W > 1000 ? 42 : 32; // caption size: readable when a feed shrinks the video to a phone's width
const shoot = e => {
  const x = film.x, u = big(), line = (t, y) => x.fillText(t, u, y), tone = (c, y, h) => { x.fillStyle = c; x.fillRect(0, y, W, h); };
  tone('#efb93f', 0, 2 * u); tone('#7a4a22', 2 * u, H + 16); x.drawImage($('film'), 0, 2 * u + 6); tone('#fff', H + 2 * u + 16, 4 * u + 16);
  x.textBaseline = 'middle'; x.font = `600 ${u}px Mali, cursive`; x.fillStyle = '#2a1b02'; const title = fold(x, S.topic || T.h1, W - 3 * u); line(title[0] + (title[1] ? '…' : ''), u + 2);
  if (!e) return; x.font = `500 ${u}px Mali, cursive`; x.fillStyle = e.k === 'stu' ? '#4327a0' : '#211c38';
  const l = fold(x, (e.k === 'stu' ? T.pupil + ': ' : '') + e.text, W - 2 * u), n = Math.ceil(l.length / 3), k = Math.min(n - 1, Math.floor((film.t - e.t) / lasts(e) * n)) * 3; // long speech turns the page
  l.slice(k, k + 3).forEach((t, i) => line(t, H + 3 * u + 14 + i * 1.25 * u));
};
const reel = () => {
  $('video').textContent = film.rec ? T.filming(Math.max(0, Math.min(99, Math.round(film.t / filmEnd() * 100)))) : clip ? T.saveVideo : T.video;
  $('video').classList.toggle('go', !!clip); $('play').disabled = $('seek').disabled = !!film.rec;
};
const record = () => {
  const c = document.createElement('canvas'), parts = []; c.width = W; c.height = H + 6 * big() + 32; film.x = c.getContext('2d');
  const r = new MediaRecorder(c.captureStream(30), { mimeType: VIDEO, videoBitsPerSecond: 2.5e6 });
  const away = () => document.hidden ? r.pause() : r.resume(); // a hidden tab draws nothing
  r.ondataavailable = e => parts.push(e.data);
  r.onstop = () => {
    document.removeEventListener('visibilitychange', away); const broke = film.rec === r; if (!broke && !r.done) return; // the teacher cancelled
    const b = new Blob(parts, { type: VIDEO.split(';')[0] }); if (b.size && !broke) clip = b; else sorry(); reel();
  };
  document.addEventListener('visibilitychange', away); r.start(); play(); film.rec = r; film.t = -HOLD; frame(); // the encoder drops frames while it warms up
};
const sorry = () => { halt(); $('cap').hidden = false; $('cap').textContent = T.noVideo; };
$('video').onclick = async () => {
  if (film.rec) return halt();
  try {
    if (!clip) return record();
    const name = S.topic.replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 80) || T.h1;
    await saver.save({ filename: `${name}.${clip.type.slice(6)}`, data: clip });
  } catch (e) { if (e?.name !== 'AbortError' && e?.code !== 'declined') sorry(); }
};
cap('downloads').then(d => { if (VIDEO && d) { saver = d; $('video').hidden = !film.marks.length; } });
const loadFilm = old => {
  halt(); film.t = 0; clip = null; $('film').width = W; $('film').height = H; $('film').hidden = $('cap').hidden = true; $('reel').hidden = old;
  film.marks = [...S.log.map(e => [e.t, e.t + lasts(e)]), ...S.strokes.map(s => [s.t, s.t1 + 1])];
  $('seek').max = Math.ceil(filmEnd() / 100) * 100; $('seek').value = 0; $('clock').textContent = mmss(filmEnd()); $('video').hidden = !saver || !film.marks.length; reel();
};
// The moment a quoted sentence was said.
const moment = q => { const n = norm(str(q)); return n.length > 3 && S.log.find(e => { const s = e.k === 'say' ? norm(e.text) : ''; return s.includes(n) || (s.length > 12 && n.includes(s)); }); };
const jump = q => { const e = moment(q); return e ? [act(T.seeAt + mmss(e.t), () => { film.t = Math.max(0, e.t - 1000); play(); $('film').scrollIntoView({ block: 'nearest' }); })] : []; };
const past = () => stored(PAST, []);
const keep = l => { try { localStorage.setItem(PAST, JSON.stringify(l.slice(0, 50))); } catch { note(T.noSave); } };
const show = async (rep = S.report, old = false) => {
  loadFilm(old); const at = old ? () => [] : jump;
  const { r, j } = rep || {}; $('recap').replaceChildren(); $('judge').replaceChildren(); $('shot').hidden = old;
  if (!old) { const was = $('shot').src, page = live().length || !S.page ? S.page : S.page - 1; $('shot').src = URL.createObjectURL(await picture(page)); if (was) URL.revokeObjectURL(was); }
  if (r) { block('recap', T.understood, arr(r.understood).map(t => el('li', str(t)))); block('recap', T.unclear, arr(r.unclear).map(t => el('li', str(t)))); }
  if (!j) return;
  $('verdict').textContent = str(j.verdict);
  block('judge', T.progress, arr(j.progress).map(t => el('li', str(t))));
  block('judge', T.wrong, arr(j.wrong).map(x => { const n = item(x.quote, x.why, x.correct && T.right + x.correct); n.append(...at(x.quote)); return n; }), 'bad');
  block('judge', T.missing, arr(j.missing).map(x => item('', x.point, x.why)));
  block('judge', T.confusing, arr(j.confusing).map(x => { const n = item(x.quote, x.why, x.try && T.tryIt + x.try); n.append(...at(x.quote)); return n; }));
  block('judge', T.delivery, arr(j.delivery).map(t => el('li', str(t))));
  block('judge', T.solid, arr(j.solid).map(t => el('li', str(t))));
  const from = old ? viewing : S;
  block('judge', T.reteach, arr(j.reteach).map(t => el('li', str(t), act(T.teachPart, n => start(n, T.teachPart, { ...from, focus: str(t) })))));
  $('judge').append(el('p', T.caveat));
};
let grading = null, viewing = null;
const buttons = on => { $('stop').hidden = !on; for (const b of ['retry', 'back', 'copy', 'fresh']) $(b).hidden = on || (b === 'retry' && (!!viewing || S.demo || !sample)); $('copy').hidden ||= !(viewing || S.report)?.j; $('demoNote').hidden = !S.demo || !!viewing; $('copy').disabled = !(viewing || S.report)?.j; ready();
  const out = !on && !viewing && !S.report?.j && spoken(); $('rep').classList.toggle('out', out); $('hand').hidden = !out; $('handPic').hidden = $('share').hidden = true; $('back').classList.toggle('go', !out); if (out) offer(); };
const spoken = () => S.log.some(e => e.k === 'say');
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const previous = () => S.topic.trim() && past().find(p => p.id !== S.id && !p.focus && same(p.topic, S.topic));
const examiner = (text, r, last) => `You are an examiner with deep expertise in the topic, helping someone who learns by the Feynman technique: they just taught what they know to a student who knew nothing. The original transcript is the main evidence. What the student understood is only a secondary clue, because a student can silently repair the teacher's mistakes.

${text}${r ? `

<student_understood>
${JSON.stringify(r)}
</student_understood>` : ''}${S.src.trim() ? `

<reference>
${S.src}
</reference>
The reference is the teacher's own source. Check the lesson against it first, and say so if the reference itself looks wrong.` : ''}${last ? `

<previous_attempt>
${JSON.stringify({ wrong: last.j.wrong, missing: last.j.missing, confusing: last.j.confusing })}
</previous_attempt>
This is a repeat of an earlier lesson. In "progress", say which of those problems are fixed and which remain.` : ''}${S.focus ? `

This short lesson re-teaches only one part: ${JSON.stringify(S.focus)}. Judge only that part. Anything outside it is not "missing", and in "progress" mention only problems that belong to it.` : ''}

Sort what you find:
- "wrong": the teacher said or drew something factually wrong. Quote it word for word (or name the group), explain, give the correct idea. Only when you are sure; if a transcription slip could explain it, leave it out.
- "missing": a core idea whose absence leaves the lesson unsupported. Nothing beyond the scope of the topic.
- "confusing": correct, but the student misunderstood it or had to ask. Offer a concrete wording or example.
- "delivery": drawing order, pointing, and whether speech matched the drawing, based on the timestamps.
- "solid": taught correctly and clearly. "reteach": 1 to 3 parts worth teaching again, each with a self-check question.
Use empty arrays when there is nothing worth saying; do not invent faults, no polite praise. Write in the teacher's language and address them directly (in Vietnamese: "bạn").`;
// Without Claude on the page, or when it fails, the lesson can still be graded in any AI chat: the words, plus a picture of the board.
const forChat = () => `${examiner(lesson() + (pages().length ? `\n\nThe attached image shows ${pages().length > 1 ? 'the numbered boards' : 'the board'} at the end of the lesson. Handwriting and freehand drawings can only be read there. If you see no image, do not grade yet and do not guess what was drawn: ask me to paste it.` : '\n\nThere is no image; rely on the stroke descriptions.'), null, previous())}

Answer in plain, readable text. Start with two or three sentences on what a complete beginner would have understood from this lesson and where they would be lost. Then give a short heading, in the teacher's language, for each kind of finding that is not empty. End by playing that beginner: ask me one question about the weakest part.`;
const handOver = async () => { S.report = null; save(); await show(); buttons(false); $('verdict').textContent = spoken() ? T.handOver : T.noWords; };
let pic = null, noShare = false;
const offer = async () => {
  const mine = S, n = pages(); pic = n.length ? new File([await picture(...n)], 'board.png', { type: 'image/png' }) : null;
  if (S !== mine || $('hand').hidden) return;
  const share = !!pic && !noShare && matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [pic] });
  $('handPic').hidden = !pic; $('share').hidden = !share; for (const b of ['hand', 'handPic']) $(b).classList.toggle('go', !share);
  $('judge').replaceChildren(...(sample ? [el('p', T.handElse)] : []), el('ol', '', ...(share ? T.stepsShare : pic ? T.stepsPic : T.steps).map(t => el('li', t))));
};
const blink = b => { b.textContent = T.copied; setTimeout(() => b.textContent = T[b.dataset.i], 1500); };
// The words are copied as well: some apps take only the picture from a share.
$('share').onclick = () => { const text = forChat(); navigator.clipboard?.writeText(text).catch(() => {}); navigator.share({ files: [pic], text }).catch(e => { if (e.name !== 'AbortError') { noShare = true; offer(); } }); };
$('handPic').onclick = async () => {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': pic })]); blink($('handPic')); }
  catch { if ($('judge').querySelector('img')) return; const i = new Image(); i.src = URL.createObjectURL(pic); i.alt = T.shot; $('judge').prepend(el('p', T.noCopyPic), i); }
};
$('hand').onclick = async () => {
  const t = forChat();
  try { await navigator.clipboard.writeText(t); blink($('hand')); }
  catch { const b = document.createElement('textarea'); b.readOnly = true; b.rows = 8; b.value = t; b.setAttribute('aria-label', T.hand); $('judge').prepend(el('p', T.noCopy), b); b.focus(); b.select(); }
};
const grade = async () => {
  if (!sample && settled) { viewing = null; if (micState !== 'idle') await mic.stop().catch(() => {}); $('rep').hidden = false; $('rep').scrollTop = 0; return handOver(); }
  if (!sample || grading) return;
  const ctl = grading = new AbortController(), mine = S; viewing = null; busy?.abort(); clearTimeout(idle);
  $('rep').hidden = false; $('rep').scrollTop = 0; buttons(true); $('verdict').textContent = T.recapping;
  try {
    if (micState !== 'idle') await mic.stop().catch(() => {});
    S.report = null; await show();
    if (!spoken()) { $('verdict').textContent = T.noWords; return; }
    const seen = pages().slice(-canSee || Infinity), images = canSee && seen.length ? await Promise.all(seen.map(p => picture(p))) : undefined;
    const text = lesson() + (images ? `\n\nThe attached images show how these boards looked at the end: ${seen.map(p => p + 1).join(', ')}.` : '\n\nThere is no image; rely on the stroke descriptions.');
    const r = await sample.json(`${STUDENT()}\n\n${text}\n\nThe lesson is over. Write it back exactly as you understood it, even where it felt odd. Reply with only this JSON:\n{"understood":["one sentence per idea, in lesson order"],"unclear":["what is still vague; may be empty"]}`, { images, signal: ctl.signal });
    S.report = { r }; await show(); $('verdict').textContent = T.judging;
    const last = previous(), j = await sample.json(`${examiner(text, r, last)} Reply with only this JSON:
{"verdict":"one sentence, at most 25 words",${last ? '"progress":[""],' : ''}"wrong":[{"quote":"","why":"","correct":""}],"missing":[{"point":"","why":""}],"confusing":[{"quote":"","why":"","try":""}],"delivery":[""],"solid":[""],"reteach":[""]}`, { images, signal: ctl.signal, modelTier: 'complex' });
    if (!str(j?.verdict)) throw {}; if (!last) delete j.progress;
    S.report = { r, j }; await show();
    keep([{ id: S.id, date: Date.now(), topic: S.topic, level: S.level, src: S.src, focus: S.focus, r, j }, ...past().filter(p => p.id !== S.id)]); badge();
  } catch (e) { $('verdict').textContent = e?.code === 'cancelled' ? T.stopped : why(e); }
  finally { grading = null; if (S === mine) save(); buttons(false); }
};
$('done').onclick = $('retry').onclick = grade;
$('stop').onclick = () => grading?.abort();
$('back').onclick = () => { $('rep').hidden = true; viewing = null; if (S.demo) start($('back'), T.back); };
$('demo').onclick = () => { const own = { topic: S.topic, level: S.level, src: S.src }; S = { ...blank(), ...own, ...DEMO(ui, newBoard()) }; viewing = ringG = null; fields(); size(); $('rep').hidden = false; $('rep').scrollTop = 0; buttons(false); show().then(play); };
$('copy').onclick = async () => {
  $('rep').classList.add('plain'); const plain = [$('judge').innerText, $('recap').innerText]; $('rep').classList.remove('plain');
  try { await navigator.clipboard.writeText([(viewing || S).topic, $('verdict').textContent, ...plain].join('\n\n')); $('copy').textContent = T.copied; } catch { $('copy').textContent = T.noCopy; }
  setTimeout(() => $('copy').textContent = T.copy, 1500);
};
// Two presses to drop an ungraded lesson; a graded one is already kept in past lessons.
const start = (b, text, from) => {
  if (S.log.length && !S.report?.j && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = T.sure; setTimeout(() => { delete b.dataset.sure; b.textContent = text; }, 3000); return; }
  busy?.abort(); if (micState !== 'idle') mic.stop().catch(() => {});
  S = { ...blank(), ...(from && { topic: from.topic, level: from.level, src: from.src, focus: from.focus || '' }) }; viewing = ringG = null; flush(); fields(); $('log').replaceChildren();
  $('rep').hidden = $('past').hidden = true; note(''); mood('idle', hello()); size(); if (!from) $('topic').focus();
};
$('fresh').onclick = () => start($('fresh'), T.fresh);

// ---- Past lessons ----
// Spaced review per topic: a day after a lesson with mistakes, then 3, 7, 14, 30 days as clean lessons add up. Half a day early is fine.
const due = () => {
  const l = past(), seen = new Set();
  return l.filter(p => {
    const k = p.topic.trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k);
    const runs = l.filter(x => same(x.topic, p.topic)), bad = runs.findIndex(x => x.focus || arr(x.j.wrong).length || arr(x.j.missing).length);
    return Date.now() - p.date > ([1, 3, 7, 14, 30][Math.min(bad < 0 ? runs.length : bad, 4)] - .5) * 864e5;
  }).map(p => p.id);
};
const badge = () => { const n = due().length; $('pastB').textContent = T.past + (n ? ` (${n})` : ''); };
const hello = () => { if (settled && !sample) return T.noClaude; if (S.focus) return T.focusOn + S.focus; const p = !S.topic && past().find(x => due().includes(x.id)); return p ? T.askAgain(p.topic) : T.ready; };
const listPast = () => {
  const d = due(), l = past().sort((a, b) => d.includes(b.id) - d.includes(a.id)); $('list').replaceChildren(...(l.length ? l.map(p => {
    const b = act, n = k => arr(p.j[k]).length;
    const acts = el('div', '', b(T.view, () => { viewing = p; $('past').hidden = true; $('rep').hidden = false; $('rep').scrollTop = 0; buttons(false); show(p, true); }),
      b(T.again, n => start(n, T.again, { ...p, focus: '' })), b(T.del, () => { keep(past().filter(x => x.id !== p.id)); listPast(); badge(); }));
    const card = el('article', '', el('div', '', el('strong', p.topic || T.untitled), ...(p.focus ? [el('em', p.focus)] : []), el('small', `${new Date(p.date).toLocaleDateString(ui)}: ${T.counts(n('wrong'), n('missing'), n('confusing'))}`), str(p.j.verdict), ...(d.includes(p.id) ? [el('b', T.due)] : [])));
    acts.className = 'acts'; card.append(acts); return card;
  }) : [el('p', T.noPast)]));
};
$('pastB').onclick = () => { listPast(); $('past').hidden = false; $('pastX').focus(); };
$('pastX').onclick = () => { $('past').hidden = true; };

// ---- Language ----
const paint = () => {
  T = STRINGS[ui] || STRINGS.en; document.documentElement.lang = ui;
  for (const e of document.querySelectorAll('[data-i]')) e.textContent = T[e.dataset.i];
  for (const e of document.querySelectorAll('[data-a]')) { e.setAttribute('aria-label', T[e.dataset.a]); if (e.tagName === 'BUTTON') e.title = T[e.dataset.a]; }
  for (const e of document.querySelectorAll('[data-p]')) e.placeholder = T[e.dataset.p];
  document.querySelectorAll('[data-c]').forEach((b, i) => { b.title = T.pens[i]; b.setAttribute('aria-label', T.pens[i]); });
  $('shot').alt = T.shot; $('mic').textContent = T.mic[micState]; $('log').replaceChildren(); S.log.forEach(addLine);
  const last = S.log.findLast(e => e.k === 'stu'); last ? mood(['ok', 'hmm', 'ask'].includes(last.m) ? last.m : 'idle', last.text) : mood('idle', hello());
  badge(); voices(); noMic(); reel(); if (!film.on) $('play').textContent = T.play;
};
$('ui').onclick = () => { ui = ui === 'vi' ? 'en' : 'vi'; try { localStorage.setItem(UI, JSON.stringify(ui)); } catch {} if (micState === 'idle') $('lang').value = ui; if (S.demo) S = { ...S, ...DEMO(ui, S) }; paint(); if (S.demo && !$('rep').hidden) show(); };
$('lang').value = ui; fields(); paint();
document.fonts?.load(FONT, 'Aạ').then(redraw).catch(() => {});
if (S.report?.j) { $('rep').hidden = false; buttons(false); show(); }
}
