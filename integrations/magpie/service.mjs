import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { findKiroInstalls, readKiroInfo } from '../../scripts/lib/kiro-paths.mjs';
import { patchStatePaths, sha256 } from '../../scripts/lib/patch-state.mjs';
import { appProcesses } from '../../scripts/lib/install-maintenance.mjs';

const run = promisify(execFile);
const local = file => fileURLToPath(new URL(file, import.meta.url));
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const config = read(local('../../config.json'));
const supportedVersions = ['bundle-index.json', 'bundle-index-1.7.61.json']
  .map(file => read(local('../../src/i18n/' + file)).kiroVersion)
  .filter(version => config.target.verifiedKiroVersions.includes(version));
const pluginVersion = read(local('../../package.json')).version;
const locales = config.locales.filter(l => l.enabled).map(l => l.id);
const examples = Object.fromEntries(locales.map(id => {
  const { ui } = read(local('../../src/i18n/' + id + '/patch/kiro.kiroAgent.json'));
  return [id, [ui['New Session'], ui['Select Model'], ui['$(shield) Sandbox: Off'].replace(/^\$\(shield\) /, '')]];
}));
const token = () => randomBytes(24).toString('hex');
const error = (message, status = 400) => Object.assign(new Error(message), { status });

function locate(option) {
  const candidates = option ? [path.resolve(option)] : findKiroInstalls().map(i => i.installRoot);
  const dirs = [...new Set(candidates.filter(existsSync).map(f => realpathSync(f)))].filter(dir => {
    const app = path.join(dir, 'resources/app');
    return existsSync(path.join(app, 'extensions/kiro.kiro-agent/package.json')) &&
      readKiroInfo(app).productName === 'Kiro';
  });
  if (dirs.length !== 1) throw error(dirs.length ? '找到多份 Kiro，请在插件选项中指定 appDir。' :
    '未找到 Kiro，请在插件选项中设置 appDir，指向包含 resources/app 的目录。');
  const dir = dirs[0];
  const info = readKiroInfo(path.join(dir, 'resources/app'));
  const state = patchStatePaths({ installRoot: dir, dataFolderName: info.dataFolderName,
    commit: info.commit, version: info.kiroVersion });
  return { dir, info, state };
}

export function controller(options = {}) {
  let ticket;
  let busy = false;
  async function execute(action, { locale = 'zh-cn', confirmation } = {}) {
    if (!['status', 'preview', 'install', 'restore'].includes(action) || !locales.includes(locale))
      throw error('不支持的操作或语言');
    if (busy) throw error('正在处理上一个操作，请稍后重试。', 409);
    busy = true;
    try {
      const { dir, info, state } = locate(options.appDir);
      const record = existsSync(state.recordPath) ? read(state.recordPath) : null;
      const active = record && record.status !== 'restored';
      const snapshot = {
        dir, version: info.kiroVersion, pack: config.version, verified: supportedVersions.join('、'), supported: supportedVersions.includes(info.kiroVersion),
        patched: active ? record.locale : null, installed: active ? record.packVersion : null,
        backup: active ? Object.keys(record.files).length : 0, state: active ? record.status : null,
        time: active ? record.patchedAt : null
      };
      if (action === 'status') return { ...snapshot, examples, pluginVersion };
      if (action !== 'restore' && !snapshot.supported)
        throw error('此版本尚未验证，已暂停安装。请更新喜鹊插件后再试。');
      const signature = sha256(JSON.stringify([state.recordPath, record, locale]));
      if (action === 'preview') ticket = null;
      else {
        const expected = ticket;
        ticket = null;
        if (!expected || expected.signature !== signature || expected.id !== confirmation || Date.now() > expected.expires)
          throw error('预览已过期或安装状态有变，请重新预览。', 409);
        if (action === 'restore' && !active) throw error('当前版本没有可还原的备份。');
        const processes = appProcesses('kiro', dir);
        if (processes.pids.length) throw error('请先保存工作并完全退出 Kiro，再重新预览。', 409);
        if (!processes.checked) throw error('无法确认 Kiro 已退出，未修改应用。');
      }
      // Never accept an executable, file path, or free-form command line from the webview.
      const args = [local('../../bin/cli.mjs'), action, '--dir=' + dir, '--yes'];
      if (action !== 'restore') args.push('--locale=' + locale);
      try {
        await run(process.release?.name === 'node' && !process.versions.bun ? process.execPath : 'node',
          args, { windowsHide: true, maxBuffer: 8 * 1024 * 1024, cwd: local('../../') });
      } catch (e) {
        if (e.code === 'ENOENT') throw error('未找到 Node.js，请安装 Node.js 22 或更高版本并重启喜鹊。');
        throw error((e.stderr || e.stdout || e.message).trim().slice(-700));
      }
      if (action !== 'preview') return { done: true };
      const plan = read(path.join(state.reportDir, 'patch-plan-' + locale + '.json'));
      if (plan.locale !== locale || plan.kiroVersion !== info.kiroVersion || plan.installRoot !== dir)
        throw error('预览结果不属于当前安装。');
      ticket = { id: token(), signature, expires: Date.now() + 300000 };
      return { ...snapshot, confirmation: ticket.id, count: plan.totalReplacements, files: plan.files.map(f => f.file) };
    } finally { busy = false; }
  }
  return execute;
}

const pages = new Map([['/', ['index.html','text/html']], ['/style.css',['style.css','text/css']],
  ['/app.js',['app.js','text/javascript']], ['/icon.png',['icon.png','image/png']],
  ['/author-avatar.jpg',['author-avatar.jpg','image/jpeg']]]);
// Magpie pages run in a scripts-only iframe. Resolve only these two fixed
// destinations here; never pass a client-supplied URL to the operating system.
const links = new Map([
  ['repository', 'https://github.com/polang233/kiro-language-pack'],
  ['author', 'https://github.com/polang233']
]);
function openLink(url) {
  const options = { windowsHide: true, timeout: 10000 };
  if (process.platform === 'win32') {
    const program = path.join(process.env.SystemRoot, 'System32', 'rundll32.exe');
    return run(program, ['url.dll,FileProtocolHandler', url], options);
  }
  return run(process.platform === 'darwin' ? '/usr/bin/open' : 'xdg-open', [url], options);
}

export function makeServer(execute, launch = openLink) {
  const secret = token();
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address().port;
    const respond = (status, value) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(value));
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      if (req.headers.host !== host) throw error('无效的本机请求', 403);
      if (req.method === 'GET' && pages.has(req.url)) {
        const [file, type] = pages.get(req.url);
        const bytes = readFileSync(local('page/' + file));
        const own = "'self' http://" + host;
        res.writeHead(200, { 'Content-Type': type + (type.startsWith('text') ? '; charset=utf-8' : ''),
          'Content-Security-Policy': "default-src 'none'; base-uri 'none'; form-action 'none'; " +
          "frame-ancestors 'self' https://wails.localhost http://wails.localhost wails://wails.localhost wails://localhost; " +
          'connect-src ' + own + '; style-src ' + own + '; script-src ' + own + '; img-src ' + own });
        return res.end(file === 'index.html' ? bytes.toString('utf8').replace('__PAGE_KEY__', secret) : bytes);
      }
      if (req.url !== '/api') throw error('未知路径', 404);
      if (req.headers.origin === 'null') {
        res.setHeader('Access-Control-Allow-Origin', 'null');
        res.setHeader('Vary', 'Origin');
        if (req.method === 'OPTIONS') {
          res.writeHead(204, { 'Access-Control-Allow-Headers': 'content-type,x-kiro-page', 'Access-Control-Allow-Methods':'POST' });
          return res.end();
        }
      } else if (req.headers.origin && req.headers.origin !== 'http://' + host) throw error('拒绝跨站请求', 403);
      if (req.method !== 'POST' || req.headers['x-kiro-page'] !== secret) throw error('请重新打开插件页。', 403);
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1024) throw error('请求过大', 413);
      }
      const data = JSON.parse(body);
      if (data.action === 'open-link') {
        const url = links.get(data.destination);
        if (!url) throw error('不支持的项目链接');
        await launch(url);
        return respond(200, { done: true });
      }
      respond(200, await execute(data.action, data));
    } catch (e) { respond(e.status || 400, { error: e.message }); }
  });
  return server;
}

export async function start(options = {}) {
  const port = Number(options.port ?? 33885);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw error('端口应在 1024 至 65535 之间。');
  const server = makeServer(controller(options));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return server;
}
