// Only called on bundles whose digest and indexed literals have been verified.
// Localize the final rendering, preserving catalog entries and session data.
export function modelDescription(value, preview, model) {
  if (typeof value !== 'string') return value;
  const match = /^(?:Experimental preview of (.+)|(.+) model)$/.exec(value);
  if (!match) return value;
  return (match[1] ? preview : model).replace('{0}', () => match[1] ?? match[2]);
}

export function modelRate(value, rate) {
  if (typeof value !== 'string') return value;
  const match = /^(\d+(?:\.\d+)?)x credits?$/i.exec(value);
  return match ? rate.replace('{0}', () => match[1]) : value;
}

export function builtInAgent(agent, label, names) {
  if (agent.source && agent.source !== 'bundled') return label;
  const pair = names.find(([id, original]) => agent.id === id && label === original);
  return pair ? pair[2] : label;
}

export function displayTitle(value, fallback) {
  return !value || value === 'New Session' ? fallback : value;
}

export function messageHeading(total, failed, attention, sending, formats) {
  const title = formats[0].replace('{0}', String(total));
  const status = failed ? formats[1].replace('{0}', String(failed))
    : attention ? formats[2] : sending ? formats[3] : '';
  return status ? title + ' · ' + status : title;
}

export function translateDisplayFields(file, text, labels, ui, changes) {
  const literal = JSON.stringify;
  const label = key => {
    const value = labels[key];
    if (typeof value !== 'string' || !value.trim()) throw Error('Missing display label: ' + key);
    return value;
  };
  function transform(pattern, key, replacement) {
    let count = 0;
    text = text.replace(pattern, (...args) => {
      const result = replacement(...args);
      if (result !== args[0]) count++;
      return result;
    });
    if (count) changes.push({ english: key, translated: labels[key] ?? ui[key], count });
  }
  if (file === 'dist/extension.js') {
    const applying = '$(sync~spin) Sandbox: Applying…';
    transform('"$(sync~spin) Sandbox: Applying\\u2026"', applying, () => literal(label(applying)));
    for (const unit of ['m', 'h', 'd']) {
      const key = '{0}' + unit + ' ago';
      const pattern = new RegExp('\x60\\$\\{([\\w$]+|Math\\.floor\\([\\w$]+/24\\))\\}' + unit + ' ago\x60', 'g');
      transform(pattern, key, (match, expr, at, source) => {
        if (!source.slice(at, at + 140).includes('"formatTimeAgo"')) return match;
        return literal(label(key)) + '.replace("{0}",String(' + expr + '))';
      });
    }
    transform(/\x60\$\{([\w$]+)\} updated \$\{([\w$]+\([\w$]+\))\}\x60/g, 'updated {0}', (_, usage, time) =>
      usage + '+" "+' + literal(label('updated {0}')) + '.replace("{0}",' + time + ')');
  } else if (file.endsWith('/session-manager/main.js')) {
    transform(/(className:"(?:tab-bar-item-label|session-history-item-title)",(?:title:[^,]+,)?children:)([\w$]+(?:\.title)?)(?:\|\|"(?:\\.|[^"\\])*")?(?=\})/g,
      'New Session', (_, prefix, variable) =>
        prefix + '(' + displayTitle.toString() + ')(' + variable + ',' + literal(ui['New Session']) + ')');
  } else if (/\/kiro-ui-(?:agent-chat|session-details)\/dist\/assets\//.test(file)) {
    // Match only the complete heading, preserving the original status precedence.
    transform(/\x60Session messages \(\$\{([\w$]+\.length)\}\)\$\{([\w$]+)\?\x60 · \$\{\2\} failed\x60:([\w$]+)\?" · needs attention":([\w$]+)\?" · sending":""\}\x60/g,
      'Session messages ({0})', (_, total, failed, attention, sending) => {
        const formats = ['Session messages ({0})', '{0} failed', 'needs attention', 'sending'].map(label);
        return '(' + messageHeading.toString() + ')(' + [total, failed, attention, sending, literal(formats)].join(',') + ')';
      });
    transform(/(className:"kiro-model-panel-option-description",children:)([\w$]+)(?=[,}])/g,
      'Experimental preview of {0}', (_, prefix, variable) =>
        prefix + '(' + modelDescription.toString() + ')(' + variable + ',' +
        literal(label('Experimental preview of {0}')) + ',' + literal(label('{0} model')) + ')');
    transform(/(className:"kiro-model-panel-option-rate",children:)([\w$]+)(?=[,}])/g,
      '{0}x Credit', (_, prefix, variable) =>
        prefix + '(' + modelRate.toString() + ')(' + variable + ',' + literal(label('{0}x Credit')) + ')');
    transform(/(className:"kiro-workflow-item-name",children:)([\w$]+)\(([\w$]+)\)(?=\})/g,
      'Spec', (_, prefix, render, agent) => {
        const names = [['spec', 'Spec'], ['plan', 'Plan'], ['bug-fix', 'Bug Fix'], ['quick-spec', 'Quick Spec']];
        return prefix + '(' + builtInAgent.toString() + ')(' + agent + ',' + render + '(' + agent + '),' +
          literal(names.map(([id, name]) => [id, name, label(name)])) + ')';
      });
  }
  return text;
}
