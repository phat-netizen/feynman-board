import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

test('MCP: the board asks, the chat answers, strangers are refused', async t => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url)), '--mcp', '--no-open'], { env: { ...process.env, FEYNMAN_PORT: '47470' }, stdio: ['pipe', 'pipe', 'inherit'] });
  t.after(() => child.kill());
  const waiting = new Map(); let n = 0;
  createInterface({ input: child.stdout }).on('line', l => { const m = JSON.parse(l); waiting.get(m.id)(m); });
  const rpc = (method, params) => new Promise(ok => { waiting.set(++n, ok); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n'); });
  const tool = async (name, args = {}) => (await rpc('tools/call', { name, arguments: args })).result;

  assert.equal((await rpc('initialize', { protocolVersion: '2025-06-18' })).result.serverInfo.name, 'feynman-board');
  assert.deepEqual((await rpc('tools/list')).result.tools.map(x => x.name), ['open_board', 'next_turn']);
  assert.equal((await rpc('nope')).error.code, -32601);
  assert.ok((await tool('next_turn')).isError);
  const url = (await tool('open_board')).content[0].text.match(/http:\S+\//)[0], origin = url.slice(0, -1);

  const post = (body, headers = {}) => fetch(url + 'api/sample', { method: 'POST', headers: { 'content-type': 'application/json', origin, ...headers }, body: JSON.stringify(body) });
  assert.match(await (await fetch(url)).text(), /local\.js.*strings\.js/s);
  assert.equal((await fetch(url + 'server.mjs')).status, 404);
  assert.equal((await post({}, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post({ prompt: 1, role: 'student', images: [] })).status, 400);
  assert.equal((await post({ prompt: 'x', role: 'constructor', images: [] })).status, 400);
  const rebound = await new Promise(ok => http.get(url, { headers: { host: 'evil.example' } }, r => { r.resume(); ok(r.statusCode); }));
  assert.equal(rebound, 403);

  const first = tool('next_turn'), answer = post({ prompt: 'React.', role: 'student', images: ['aGk='] });
  const turn = await first, id = turn.content[0].text.match(/id: (\d+)/)[1];
  assert.equal(turn.content[1].type, 'image');
  assert.ok((await tool('next_turn', { id, reply: 'not json' })).isError);
  const next = tool('next_turn', { id, reply: '{"mood":"ok"}' });
  assert.deepEqual(await (await answer).json(), { text: '{"mood":"ok"}' });

  const verdict = post({ prompt: 'Grade.', role: 'judge', images: [] });
  const jid = (await next).content[0].text.match(/id: (\d+)/)[1];
  assert.match((await tool('next_turn', { id: jid, reply: '{"verdict":"fine"}' })).content[0].text, /report is on/);
  assert.match((await (await verdict).json()).text, /fine/);
});

test('--build writes a complete web page', t => {
  const dir = mkdtempSync(join(tmpdir(), 'feynman-')); t.after(() => rmSync(dir, { recursive: true }));
  execFileSync(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url)), '--build', dir]);
  const page = readFileSync(join(dir, 'index.html'), 'utf8'), files = readdirSync(dir);
  assert.match(page, /FEYNMAN_WEB = true.*local\.js.*strings\.js/s);
  for (const [, f] of page.matchAll(/(?:src|href)="([^":]+)"/g)) assert.ok(files.includes(f), f);
  assert.ok(files.includes(page.match(/og:image" content="https:\/\/\S+\/(card\.\w+)"/)[1]), 'link preview picture');
});
