// 由亮燈清單推出評級與白話說明。純函式，瀏覽器與 Node 共用。
// 級別：S（全功能）、A+（單對高速）、A（能充電也能傳檔）、B（只能充電）、C（供電有問題）。
(function (root) {
  const LEVEL = { S: 'good', 'A+': 'good', A: 'good', B: 'warn', C: 'bad', '?': 'warn' };
  const TAG = {
    S: '全能王者', 'A+': '高速好手', A: '日常主力', B: '充電專用', C: '準備退役', '?': '沒測到'
  };

  function judge(lit, unsure = new Set()) {
    const has = n => lit.has(n);
    const any = (...n) => n.some(has);
    const net = [1,2,3,4,5,6,7,8].filter(i => has('N' + i));
    const usbNames = [...lit].filter(n => /^[AB]\d/.test(n));
    if (net.length && !usbNames.length) return network(net);

    if (!usbNames.length && !has('SH')) return out('?', '一顆燈都沒亮',
      ['多半是測試板沒電，或線的兩頭沒插到底', '先拿一條確定是好的線試；好線也不亮就是板子沒電'], []);

    const gnd = any('A1','A12','B1','B12'), vbus = any('A4','A9','B4','B9');
    const dp = any('A6','B6'), dn = any('A7','B7');
    const cc = any('A5','B5'), sbu = any('A8','B8'), shell = has('SH');
    const fast = [['A2','A3','B10','B11'], ['A10','A11','B2','B3']].map(g => g.filter(has).length);
    const rows = [
      ['供電', gnd && vbus ? '通' : '不通'],
      ['傳資料', dp && dn ? '通' : (dp || dn ? '只通一半' : '沒有')],
      ['高速線芯', fast[0] + fast[1] === 0 ? '沒有' : `${fast[0] + fast[1]} / 8 條`],
      ['C 口偵測線 CC', cc ? '通' : '沒亮'],
      ['接螢幕用 SBU', sbu ? '通' : '沒有'],
      ['金屬屏蔽', shell ? '有接' : '沒接']
    ];

    if (!gnd || !vbus) {
      // 供電腳只是微亮（黃框）＝接觸不穩，比完全不亮更像「時好時壞」
      const shaky = ['A1','A12','B1','B12','A4','A9','B4','B9'].some(n => unsure.has(n));
      return out('C', shaky ? '供電不穩' : '供電不通',
        [shaky ? '供電腳只有微弱的光，充電會時好時壞' : '連充電的線路都沒接通',
         '不建議使用，可以淘汰'], rows);
    }
    if (dp !== dn) return out('B', '資料線壞了一根',
      ['可以充電', '傳檔會失敗，手把、鍵盤也不能用'], rows);
    if (!dp) return out('B', '只能充電',
      ['可以充電', '不能傳檔案、不能接手把或鍵盤'], rows);

    const full = fast.filter(c => c === 4).length, partial = fast.some(c => c > 0 && c < 4);
    const note = cc ? [] : ['沒亮 CC：USB-A 轉 C 的線屬正常；兩頭都是 C 的線，可能少偵測線'];
    if (full === 2) return out('S', '全功能高速線', [
      '充電、傳檔都行，高速資料兩對全通',
      sbu ? '接螢幕的線芯也齊（SBU 有亮）' : '適合外接 SSD 大量搬檔'
    ].concat(note), rows);
    if (full === 1) return out('A+', '高速線（USB 3）', [
      '充電、傳檔都行，有一對高速線芯',
      '適合接外接硬碟大量搬檔',
      '不是全功能，接螢幕、跑滿速不保證'
    ].concat(note), rows);
    return out('A', partial ? '一般線，高速線芯有缺' : '一般線（USB 2.0）', [
      '充電、傳檔都行；手把、鍵盤滑鼠也可以',
      partial ? '高速線芯只通一部分，當一般線用' : '不適合外接 SSD 大量搬檔，也不能接螢幕'
    ].concat(note), rows);
  }

  function network(net) {
    const rows = [['亮的線芯', net.join('、')]];
    if (net.length === 8) return out('S', '網路線八芯全通',
      ['千兆網路沒問題', '這種看燈法抓不出線序接錯'], rows);
    if (net.join() === '1,2,3,6') return out('B', '百兆網路線',
      ['只有四芯，最快 100Mbps', '日常上網夠用，跑不到千兆'], rows);
    const lost = [1,2,3,4,5,6,7,8].filter(i => !net.includes(i));
    return out('C', '網路線有斷線', [`第 ${lost.join('、')} 芯不通`, '水晶頭重壓或換一條'], rows);
  }

  function out(grade, title, bullets, rows) {
    return { grade, level: LEVEL[grade], title, tag: TAG[grade], bullets, rows };
  }

  root.judge = judge;
  if (typeof module !== 'undefined') module.exports = judge;
})(typeof window !== 'undefined' ? window : globalThis);
