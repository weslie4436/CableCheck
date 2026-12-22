// 由亮燈清單決定這條線「留／丟／試」。給完全不懂電腦的家人看，一個字加一句話。純函式，瀏覽器與 Node 共用。
// 丟了收不回來，所以拿不準的一律不說丟。
(function (root) {
  const KEEP = line => ({ level: 'good', word: '留', line });
  const TOSS = line => ({ level: 'bad', word: '丟', line });
  const TRY = { level: 'warn', word: '試', line: '拿去充手機。\n充得進去，留。\n充不進去，丟。' };
  const NONE = { level: 'none', word: '沒亮燈', line: '兩頭插緊，再拍一次。\n還是不亮就丟。' };
  const BROKEN = '裡面斷了。';

  function judge(lit) {
    const any = (...n) => n.some(x => lit.has(x));
    const usb = [...lit].some(n => /^[AB]\d/.test(n)) || lit.has('SH');
    const net = [1,2,3,4,5,6,7,8].filter(i => lit.has('N' + i));
    if (!usb) return net.length ? network(net) : NONE;

    const power = any('A1','A12','B1','B12') && any('A4','A9','B4','B9');
    const dp = any('A6','B6'), dn = any('A7','B7');
    // iPhone（Lightning）線的接頭有晶片擋在供電線上，供電燈會偏暗或不亮，線其實可能是好的。
    if (!power) return dp && dn ? TRY : TOSS(BROKEN);
    if (dp !== dn) return TOSS(BROKEN);
    if (!dp) return TOSS('只能充電，不能傳資料。');
    const fast = [['A2','A3','B10','B11'], ['A10','A11','B2','B3']].some(g => g.every(n => lit.has(n)));
    return fast ? { level: 'good', word: '必留', line: '好線。\n能充電，傳資料特別快。' } : KEEP('普通線。\n能充電，能傳資料。');
  }

  function network(net) {
    if (net.length === 8) return KEEP('網路線，正常。');
    return TOSS(net.join() === '1,2,3,6' ? '舊網路線，速度慢。' : BROKEN);
  }

  root.judge = judge;
  if (typeof module !== 'undefined') module.exports = judge;
})(typeof window !== 'undefined' ? window : globalThis);
