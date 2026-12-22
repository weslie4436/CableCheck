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
ready.then(() => { if (!state) $('status').textContent = ''; },
           e => { $('status').textContent = e.message; });

function show(v) {          // v 為 null 表示回到「還沒拍」
  document.body.className = v ? 'show ' + v.level : '';
  $('word').textContent = v ? v.word : '';
  $('word').className = !v || v.word.length < 2 ? '' : v.word.length === 2 ? 'two' : 'long';
  $('line').textContent = v ? v.line : '';
  $('shootText').textContent = !v ? '拍照' : v.level === 'none' ? '再拍一次' : '拍下一條';
}

async function handle(file) {
  if (!file) return;
  state = null; $('mine').hidden = true;
  show(null); $('status').textContent = '看一下…';
  const url = URL.createObjectURL(file);
  try {
    await ready;
    const img = await loadImage(url);
    await new Promise(r => setTimeout(r, 30));   // 讓「看一下」先畫出來
    const r = detect(img);
    $('status').textContent = '';
    if (!r) { show({ level: 'none', word: '看不清楚', line: '整塊板子都要拍進去，\n再拍一次。' }); return; }
    const names = Object.keys(r.scores);
    state = {
      ...r,
      lit: new Set(names.filter(n => r.scores[n] >= LIT)),
      unsure: new Set(names.filter(n => r.scores[n] >= UNSURE && r.scores[n] < LIT))
    };
    state.rec = {
      id: Date.now(), note: '',
      photo: Hist.jpeg(toCanvas(img, 1600), 1600, 0.85),   // 原照片，之後重跑判讀用
      board: Hist.jpeg(state.board, 1200, 0.85),
      auto: [...state.lit].sort(), unsure: [...state.unsure].sort()
    };
    $('note').value = '';
    render();
    scrollTo(0, 0);
  } catch (e) {
    show(null); $('status').textContent = '沒有成功，再拍一次。（' + e.message + '）';
  } finally { URL.revokeObjectURL(url); }
}

async function save(v) {
  const r = state.rec, now = [...state.lit].sort();
  r.final = now; r.edited = r.auto.join() !== now.join();
  r.level = v.level; r.title = v.word + '｜' + v.line.replace(/\n/g, ''); r.note = $('note').value;
  r.ua = navigator.userAgent; r.rev = (r.rev || 0) + 1;
  try { await Hist.put(r); showHistory(); Sync.soon(); } catch (e) { $('syncState').textContent = '紀錄存不進去：' + e.message; }
}

function render() {
  const v = judge(state.lit);
  save(v); show(v);
  $('mine').hidden = false;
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

$('note').addEventListener('change', () => state && save(judge(state.lit)));

const fmt = id => new Date(id).toLocaleString('zh-TW', { hour12: false, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
async function showHistory() {
  const all = await Hist.all();
  $('histTitle').textContent = `紀錄（${all.length} 筆）`;
  $('hist').replaceChildren(...all.map(r => {
    const v = judge(new Set(r.final));          // 用現在的規則重算，舊紀錄才不會留著錯的結論
    const li = document.createElement('li'), im = document.createElement('img'), w = document.createElement('b'), t = document.createElement('div'), b = document.createElement('button');
    im.src = r.board; im.alt = ''; li.className = v.level; w.textContent = v.word;
    t.textContent = `${fmt(r.id)}${r.note ? '　' + r.note : ''}`;
    b.textContent = '刪'; b.onclick = async () => { await Hist.del(r.id); showHistory(); };
    li.append(w, im, t, b); return li;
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
