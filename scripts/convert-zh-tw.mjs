/**
 * One-shot: copy zh-cn i18n sources to zh-tw via OpenCC (cn → twp) plus Taiwan product terms.
 * Usage: node scripts/convert-zh-tw.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import OpenCC from 'opencc-js';
import { p } from './lib/util.mjs';

const converter = OpenCC.Converter({ from: 'cn', to: 'twp' });
const srcRoot = p('src', 'i18n', 'zh-cn');
const dstRoot = p('src', 'i18n', 'zh-tw');

const overlays = [
  [/智能體聚焦模式/g, '聚焦智慧體'],
  [/聚焦智能體/g, '聚焦智慧體'],
  [/智能體/g, '智慧體'],
  [/自動駕駛模式/g, '自動模式'],
  [/監督模式/g, '確認模式'],
  [/缺陷修復/g, '修 Bug'],
  [/能力包/g, '能力'],
  [/工作區管理器/g, '工作區管理'],
  [/編排器/g, '協調器'],
  [/文字檔案/g, '文字檔'],
  [/文本/g, '文字'],
  [/“/g, '「'],
  [/”/g, '」'],
  [/許可權/g, '權限'],
  [/任務介面卡/g, '任務適配器'],
  [/此介面卡/g, '此適配器'],
  [/的介面卡/g, '的適配器'],
  [/聲明瞭/g, '聲明了'],
  [/跟蹤器/g, '追蹤器'],
  [/閘道器/g, '閘道']
];

function convertText(text) {
  let out = converter(text);
  for (const [re, rep] of overlays) out = out.replace(re, rep);
  out = out.replace('"locale": "zh-cn"', '"locale": "zh-tw"');
  out = out.replace(
    'Terminology contract for zh-cn',
    'Terminology contract for zh-tw (from zh-cn + Taiwan phrasing)'
  );
  out = out.replace(
    'Simplified Chinese translations',
    'Traditional Chinese (Taiwan) translations'
  );
  return out;
}

function walk(dir, files = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, files);
    else if (ent.name.endsWith('.json')) files.push(full);
  }
  return files;
}

const files = walk(srcRoot);
for (const src of files) {
  const rel = path.relative(srcRoot, src);
  const dst = path.join(dstRoot, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  const source = fs.readFileSync(src, 'utf8');
  // Webview dictionary keys are exact English literals, including curly quotes.
  // Converting the keys would make the installer miss those positions.
  if (rel.startsWith('patch' + path.sep)) {
    const patch = JSON.parse(source);
    for (const group of ['manifest', 'webview', 'extension', 'ui', 'display']) {
      for (const [english, value] of Object.entries(patch[group] ?? {})) {
        patch[group][english] = convertText(value);
      }
    }
    fs.writeFileSync(dst, JSON.stringify(patch, null, 2) + '\n', 'utf8');
  } else {
    fs.writeFileSync(dst, convertText(source), 'utf8');
  }
  console.log('wrote', path.relative(p('.'), dst));
}
console.log(`done: ${files.length} file(s)`);
