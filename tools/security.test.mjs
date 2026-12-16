import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

test('only reviewed local client artifacts are referenced', () => {
  const about = readFileSync('public/about/index.html', 'utf8');
  assert.doesNotMatch(about, /Waline\.UserList|@waline\/client/i);
  for (const file of ['waline.umd.js', 'waline.css']) {
    const path = '/vendor/waline/3.17.0/' + file;
    assert.ok(about.includes(path));
    assert.ok(readFileSync('public' + path).equals(readFileSync('node_modules/@waline/client/dist/' + file)));
  }
  const dir = 'public/vendor/momentide/0.1.1/';
  assert.ok(!existsSync('public/vendor/momentide/0.1.0'));
  const meta = JSON.parse(readFileSync('source/vendor/momentide/0.1.1/SOURCE.json'));
  for (const [key, hash] of Object.entries(meta.sha256)) {
    assert.equal(createHash('sha256').update(readFileSync(dir + key)).digest('hex'), hash);
  }
});

test('Nikki tab login, public requests, expiry and logout', async () => {
  const values = new Map();
  const removed = [];
  let status = 200;
  let auth;
  const window = { localStorage: { removeItem: k => removed.push(k) } };
  vm.runInNewContext(readFileSync('themes/next/source/js/nikki-api.js', 'utf8'), {
    window, URLSearchParams,
    sessionStorage: { getItem: k => values.get(k), setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) },
    fetch: async (_, init) => {
      auth = init.headers.Authorization;
      return { ok: status === 200, status, json: async () => ({ sessionToken: 'synthetic' }) };
    }
  });
  assert.deepEqual(removed, ['blog-admin-session']);
  const api = window.NikkiApi;
  await api.login('fixture','');
  await api.publicItems({});
  assert.equal(auth, undefined);
  status = 401;
  await assert.rejects(api.adminItems({}));
  assert.equal(auth, 'Bearer synthetic');
  assert.equal(api.hasSession(), false);
  status = 200;
  await api.login('fixture','');
  await api.logout();
  assert.equal(auth, 'Bearer synthetic');
  assert.equal(api.hasSession(), false);
});
