// Exercise both Next.js handlers with synthetic accounts and no external calls.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const origin = 'https://zest.test';
let session = null;
const env = { OPEN_AI_KEY: ' fixture ', SIRA_TEST_USER_IDS: 'owner' };
const dependencies = {
  'server-only': {},
  '@/lib/auth/server': { verifiedUser: async () => session },
  '@/lib/auth/config': { authConfig: () => ({ origin }) },
};
const requests = [];
async function provider(url, opts) {
  assert.equal(opts.headers.Authorization, 'Bearer fixture');
  requests.push({ url, body: opts.body });
  if (url.endsWith('/calls')) return new Response('v=0');
  return Response.json({ choices: [{ message: { content: 'Cook until tender.' } }] });
}
function load(file) {
  const source = readFileSync(new URL('../src/' + file + '.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  const run = new Function('exports', 'require', 'process', 'fetch', outputText);
  run(exports, (id) => dependencies[id] ?? require(id), { env }, provider);
  return exports;
}
for (const path of ['lib/recipes/catalog', 'lib/sira/config', 'lib/sira/recipe-context']) {
  dependencies['@/' + path] = load(path);
}
const voice = load('app/api/sira/session/route').POST;
const chat = load('app/api/sira/help/route').POST;
function send(handler, site = origin) {
  const realtime = handler === voice;
  return handler(
    new Request(origin + '/api/sira', {
      method: 'POST',
      headers: {
        origin: site,
        'Content-Type': realtime ? 'application/sdp' : 'application/json',
        'X-Zest-Recipe': 'matar',
        'X-Zest-Servings': '4',
        'X-Zest-Step': '1',
      },
      body: realtime
        ? 'v=0'
        : JSON.stringify({ id: 'matar', servings: 4, step: 1, text: 'Am I doing this right?' }),
    }),
  );
}
for (const handler of [chat, voice]) {
  session = null;
  assert.equal((await send(handler)).ok, false);
  session = { user: { id: 'other' } };
  env.SIRA_REALTIME_ENABLED = 'true';
  assert.equal((await send(handler)).ok, false);
  session = { user: { id: 'owner' } };
  assert.equal((await send(handler, 'https://other.test')).ok, false);
  env.SIRA_REALTIME_ENABLED = 'false';
  assert.equal((await send(handler)).ok, false);
  env.SIRA_REALTIME_ENABLED = 'true';
  const before = requests.length;
  assert.equal((await send(handler)).status, 200);
  assert.equal(requests.length, before + 1);
  const body = requests.at(-1).body;
  const instructions =
    handler === voice
      ? JSON.parse(body.get('session')).instructions
      : JSON.parse(body).messages[0].content;
  assert.match(instructions, /400 g paneer/);
  assert.match(instructions, /"current":"Warm the oil/);
}
assert.equal(requests.length, 2);
assert.equal((await send(voice)).status, 200);
assert.equal((await send(voice)).status, 200);
assert.equal((await send(voice)).status, 429);
console.log('PASS account gates, key alias, chat and voice context, origin and reconnect restrictions');
