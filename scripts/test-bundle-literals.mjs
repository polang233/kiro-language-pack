import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translateBundle } from './lib/bundle-literals.mjs';
import { sha256 } from './lib/patch-state.mjs';
import { markersMatch } from './lib/markers.mjs';
import { loadConfig, p, readJson } from './lib/util.mjs';
import { builtInAgent, displayTitle, modelDescription, modelRate, translateDisplayFields } from './lib/display-fields.mjs';

test('model cards preserve IDs, names, rates and unknown descriptions', () => {
  const translate = value => modelDescription(value, '{0} 实验预览版', '{0} 模型');
  assert.equal(translate('Experimental preview of DeepSeek V3.2'), 'DeepSeek V3.2 实验预览版');
  assert.equal(translate('MiniMax M2.5 model'), 'MiniMax M2.5 模型');
  assert.equal(translate('GLM-5 model'), 'GLM-5 模型');
  assert.equal(translate('A model for testing'), 'A model for testing');
  assert.equal(translate('$& model'), '$& 模型');
  assert.equal(modelRate('0.05x Credit', '{0} 倍额度'), '0.05 倍额度');
  assert.equal(modelRate('1x USD', '{0} 倍额度'), '1x USD');
  const names = [['spec', 'Spec', '规格']];
  assert.equal(builtInAgent({ id: 'spec', source: 'bundled' }, 'Spec', names), '规格');
  assert.equal(builtInAgent({ id: 'spec', source: 'user' }, 'Spec', names), 'Spec');
  assert.equal(displayTitle('New Session', '新建会话'), '新建会话');
  assert.equal(displayTitle('New Session notes', '新建会话'), 'New Session notes');
});

test('localized model renderers only modify the indexed presentation field', () => {
  const file = 'packages/kiro-ui-agent-chat/dist/assets/sample.js';
  const input = '({className:"kiro-model-panel-option-description",children:f,model:f})';
  const labels = { 'Experimental preview of {0}': '预览：{0}', '{0} model': '{0} 模型' };
  const out = translateDisplayFields(file, input, labels, {}, []);
  const render = new Function('f', 'return ' + out);
  assert.equal(render('GLM-5 model').model, 'GLM-5 model');
  assert.equal(render('GLM-5 model').children, 'GLM-5 模型');
  assert.equal(translateDisplayFields('unrelated.js', input, labels, {}, []), input);
});

test('short button text changes only at checked display positions', () => {
  const src = 'const action = {id:"Allow", label:"Allow", value:"Allow", hint:"Allow once"}';
  const entry = { sha256: sha256(src), targets: [[src.indexOf('"Allow"', src.indexOf('label:')), 0]] };
  const patch = (source, translations) => translateBundle(source, entry, ['Allow'], translations);
  const label = '允许 "一次"\n\\';
  const result = patch(src, { Allow: label });
  assert.equal(result.after, src.replace('label:"Allow"', 'label:' + JSON.stringify(label)));
  assert.deepEqual(result.replacements, [{ english: 'Allow', translated: label, count: 1 }]);
  assert.equal(patch(src + ' ', { Allow: label }), null);
  assert.throws(() => patch(src, {}), /Missing/);
  entry.targets[0][0]++;
  assert.throws(() => patch(src, { Allow: label }), /Invalid/);
});

test('session message counts keep the failure, attention and pending priorities', () => {
  const input = '\x60Session messages (\${p.length})\${b?\x60 · \${b} failed\x60:y?" · needs attention":k?" · sending":""}\x60';
  const file = 'packages/kiro-ui-agent-chat/dist/assets/sample.js';
  for (const {id} of loadConfig().locales.filter(l => l.enabled)) {
    const {display} = readJson(p('src', 'i18n', id, 'patch', 'kiro.kiroAgent.json'));
    const result = translateDisplayFields(file, input, display, {}, []);
    assert.notEqual(result, input);
    const render = new Function('p', 'b', 'y', 'k', 'return ' + result);
    const prefix = display['Session messages ({0})'].replace('{0}', '3');
    assert.equal(render([1,2,3], 0, false, false), prefix);
    assert.equal(render([1,2,3], 2, true, true), prefix + ' · ' + display['{0} failed'].replace('{0}', '2'));
    assert.equal(render([1,2,3], 0, true, true), prefix + ' · ' + display['needs attention']);
    assert.equal(render([1,2,3], 0, false, true), prefix + ' · ' + display.sending);
  }
});

test('every indexed UI node has a translation in every enabled locale', () => {
  const index = readJson(p('src', 'i18n', 'bundle-index.json'));
  const cfg = loadConfig();
  const prior = readJson(p('src', 'i18n', 'bundle-index-1.7.61.json'));
  assert.equal(prior.kiroVersion, '1.7.61');
  for (const key of prior.keys) assert.ok(index.keys.includes(key), key);
  assert.ok(cfg.target.verifiedKiroVersions.includes(index.kiroVersion));
  const used = new Set();
  for (const [name, entry] of Object.entries(index.bundles)) {
    assert.match(name, /^(?:dist|packages|bundled-webviews)\/.+\.js$/);
    assert.match(entry.sha256, /^[a-f0-9]{64}$/);
    let end = 0;
    for (const [offset, id] of entry.targets) {
      assert.ok(Number.isSafeInteger(offset) && offset >= end);
      assert.ok(Number.isSafeInteger(id) && index.keys[id]);
      used.add(index.keys[id]);
      end = offset + JSON.stringify(index.keys[id]).length;
    }
  }
  assert.deepEqual([...used].sort(), index.keys);
  for (const locale of cfg.locales.filter(l => l.enabled)) {
    const dict = readJson(p('src', 'i18n', locale.id, 'patch', 'kiro.kiroAgent.json'));
    assert.deepEqual(Object.keys(dict.ui).sort(), index.keys);
    for (const s of index.keys) {
      assert.ok(dict.ui[s].trim() && markersMatch(s, dict.ui[s]), locale.id + ': ' + s);
    }
    for (const group of ['extension', 'webview', 'manifest', 'display']) {
      for (const [s, translation] of Object.entries(dict[group])) {
        assert.ok(translation.trim() && markersMatch(s, translation), locale.id + ': ' + s);
      }
    }
    const picker = readJson(p('src', 'i18n', locale.id, 'extension.l10n.json'));
    const reference = readJson(p('src', 'i18n', 'zh-cn', 'extension.l10n.json'));
    for (const key of Object.keys(reference).filter(k => !k.startsWith('$'))) {
      assert.ok(picker[key]?.trim() && markersMatch(key, picker[key]), locale.id + ': ' + key);
    }
  }
});
