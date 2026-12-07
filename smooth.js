/* ============================================================
   LÀM MƯỢT — không bỏ hiệu ứng nào, không sửa script.js
   1) Vòng quay: vẽ sẵn các múi 1 lần rồi chỉ xoay ảnh (GPU) mỗi khung hình
   2) Hiệu ứng lặp vô hạn tự tạm dừng khi cuộn ra khỏi màn hình
   3) Ảnh giải mã bất đồng bộ, tải lười để cuộn không bị khựng
   ============================================================ */
(function () {
'use strict';

/* ---------- 1) VÒNG QUAY ---------- */
function DPR_CAP() { return document.documentElement.classList.contains('lite') ? 1.5 : 2.5; }
var origDraw = window.drawWheel;
if (typeof origDraw === 'function') {
  var L = { key: '', slices: null, rim: null, over: null, led: null }, idleT = 0, preT = 0;
  /* dựng sẵn các lớp lúc rảnh để lần quay đầu tiên không bị khựng */
  function prebuild() {
    try {
      var canvas = document.getElementById('wheel-canvas'); if (!canvas) return;
      var items = getActiveWheelItems(); if (!items.length) return;
      var dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP()), px = Math.min(2600, Math.round(Math.max(420, canvas.clientWidth || 420) * dpr));
      var key = items.join('\u0001') + '|' + px + '|' + wheelColors.join();
      if (key !== L.key) { build(items, px, px / 420); L.key = key; }
    } catch (e) {}
  }
  var mk = function (px) { var c = document.createElement('canvas'); c.width = c.height = px; return c; };

  function build(items, px, k) {
    var SIZE = 420, cx = SIZE / 2, cy = SIZE / 2, rimOuter = SIZE / 2 - 2, radius = rimOuter - 14, x;
    /* viền ngoài (tĩnh) */
    L.rim = mk(px); x = L.rim.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
    var rim = x.createLinearGradient(0, 0, SIZE, SIZE);
    rim.addColorStop(0, '#c4b5fd'); rim.addColorStop(0.5, '#7c6cf0'); rim.addColorStop(1, '#8dbaf5');
    x.beginPath(); x.arc(cx, cy, rimOuter, 0, 6.2832); x.fillStyle = rim; x.fill();
    x.beginPath(); x.arc(cx, cy, radius + 3, 0, 6.2832); x.fillStyle = 'rgba(15,12,40,.55)'; x.fill();
    /* các múi + chữ (vẽ ở góc 0, sau này chỉ xoay) */
    L.slices = mk(px); x = L.slices.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
    var n = items.length, sa = 6.2831853 / n, fs = n > 40 ? 9 : n > 24 ? 10.5 : n > 14 ? 12 : 14;
    items.forEach(function (item, i) {
      var s0 = i * sa, base = wheelColors[i % wheelColors.length];
      var g = x.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
      g.addColorStop(0, shadeHex(base, 0.38)); g.addColorStop(1, base);
      x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, radius, s0, s0 + sa); x.closePath();
      x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = n > 30 ? 0.8 : 1.6; x.stroke();
      x.save(); x.translate(cx, cy); x.rotate(s0 + sa / 2); x.textAlign = 'right'; x.textBaseline = 'middle';
      x.fillStyle = '#1f2340'; x.font = '700 ' + fs + "px 'Be Vietnam Pro', Arial";
      var label = String(item), maxW = radius - 62;
      if (x.measureText(label).width > maxW) {
        while (label.length > 1 && x.measureText(label + '…').width > maxW) label = label.slice(0, -1);
        label += '…';
      }
      x.fillText(label, radius - 16, 1); x.restore();
    });
    /* viền trong + nút giữa (tĩnh, có đổ bóng — chỉ tốn 1 lần) */
    L.over = mk(px); x = L.over.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
    x.beginPath(); x.arc(cx, cy, radius, 0, 6.2832); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.stroke();
    var hub = x.createRadialGradient(cx, cy, 6, cx, cy, 56);
    hub.addColorStop(0, 'rgba(255,255,255,.95)'); hub.addColorStop(1, 'rgba(169,154,244,.9)');
    x.beginPath(); x.arc(cx, cy, 54, 0, 6.2832); x.fillStyle = hub;
    x.shadowColor = 'rgba(40,30,100,.45)'; x.shadowBlur = 16 * k; x.fill();
    /* sprite quầng sáng cho đèn LED (thay cho shadowBlur mỗi khung hình) */
    L.led = mk(32); x = L.led.getContext('2d');
    var lg = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    lg.addColorStop(0, 'rgba(255,255,255,.85)'); lg.addColorStop(0.35, 'rgba(255,255,255,.35)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = lg; x.fillRect(0, 0, 32, 32);
  }

  window.drawWheel = function (angle) {
    var spinning = false;
    try { spinning = typeof isSpinning !== 'undefined' && isSpinning; } catch (e) {}
    /* Khi đứng yên: dùng bản vẽ vector gốc cho chữ sắc nét tuyệt đối */
    if (!spinning) { clearTimeout(idleT); var r0 = origDraw(angle); clearTimeout(preT); preT = setTimeout(prebuild, 500); return r0; }
    try {
      var canvas = document.getElementById('wheel-canvas'); if (!canvas) return;
      var items = getActiveWheelItems(); if (!items.length) return origDraw(angle);
      var SIZE = 420, dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP());
      var px = Math.min(2600, Math.round(Math.max(SIZE, canvas.clientWidth || SIZE) * dpr));
      if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
      var k = px / SIZE, key = items.join('\u0001') + '|' + px + '|' + wheelColors.join();
      if (key !== L.key) { build(items, px, k); L.key = key; }
      var ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, px, px);
      ctx.drawImage(L.rim, 0, 0);
      /* đèn LED chạy quanh viền */
      var cx = SIZE / 2, rr = SIZE / 2 - 2 - 7;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      for (var i = 0; i < 28; i++) {
        var a = angle * 0.35 + (i / 28) * 6.2832, lx = cx + Math.cos(a) * rr, ly = cx + Math.sin(a) * rr;
        ctx.drawImage(L.led, lx - 8, ly - 8, 16, 16);
        ctx.beginPath(); ctx.arc(lx, ly, 2.6, 0, 6.2832); ctx.fillStyle = i % 2 ? '#fff7c2' : '#ffffff'; ctx.fill();
      }
      /* múi quay: chỉ xoay ảnh đã vẽ sẵn */
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
      ctx.translate(px / 2, px / 2); ctx.rotate(angle); ctx.drawImage(L.slices, -px / 2, -px / 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(L.over, 0, 0);
      /* ngay khi dừng quay: vẽ lại 1 lần bằng vector cho nét */
      clearTimeout(idleT);
      idleT = setTimeout(function () { var sp = false; try { sp = isSpinning; } catch (e) {} if (!sp) origDraw(angle); }, 140);
    } catch (err) { return origDraw(angle); }
  };
}

/* ---------- 2) TẠM DỪNG HIỆU ỨNG KHI Ở NGOÀI MÀN HÌNH (nhẹ: quét 2 giây/lần, không theo dõi DOM) ---------- */
var SEL = '.home-hero,.home-countdown-section,.members-hero,.teachers-hero,.schedule-hero,.achieve-hero,.wheel-stage,.cd-feature';
var seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
  es.forEach(function (e) { e.target.classList.toggle('xo', !e.isIntersecting); });
}, { rootMargin: '200px 0px' }) : null;
function scan() {
  if (!io || !seen) return;
  var ns = document.querySelectorAll(SEL);
  for (var i = 0; i < ns.length; i++) if (!seen.has(ns[i])) { seen.add(ns[i]); io.observe(ns[i]); }
  var im = document.images;
  for (var j = 0; j < im.length; j++) { var g = im[j]; if (!seen.has(g)) { seen.add(g); if (g.id !== 'lb-img') { if (!g.hasAttribute('decoding')) g.decoding = 'async'; if (!g.hasAttribute('loading') && !g.complete) g.loading = 'lazy'; } } }
}
scan(); setInterval(function () { if (!document.hidden) scan(); }, 2000);

/* ---------- 3) NÚT SÁNG/TỐI CÓ CHỮ ---------- */
function themeLabel() {
  var b = document.getElementById('theme-toggle-btn'); if (!b) return;
  var l = document.body.classList.contains('light-mode');
  b.innerHTML = '<span class="th-ico">' + (l ? '☀️' : '🌙') + '</span><span class="th-lbl">' + (l ? 'Chế độ sáng' : 'Chế độ tối') + '</span>';
}
var oldToggle = window.toggleTheme;
if (typeof oldToggle === 'function') window.toggleTheme = function () { var r = oldToggle.apply(this, arguments); themeLabel(); return r; };
themeLabel(); document.addEventListener('DOMContentLoaded', themeLabel);

/* ---------- 4) CHẾ ĐỘ NHẸ TỰ ĐỘNG TRÊN MÁY YẾU (đo FPS thật, không đoán theo cấu hình) ---------- */
var root = document.documentElement, forced = null;
try {
  var qm = location.search.match(/[?&]lite=(0|1)/);
  if (qm) localStorage.setItem('class_lite', qm[1]);
  forced = localStorage.getItem('class_lite');
} catch (e) {}
function setLite() { if (!root.classList.contains('lite')) { root.classList.add('lite'); try { window.dispatchEvent(new Event('resize')); } catch (e) {} } }
if (forced === '1' || (forced === null && sessionStorage.getItem('class_lite_auto') === '1') || (navigator.deviceMemory && navigator.deviceMemory <= 2)) {
  if (forced !== '0') root.classList.add('lite');
}
if (forced === null && !root.classList.contains('lite') && window.requestAnimationFrame) {
  var probe = function () {
    var n = 0, t0 = 0, last = 0, sum = 0;
    function f(t) {
      if (document.hidden) { n = 0; last = 0; return requestAnimationFrame(f); }
      if (last) { sum += Math.min(200, t - last); n++; }
      last = t;
      if (n < 90) return requestAnimationFrame(f);
      if (sum / n > 26) { try { sessionStorage.setItem('class_lite_auto', '1'); } catch (e) {} setLite(); }
    }
    requestAnimationFrame(f);
  };
  window.addEventListener('load', function () { setTimeout(probe, 2500); });
}
})();
