/**
 * Maintainer-only. Parse Kiro's shipped JS once; never parse or execute app code
 * from the installer. Review reports/bundle-strings.json before adding translations.
 * Offsets use JS string indices (UTF-16) and only apply to an exact file digest.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'acorn';
import { fullAncestor } from 'acorn-walk';
import { findKiroInstall, readKiroInfo } from './lib/kiro-paths.mjs';
import { sha256 } from './lib/patch-state.mjs';
import { fail, p, readJson, writeJson } from './lib/util.mjs';

const install = findKiroInstall();
if (!install) fail('Set KIRO_INSTALL_DIR to the Kiro installation.');
const { kiroVersion } = readKiroInfo(install.appRoot);
const root = path.join(install.appRoot, 'extensions', 'kiro.kiro-agent');
const old = readJson(p('src', 'i18n', 'zh-cn', 'patch', 'kiro.kiroAgent.json'));
const labels = new Set(['children', 'label', 'title', 'heading', 'subtitle', 'placeholder', 'tooltip',
  'aria-label', 'ariaLabel', 'textContent', 'innerText', 'hint', 'buttonText', 'confirmLabel', 'cancelLabel']);
const messages = new Set(['showErrorMessage', 'showInformationMessage', 'showWarningMessage', 'setStatusBarMessage']);
const nameOf = node => node?.name ?? node?.value;
// These labels live in module constants and lookup tables rather than JSX.
// Keep the allowlist local to the matching UI modules. Never translate the
// "New Session" sentinel in the extension's storage or comparison code.
const composer = new Set([
  "Kiro couldn't open this session. It may have been deleted or be temporarily unavailable.",
  'Received session message', 'Sent session message', 'Received from',
  'Delivery was not confirmed for every recipient.',
  'Select Model', 'Select agent', 'No models match', 'This model has no effort settings.',
  'Sets deliberation level. Higher levels help with complex tasks, but impacts time and credits.',
  'Supports effort levels', 'Ask a question or describe a task...', "Message this step's agent",
  'Creating cloud session. The composer is unavailable until the session is ready.',
  'Cloud Sessions are not enabled for your organization. The composer is unavailable.',
  'Compacting the conversation. You can send a message when it finishes.'
]);
const statusLabels = new Set([
  'App-only tools', "Only this server's app views can call this tool. It is hidden from the agent.",
  'Kiro starts this MCP server after you trust this workspace.',
  '$(feedback) Give Feedback', 'Give Feedback', '$(shield) Sandbox: Off',
  '$(shield) Sandbox: Active', '$(warning) Sandbox: Unavailable', '$(warning) Sandbox: Error',
  'network open', 'MCP off', 'Open account dashboard', 'Usage Meter'
]);
function extraLabel(ancestors, file, s, text, start) {
  const parent = ancestors.at(-2);
  const prop = parent.type === 'Property' && nameOf(parent.key);
  if (prop === 'artifacts' && s === 'Artifacts' || prop === 'workflows' && s === 'Workflows') return true;
  if (file === 'dist/extension.js') {
    if ((prop === 'name' || prop === 'description') &&
        ['messaging', 'awareness', 'cloud', 'local', 'conductor'].includes(nameOf(ancestors.at(-4)?.key)) &&
        text.slice(start, start + 740).includes('"sessionToolConfigOption"')) return true;
    if (statusLabels.has(s)) return true;
    return s === 'just now' && text.slice(start, start + 135).includes('"formatTimeAgo"');
  }
  if (file.includes('/hook-editor/') && s === 'Select Model') return parent.type === 'AssignmentPattern';
  if (file.endsWith('/session-manager/main.js') && s === 'New Session') return parent.type === 'LogicalExpression';
  if (!/\/kiro-ui-(agent-chat|session-details)\/dist\/assets\//.test(file)) return false;
  if (composer.has(s)) return true;
  return ({ vibe: 'Default', 'semantic-reviewer': 'Semantic Reviewer', bundled: 'Built-in',
    global: 'Global', user: 'User', workspace: 'Workspace' })[prop] === s;
}

// Never take a conditional test, command argument, identifier, object key, or
// the action buttons returned by show*Message (callers compare those by value).
function displayField(ancestors, extension) {
  let child = ancestors.at(-1);
  let i = ancestors.length - 2;
  let parent = ancestors[i];
  while ((parent.type === 'ConditionalExpression' && parent.test !== child)
    || (parent.type === 'LogicalExpression' && parent.right === child)
    || (!extension && parent.type === 'ArrayExpression')) {
    child = parent;
    parent = ancestors[--i];
  }
  if (parent.type === 'CallExpression') {
    const name = nameOf(parent.callee.property);
    if (messages.has(name) && parent.arguments[0] === child) return name;
    if (extension) return;
    if (name === 'setAttribute' && parent.arguments[1] === child) return parent.arguments[0]?.value;
    if (name === 'createElement' && parent.arguments.indexOf(child) >= 2) return 'children';
  }
  let key;
  if (parent.type === 'Property' && parent.value === child && !parent.computed) key = nameOf(parent.key);
  if (parent.type === 'AssignmentExpression' && parent.right === child) key = nameOf(parent.left.property);
  if (extension && key === 'title') {
    // Exclude model tool schemas, protocol payloads and persisted session titles.
    const props = ancestors[i - 1]?.properties ?? [];
    if (!props.some(prop => ['command', 'location', 'cancellable', 'placeHolder'].includes(nameOf(prop.key)))) return;
  } else if (extension && !['placeholder', 'tooltip', 'buttonText'].includes(key)) return;
  return key;
}

function jsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const f = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules') return jsFiles(f);
    return entry.isFile() && f.endsWith('.js') ? [f] : [];
  });
}
const files = [path.join(root, 'dist', 'extension.js'),
  ...jsFiles(path.join(root, 'packages')).filter(f =>
    f.includes(path.sep + 'dist' + path.sep) && !/node_modules|kiro-shared|mermaid\.core-|pdf\.worker-/.test(f)),
  ...jsFiles(path.join(root, 'bundled-webviews'))];
const bundles = {}, strings = new Set();
for (const file of files.sort()) {
  if (!fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  if (!/children:|placeholder:|\.show\w+Message\(|\.textContent\s*=|\.setAttribute\(|\.createElement\(|aria-label|tooltip:/.test(text)) continue;
  const relative = path.relative(root, file).split(path.sep).join('/');
  const extension = relative === 'dist/extension.js';
  const legacy = extension ? old.extension : old.webview;
  const targets = [];
  const tree = parse(text, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true });
  fullAncestor(tree, (node, _, ancestors) => {
    if (node.type !== 'Literal' || typeof node.value !== 'string') return;
    const s = node.value;
    if (s.length < 2 || s.length > 600 || !/[a-z]{2}/i.test(s) || /https?:|__|^[@/]|[<>]|data:image/.test(s)) return;
    if (JSON.stringify(s) !== text.slice(node.start, node.end)) return;
    // KaTeX labels, Cytoscape accessors, a font measurement probe and syntax IDs.
    if (/^(?:\\|data\(|Hi$|mermaid$|\$\(sync~spin\)$)/.test(s)) return;
    const field = displayField(ancestors, extension);
    const description = !extension && field === 'description'
      && /^(Kiro (reviews|also reviews|fixes|handles|uses|will attempt)|Use (existing )?memories|Don't use memories|Summarize the conversation|Copy this conversation)/.test(s);
    const sessionToggle = s === 'session messages' && nameOf(ancestors.at(-2)?.key) === 'toggleLabel';
    if (!sessionToggle && !Object.hasOwn(legacy, s) && !description && !messages.has(field) && !labels.has(field)
        && !extraLabel(ancestors, relative, s, text, node.start)) return;
    if (/^[a-z0-9._:/-]+$/.test(s) && field !== 'children') return;
    if (/^(Kiro|MCP|AWS|IDE|GitHub|JSON|PDF|Markdown|URL|CLI|API|HTTP|SSH|VPC|Ctrl|Shift|Tab|Esc|Enter|Alt|Space|Cmd|ms|px)$/.test(s.trim())) return;
    targets.push([node.start, s]);
    strings.add(s);
  });
  if (targets.length) bundles[relative] = { sha256: sha256(text), targets };
}
const keys = [...strings].sort();
const ids = new Map(keys.map((s, i) => [s, i]));
for (const { targets } of Object.values(bundles)) {
  targets.sort(([a], [b]) => a - b);
  for (const target of targets) target[1] = ids.get(target[1]);
}
writeJson(p('reports', 'bundle-strings.json'), keys);
writeJson(p('src', 'i18n', 'bundle-index.json'), { kiroVersion, keys, bundles }, { pretty: false });
console.log(kiroVersion, Object.keys(bundles).length, 'JS bundles,', keys.length, 'unique strings');
