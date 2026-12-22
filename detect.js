// 在照片裡找到測試板、拉正，逐顆量藍光。需要 OpenCV.js。
// 視窗內藍色像素數的門檻。供電與資料腳決定留或丟，照片偏暗時會被漏認，所以門檻另外訂：
// 2026-12-21 的 34 張 USB 照片裡，真的亮最低 219，iPhone 線那種微亮最高 123。
const MAIN = /^(A1|A12|B1|B12|A4|A9|B4|B9|A6|A7|B6|B7)$/;
const litAt = n => MAIN.test(n) ? 170 : 300, unsureAt = n => MAIN.test(n) ? 60 : 230;
let cv_, layout, tplKp, tplDes, orb;

function loadImage(src) {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i); i.onerror = () => no(new Error('這張照片打不開'));
    i.src = src;
  });
}
function toCanvas(img, maxSide) {
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function features(canvas) {
  const rgba = cv_.imread(canvas), gray = new cv_.Mat(), mask = new cv_.Mat();
  cv_.cvtColor(rgba, gray, cv_.COLOR_RGBA2GRAY);
  const kp = new cv_.KeyPointVector(), des = new cv_.Mat();
  orb.detectAndCompute(gray, mask, kp, des);
  gray.delete(); mask.delete();
  return { rgba, kp, des };
}

async function initDetector() {
  let c = window.cv;
  if (c instanceof Promise) c = await c;
  else if (!c.Mat) await new Promise(ok => { c.onRuntimeInitialized = ok; });
  if (c.then) delete c.then;   // OpenCV.js 的模組本身是 thenable
  cv_ = c;
  orb = new cv_.ORB(6000);
  layout = await (await fetch('layout.json?v=5')).json();
  const f = features(toCanvas(await loadImage('template.jpg?v=5'), 4000));
  tplKp = f.kp; tplDes = f.des; f.rgba.delete();
}

// 回傳 {board: 拉正後的 canvas, scores}；找不到板子回傳 null
function detect(img) {
  const f = features(toCanvas(img, 1600));
  const bf = new cv_.BFMatcher(cv_.NORM_HAMMING), matches = new cv_.DMatchVectorVector();
  const free = [f.rgba, f.kp, f.des, bf, matches];
  try {
    if (!f.des.rows) return null;
    bf.knnMatch(f.des, tplDes, matches, 2);
    const from = [], to = [];
    for (let i = 0; i < matches.size(); i++) {
      const m = matches.get(i);
      if (m.size() > 1 && m.get(0).distance < 0.8 * m.get(1).distance) {
        const p = f.kp.get(m.get(0).queryIdx).pt, q = tplKp.get(m.get(0).trainIdx).pt;
        from.push(p.x, p.y); to.push(q.x, q.y);
      }
    }
    const n = from.length / 2;
    if (n < 25) return null;
    const src = cv_.matFromArray(n, 1, cv_.CV_32FC2, from), dst = cv_.matFromArray(n, 1, cv_.CV_32FC2, to);
    const mask = new cv_.Mat(), H = cv_.findHomography(src, dst, cv_.RANSAC, 4, mask);
    free.push(src, dst, mask, H);
    if (H.empty() || cv_.countNonZero(mask) < 25) return null;
    const warped = new cv_.Mat(); free.push(warped);
    cv_.warpPerspective(f.rgba, warped, H, new cv_.Size(layout.w, layout.h));
    const board = document.createElement('canvas');
    cv_.imshow(board, warped);
    return { board, scores: measure(board), layout };
  } finally { free.forEach(m => m.delete()); }
}

function measure(board) {
  const ctx = board.getContext('2d'), scores = {};
  for (const [name, [x, y]] of Object.entries(layout.leds)) {
    const d = ctx.getImageData(Math.round(x) - 17, Math.round(y) - 11, 35, 23).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] - Math.max(d[i], d[i + 1]) > 90) n++;
    scores[name] = n;
  }
  return scores;
}
