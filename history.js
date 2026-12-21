// 判讀紀錄：存在這台裝置的 IndexedDB，不上傳。照片留著，之後才能拿判錯的來檢討。
const Hist = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('cablecheck', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('runs', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((ok, no) => {
      const t = db.transaction('runs', mode), s = t.objectStore('runs'), q = fn(s);
      t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error);
    });
  };
  const jpeg = (canvas, side, quality) => {
    const s = Math.min(1, side / Math.max(canvas.width, canvas.height));
    const c = document.createElement('canvas');
    c.width = Math.round(canvas.width * s); c.height = Math.round(canvas.height * s);
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', quality);
  };
  return {
    jpeg,
    put: rec => tx('readwrite', s => s.put(rec)),
    del: id => tx('readwrite', s => s.delete(id)),
    clear: () => tx('readwrite', s => s.clear()),
    all: async () => ((await tx('readonly', s => s.getAll())) || []).sort((a, b) => b.id - a.id)
  };
})();
