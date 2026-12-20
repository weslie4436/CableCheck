// 由亮燈清單推出白話結論。純函式，瀏覽器與 Node 共用。
(function (root) {
  function judge(lit) {
    const has = n => lit.has(n);
    const any = (...n) => n.some(has);
    const net = [1,2,3,4,5,6,7,8].filter(i => has('N' + i));
    const usbNames = [...lit].filter(n => /^[AB]\d/.test(n));
    if (net.length && !usbNames.length) return network(net);

    if (!usbNames.length && !has('SH')) return out('warn', '一顆燈都沒亮',
      '多半是測試板沒電，或線的兩頭沒插到底。先拿一條確定是好的線試；好線也不亮就是板子沒電。', []);

    const gnd = any('A1','A12','B1','B12'), vbus = any('A4','A9','B4','B9');
    const dp = any('A6','B6'), dn = any('A7','B7');
    const cc = any('A5','B5'), sbu = any('A8','B8'), shell = has('SH');
    const fast = [['A2','A3','B10','B11'], ['A10','A11','B2','B3']].map(g => g.filter(has).length);
    const rows = [
      ['供電', gnd && vbus ? '通' : '不通'],
      ['傳資料', dp && dn ? '通' : (dp || dn ? '只通一半' : '沒有')],
      ['高速線芯', fast[0] + fast[1] === 0 ? '沒有' : `${fast[0] + fast[1]} 條`],
      ['C 口偵測線 CC', cc ? '通' : '沒亮'],
      ['接螢幕用 SBU', sbu ? '通' : '沒有'],
      ['金屬屏蔽', shell ? '有接' : '沒接']
    ];

    if (!gnd || !vbus) return out('bad', '這條線有問題：供電不通',
      '連充電的線路都沒接通。重插一次再拍；還是一樣就可以淘汰了。', rows);
    if (dp !== dn) return out('bad', '這條線有問題：資料線斷一根',
      '可以充電，但傳資料會失敗。扭一扭接頭確認，建議換掉。', rows);
    if (!dp) return out('warn', '只能充電的線',
      '可以充電，不能傳檔案、不能接手把或鍵盤。', rows);

    const full = fast.filter(c => c === 4).length, partial = fast.some(c => c > 0 && c < 4);
    const note = cc ? '' : '沒亮 CC：如果是 USB-A 轉 C 的線屬正常；如果兩頭都是 C，這條少了偵測線，建議別用。';
    if (partial) return out('bad', '高速線芯只通一部分',
      '可能有斷線，或照片沒拍清楚。正對著板子重拍一次；結果一樣的話，這條只能當一般線用。' + note, rows);
    if (full === 2) return out('good', '全功能高速線',
      '充電、高速傳檔都可以' + (sbu ? '，接螢幕的線芯也有。' : '。') + '實際速度要看線的標示。' + note, rows);
    if (full === 1) return out('good', '高速線（USB 3 以上）',
      '適合接外接硬碟大量搬檔。實際速度要看線的標示。' + note, rows);
    return out('good', '正常的一般線（USB 2.0）',
      '充電、手把、鍵盤滑鼠、偶爾傳小檔都可以。不適合外接 SSD 大量搬檔，也不能接螢幕。' + note, rows);
  }

  function network(net) {
    const rows = [['亮的線芯', net.join('、')]];
    if (net.length === 8) return out('good', '網路線八芯全通', '沒看到斷線。這種看燈法抓不出線序接錯。', rows);
    if (net.join() === '1,2,3,6') return out('warn', '百兆網路線', '只有四芯，最快 100Mbps。', rows);
    const lost = [1,2,3,4,5,6,7,8].filter(i => !net.includes(i));
    return out('bad', '網路線有斷線', `第 ${lost.join('、')} 芯不通。水晶頭重壓或換一條。`, rows);
  }

  function out(level, title, text, rows) { return { level, title, text, rows }; }

  root.judge = judge;
  if (typeof module !== 'undefined') module.exports = judge;
})(typeof window !== 'undefined' ? window : globalThis);
