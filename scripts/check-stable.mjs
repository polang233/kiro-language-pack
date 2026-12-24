import { appendFileSync, readFileSync } from 'node:fs';

const url = 'https://prod.download.desktop.kiro.dev/stable/metadata-win32-x64-user-stable.json';
const config = JSON.parse(readFileSync(new URL('../config.json', import.meta.url)));
const versions = config.target.verifiedKiroVersions;
function parse(version) {
  if (typeof version !== 'string' || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(version)) throw Error('Invalid Kiro version');
  return version.split('.').map(Number);
}
const compare = (a,b) => parse(a).reduce((result, v, i) => result || v - parse(b)[i], 0);
const verified = [...versions].sort(compare).at(-1);
const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
if (!response.ok) throw Error('Kiro version metadata HTTP ' + response.status);
const { currentRelease } = await response.json();
const newer = compare(currentRelease, verified) > 0;
console.log('Kiro Windows stable', currentRelease, 'last verified', verified, 'update needed', newer);
if (process.env.GITHUB_OUTPUT && newer) {
  appendFileSync(process.env.GITHUB_OUTPUT, 'version=' + currentRelease + '\nverified=' + verified + '\n');
}
