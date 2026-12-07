/* ============================================================
   ĐƯỜNG DẪN ĐẸP: /trang_chu /thanh_vien /thay_co /su_kien /dong_ho
                  /vong_quay /thoi_khoa_bieu /thanh_tich /ky_niem
   Không sửa logic trang: chỉ bọc showPage() để đổi URL + tiêu đề tab,
   và lắng nghe nút Back/Forward của trình duyệt.
   ============================================================ */
(function () {
'use strict';
var MAP = { home: 'trang_chu', members: 'thanh_vien', teachers: 'thay_co', events: 'su_kien', clock: 'dong_ho', wheel: 'vong_quay', schedule: 'thoi_khoa_bieu', achieve: 'thanh_tich', memory: 'ky_niem' };
var TITLE = { home: 'Trang chủ', members: 'Thành viên', teachers: 'Thầy cô', events: 'Sự kiện', clock: 'Đồng hồ', wheel: 'Vòng quay', schedule: 'Thời khóa biểu', achieve: 'Thành tích', memory: 'Kỷ niệm' };
var BASE = 'Tập thể lớp 12A1 - K59', REV = {}, k;
for (k in MAP) REV[MAP[k]] = k;
var orig = window.showPage, silent = false;
if (typeof orig !== 'function') return;

function pageFromPath() {
  var p = location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0].toLowerCase();
  return REV[p] || 'home';
}
function syncUrl(page, replace) {
  var path = '/' + (MAP[page] || MAP.home);
  document.title = (TITLE[page] || TITLE.home) + ' · ' + BASE;
  if (location.pathname === path) return;
  try { history[replace ? 'replaceState' : 'pushState']({ page: page }, '', path + location.search); } catch (e) {}
}
window.showPage = function (page) {
  orig(page);
  if (!silent) syncUrl(page, false);
};
window.addEventListener('popstate', function () {
  silent = true;
  try { orig(pageFromPath()); document.title = TITLE[pageFromPath()] + ' · ' + BASE; } finally { silent = false; }
});
/* trang đã được script.js mở sẵn theo URL; chỉ cần chuẩn hóa địa chỉ (vd: "/" → "/trang_chu") */
syncUrl(window.__bootPage || pageFromPath(), true);
})();
