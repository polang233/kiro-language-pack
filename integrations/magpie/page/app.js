'use strict';
(() => {
  const el = id => document.getElementById(id);
  const key = document.querySelector('meta[name="kiro-key"]').content;
  const controls = [...document.querySelectorAll('button:not([role="tab"]),select')];
  const locale = () => el('locale').value;
  const language = id => [...el('locale').options].find(item => item.value === id)?.text || id;
  const notice = message => {
    el('notice').textContent = message;
    el('notice').hidden = !message;
    el('retry').hidden = !message || !el('panel').hidden;
  };
  let state, ticket, action;
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function selectTab(selected) {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      el(tab.getAttribute('aria-controls')).hidden = !active;
    }
  }
  for (const tab of tabs) {
    tab.onclick = () => selectTab(tab);
    tab.onkeydown = event => {
      const index = tabs.indexOf(tab);
      const targets = { Home: 0, End: tabs.length - 1, ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      const next = tabs[targets[event.key]];
      selectTab(next);
      next.focus();
    };
  }
  el('retry').onclick = () => location.reload();

  function theme(dark) {
    if (typeof dark === 'boolean') document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  const entry = key === '__PAGE_KEY__';
  if (parent !== window) {
    const timeout = setTimeout(() => {
      if (entry) notice('喜鹊页面服务尚未就绪。请确认插件已启用，或刷新重试。');
    }, 8000);
    let dark;
    window.addEventListener('message', event => {
      const message = event.data;
      if (event.source !== parent || message?.magpie !== 1) return;
      if (message.event === 'theme') theme(message.data?.dark);
      if (message.id === 5811) {
        dark = message.result?.dark;
        theme(dark);
        if (!entry) return;
        if (!message.result?.service) {
          parent.postMessage({ magpie: 1, id: 5812, method: 'options.get' }, '*');
          return;
        }
      } else if (!entry || message.id !== 5812) return;
      clearTimeout(timeout);
      const port = Number(message.result?.port ?? 33885);
      const target = new URL(message.result?.service || 'http://127.0.0.1:' + port + '/', location.href);
      if (target.protocol !== 'http:' && target.protocol !== 'https:') return;
      if (target.hostname !== '127.0.0.1' && target.origin !== location.origin) return;
      if (typeof dark === 'boolean') target.hash = dark ? 'dark' : 'light';
      location.replace(target.href);
    });
    parent.postMessage({ magpie: 1, id: 5811, method: 'hello' }, '*');
  }
  if (entry) {
    if (parent === window) notice('请从喜鹊侧栏打开 Kiro 中文。');
    return;
  }
  if (location.hash) theme(location.hash === '#dark');
  if (parent !== window) {
    let opening = false;
    for (const link of document.querySelectorAll('[data-link]')) {
      link.onclick = async event => {
        event.preventDefault();
        if (opening) return;
        opening = true;
        const status = el('link-status');
        status.hidden = true;
        try { await api('open-link', link.dataset.link); }
        catch {
          status.textContent = '浏览器未能打开，请复制此地址：' + link.href;
          status.hidden = false;
        } finally { opening = false; }
      };
    }
  }
  async function api(method, destination) {
    const response = await fetch('./api', {
      method:'POST', headers:{'Content-Type':'application/json','X-Kiro-Page':key},
      body:JSON.stringify({action:method, locale:locale(), confirmation:ticket, destination})
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    return data;
  }
  function reset() {
    ticket = null;
    el('filelist').hidden = el('apply').hidden = true;
    el('filelist').open = false;
    el('preview').hidden = false;
    if (!state) return;
    const sample = state.examples[locale()];
    for (const [index, id] of ['session','model','sandbox'].entries()) el(id).textContent = sample[index];
    el('hint').textContent = '预览不会修改程序文件。确认应用前，请保存工作并完全退出 Kiro。';
  }
  async function refresh() {
    state = await api('status');
    el('version').textContent = '版本 ' + state.pluginVersion;
    el('client').textContent = state.version;
    el('pack').textContent = state.pack;
    el('dir').textContent = state.dir;
    const applied = state.patched && state.state === 'patched';
    el('active').textContent = state.patched ? language(state.patched) + ' · ' + state.installed +
      (applied ? '' : '（未完成）') : '尚未应用';
    el('stage').textContent = 'Kiro ' + state.version + ' · ' +
      (applied ? '已应用' + language(state.patched) : state.patched ? '补丁安装未完成' : '尚未应用语言补丁');
    el('backup').textContent = state.backup ? state.backup + ' 个文件' : '暂无当前版本的备份';
    el('restore').hidden = el('restore-hint').hidden = !state.backup;
    if (state.patched) el('locale').value = state.patched;
    el('panel').hidden = false;
    el('retry').hidden = true;
    reset();
    if (!state.supported) notice('当前语言包已验证 Kiro ' + state.verified + '，请更新插件。');
  }
  async function task(message, run) {
    controls.forEach(c => { c.disabled = true; });
    notice(message);
    el('retry').hidden = true;
    try {
      await run();
      if (el('notice').textContent === message) notice('');
      return true;
    } catch (error) {
      reset();
      const lost = error.message === 'Failed to fetch' || error.message.includes('重新打开插件');
      notice(lost ? '无法连接本机服务，请重新打开插件。' : error.message);
      if (lost) el('retry').hidden = false;
      return false;
    } finally { controls.forEach(c => { c.disabled = false; }); }
  }
  async function preview() {
    const plan = await api('preview');
    ticket = plan.confirmation;
    el('summary').textContent = '预计修改 ' + plan.files.length + ' 个文件，共 ' + plan.count + ' 处';
    el('files').replaceChildren(...plan.files.map(file => {
      const item = document.createElement('li');
      item.textContent = file;
      return item;
    }));
    el('filelist').hidden = el('apply').hidden = false;
    el('preview').hidden = true;
    el('apply').textContent = '应用' + language(locale());
    el('hint').textContent = '请完全退出 Kiro 后再应用，完成后从原来的入口打开即可。';
  }
  function confirm(next) {
    action = next;
    const restore = action === 'restore';
    el('heading').textContent = restore ? '还原 Kiro 程序文件？' : '应用' + language(locale()) + '？';
    el('explain').textContent = restore ?
      '请先完全退出 Kiro。还原仅覆盖有备份的程序文件，保留扩展和显示语言。' :
      '请先完全退出 Kiro。安装器会备份并修改程序文件，安装扩展、移除同语言冲突包，并设置显示语言。';
    el('accept').textContent = restore ? '确认还原' : '确认应用';
    el('confirm').showModal();
  }
  el('reload').onclick = () => task('正在检查…', refresh);
  el('locale').onchange = () => { reset(); notice(''); };
  el('preview').onclick = async () => {
    if (await task('正在核对程序文件…', preview)) el('apply').focus();
  };
  el('apply').onclick = () => confirm('install');
  el('restore').onclick = async () => {
    await task('正在核对备份…', async () => { ticket = (await api('preview')).confirmation; });
    if (ticket) confirm('restore');
  };
  el('cancel').onclick = () => el('confirm').close();
  el('accept').onclick = () => {
    el('confirm').close();
    task('正在处理，请勿启动 Kiro…', async () => {
      await api(action);
      await refresh();
      notice(action === 'restore' ? '已还原程序文件。显示语言可在 Kiro 中另行切换。' : '语言包已应用。请重新打开 Kiro。');
    });
  };
  task('正在读取本机安装…', refresh);
})();
