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
    render();
  } catch (e) {
    $('status').textContent = '判讀失敗：' + e.message;
  } finally { URL.revokeObjectURL(url); }
}

function render() {
  const v = judge(state.lit);
  $('result').hidden = false;
  $('card').className = 'card ' + v.level;
  $('title').textContent = v.title;
  $('text').textContent = v.text;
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
