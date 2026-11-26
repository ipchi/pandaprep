import assert from 'node:assert/strict';
import content from '../src/content.json' with { type: 'json' };
import { makeAuthenticatedApi } from '../server/auth.mjs';
import { makeBlobsDb } from '../server/netlify-db.mjs';

// Emulate a remote store shared by independent serverless instances, including ETag conflicts.
const records = new Map();
const store = {
  async *list({ prefix, paginate }) {
    assert.equal(paginate, true);
    const blobs = [...records.keys()].filter(key => key.startsWith(prefix)).sort().map(key => ({ key, etag: records.get(key).etag }));
    for (let offset = 0; offset < blobs.length; offset += 1000) yield { blobs: blobs.slice(offset, offset + 1000), directories: [] };
  },
  async get(key, options) {
    assert.equal(options.consistency, 'strong');
    return structuredClone(records.get(key)?.data ?? null);
  },
  async getWithMetadata(key, options) {
    assert.equal(options.consistency, 'strong');
    return structuredClone(records.get(key) ?? null);
  },
  async setJSON(key, data, options) {
    await Promise.resolve();
    const existing = records.get(key);
    if (options.onlyIfNew ? !!existing : existing?.etag !== options.onlyIfMatch) return { modified: false };
    const etag = String(Number(existing?.etag || 0) + 1);
    records.set(key, { data: structuredClone(data), etag, metadata: {} });
    return { modified: true, etag };
  }
};

// Historical profile enumeration must include subsequent remote listing pages.
const historicalKeys = Array.from({ length: 1001 }, (_, index) => 'learner:' + String(index).padStart(4, '0'));
const historicalStore = {
  async *list(options) {
    assert.deepEqual(options, { prefix: 'learner:', paginate: true });
    yield { blobs: historicalKeys.slice(0, 1000).map(key => ({ key, etag: '1' })), directories: [] };
    yield { blobs: historicalKeys.slice(1000).map(key => ({ key, etag: '1' })), directories: [] };
  }
};
assert.deepEqual(await makeBlobsDb(historicalStore).keys('learner:'), historicalKeys);
assert.deepEqual(await makeBlobsDb(store).keys('learner:'), []);

// Every request receives a new DB and handler, as on a cold serverless invocation.
async function call(token, path, body) {
  const api = makeAuthenticatedApi(makeBlobsDb(store), { speakingOptions: { key: '' } });
  const response = await api(new Request('https://pandaprep.netlify.app/api/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  }));
  return { status: response.status, body: await response.json() };
}

const host = crypto.randomUUID();
const { body: room } = await call(host, 'rooms/create', { topics: ['m02'], count: 1 });
const contenders = [crypto.randomUUID(), crypto.randomUUID()];
const raced = await Promise.all(contenders.map(token => call(token, `rooms/${room.code}/join`, { name: 'Wolf learner', animal: 'wolf' })));
assert.deepEqual(raced.map(r => r.status).sort(), [200, 409]);
const winner = contenders[raced.findIndex(r => r.status === 200)];
assert.equal((await call(winner, 'profile')).body.animal, 'wolf');
const guests = ['panda', 'fox', 'frog', 'koala', 'tiger', 'penguin', 'owl', 'lion'].map(animal => ({ token: crypto.randomUUID(), animal }));
const joins = await Promise.all(guests.map(guest => call(guest.token, `rooms/${room.code}/join`, { animal: guest.animal })));
assert.ok(joins.every(r => r.status === 200));
let state = (await call(host, `rooms/${room.code}`)).body;
assert.equal(state.players.length, 9);
assert.equal(new Set(state.players.map(player => player.animal)).size, 9);
state = (await call(host, `rooms/${room.code}/start`, {})).body;
const question = content.questions.find(question => question.id === state.question.id);
const answers = await Promise.all([winner, ...guests.map(guest => guest.token)].map(token => call(token, `rooms/${room.code}/answer`, { round: 0, chosen: question.correct })));
assert.ok(answers.every(r => r.status === 200));
state = (await call(host, `rooms/${room.code}`)).body;
assert.equal(state.status, 'finished');
assert.equal(state.roundResult.correct, 9);
assert.ok(state.players.every(player => player.correct === 1 && player.percent === 100 && player.score > 0));
assert.equal((await call(winner, `rooms/${room.code}/join`, {})).status, 400);
assert.equal((await makeBlobsDb(store).keys('learner:')).length, 10);
assert.ok((await makeBlobsDb(store).keys('learner:')).every(key => key.startsWith('learner:')));
console.log('PASS Netlify storage adapter: complete paginated profile enumeration, cold-instance persistence, concurrent unique skin reservations, concurrent answers and shared final scores');

// Panda Lab must work through the same authenticated serverless entry as production,
// with a new handler per request and no AI provider credentials.
for (const subject of ['sat', 'en', 'ar']) {
  const initial = await call(host, 'interactive?subject=' + subject);
  assert.equal(initial.status, 200);
  assert.ok(initial.body.modes[subject].length > 0);
  const started = await call(host, 'interactive/start', { subject, count: 8 });
  assert.equal(started.status, 200);
  assert.equal(started.body.session.total, 8);
  assert.ok(started.body.exercise.id);
  const reloaded = await call(host, 'interactive?subject=' + subject);
  assert.equal(reloaded.body.session.id, started.body.session.id, 'Panda Lab survives a cold function invocation');
}
const speaking = await call(host, 'interactive/ai-speaking', { action: 'config', language: 'en' });
assert.equal(speaking.status, 200);
assert.equal(speaking.body.configured, false, 'Ordinary Panda Lab works while AI voice is unconfigured');
console.log('PASS Netlify Panda Lab: SAT/English/Arabic load, start and persist across cold functions without an AI key');
