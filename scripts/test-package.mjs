#!/usr/bin/env node
/** Exercise the shipped tarball against an isolated editor and user profile. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { p, readJson, writeJson } from './lib/util.mjs';
import { npmCommand } from './lib/npm-tooling.mjs';
import { packLocale, systemLocale } from './lib/system-locale.mjs';

// ZIP central directory reader for the VSIX built by vsce; no runtime dependency.
function zipEntry(zip, name) {
  let end = zip.length - 22;
  while (end >= Math.max(0, zip.length - 65557) && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0 || zip.readUInt32LE(end) !== 0x06054b50) throw new Error('Invalid VSIX ZIP');
  let at = zip.readUInt32LE(end + 16);
  const count = zip.readUInt16LE(end + 10);
  for (let i = 0; i < count; i++) {
    if (zip.readUInt32LE(at) !== 0x02014b50) throw new Error('Invalid ZIP directory');
    const size = zip.readUInt32LE(at + 20);
    const length = zip.readUInt16LE(at + 28);
    const entryName = zip.subarray(at + 46, at + 46 + length).toString();
    if (entryName === name) {
      const local = zip.readUInt32LE(at + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + size);
      const method = zip.readUInt16LE(at + 10);
      if (method === 0) return data;
      if (method === 8) return zlib.inflateRawSync(data);
      throw new Error('Unsupported ZIP compression');
    }
    at += 46 + length + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  throw new Error(`VSIX entry missing: ${name}`);
}

const config = readJson(p('config.json'));
const pkg = readJson(p('package.json'));
const product = config.namePrefix.startsWith('cursor') ? 'cursor' : 'kiro';
const name = product === 'cursor' ? 'Cursor' : 'Kiro';
const given = process.argv.slice(2).find((arg) => arg.startsWith('--tarball='))?.slice('--tarball='.length);
const published = process.argv.includes('--published');
const propagationAttempts = 36;
const filename = `${pkg.name.replace(/^@/, '').replace('/', '-')}-${pkg.version}.tgz`;
let tarball = path.resolve(given ?? p('dist', filename));
if (!published && !fs.existsSync(tarball)) throw new Error('Build the npm tarball first: npm run package:npm');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'language-pack-npm-'));
assert.equal(path.dirname(temp), path.resolve(os.tmpdir()));
const home = path.join(temp, 'user');
const installRoot = path.join(temp, 'Apps & Tools', `${name}=test`);
const app = path.join(installRoot, 'resources', 'app');
const runtime = path.join(temp, 'runtime');
const dataFolder = `.${product}-npm-test`;
const data = path.join(home, dataFolder);
const env = { ...process.env, HOME: home, USERPROFILE: home,
  APPDATA: path.join(home, 'AppData', 'Roaming'), LOCALAPPDATA: path.join(home, 'AppData', 'Local'),
  npm_config_cache: path.join(temp, 'npm-cache'), npm_config_userconfig: path.join(temp, 'npmrc'),
  npm_config_globalconfig: path.join(temp, 'global-npmrc') };
fs.mkdirSync(home, { recursive: true });
fs.writeFileSync(env.npm_config_userconfig, '');
fs.writeFileSync(env.npm_config_globalconfig, '');

try {
  if (published) {
    let registry;
    for (let attempt = 0; attempt < propagationAttempts; attempt++) {
      const response = await fetch('https://registry.npmjs.org/' + encodeURIComponent(pkg.name) + '/latest',
        { signal: AbortSignal.timeout(30_000) });
      assert.ok(response.status === 200 || response.status === 404, 'npm metadata HTTP ' + response.status);
      if (response.status === 200) {
        registry = await response.json();
        assert.equal(registry.name, pkg.name);
        if (registry.version === pkg.version) break;
      }
      if (attempt < propagationAttempts - 1) {
        console.log(`Waiting for npm latest ${pkg.version}; registry reports ${registry?.version ?? 'not found'}.`);
        await new Promise((resolve) => setTimeout(resolve, 10_000));
      }
    }
    assert.equal(registry?.version, pkg.version, 'latest must select the version under test');
    const url = new URL(registry.dist.tarball);
    assert.equal(url.origin, 'https://registry.npmjs.org');
    const download = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    assert.equal(download.status, 200, 'published npm tarball');
    const bytes = Buffer.from(await download.arrayBuffer());
    assert.equal('sha512-' + createHash('sha512').update(bytes).digest('base64'), registry.dist.integrity);
    tarball = path.join(temp, filename);
    fs.writeFileSync(tarball, bytes);
    console.log(`${pkg.name}@${registry.version}: downloaded from the public registry; integrity verified.`);
  }
  npmCommand(['install', '--prefix', runtime, '--offline', '--ignore-scripts', '--omit=dev',
    '--no-audit', '--no-fund', '--package-lock=false', tarball], { env, cwd: temp });
  const installed = path.join(runtime, 'node_modules', ...pkg.name.split('/'));
  const manifest = readJson(path.join(installed, 'package.json'));
  for (const locale of ['ja', 'ko', 'zh-cn', 'zh-tw']) {
    const relative = path.join('src', 'i18n', locale, 'patch', 'kiro.kiroAgent.json');
    assert.deepEqual(readJson(path.join(installed, relative)), readJson(p(relative)), 'shipped patch translations: ' + locale);
  }
  assert.equal(manifest.version, config.version);
  assert.equal(Object.keys(manifest.dependencies ?? {}).length, 0, 'no runtime dependencies');
  for (const hook of ['preinstall', 'install', 'postinstall', 'prepare']) assert.equal(manifest.scripts?.[hook], undefined);
  const asset = path.join(installed, 'assets', 'language-pack.vsix');
  const extension = JSON.parse(zipEntry(fs.readFileSync(asset), 'extension/package.json'));
  assert.equal(extension.version, pkg.version);
  assert.equal(extension.name, config.namePrefix);
  assert.equal(extension.publisher, config.publisher);
  assert.deepEqual(extension.contributes.localizations.map((item) => item.languageId).sort(), ['ja', 'ko', 'zh-cn', 'zh-tw']);
  assert.deepEqual(readJson(path.join(installed, 'src', 'i18n', 'bundle-index.json')),
    readJson(p('src', 'i18n', 'bundle-index.json')));
  assert.deepEqual(readJson(path.join(installed, 'src', 'i18n', 'bundle-index-1.7.61.json')),
    readJson(p('src', 'i18n', 'bundle-index-1.7.61.json')));
  for (const locale of extension.contributes.localizations) {
    const id = locale.languageId;
    const nls = JSON.parse(zipEntry(fs.readFileSync(asset), 'extension/package.nls.' + id + '.json'));
    assert.ok(nls.select && nls.settings && nls['language.' + id]);
    const picker = JSON.parse(zipEntry(fs.readFileSync(asset), 'extension/l10n/bundle.l10n.' + id + '.json'));
    assert.ok(picker['Select language']);
    for (const item of locale.translations) {
      const bytes = zipEntry(fs.readFileSync(asset), 'extension/' + item.path.replace(/^\.\//, ''));
      assert.ok(bytes.length > 0);
      if (item.id === 'vscode') continue;
      const authored = readJson(p('src', 'i18n', locale.languageId, 'overrides', item.id + '.i18n.json'), null)?.contents;
      const translations = JSON.parse(bytes).contents;
      const localMetadata = readJson(p('metadata', product + '.json'), null);
      for (const [key, value] of Object.entries(authored?.package ?? {})) {
        if (localMetadata && !(key in (localMetadata.extensions[item.id]?.packageNls ?? {}))) continue;
        assert.equal(translations.package?.[key], value, locale.languageId + ': shipped manifest translation ' + item.id + '/' + key);
      }
    }
  }
  fs.mkdirSync(path.join(app, 'out', 'vs', 'workbench'), { recursive: true });
  writeJson(path.join(app, 'package.json'), { name: product, version: '1.131.0' });
  const versions = product === 'cursor' ? config.target.verifiedCursorVersions : config.target.verifiedKiroVersions;
  // This fixture uses the 1.4 legacy extension.js layout for the mixed-build
  // recovery scenario. Indexed bundles have separate digest/offset tests.
  const productJson = { nameShort: name, version: product === 'kiro' ? '1.4.154' : versions.at(-1),
    vscodeVersion: '1.131.0', commit: 'fixture-a', dataFolderName: dataFolder };
  writeJson(path.join(app, 'product.json'), productJson);
  const executable = path.join(installRoot, process.platform === 'win32' ? `${name}.exe` : product);
  try { fs.linkSync(process.execPath, executable); } catch { fs.copyFileSync(process.execPath, executable); }
  // The real CLI protocol is exercised with a local stand-in for Electron/VS Code.
  // It reads the actual bundled VSIX and records every install/uninstall request.
  fs.writeFileSync(path.join(app, 'out', 'cli.js'), `
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), zlib = require('node:zlib');
const zipEntry = ${zipEntry.toString()};
const args = process.argv.slice(2);
const data = path.join(os.homedir(), ${JSON.stringify(dataFolder)});
fs.mkdirSync(data, {recursive:true});
fs.appendFileSync(path.join(data,'cli-calls.jsonl'), JSON.stringify(args)+'\\n');
if(process.env.LANGUAGE_PACK_TEST_FAIL === 'install' && args[0] === '--install-extension') process.exit(17);
const extDir = path.join(data,'extensions');
fs.mkdirSync(extDir,{recursive:true});
if(args[0] === '--install-extension') {
  const m = JSON.parse(zipEntry(fs.readFileSync(args[1]), 'extension/package.json'));
  const dir = path.join(extDir,m.publisher+'.'+m.name+'-'+m.version);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify(m));
} else if(args[0] === '--uninstall-extension') {
  for(const folder of fs.readdirSync(extDir)) {
    const file = path.join(extDir,folder,'package.json');
    const m = JSON.parse(fs.readFileSync(file,'utf8'));
    if(m.publisher+'.'+m.name === args[1]) fs.rmSync(path.dirname(file),{recursive:true,force:true});
  }
} else process.exit(18);
`);
  const cli = path.join(installed, 'bin', 'cli.mjs');
  const execute = (args, success = true, extraEnv = {}) => {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd: temp, env: { ...env, ...extraEnv }, encoding: 'utf8', windowsHide: true });
    assert.equal(result.error, undefined);
    if (success) assert.equal(result.status, 0, result.stdout + result.stderr);
    else assert.notEqual(result.status, 0, 'operation should report failure');
    return result.stdout + result.stderr;
  };
  assert.match(execute(['--help']), /--locale/);
  assert.equal(execute(['--version']).trim(), pkg.version);
  execute(['--locale=invalid'], false);
  const args = ['--dir=' + installRoot];
  const extRoot = path.join(data, 'extensions');
  const official = path.join(extRoot, 'official-test');
  writeJson(path.join(official, 'package.json'), { publisher: 'ms-ceintl', name: 'vscode-language-pack-zh-hans',
    contributes: { localizations: [{ languageId: 'zh-cn', translations: [{ id: 'vscode', path: 'test.json' }] }] } });
  fs.writeFileSync(path.join(data, 'argv.json'), '// user option\n{\n  "disable-hardware-acceleration": true\n}\n');
  let target;
  let original;
  if (product === 'cursor') {
    target = path.join(app, 'out', 'vs', 'workbench', 'workbench.desktop.main.js');
    original = 'const ui={label:"Sign In",title:"General",id:"Sign In"};\n';
  } else {
    const ext = path.join(app, 'extensions', 'kiro.kiro-agent');
    target = path.join(ext, 'package.json');
    original = JSON.stringify({ name: 'kiroAgent', publisher: 'kiro', contributes: { commands: [{ command: 'kiro.test', title: 'SPECS' }] } }, null, 2) + '\n';
    const dictionary = readJson(path.join(installed, 'src', 'i18n', 'zh-cn', 'patch', 'kiro.kiroAgent.json'));
    const traditionalDictionary = readJson(path.join(installed, 'src', 'i18n', 'zh-tw', 'patch', 'kiro.kiroAgent.json'));
    const title = Object.keys(dictionary.manifest).find((key) => dictionary.manifest[key] !== key
      && traditionalDictionary.manifest[key] !== dictionary.manifest[key]);
    assert.ok(title, 'the fixture needs a command whose Simplified and Traditional translations differ');
    original = original.replace('SPECS', title);
    fs.mkdirSync(path.join(ext, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(ext, 'dist', 'extension.js'), 'const workflow=' + JSON.stringify(Object.keys(dictionary.extension)[0]) + ';\n');
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, original);
  const stateFiles = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => entry.isDirectory() ? stateFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)]) : [];
  const cleanAppFiles = stateFiles(app).map(file => [file, fs.readFileSync(file)]);
  const callsFile = path.join(data, 'cli-calls.jsonl');
  const calls = () => fs.existsSync(callsFile) ? fs.readFileSync(callsFile, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
  execute(['preview', ...args, '--locale=zh-cn']);
  assert.equal(fs.readFileSync(target, 'utf8'), original, 'preview preserves the install');
  assert.equal(calls().length, 0, 'preview does not run the editor CLI');
  execute(['install', ...args, '--locale=zh-cn'], false, { LANGUAGE_PACK_TEST_FAIL: 'install' });
  assert.ok(fs.existsSync(path.join(official, 'package.json')), 'failed extension installation must preserve the working language pack');
  assert.equal(calls().some((call) => call[0] === '--uninstall-extension'), false);
  execute(['install', ...args, '--locale=zh-cn']);
  assert.notEqual(fs.readFileSync(target, 'utf8'), original);
  const simplified = fs.readFileSync(target, 'utf8');
  assert.equal(fs.existsSync(official), false, 'conflicting pack removed after a successful install');
  const argv = fs.readFileSync(path.join(data, 'argv.json'), 'utf8');
  assert.match(argv, /"locale":\s*"zh-cn"/);
  assert.match(argv, /disable-hardware-acceleration/);
  assert.match(argv, /user option/);
  execute(['install', ...args, '--locale=zh-cn']);
  assert.equal(fs.readFileSync(target, 'utf8'), simplified, 'repeat install converges');
  assert.ok(calls().filter((call) => call[0] === '--install-extension').length >= 3, 'repeat install retries extension setup');
  const stateRoot = path.join(data, `${product}-language-pack`);
  const backup = stateFiles(stateRoot).find((file) => path.basename(path.dirname(file)) === 'backup'
    && fs.readFileSync(file).equals(Buffer.from(original)));
  assert.ok(backup, 'original application bytes are backed up in the user profile');
  const savedBackup = path.join(temp, 'saved-backup');
  fs.renameSync(backup, savedBackup);
  execute(['restore', ...args], false);
  assert.equal(fs.readFileSync(target, 'utf8'), simplified, 'missing backup never overwrites the target');
  assert.ok(stateFiles(stateRoot).some((file) => file.endsWith('.json')), 'incomplete restore keeps its state');
  fs.renameSync(savedBackup, backup);
  execute(['install', ...args, '--locale=zh-tw']);
  const traditional = fs.readFileSync(target, 'utf8');
  assert.notEqual(traditional, original);
  assert.match(fs.readFileSync(path.join(data, 'argv.json'), 'utf8'), /"locale":\s*"zh-tw"/);
  execute(['status', ...args]);
  for (const id of ['ja', 'ko']) {
    execute(['install', ...args, '--locale=' + id]);
    assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'argv.json'), 'utf8').replace(/^\s*\/\/.*$/gm, '')).locale, id);
    const dictionary = readJson(path.join(installed, 'src', 'i18n', id, 'patch', 'kiro.kiroAgent.json'));
    const title = JSON.parse(original).contributes.commands[0].title;
    assert.equal(JSON.parse(fs.readFileSync(target, 'utf8')).contributes.commands[0].title, dictionary.manifest[title]);
    assert.notEqual(dictionary.manifest[title], title);
  }
  execute(['install', ...args, '--locale=zh-tw']);
  assert.equal(fs.readFileSync(target, 'utf8'), traditional);
  // External edits must survive both a refused reinstall and restore.
  fs.appendFileSync(target, '\n// external change\n');
  execute(['install', ...args, '--locale=zh-cn'], false);
  execute(['restore', ...args], false);
  assert.match(fs.readFileSync(target, 'utf8'), /external change/);
  fs.writeFileSync(target, traditional);
  execute(['restore', ...args]);
  assert.equal(fs.readFileSync(target, 'utf8'), original, 'restore is byte-for-byte');
  execute(['restore', ...args]);
  execute(['install', ...args, '--locale=zh-cn']);
  // An application update must use the new originals, including without a commit id.
  const updated = original + (product === 'cursor' ? '// new build\n' : ' ');
  fs.writeFileSync(target, updated);
  productJson.commit = 'fixture-b';
  productJson.version += '-fixture';
  writeJson(path.join(app, 'product.json'), productJson);
  const oldPatchedFile = path.join(app, 'extensions', 'kiro.kiro-agent', 'dist', 'extension.js');
  const obsolete = fs.readFileSync(oldPatchedFile);
  assert.match(execute(['install', ...args, '--locale=zh-tw'], false), /旧版本补丁残留/);
  assert.match(execute(['restore', ...args], false), /旧版本补丁残留/);
  assert.deepEqual(fs.readFileSync(oldPatchedFile), obsolete, 'mixed builds preserve old patched bytes for recovery');
  assert.equal(fs.readFileSync(target, 'utf8'), updated, 'mixed builds never overwrite the updated file');
  const pristine = cleanAppFiles.find(([file]) => file === oldPatchedFile)[1];
  fs.writeFileSync(oldPatchedFile, 'const unrelated = true;\n');
  execute(['install', ...args, '--locale=zh-tw']);
  fs.writeFileSync(oldPatchedFile, obsolete);
  assert.match(execute(['restore', ...args], false), /旧版本补丁残留/);
  assert.equal(fs.readFileSync(target, 'utf8'), updated, 'restore continues with safe files in a mixed install');
  assert.deepEqual(fs.readFileSync(oldPatchedFile), obsolete, 'restore never touches leftover old patches');
  fs.writeFileSync(oldPatchedFile, pristine);
  execute(['install', ...args, '--locale=zh-tw']);
  execute(['restore', ...args]);
  assert.equal(fs.readFileSync(target, 'utf8'), updated, 'restore never reinstates an older application build');
  execute(args);
  const automaticLocale = packLocale(systemLocale());
  assert.ok(fs.readFileSync(path.join(data, 'argv.json'), 'utf8').includes(`"${automaticLocale}"`), 'default install uses the detected OS language');
  execute(['restore', ...args]);
  // Exercise npx's one-off tarball install and generated command, outside the repository.
  const npx = npmCommand(['exec', '--offline', '--yes', `--package=${tarball}`, '--', config.namePrefix, '--version'], { env, cwd: temp });
  assert.equal(npx.stdout.trim(), pkg.version);
  if (published) {
    const npmEntry = [process.env.npm_execpath,
      path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
      path.resolve(path.dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js')]
      .find((file) => file && fs.existsSync(file));
    assert.ok(npmEntry, 'run the published check through npm run');
    const npxEntry = path.join(path.dirname(npmEntry), 'npx-cli.js');
    assert.ok(fs.existsSync(npxEntry), 'the actual npx CLI is available');
    const localeStub = path.join(temp, 'system-locale-fixture.cjs');
    // Simulate only the OS language query. The downloaded package and its CLI stay intact.
    fs.writeFileSync(localeStub, `
const cp = require('node:child_process');
const original = cp.spawnSync;
cp.spawnSync = function (command, args, options) {
  if (args?.includes('(Get-UICulture).Name')) return {status: 0, stdout: process.env.LANGUAGE_PACK_TEST_LOCALE};
  if (command === '/usr/bin/defaults' && args?.includes('AppleLanguages'))
    return {status: 0, stdout: '(' + process.env.LANGUAGE_PACK_TEST_LOCALE + ')'};
  return original.call(this, command, args, options);
};
require('node:module').syncBuiltinESMExports();
`);
    const runNpx = (cliArgs, simulatedLocale, waitingForVersion = false) => {
      const testEnv = { ...env, npm_config_prefer_online: 'true' };
      if (simulatedLocale) {
        testEnv.LANGUAGE_PACK_TEST_LOCALE = simulatedLocale;
        testEnv.LC_ALL = simulatedLocale;
        testEnv.NODE_OPTIONS = [env.NODE_OPTIONS, '--import=' + pathToFileURL(localeStub).href].filter(Boolean).join(' ');
      }
      const result = spawnSync(process.execPath, [npxEntry, '--yes', pkg.name + '@latest', ...cliArgs],
        { cwd: temp, env: testEnv, encoding: 'utf8', windowsHide: true, timeout: 120_000 });
      assert.equal(result.error, undefined);
      // npm's version and dist-tag endpoints can propagate at different times.
      // Retry ETARGET only during the initial version probe; install failures stay errors.
      if (waitingForVersion && result.status !== 0 && /\bETARGET\b/.test(result.stdout + result.stderr)) return null;
      assert.equal(result.status, 0, result.stdout + result.stderr);
      return result.stdout + result.stderr;
    };
    let npxVersion;
    for (let attempt = 0; attempt < propagationAttempts; attempt++) {
      npxVersion = runNpx(['--version'], undefined, true)?.trim() ?? '(ETARGET: metadata not propagated)';
      if (npxVersion === pkg.version) break;
      if (attempt < propagationAttempts - 1) {
        console.log(`Waiting for npx latest ${pkg.version}; npx resolves ${npxVersion}.`);
        await new Promise((resolve) => setTimeout(resolve, 10_000));
      }
    }
    assert.equal(npxVersion, pkg.version, 'npx latest must resolve the version under test');
    const beforeNpx = fs.readFileSync(target);
    const selectedLocale = () => JSON.parse(fs.readFileSync(path.join(data, 'argv.json'), 'utf8')
      .replace(/^\s*\/\/.*$/gm, '')).locale;
    runNpx(args);
    assert.equal(selectedLocale(), automaticLocale, 'README default command uses the real OS display language');
    console.log(`npx ${pkg.name}@latest: real system ${systemLocale()} selected ${automaticLocale}.`);
    for (const [tag, expected] of [['zh-TW', 'zh-tw'], ['zh-HK', 'zh-tw'], ['zh-MO', 'zh-tw'],
      ['zh-Hant', 'zh-tw'], ['ja-JP', 'ja'], ['ko-KR', 'ko'], ['zh-CN', 'zh-cn'], ['en-US', 'zh-cn'], ['zh-Hans-HK', 'zh-cn']]) {
      runNpx(args, tag);
      assert.equal(selectedLocale(), expected, 'npx default for simulated system ' + tag);
    }
    runNpx([...args, '--locale=zh-tw'], 'zh-CN');
    assert.equal(selectedLocale(), 'zh-tw', 'manual Traditional Chinese overrides the system');
    const traditionalNpx = fs.readFileSync(target);
    runNpx([...args, '--locale=zh-cn'], 'zh-HK');
    assert.equal(selectedLocale(), 'zh-cn', 'manual Simplified Chinese overrides the system');
    assert.notDeepEqual(fs.readFileSync(target), traditionalNpx, 'switching locales changes the app translations');
    runNpx(['status', ...args]);
    runNpx(['restore', ...args]);
    assert.deepEqual(fs.readFileSync(target), beforeNpx, 'published npx restores the original app bytes');
    console.log('Published npx: default installation, TW/HK/MO/Hant/CN/English/script precedence, manual locale overrides and restore passed.');
  }
  // Exercise retention through the shipped CLI over several actual build changes.
  const sources = cleanAppFiles;
  const baseVersion = productJson.version;
  const retentionOutput = [];
  const alias = path.join(temp, 'install-alias');
  fs.symlinkSync(installRoot, alias, process.platform === 'win32' ? 'junction' : 'dir');
  const aliasArgs = [`--dir=${alias}`];
  let lastOriginal;
  for (let build = 0; build < 4; build++) {
    for (const [file, bytes] of sources) fs.writeFileSync(file, bytes);
    lastOriginal = fs.readFileSync(target, 'utf8') + ' '.repeat(build + 1);
    fs.writeFileSync(target, lastOriginal);
    productJson.commit = 'retention-' + build;
    productJson.version = baseVersion + '-retention-' + build;
    writeJson(path.join(app, 'product.json'), productJson);
    const status = execute(['restore', ...args]);
    assert.match(status, /旧版本记录/, 'restore distinguishes older builds from missing records');
    assert.equal(fs.readFileSync(target, 'utf8'), lastOriginal, 'old backups never overwrite a new build');
    retentionOutput.push(execute(['install', ...aliasArgs, '--locale=zh-cn', '--keep-backups=2']));
  }
  const recordName = product === 'cursor' ? 'rewrite.json' : 'patch.json';
  assert.equal(stateFiles(stateRoot).filter(file => path.basename(file) === recordName).length, 2,
    'the packaged CLI retains the requested number of completed builds: ' + JSON.stringify(stateFiles(stateRoot)
      .filter(file => path.basename(file) === recordName).map(file => {
        const record = readJson(file);
        return { version: record.version, status: record.status, files: Object.keys(record.files) };
      })) + '\n' + retentionOutput.join('\n'));
  execute(['restore', ...args]);
  assert.equal(fs.readFileSync(target, 'utf8'), lastOriginal, 'current build restores after old backup cleanup');
  console.log(`${pkg.name}: tarball install, npx entry, VSIX, preview, retries, language switch, restore, app upgrade and backup retention passed.`);
} finally {
  assert.equal(path.dirname(temp), path.resolve(os.tmpdir()));
  fs.rmSync(temp, { recursive: true, force: true });
}
