import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import path from 'node:path';
import { controller, makeServer } from '../service.mjs';

test('service rejects missing keys, unrelated origins and unsupported methods', async t => {
  let calls = 0;
  const server = makeServer(async () => { calls++; return { ok: true }; });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;
  const html = await (await fetch(root)).text();
  const key = html.match(/name="kiro-key" content="([a-f0-9]{48})"/)[1];
  const headers = { 'X-Kiro-Page': key };
  assert.equal((await fetch(root + '/api', { method:'POST' })).status, 403);
  assert.equal((await fetch(root + '/api', { headers })).status, 403);
  assert.equal((await fetch(root + '/api', { method:'POST', headers:{...headers, Origin:'https://example.org'} })).status, 403);
  assert.equal((await fetch(root + '/api', { method:'POST', headers, body:'x'.repeat(2048) })).status, 413);
  assert.equal(calls, 0);
  const response = await fetch(root + '/api', { method:'POST', headers:{...headers,Origin:'null'}, body:'{"action":"status"}' });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'null');
  assert.equal(calls, 1);
});

test('sidebar links require a page key and accept only the two displayed destinations', async t => {
  const opened = [];
  const server = makeServer(() => assert.fail('link should not run the installer'), url => opened.push(url));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;
  const html = await (await fetch(root)).text();
  const key = html.match(/name="kiro-key" content="([a-f0-9]{48})"/)[1];
  const open = (destination, secret = key) => fetch(root + '/api', {
    method:'POST', headers: { 'X-Kiro-Page':secret, Origin:'null' },
    body: JSON.stringify({action:'open-link', destination})
  });
  assert.equal((await open('author', 'invalid')).status, 403);
  assert.equal((await open('https://example.org')).status, 400);
  assert.equal((await open('repository')).status, 200);
  assert.equal((await open('author')).status, 200);
  assert.deepEqual(opened, ['https://github.com/polang233/kiro-language-pack', 'https://github.com/polang233']);
  for (const url of opened) assert.ok(html.includes('href="' + url + '"'));
  assert.equal((await fetch(root + '/author-avatar.jpg')).headers.get('content-type'), 'image/jpeg');
});

test('preview is read-only and confirmations bind the exact language and app', async t => {
  mkdirSync('.local', {recursive:true});
  const base = mkdtempSync(path.resolve('.local','test-'));
  const appDir = path.join(base, 'Test Kiro');
  const root = path.join(appDir, 'resources/app');
  const ext = path.join(root, 'extensions/kiro.kiro-agent');
  mkdirSync(ext, {recursive:true});
  const env = {...process.env};
  t.after(() => { process.env = env; });
  process.env.HOME = process.env.USERPROFILE = process.env.APPDATA = process.env.LOCALAPPDATA = base;
  const product = {nameShort:'Kiro',version:'1.7.76',commit:'test',dataFolderName:'.kiro'};
  const put = () => writeFileSync(path.join(root,'product.json'),JSON.stringify(product));
  put();
  writeFileSync(path.join(root,'package.json'),'{"name":"kiro","version":"1.145.0"}');
  const file = path.join(ext,'package.json');
  const text = '{"name":"kiroAgent","title":"New Recipe"}';
  writeFileSync(file,text);
  const execute = controller({appDir});
  assert.equal((await execute('status')).backup, 0);
  await assert.rejects(execute('install'), /过期/);
  await assert.rejects(execute('preview',{locale:'../'}), /不支持/);
  const result = await execute('preview',{locale:'zh-cn'});
  assert.equal(result.count,1);
  assert.deepEqual(result.files,['package.json']);
  assert.equal(readFileSync(file,'utf8'), text);
  await assert.rejects(execute('install',{locale:'ja',confirmation:result.confirmation}), /过期/);
  await assert.rejects(execute('install',{confirmation:result.confirmation}), /过期/);
  assert.equal(result.pack, (await execute('status')).pluginVersion);
  assert.equal(result.supported, true);
  product.version='1.7.61';put();
  assert.equal((await execute('preview')).count, 1);
  product.version='9.9.9';put();
  assert.equal((await execute('status')).supported, false);
  await assert.rejects(execute('preview'), /尚未验证/);
});
