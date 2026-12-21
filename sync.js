// 把還沒送過的紀錄送回家裡電腦。家裡連不上就留著，下次開啟或切回來再送。
const Sync = (() => {
  let running = false, again = false, timer;
  const dirty = r => !(r.sent && r.sent === (r.rev || 1));

  // 隧道網址會變，每次都重讀 config.js，不吃快取
  async function origin() {
    try {
      const t = await (await fetch('config.js?t=' + Date.now(), { cache: 'no-store' })).text();
      const m = t.match(/VAULT_ORIGIN\s*=\s*"(https:\/\/[^"]+)"/);
      return m ? m[1] : '';
    } catch (e) { return ''; }
  }
  async function post(base, r) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
    try {
      const { sent, rev, ...body } = r;
      const res = await fetch(base + '/api/runs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: ctl.signal
      });
      return res.ok;
    } catch (e) { return false; } finally { clearTimeout(t); }
  }
  function show(all, failed) {
    const left = all.filter(dirty).length, el = document.getElementById('syncState');
    if (!el) return;
    el.textContent = !all.length ? '' :
      left === 0 ? '全部已存回家裡電腦。' :
      failed ? `還有 ${left} 筆沒送到家裡電腦（連不上），下次打開會自動再送。` : `正在送回家裡電腦…剩 ${left} 筆`;
  }
  async function run() {
    if (running) { again = true; return; }
    running = true;
    try {
      let all = await Hist.all();
      if (!all.some(dirty)) { show(all, false); return; }
      show(all, false);
      const base = await origin();
      let failed = !base;
      for (const r of failed ? [] : all.filter(dirty)) {
        const rev = r.rev || 1;
        if (!await post(base, r)) { failed = true; break; }
        if (typeof state !== 'undefined' && state && state.rec && state.rec.id === r.id) {
          state.rec.sent = rev; await Hist.put(state.rec);      // 畫面上那筆：改記憶體裡的同一份
        } else { r.rev = rev; r.sent = rev; await Hist.put(r); }
        show(await Hist.all(), false);
      }
      show(await Hist.all(), failed);
    } finally {
      running = false;
      if (again) { again = false; run(); }
    }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
  return { run, soon: () => { clearTimeout(timer); timer = setTimeout(run, 1200); } };
})();
