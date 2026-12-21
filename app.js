const $ = id => document.getElementById(id);
let state = null;

const ready = new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js';
  s.async = true;
  s.onload = () => initDetector().then(ok, no);
  s.onerror = () => no(new Error('影像元件下載失敗，檢查網路後重新整理'));
  document.head.appendChild(s);
});
ready.then(() => { if (!state) $('status').textContent = '準備好了'; },
           e => { $('status').textContent = e.message; });

async function handle(file) {
  if (!file) return;
  $('result').hidden = true;
  $('status').textContent = '判讀中…（第一次要等影像元件下載）';
  const url = URL.createObjectURL(file);
  try {
    await ready;
    const img = await loadImage(url);
    await new Promise(r => setTimeout(r, 30));   // 讓「判讀中」先畫出來
    const r = detect(img);
    if (!r) { $('status').textContent = '照片裡認不出測試板。正對著板子拍、整塊入鏡、避免反光。'; return; }
    state = {
      ...r,
      lit: new Set(Object.keys(r.scores).filter(n => r.scores[n] >= LIT)),
      unsure: new Set(Object.keys(r.scores).filter(n => r.scores[n] >= UNSURE && r.scores[n] < LIT))
    };
    $('status').textContent = '';
    state.rec = {
      id: Date.now(), note: '',
      photo: Hist.jpeg(toCanvas(img, 1600), 1600, 0.85),   // 原照片，之後重跑判讀用
      board: Hist.jpeg(state.board, 1200, 0.85),
      auto: [...state.lit].sort(), unsure: [...state.unsure].sort()
    };
    $('note').value = '';
    render();
  } catch (e) {
    $('status').textContent = '判讀失敗：' + e.message;
  } finally { URL.revokeObjectURL(url); }
}

async function save(v) {
  const r = state.rec, now = [...state.lit].sort();
  r.final = now; r.edited = r.auto.join() !== now.join();
  r.level = v.level; r.grade = v.grade; r.title = v.grade + '｜' + v.title; r.note = $('note').value;
  r.ua = navigator.userAgent; r.rev = (r.rev || 0) + 1;
  try { await Hist.put(r); showHistory(); Sync.soon(); } catch (e) { $('status').textContent = '紀錄存不進去：' + e.message; }
}

function render() {
  const v = judge(state.lit, state.unsure);
  save(v);
  $('result').hidden = false;
  $('card').className = 'card g' + v.grade.replace('+', 'p').replace('?', 'Q');
  $('grade').textContent = v.grade;
  $('tag').textContent = v.tag;
  $('title').textContent = v.title;
  $('bullets').replaceChildren(...v.bullets.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('rows').replaceChildren(...v.rows.flatMap(([k, val]) => {
    const a = document.createElement('dt'), b = document.createElement('dd');
    a.textContent = k; b.textContent = val; return [a, b];
  }));
  $('unsure').hidden = !state.unsure.size;
  const c = $('board'), x = c.getContext('2d');
  c.width = state.board.width; c.height = state.board.height;
  x.drawImage(state.board, 0, 0);
  x.lineWidth = 4;
  for (const [name, [px, py]] of Object.entries(state.layout.leds)) {
    const on = state.lit.has(name), maybe = state.unsure.has(name);
    if (!on && !maybe) continue;
    x.strokeStyle = on ? '#3dff7a' : '#ffd23d';
    x.strokeRect(px - 20, py - 14, 40, 28);
  }
}

// 認錯的燈可以自己點掉或點亮
$('board').addEventListener('click', e => {
  const c = $('board'), box = c.getBoundingClientRect();
  const x = (e.clientX - box.left) * c.width / box.width, y = (e.clientY - box.top) * c.height / box.height;
  const [name, d] = Object.entries(state.layout.leds)
    .map(([n, [px, py]]) => [n, Math.hypot(px - x, py - y)])
    .sort((a, b) => a[1] - b[1])[0];
  if (d > 40) return;
  state.unsure.delete(name);
  state.lit.has(name) ? state.lit.delete(name) : state.lit.add(name);
  render();
});

for (const id of ['shoot', 'pick'])
  $(id).addEventListener('change', e => { handle(e.target.files[0]); e.target.value = ''; });

$('note').addEventListener('change', () => state && save(judge(state.lit, state.unsure)));

const fmt = id => new Date(id).toLocaleString('zh-TW', { hour12: false, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
async function showHistory() {
  const all = await Hist.all();
  $('histTitle').textContent = `紀錄（${all.length} 筆）`;
  $('hist').replaceChildren(...all.map(r => {
    const li = document.createElement('li'), im = document.createElement('img'), t = document.createElement('div'), b = document.createElement('button');
    im.src = r.board; li.className = r.level;
    t.textContent = `${fmt(r.id)}　${r.title}${r.edited ? '（手動改過）' : ''}${r.note ? '　' + r.note : ''}`;
    b.textContent = '刪'; b.onclick = async () => { await Hist.del(r.id); showHistory(); };
    li.append(im, t, b); return li;
  }));
}
$('export').addEventListener('click', async () => {
  const blob = new Blob([JSON.stringify(await Hist.all())], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'cablecheck-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
showHistory();
Sync.run();
