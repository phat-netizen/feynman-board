#!/usr/bin/env node
// Feynman Board on your machine.
//   node server.mjs         board in the browser; Claude Code (`claude -p`) plays student and examiner
//   node server.mjs --build <folder>   the plain web page, without a model, for static hosting
//   node server.mjs --mcp   the same board over MCP (stdio); the Claude you are chatting with plays both
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';

const MCP = process.argv.includes('--mcp'), OPEN = !process.argv.includes('--no-open');
const { version: VERSION, homepage } = JSON.parse(await readFile(new URL('package.json', import.meta.url)));
const FIRST_PORT = Number(process.env.FEYNMAN_PORT) || 4747;
const MODEL = { student: process.env.FEYNMAN_STUDENT || 'haiku', judge: process.env.FEYNMAN_JUDGE || 'opus' };
for (const m of Object.values(MODEL)) if (!/^[\w.:/[\]-]+$/.test(m)) { console.error(`Bad model name: ${m}`); process.exit(1); }
const FILES = { '/': 'index.html', '/app.js': 'app.js', '/strings.js': 'strings.js', '/demo.js': 'demo.js', '/local.js': 'local.js', '/icon.svg': 'icon.svg', '/manifest.webmanifest': 'manifest.webmanifest', '/card.jpg': 'card.jpg' };
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', jpg: 'image/jpeg' };

// What chat apps and social sites show when someone sends the link. They need full addresses.
const PITCH = 'Học bằng cách giảng lại: vừa vẽ vừa nói trên bảng phấn, rồi AI chỉ ra chỗ bạn hiểu sai. Mở link là dùng được, không cần cài hay tạo tài khoản.';
const CARD = `<meta name="description" content="${PITCH}"><meta property="og:type" content="website"><meta property="og:locale" content="vi_VN"><meta property="og:url" content="${homepage}">
<meta property="og:title" content="Bảng giảng Feynman"><meta property="og:description" content="${PITCH}"><meta name="twitter:card" content="summary_large_image">
<meta property="og:image" content="${homepage}card.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Bảng phấn vẽ trái đất quanh mặt trời, một học sinh giơ tay hỏi">`;
const load = async (path, web = '') => {
  const body = await readFile(new URL('public/' + FILES[path], import.meta.url));
  return path !== '/' ? body : String(body).replace('<script src="strings.js">', web + '<script src="local.js"></script>$&').replace('</title>', '$&\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg">' + (web && CARD));
};
const BUILD = process.argv.indexOf('--build');
if (BUILD > 0) {
  const dir = process.argv[BUILD + 1]; if (!dir) { console.error('Usage: node server.mjs --build <folder>'); process.exit(1); }
  await mkdir(dir, { recursive: true });
  for (const path in FILES) await writeFile(`${dir}/${FILES[path]}`, await load(path, '<script>window.FEYNMAN_WEB = true</script>'));
  process.exit(0);
}

// ---- Claude Code as the model ----
const run = ({ prompt, images, role }, signal, viaShell = false) => new Promise((ok, no) => {
  const args = ['-p', '--model', MODEL[role], '--effort', role === 'judge' ? 'medium' : 'low', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--safe-mode', '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--system-prompt', 'Reply with JSON only.'];
  // npm installs `claude` on Windows as a .cmd file, which only a shell can start. Every argument above is fixed or checked.
  const child = viaShell ? spawn('claude ' + args.map(a => /^[\w.:/[\]-]+$/.test(a) ? a : `"${a}"`).join(' '), { shell: true, signal, windowsHide: true }) : spawn('claude', args, { signal, windowsHide: true });
  let out = '', err = '';
  child.stdout.setEncoding('utf8').on('data', d => out += d); child.stderr.setEncoding('utf8').on('data', d => err += d);
  child.on('error', e => {
    if (e.code === 'ENOENT' && process.platform === 'win32' && !viaShell) return run({ prompt, images, role }, signal, true).then(ok, no);
    no(new Error(e.code === 'ENOENT' ? 'Claude Code not found. Install it from https://claude.com/claude-code, then run `claude` once to sign in' : e.message));
  });
  child.on('close', () => {
    let r; for (const l of out.split('\n')) if (l.includes('"type":"result"')) try { r = JSON.parse(l); } catch {}
    if (r && !r.is_error && r.result) ok(r.result); else no(new Error(String(r?.result || err.trim() || 'Claude Code gave no answer').slice(0, 300)));
  });
  child.stdin.on('error', () => {});
  child.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content: [...images.map(data => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data } })), { type: 'text', text: prompt }] } }) + '\n');
});

// ---- The chatting Claude as the model: requests wait here until it calls next_turn ----
const queue = [], taken = new Map();
let wake = null, seq = 0, idle = 0;
const viaMcp = (req, signal) => new Promise((ok, no) => {
  const job = { id: String(++seq), ...req, ok };
  const drop = msg => { const i = queue.indexOf(job); if (i >= 0) queue.splice(i, 1); taken.delete(job.id); clearTimeout(t); no(new Error(msg)); };
  const t = setTimeout(() => { if (queue.includes(job)) drop('Claude is not listening. Tell it in the chat: continue the lesson'); }, 90_000);
  signal.addEventListener('abort', () => drop('cancelled'), { once: true });
  queue.push(job); wake?.();
});

// ---- Web server, for this machine only ----
let port;
const server = http.createServer(async (req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' }); res.end(body); };
  // Checking Host and Origin keeps other websites from spending your Claude usage through this port.
  const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  if (!hosts.includes(req.headers.host)) return send(403, '{"error":"forbidden"}');
  const path = req.url.split('?')[0];
  if (req.method === 'GET' && Object.hasOwn(FILES, path)) {
    return send(200, await load(path), TYPES[FILES[path].split('.').pop()]);
  }
  if (req.method !== 'POST' || path !== '/api/sample') return send(404, '{"error":"not found"}');
  if (!hosts.some(h => req.headers.origin === 'http://' + h) || req.headers['content-type'] !== 'application/json') return send(403, '{"error":"forbidden"}');
  try {
    const parts = []; let size = 0;
    for await (const c of req) { if ((size += c.length) > 40e6) return send(413, '{"error":"The lesson is too large"}'); parts.push(c); }
    const { prompt, role, images } = JSON.parse(Buffer.concat(parts));
    if (typeof prompt !== 'string' || !Object.hasOwn(MODEL, role) || !Array.isArray(images) || images.some(i => typeof i !== 'string')) return send(400, '{"error":"bad request"}');
    const ctl = new AbortController(); res.on('close', () => { if (!res.writableEnded) ctl.abort(); });
    send(200, JSON.stringify({ text: await (MCP ? viaMcp : run)({ prompt, role, images }, ctl.signal) }));
  } catch (e) { if (!res.destroyed) send(200, JSON.stringify({ error: e.message })); }
});
const listen = () => new Promise((ok, no) => {
  let p = FIRST_PORT;
  server.on('error', e => e.code === 'EADDRINUSE' && ++p < FIRST_PORT + 10 ? server.listen(p, '127.0.0.1') : no(e));
  server.on('listening', () => { port = p; ok(`http://127.0.0.1:${p}/`); });
  server.listen(p, '127.0.0.1');
});
const browse = url => {
  if (!OPEN) return;
  const [cmd, ...a] = process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', url] : [process.platform === 'darwin' ? 'open' : 'xdg-open', url];
  spawn(cmd, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
};

// ---- MCP over stdio ----
const TOOLS = [
  { name: 'open_board', description: 'Open the teaching board in the user\'s browser. The user then teaches you a topic by drawing, pointing and talking. After this, call next_turn right away.', inputSchema: { type: 'object', properties: {} } },
  { name: 'next_turn', description: 'Wait for the next moment in the lesson that needs you, for up to 50 seconds. It returns a request with an id: a prompt and usually a picture of the board. Answer by calling next_turn again with that id and your reply; the same call then waits for the next request. Reply quickly: the user is in the middle of talking.', inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'The id of the request you are answering' }, reply: { type: 'string', description: 'Your answer: exactly the JSON the request asked for, as a string' } } } },
];
const text = (t, isError) => ({ content: [{ type: 'text', text: t }], ...(isError && { isError }) });
let url = null;
const call = async (name, a = {}) => {
  if (name === 'open_board') { url ??= await listen(); browse(url); idle = 0; return text(`The board is open at ${url}. Tell the user in one line that they can start teaching, then call next_turn.`); }
  if (name !== 'next_turn') return text(`Unknown tool: ${name}`, true);
  if (!url) return text('Call open_board first.', true);
  let judged = false;
  if (a.id) {
    const job = taken.get(String(a.id)); if (!job) return text(`Request ${a.id} is closed (the user moved on). Call next_turn without id or reply.`);
    try { const s = String(a.reply); JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch { return text(`The reply was not valid JSON. Call next_turn again with id "${a.id}" and only the JSON the request asked for.`, true); }
    taken.delete(job.id); job.ok(String(a.reply)); judged = job.role === 'judge'; idle = 0;
  }
  if (judged) return text('The report is on the user\'s screen. In the chat, name the one thing most worth teaching again, and ask if they want to go on. Call next_turn only if they do.');
  if (!queue.length) { wake?.(); let t; await new Promise(r => { wake = r; t = setTimeout(r, 50_000); }); clearTimeout(t); wake = null; }
  const job = queue.shift();
  if (!job) return text(++idle >= 12 ? 'Nothing for ten minutes. Stop here and tell the user to say "continue" when they want you back.' : 'The user is still teaching or drawing. Call next_turn again.');
  idle = 0; taken.set(job.id, job);
  return { content: [{ type: 'text', text: `Request id: ${job.id} (${job.role === 'judge' ? 'you are the examiner' : 'you are the student'})\nAnswer by calling next_turn with this id and the JSON as reply. Do not write the answer in the chat.\n\n${job.prompt}` }, ...job.images.map(data => ({ type: 'image', data, mimeType: 'image/png' }))] };
};
const handle = async m => {
  if (m.method === 'initialize') return { protocolVersion: m.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'feynman-board', version: VERSION }, instructions: 'The user learns by teaching you. Call open_board, then keep calling next_turn: you play the student they teach and, at the end, the examiner.' };
  if (m.method === 'ping') return {};
  if (m.method === 'tools/list') return { tools: TOOLS };
  if (m.method === 'tools/call') return call(m.params?.name, m.params?.arguments);
  throw Object.assign(new Error(`Method not found: ${m.method}`), { code: -32601 });
};

if (MCP) {
  const out = m => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
  createInterface({ input: process.stdin }).on('line', async l => {
    let m; try { m = JSON.parse(l); } catch { return out({ id: null, error: { code: -32700, message: 'Parse error' } }); }
    if (m.id === undefined || !m.method) return;
    try { out({ id: m.id, result: await handle(m) }); } catch (e) { out({ id: m.id, error: { code: e.code === -32601 ? e.code : -32603, message: e.message } }); }
  }).on('close', () => process.exit(0));
} else {
  url = await listen();
  console.log(`Feynman Board: ${url}\nStudent: ${MODEL.student}, examiner: ${MODEL.judge}, through your Claude Code sign-in. Ctrl+C to stop.`);
  browse(url);
}
