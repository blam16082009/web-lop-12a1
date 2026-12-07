/* ============================================================
   CHẾ ĐỘ GIÁNG SINH — port từ cc.py (pygame) sang canvas
   Không đụng tới script.js / style.css cũ.
   Luồng: bấm nút 🎄 → bảng ASCII chạy ~11s → mờ dần xuống làm nền
          + tuyết rơi + dây đèn nhấp nháy. Bấm lần nữa để tắt.
   ============================================================ */
(function () {
'use strict';
var COLS = 116, ROWS = 64, CW = 8, CH = 12, INTRO = 11.5;   // giây chạy ở bảng trước khi hạ xuống làm nền

function ENGINE() {
var COLS = 116, ROWS = 64, CW = 8, CH = 12, N = COLS * ROWS;   // khai báo lại trong engine để worker tự chạy độc lập
var FUR = '.,:;~=+*#', TREE = '/\\^*+#@';
var FONT = '12px Consolas,"DejaVu Sans Mono",Menlo,monospace';

/* ---------- lưới ký tự ---------- */
var ch = new Array(N), col = new Float32Array(N * 3), lt = new Float32Array(N * 3);
function clear() { ch.fill(' '); col.fill(0); lt.fill(0); }
function put(c, r, s, k) {
  var ic = Math.round(c), ir = Math.round(r);
  if (ic < 0 || ic >= COLS || ir < 0 || ir >= ROWS) return;
  var i = ir * COLS + ic; ch[i] = s; col[i * 3] = k[0]; col[i * 3 + 1] = k[1]; col[i * 3 + 2] = k[2];
}
function str(c, r, t, k) { for (var i = 0; i < t.length; i++) if (t[i] !== ' ') put(c + i, r, t[i], k); }
function sc(k, f) { return [k[0] * f, k[1] * f, k[2] * f]; }
function mod(a, b) { return ((a % b) + b) % b; }
var LUT = []; for (var q0 = 0; q0 <= 256; q0++) LUT.push(Math.pow(1 - q0 / 256, 2.2));
function glow(cx, cy, R, k, it) {
  var c0 = Math.max(0, Math.trunc(cx - R * 1.6)), c1 = Math.min(COLS - 1, Math.trunc(cx + R * 1.6));
  var r0 = Math.max(0, Math.trunc(cy - R)), r1 = Math.min(ROWS - 1, Math.trunc(cy + R));
  for (var y = r0; y <= r1; y++) for (var x = c0; x <= c1; x++) {
    var dx = (x - cx) * 0.68, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
    if (d < R) { var f = LUT[(d / R * 256) | 0] * it, i = (y * COLS + x) * 3; lt[i] += f * k[0]; lt[i + 1] += f * k[1]; lt[i + 2] += f * k[2]; }
  }
}

/* ---------- dữ liệu cảnh ---------- */
var RED = [240, 50, 60], ORG = [255, 135, 35];
var ORN = [[-2,16,RED],[3,18,ORG],[-5,22,ORG],[1,23,RED],[6,24,RED],[-8,28,RED],[-2,29,ORG],[4,28,RED],[9,30,ORG],[-10,35,ORG],[-4,36,RED],[2,35,RED],[8,36,ORG],[12,38,RED],[-12,43,RED],[-6,44,ORG],[0,43,RED],[6,44,ORG],[13,45,RED]];
var BULB = [[41,41,[255,65,75]],[45,43,[255,200,50]],[49,44,[65,230,130]],[53,44,[75,185,255]],[57,43,[235,105,255]],[61,41,[255,75,85]],[64,44,[255,200,50]],[67,48,[65,230,130]],[70,52,[75,185,255]],[74,54,[255,75,85]]];
var BANNER = [
  "  __  __                         ",
  " |  \\/  | ___ _ __ _ __ _   _    ",
  " | |\\/| |/ _ \\ '__| '__| | | |   ",
  " | |  | |  __/ |  | |  | |_| |   ",
  " |_|  |_|\\___|_|  |_|   \\__, |   ",
  "   ____ _          _    |___/    ",
  "  / ___| |__  _ __(_)___| |_ _ __ ___   __ _ ___ ",
  " | |   | '_ \\| '__| / __| __| '_ ` _ \\ / _` / __|",
  " | |___| | | | |  | \\__ \\ |_| | | | | | (_| \\__ \\",
  "  \\____|_| |_|_|  |_|___/\\__|_| |_| |_|\\__,_|___/"
];
var SNOW = [], i0;
for (i0 = 0; i0 < 75; i0++) SNOW.push([5 + Math.random() * 37, 4 + Math.random() * 30, 2.5 + Math.random() * 3.5, Math.random() * 6.283, '*.+·'[Math.floor(Math.random() * 4)]]);
var OUT = (function () {   // đường viền mèo cho tia sao băng vẽ nét
  var p = [], cx = 51, i, t;
  for (i = 0; i < 14; i++) { t = i / 13; p.push([cx - 14 + t * 4, 24 - t * 8]); }
  for (i = 0; i < 12; i++) { t = i / 11; p.push([cx - 10 + t * 5, 16 + t * 5]); }
  for (i = 0; i < 12; i++) { t = i / 11; p.push([cx - 5 + t * 10, 21]); }
  for (i = 0; i < 12; i++) { t = i / 11; p.push([cx + 5 + t * 5, 21 - t * 5]); }
  for (i = 0; i < 14; i++) { t = i / 13; p.push([cx + 10 + t * 4, 16 + t * 8]); }
  for (i = 0; i < 24; i++) { t = i / 23; p.push([cx + 14 + Math.sin(t * Math.PI) * 3, 24 + t * 28]); }
  for (i = 0; i < 22; i++) { t = i / 21; p.push([cx + 15 + t * 14, 53 - Math.sin(t * Math.PI * 1.2) * 8]); }
  for (i = 0; i < 28; i++) { t = i / 27; p.push([cx + 14 - t * 28, 54]); }
  for (i = 0; i < 24; i++) { t = i / 23; p.push([cx - 14 - Math.sin(t * Math.PI) * 3, 52 - t * 28]); }
  return p;
})();

/* ---------- vẽ cảnh ở thời điểm t (giây) ---------- */
function draw(t) {
  clear();
  var sp = Math.min(1, t / 2.3), sf = Math.max(0, Math.min(1, (t - 2.1) / 1.8)), bf = Math.max(0, Math.min(1, (t - 9.2) / 1.5));
  var x, y, k, i, dx, dy, d;
  var wx0 = 4, wy0 = 3, wx1 = 43, wy1 = 35, tx = 92, sy0 = 9, cx = 51;

  if (sf > 0.01) {
    /* sàn gỗ */
    for (y = 52; y < ROWS; y++) for (x = 0; x < COLS; x++) {
      var pl = (x + (y % 2) * 9) % 18 === 0, b = (pl || y === 52) ? 52 : 34;
      put(x, y, pl ? '|' : (y === 52 ? '=' : '-'), [b * sf, b * 0.78 * sf, b * 0.65 * sf]);
    }
    /* cửa sổ */
    for (y = wy0 + 1; y < wy1; y++) for (x = wx0 + 1; x < wx1; x++) put(x, y, '.', [10 * sf, 15 * sf, (26 + (y - wy0) * 0.8) * sf]);
    for (x = wx0 + 1; x < wx1; x++) {
      var hill = Math.trunc(29 + Math.sin(x * 0.16) * 1.8);
      for (y = hill; y < wy1; y++) put(x, y, y === hill ? '~' : ':', [130 * sf, 150 * sf, 185 * sf]);
    }
    [[10, 27, 6, 4], [27, 26, 7, 4]].forEach(function (h, idx) {
      for (var a = 0; a < h[3]; a++) for (var c = 0; c < h[2]; c++) put(h[0] + c, h[1] + a, '#', [42 * sf, 38 * sf, 55 * sf]);
      var fl = 0.8 + 0.2 * Math.sin(t * 4.5 + idx * 2);
      put(h[0] + 2, h[1] + 2, '■', [255 * fl * sf, 195 * fl * sf, 85 * fl * sf]);
      glow(h[0] + 2, h[1] + 2, 4.5, [255, 190, 80], 0.4 * sf * fl);
    });
    SNOW.forEach(function (s) {
      var fx = wx0 + 1 + mod(s[0] + Math.sin(t * 1.3 + s[3]) * 1.8, wx1 - wx0 - 2);
      var fy = wy0 + 1 + mod(s[1] + t * s[2], wy1 - wy0 - 2);
      put(fx, fy, s[4], [225 * sf, 240 * sf, 255 * sf]);
    });
    var fc = [88 * sf, 68 * sf, 58 * sf];
    for (x = wx0; x <= wx1; x++) { put(x, wy0, '=', fc); put(x, wy1, '=', fc); put(x, 19, '-', fc); }
    for (y = wy0; y <= wy1; y++) { put(wx0, y, '|', fc); put(wx1, y, '|', fc); put(23, y, '|', fc); }
    glow(23, 19, 18, [85, 120, 195], 0.28 * sf);

    /* cây thông */
    for (y = 47; y < 53; y++) str(tx - 2, y, '|||||', [95 * sf, 58 * sf, 38 * sf]);
    for (y = 11; y < 47; y++) {
      var pr = (y - 11) / 36, hw = Math.trunc(1 + pr * 17.5 + ((y - 11) % 6) * 0.55);
      for (dx = -hw; dx <= hw; dx++) {
        x = tx + dx;
        var c = dx === -hw ? '/' : dx === hw ? '\\' : TREE[(x * 5 + y * 11) % TREE.length];
        var ef = Math.abs(dx) / (hw + 1), cc = ef > 0.82 ? [68, 180, 96] : ef > 0.45 ? [34, 132, 68] : [20, 88, 46];
        put(x, y, c, sc(cc, sf));
      }
    }
    for (y = 12; y < 46; y++) {
      var hw2 = Math.trunc(1 + ((y - 11) / 36) * 16.5), gx = tx + Math.trunc(Math.sin(y * 0.62 - t * 1.4) * (hw2 * 0.85));
      var pu = 0.65 + 0.35 * Math.sin(t * 5.5 + y * 0.7);
      put(gx, y, pu > 0.82 ? '*' : 'o', [255 * pu * sf, 215 * pu * sf, 105 * pu * sf]);
      glow(gx, y, 4, [255, 205, 95], 0.25 * pu * sf);
    }
    ORN.forEach(function (o) { put(tx + o[0], o[1], '@', sc(o[2], sf)); glow(tx + o[0], o[1], 2.8, o[2], 0.22 * sf); });
    var gy, gx2;
    for (gy = 49; gy < 54; gy++) for (gx2 = 74; gx2 < 83; gx2++) { var r1 = gx2 === 78 || gy === 51; put(gx2, gy, r1 ? '+' : '#', sc(r1 ? [255, 215, 70] : [215, 48, 62], sf)); }
    for (gy = 50; gy < 55; gy++) for (gx2 = 99; gx2 < 108; gx2++) { var r2 = gx2 === 103 || gy === 52; put(gx2, gy, r2 ? '+' : '%', sc(r2 ? [245, 65, 75] : [50, 175, 185], sf)); }
  }
  /* sao đỉnh cây */
  if (t > 1.9) {
    var sv = Math.min(1, (t - 1.9) / 0.8), spu = 0.85 + 0.15 * Math.sin(t * 6), scol = [255 * sv * spu, 225 * sv * spu, 80 * sv * spu];
    str(tx - 3, sy0, '--=★=--', scol); put(tx, sy0 - 1, '|', scol); put(tx, sy0 + 1, '|', scol);
    glow(tx, sy0, 13, [255, 215, 85], 0.85 * sv * spu);
  }

  if (sf > 0.01) {
    /* đuôi */
    var wag = Math.sin(t * 2.4) * 1.4;
    for (i = 0; i < 26; i++) {
      var u = i / 25, tx_p = cx + 12 + u * 15 + Math.sin(u * Math.PI * 1.25) * 3 + u * wag;
      var ty_p = 52 - Math.pow(u, 1.55) * 10.5 + Math.cos(u * Math.PI * 1.6) * 1.2, st = Math.floor(i / 3) % 2 === 1;
      for (dy = -1; dy <= 1; dy++) put(tx_p, ty_p + dy, st ? '~' : '#', sc(st ? [155, 145, 140] : [238, 236, 234], sf));
    }
    /* thân */
    for (y = 35; y < 54; y++) {
      var pg = (y - 35) / 18, hb = Math.trunc(8.5 + Math.sin(pg * Math.PI * 0.82) * 6.5);
      for (dx = -hb; dx <= hb; dx++) {
        x = cx + dx; var cch, ck;
        if (Math.abs(dx) >= hb - 1) { cch = dx < 0 ? '(' : ')'; ck = [195, 190, 188]; }
        else if (Math.abs(dx) >= hb - 4 && y % 3 === 0) { cch = '='; ck = [145, 138, 135]; }
        else { cch = FUR[(x * 3 + y * 7) % FUR.length]; ck = [242, 240, 238]; }
        put(x, y, cch, sc(ck, sf));
      }
    }
    var fo = [242 * sf, 240 * sf, 238 * sf]; str(cx - 8, 53, '(____)', fo); str(cx + 3, 53, '(____)', fo);
    /* đầu */
    for (y = 21; y < 36; y++) {
      var hh = Math.trunc(10 + Math.sin(((y - 21) / 14) * Math.PI) * 4.5);
      for (dx = -hh; dx <= hh; dx++) {
        x = cx + dx;
        var fm = y >= 22 && y <= 24 && (Math.abs(dx) === 0 || Math.abs(dx) === 3 || Math.abs(dx) === 4);
        var cs = y >= 27 && y <= 31 && Math.abs(dx) >= hh - 3 && y % 2 === 1;
        if (fm || cs) put(x, y, fm ? 'M' : '=', sc([135, 128, 125], sf));
        else put(x, y, FUR[(x * 5 + y * 3) % FUR.length], sc([245, 243, 242], sf));
      }
    }
    /* tai */
    for (var h = 0; h < 7; h++) {
      var w = 6 - h;
      for (dx = -w; dx <= w; dx++) {
        var inn = h >= 1 && Math.abs(dx) <= w - 2, ek = inn ? [245, 145, 170] : [215, 210, 208];
        put(cx - 9 + dx, 21 - h, inn ? '▲' : '#', sc(ek, sf)); put(cx + 9 + dx, 21 - h, inn ? '▲' : '#', sc(ek, sf));
      }
    }
    /* mắt (chớp / buồn ngủ) */
    var bc = t % 4.2, blink = bc > 3.85 && bc < 4.05, sleepy = bc > 2.4 && bc <= 3.85;
    [-1, 1].forEach(function (ed) {
      var ex = cx + ed * 6, ey = 27;
      if (blink) str(ex - 2, ey, '︶︶', sc([110, 105, 105], sf));
      else if (sleepy) str(ex - 2, ey, '◡◡', sc([55, 195, 145], sf));
      else for (var a = -1; a <= 1; a++) for (var b2 = -2; b2 <= 2; b2++) {
        if (Math.abs(b2) === 2 && Math.abs(a) === 1) continue;
        var spk = b2 === -1 && a === -1, pup = b2 === 0 && (a === 0 || a === 1);
        put(ex + b2, ey + a, spk ? '*' : '@', sc(spk ? [255, 255, 255] : pup ? [18, 25, 32] : [55, 205, 145], sf));
      }
    });
    put(cx, 30, '▼', sc([245, 135, 160], sf)); str(cx - 2, 31, '\\_/_/', sc([120, 110, 110], sf));
    var wc = sc([210, 210, 215], sf);
    str(cx - 18, 28, '---', wc); str(cx - 18, 30, '---', wc); str(cx + 16, 28, '---', wc); str(cx + 16, 30, '---', wc);
    var bw = sc([235, 42, 58], sf); str(cx - 5, 36, '►◄█►◄', bw); str(cx - 4, 37, '/   \\', bw);
    /* đèn nháy quanh mèo */
    BULB.forEach(function (bl, idx) {
      var tw = 0.6 + 0.4 * Math.sin(t * 6.5 + idx * 1.4);
      put(bl[0], bl[1], tw > 0.85 ? '*' : 'o', sc(bl[2], tw * sf)); glow(bl[0], bl[1], 5.5, bl[2], 0.5 * tw * sf);
    });
  }
  /* tia sao băng vẽ viền mèo */
  if (sp < 1) {
    var nd = Math.floor(OUT.length * sp);
    for (i = 0; i < nd; i++) { var br = Math.max(0.35, 1 - ((nd - i) / OUT.length) * 0.65); put(OUT[i][0], OUT[i][1], '*', [245 * br, 240 * br, 235 * br]); }
    if (nd > 0) { put(OUT[nd - 1][0], OUT[nd - 1][1], '@', [255, 250, 220]); glow(OUT[nd - 1][0], OUT[nd - 1][1], 9, [255, 230, 165], 1.15); }
  }
  /* chữ Merry Christmas */
  if (bf > 0.01) {
    BANNER.forEach(function (ln, ri) {
      for (var ci = 0; ci < ln.length; ci++) if (ln[ci] !== ' ') {
        var spa = 0.82 + 0.18 * Math.sin(t * 5 + ci * 0.3 + ri);
        put(34 + ci, 2 + ri, ln[ci], [255 * bf * spa, 235 * bf * spa, 175 * bf * spa]);
      }
    });
    glow(58, 7, 16, [255, 220, 140], 0.32 * bf);
  }
}

/* ---------- đổ lưới ký tự lên canvas ---------- */
var BK = {};
function render(ctx, transparent, light) {
  light = transparent && light; var i, k;
  if (transparent) ctx.clearRect(0, 0, COLS * CW, ROWS * CH);
  else { ctx.fillStyle = '#06070b'; ctx.fillRect(0, 0, COLS * CW, ROWS * CH); }
  ctx.font = FONT; ctx.textBaseline = 'top';
  for (k in BK) BK[k].length = 0;                      // gom ký tự cùng màu để đổi màu ít lần nhất
  for (i = 0; i < N; i++) {
    var j = i * 3, r = col[j] + lt[j] * 0.65, g = col[j + 1] + lt[j + 1] * 0.65, b = col[j + 2] + lt[j + 2] * 0.65;
    r = r > 255 ? 255 : r < 0 ? 0 : r; g = g > 255 ? 255 : g < 0 ? 0 : g; b = b > 255 ? 255 : b < 0 ? 0 : b;
    var s = r + g + b, c = ch[i];
    if (c === ' ') { if (s > 90 && (Math.floor(i / COLS) + i % COLS) % 3 === 0) c = '.'; else continue; }
    else if (s < 12) continue;
    if (light) { var m = Math.max(r, g, b) + Math.min(r, g, b); r = m - r; g = m - g; b = m - b; }   // đảo sáng/tối, giữ nguyên tông màu
    var key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    (BK[key] || (BK[key] = [])).push(c, (i % COLS) * CW, Math.floor(i / COLS) * CH);
  }
  for (k in BK) {
    var arr = BK[k]; if (!arr.length) continue;
    var q = +k; ctx.fillStyle = 'rgb(' + (((q >> 8) & 15) * 17) + ',' + (((q >> 4) & 15) * 17) + ',' + ((q & 15) * 17) + ')';
    for (var n = 0; n < arr.length; n += 3) ctx.fillText(arr[n], arr[n + 1], arr[n + 2]);
  }
}
return { draw: draw, render: render };
}

/* ---------- điều khiển chế độ giáng sinh ---------- */
/* Vẽ ASCII trong Web Worker (OffscreenCanvas) → luồng chính rảnh, bấm/cuộn không bị khựng.
   Trình duyệt không hỗ trợ thì tự quay về vẽ trên luồng chính. */
var S = { on: false, sl: 0, raf: 0, t0: 0, last: 0, frame: 0, fc: 0, phase: 'off', off: 0, l: false };
var stage, pcv, pctx, bgcv, bgctx, hudL, hudR, snowcv, snowctx, flakes = [], lights, toast, W = null, E = null;
var isLight = function () { return document.body.classList.contains('light-mode'); };

function makeWorker() {
  try {
    if (!window.Worker || typeof OffscreenCanvas === 'undefined' || !HTMLCanvasElement.prototype.transferControlToOffscreen) return null;
    var src = '(function(){var E=(' + ENGINE.toString() + ')();var P=null,B=null,t0=0,light=false,phase="bg",timer=0,frame=0,paused=false;' +
      'function tick(){clearTimeout(timer);if(paused)return;var t=(performance.now()-t0)/1000;E.draw(t);' +
      'if(P&&(phase==="intro"||phase==="morph"))E.render(P,false,false);' +
      'if(phase==="morph"||!(P&&phase==="intro"))E.render(B,true,light);' +
      'frame++;if(P&&frame%3===0)self.postMessage({f:frame,t:t});timer=setTimeout(tick,phase==="bg"?66:33)}' +
      'self.onmessage=function(e){var m=e.data;if(m.k==="init"){B=m.bg.getContext("2d");P=m.panel?m.panel.getContext("2d"):null;t0=performance.now()-m.off;phase=m.phase;light=m.light;tick()}' +
      'else if(m.k==="phase")phase=m.v;else if(m.k==="light")light=m.v;else if(m.k==="pause"){paused=m.v;if(!paused)tick()}}})()';
    return new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  } catch (e) { return null; }
}

function el(tag, id, cls, html) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

function build(withIntro) {
  pcv = pctx = null;
  bgcv = el('canvas', 'xmas-bg'); bgcv.width = COLS * CW; bgcv.height = ROWS * CH;
  document.body.appendChild(bgcv);
  snowcv = el('canvas', 'xmas-snow'); snowctx = snowcv.getContext('2d'); document.body.appendChild(snowcv);
  lights = el('div', 'xmas-lights'); for (var i = 0; i < 40; i++) lights.appendChild(document.createElement('i'));
  document.body.appendChild(lights);
  resizeSnow();
  if (withIntro) {
    stage = el('div', 'xmas-stage', '', '<div class="xmas-card"><div class="xmas-bar"><span>catlights.js — @lop12a1.ascii</span><button class="xmas-skip" type="button">Bỏ qua ✕</button></div><canvas width="' + COLS * CW + '" height="' + ROWS * CH + '"></canvas><div class="xmas-bar"><span class="xmas-hl"></span><span class="xmas-hr" style="color:#6edc91">• running</span></div></div>');
    document.body.appendChild(stage);
    pcv = stage.querySelector('canvas');
    hudL = stage.querySelector('.xmas-hl'); hudR = stage.querySelector('.xmas-hr');
    stage.querySelector('.xmas-skip').onclick = function () { startMorph(); };
  }
  W = makeWorker();
  if (W) {
    try {
      var bo = bgcv.transferControlToOffscreen(), po = pcv ? pcv.transferControlToOffscreen() : null;
      W.onmessage = function (e) { if (hudL) hudL.textContent = 'frame ' + e.data.f + '   t ' + e.data.t.toFixed(2) + 's'; };
      S.l = isLight();
      W.postMessage({ k: 'init', bg: bo, panel: po, off: S.off, phase: S.phase, light: S.l }, po ? [bo, po] : [bo]);
    } catch (err) { W.terminate(); W = null; }
  }
  if (!W) { E = E || ENGINE(); bgctx = bgcv.getContext('2d'); if (pcv) pctx = pcv.getContext('2d'); }
}

function resizeSnow() {
  if (!snowcv) return;
  var dpr = 1, w = window.innerWidth, h = window.innerHeight;
  snowcv.width = w * dpr; snowcv.height = h * dpr; snowctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var n = Math.min(document.documentElement.classList.contains('lite') ? 45 : 110, Math.round(w / 12)); flakes = [];
  for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.8, v: 25 + Math.random() * 55, p: Math.random() * 6.28, s: 0.5 + Math.random() });
}

function drawSnow(t, dt) {
  var w = window.innerWidth, h = window.innerHeight, light = isLight();
  snowctx.clearRect(0, 0, w, h);
  snowctx.fillStyle = light ? 'rgba(120,160,215,.9)' : 'rgba(255,255,255,.88)';
  snowctx.beginPath();
  for (var i = 0; i < flakes.length; i++) {
    var f = flakes[i]; f.y += f.v * dt * (0.6 + f.r / 4); f.x += Math.sin(t * f.s + f.p) * 18 * dt;
    if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; } if (f.x > w + 5) f.x = -5; if (f.x < -5) f.x = w + 5;
    snowctx.moveTo(f.x + f.r, f.y); snowctx.arc(f.x, f.y, f.r, 0, 6.2832);
  }
  snowctx.fill();
}

function startMorph() {
  if (S.phase !== 'intro') return;
  S.phase = 'morph'; if (W) W.postMessage({ k: 'phase', v: 'morph' });
  stage.classList.add('out'); bgcv.classList.add('show');
  setTimeout(function () {
    if (stage) { stage.remove(); stage = null; }
    if (S.on) { S.phase = 'bg'; if (W) W.postMessage({ k: 'phase', v: 'bg' }); }
  }, 1400);
}

function loop(now) {
  if (!S.on) return;
  S.raf = requestAnimationFrame(loop);
  var dt = Math.min(0.1, (now - S.sl) / 1000); S.sl = now;
  var t = (now - S.t0) / 1000;
  if (snowctx) drawSnow(t, dt);                         // tuyết: mỗi khung hình → luôn mượt
  if (S.phase === 'intro' && t > INTRO) startMorph();
  if (W) {                                              // ASCII đã chạy trong worker; chỉ báo khi đổi sáng/tối
    if (++S.fc % 30 === 0) { var l = isLight(); if (l !== S.l) { S.l = l; W.postMessage({ k: 'light', v: l }); } }
    return;
  }
  var interval = S.phase === 'bg' ? 66 : 33;            // dự phòng trên luồng chính: 15fps nền / 30fps mở màn
  if (now - S.last < interval) return;
  S.last = now; S.frame++;
  E.draw(t);
  if (S.phase === 'intro' || S.phase === 'morph') {
    E.render(pctx, false, false);
    if (S.phase === 'morph') E.render(bgctx, true, isLight());
    if (S.frame % 3 === 0) hudL.textContent = 'frame ' + S.frame + '   t ' + t.toFixed(2) + 's';
  } else E.render(bgctx, true, isLight());
}

function showToast(msg) {
  if (toast) toast.remove();
  toast = el('div', 'xmas-toast', '', msg); document.body.appendChild(toast);
  setTimeout(function () { if (toast) { toast.classList.add('hide'); var tt = toast; setTimeout(function () { tt.remove(); }, 500); } }, 2600);
}

function start(withIntro) {
  S.on = true; S.frame = 0; S.fc = 0; S.last = 0; S.sl = performance.now();
  S.off = withIntro ? 0 : 13000;                        // khôi phục: bỏ qua phần mở màn
  S.t0 = performance.now() - S.off;
  S.phase = withIntro ? 'intro' : 'bg';
  build(withIntro);
  if (!withIntro) bgcv.classList.add('show');
  document.body.classList.add('xmas-mode');
  var b = document.getElementById('xmas-btn'); if (b) b.classList.add('on');
  try { localStorage.setItem('class_xmas', '1'); } catch (e) {}
  S.raf = requestAnimationFrame(loop);
  if (withIntro) showToast('🎄 Chế độ giáng sinh: BẬT');
}

function stop() {
  S.on = false; S.phase = 'off'; cancelAnimationFrame(S.raf);
  if (W) { W.terminate(); W = null; }
  [stage, bgcv, snowcv, lights, toast].forEach(function (e) { if (e && e.remove) e.remove(); });
  stage = bgcv = snowcv = lights = toast = null;
  document.body.classList.remove('xmas-mode');
  var b = document.getElementById('xmas-btn'); if (b) b.classList.remove('on');
  try { localStorage.setItem('class_xmas', '0'); } catch (e) {}
}

window.toggleChristmas = function () { S.on ? stop() : start(true); };
window.addEventListener('resize', resizeSnow);
document.addEventListener('visibilitychange', function () {
  if (!document.hidden) S.last = 0;
  if (W && S.on) W.postMessage({ k: 'pause', v: document.hidden });   // tab ẩn → worker nghỉ
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.phase === 'intro') startMorph(); });

function init() { var saved = null; try { saved = localStorage.getItem('class_xmas'); } catch (e) {} if (saved === '1') start(false); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
