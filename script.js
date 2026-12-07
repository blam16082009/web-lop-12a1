Object.defineProperty(window, 'isAdmin', {
    get: () => typeof window.checkIsRealAdmin === 'function' && window.checkIsRealAdmin(),
    set: () => console.warn("Hệ thống bảo mật: Không thể giả mạo quyền Admin!"),
    configurable: false
});
let members = [];
let specialEvents = [];
let teachers = [];
let achievements = [];
let posts = [];
let bdayData = {};
let memoryFolders = [];
let currentFolderId = null;
let previewBubbles = false;
let countdownEvents = [];
let scheduleData = {};
let lastActionTimestamp = 0;
let myLikes = JSON.parse(localStorage.getItem('class_my_likes') || '{}');
let composerFiles = [];

const TKB_DAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];
const TKB_PERIODS_SANG = [1, 2, 3, 4, 5, 6];
const TKB_PERIODS_CHIEU = [7, 8, 9, 10, 11];

function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function safeUrl(url) {
    if (!url) return "";
    const trimmed = String(url).trim();
    return /^https?:\/\//i.test(trimmed) ? escapeHtml(trimmed) : "";
}
function rawUrl(url) {
    const t = String(url || "").trim();
    return /^https?:\/\//i.test(t) ? t : "";
}
function cssVar(name, fallback = "#ffffff") {
    return getComputedStyle(document.body).getPropertyValue(name).trim() || fallback;
}

function createMaskedPhone(phone) {
    if (!phone) return "";
    const str = String(phone).trim();
    if (str.includes("*")) return str; 
    if (str.length <= 4) return "****";
    return str.slice(0, 3) + "****" + str.slice(-2);
}


function createMaskedGmail(gmail) {
    if (!gmail) return "";
    const str = String(gmail).trim();
    if (str.includes("*")) return str;
    const parts = str.split("@");
    const userPart = parts[0] || "";
    const domainPart = parts[1] || "gmail.com";
    const visiblePrefix = userPart.length > 2 ? userPart.slice(0, 2) : "*";
    return `${visiblePrefix}***@${domainPart}`;
}

function maskPhone(phone) {
    if (!phone) return "--";
    if (isAdmin) return escapeHtml(phone);
    return escapeHtml(createMaskedPhone(phone));
}

function maskGmail(gmail) {
    if (!gmail) return "--";
    if (isAdmin) return escapeHtml(gmail);
    return escapeHtml(createMaskedGmail(gmail));
}

let wheelItems = []; 
let lastWinnerIndex = null; 
let currentAngle = 0;
let isSpinning = false;
let currentWheelMode = 'name';
const wheelColors = ["#8dbaf5", "#a99af4", "#ff6b6b", "#51cf66", "#fcc419", "#ff922b", "#cc5de8", "#20c997"];

function initWheelDefault() {
    if (wheelItems.length === 0 && currentWheelMode === 'name') {
        if (members && members.length > 0) {
            wheelItems = members.map(m => ({ name: m.name, active: true }));
        } else {
            wheelItems = [
                { name: "Nguyễn Văn A", active: true },
                { name: "Trần Thị B", active: true },
                { name: "Lê Văn C", active: true },
                { name: "Phạm Thị D", active: true }
            ];
        }
    }
    renderWheelList();
    drawWheel(0);
    refreshWheelGuess();
    renderWheelStats();
}

function switchWheelMode(mode) {
    currentWheelMode = mode;
    const nameBtn = document.getElementById("mode-name-btn");
    const numBtn = document.getElementById("mode-number-btn");
    const nameConfig = document.getElementById("wheel-name-config");
    const numConfig = document.getElementById("wheel-number-config");
    const canvasContainer = document.getElementById("wheel-canvas-container");
    const numberGridContainer = document.getElementById("number-grid-container");
    const visualContainer = document.getElementById("wheel-visual-container");
    const settingsPanel = document.getElementById("wheel-settings-panel");

    if (mode === 'name') {
        nameBtn.style.background = "var(--purple)";
        nameBtn.style.color = "#fff";
        numBtn.style.background = "transparent";
        numBtn.style.color = "var(--muted)";
        nameConfig.classList.remove("hidden");
        numConfig.classList.add("hidden");
        canvasContainer.classList.remove("hidden");
        visualContainer.classList.remove("hidden");
        const _ws = document.getElementById("wheel-stats"); if (_ws) _ws.classList.remove("hidden");
        numberGridContainer.classList.add("hidden");
        settingsPanel.style.maxWidth = "520px";
        settingsPanel.style.flex = "1 1 340px";
        initWheelDefault();
    } else {
        numBtn.style.background = "var(--purple)";
        numBtn.style.color = "#fff";
        nameBtn.style.background = "transparent";
        nameBtn.style.color = "var(--muted)";
        numConfig.classList.remove("hidden");
        nameConfig.classList.add("hidden");
        canvasContainer.classList.add("hidden");
        visualContainer.classList.add("hidden");
        const _ws2 = document.getElementById("wheel-stats"); if (_ws2) _ws2.classList.add("hidden");
        numberGridContainer.classList.remove("hidden");
        settingsPanel.style.maxWidth = "1100px";
        settingsPanel.style.flex = "1 1 100%";
        generateNumberGrid();
    }
}

function generateNumberWheel() {
    generateNumberGrid();
}

function loadClassMembersToWheel() {
    if (!members || members.length === 0) return alert("Chưa có thành viên nào trong lớp!");
    currentWheelMode = 'name';
    document.getElementById("mode-name-btn").click();
    wheelItems = members.map(m => ({ name: m.name, active: true }));
    renderWheelList();
    drawWheel(0);
}

function getActiveWheelItems() {
    return wheelItems.filter(item => item.active).map(item => item.name);
}

function renderWheelList() {
    if (currentWheelMode === 'number') return;
    
    const container = document.getElementById("wheel-items-list");
    const countLbl = document.getElementById("wheel-count-lbl");
    if (!container) return;
    
    const activeCount = wheelItems.filter(i => i.active).length;
    if(countLbl) countLbl.textContent = activeCount;
    
    container.innerHTML = "";
    
    if (wheelItems.length === 0) {
        container.innerHTML = `<span style="color:var(--muted); font-size:13px; text-align:center; padding:15px;">Danh sách trống</span>`;
        drawWheel(0);
        refreshWheelGuess();
        return;
    }
    
    wheelItems.forEach((item, index) => {
        const div = document.createElement("div");
        div.style.cssText = "display:flex; justify-content:space-between; align-items:center; background:var(--card); padding:8px 12px; border-radius:8px; font-size:14px; transition:0.2s;";
        
        div.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px; flex:1; overflow:hidden;">
                <span style="color:var(--muted); font-size:12px; font-weight:700; min-width:24px;">#${index + 1}</span>
                <input type="checkbox" ${item.active ? 'checked' : ''} onchange="toggleItemActive(${index})" style="width:16px; height:16px; cursor:pointer; accent-color:var(--purple);">
                <span style="font-weight:500; word-break:break-word; opacity:${item.active ? '1' : '0.4'}; text-decoration:${item.active ? 'none' : 'line-through'};">${escapeHtml(item.name)}</span>
            </div>
            <button onclick="removeWheelItem(${index})" title="Xóa" type="button" style="background:transparent; border:none; color:var(--muted); width:28px; height:28px; border-radius:50%; font-size:15px; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:0.2s;">
                🗑️
            </button>
        `;
        container.appendChild(div);
    });
    
    drawWheel(currentAngle);
    refreshWheelGuess();
}

function toggleItemActive(index) {
    wheelItems[index].active = !wheelItems[index].active;
    renderWheelList();
}

function toggleSelectAll(status) {
    wheelItems.forEach(i => i.active = status);
    renderWheelList();
}

function addWheelItem() {
    const input = document.getElementById("wheel-input-name");
    const name = input.value.trim();
    if (!name) return;
    wheelItems.push({ name, active: true });
    input.value = "";
    renderWheelList();
}

function removeWheelItem(index) {
    wheelItems.splice(index, 1);
    renderWheelList();
}

function clearWheelList() {
    if(confirm("Xóa toàn bộ danh sách quay?")) {
        wheelItems = [];
        renderWheelList();
    }
}

function adjustDuration(amount) {
    const input = document.getElementById("wheel-duration-input");
    let val = parseFloat(input.value) || 5.0;
    val = Math.max(0.5, Math.min(30, val + amount));
    input.value = val.toFixed(1);
}

function shadeHex(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(v + (amt >= 0 ? (255 - v) * amt : v * amt))));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function drawWheel(angle) {
    const canvas = document.getElementById("wheel-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const SIZE = 420;                                   // toạ độ vẽ cố định, tự co giãn theo CSS
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cssPx = Math.max(SIZE, canvas.clientWidth || SIZE);
    const px = Math.min(2600, Math.round(cssPx * dpr));
    if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
    const k = px / SIZE;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);

    const cx = SIZE / 2, cy = SIZE / 2;
    const rimOuter = SIZE / 2 - 2;
    const radius = rimOuter - 14;

    // viền ngoài + đèn LED
    const rim = ctx.createLinearGradient(0, 0, SIZE, SIZE);
    rim.addColorStop(0, "#c4b5fd"); rim.addColorStop(.5, "#7c6cf0"); rim.addColorStop(1, "#8dbaf5");
    ctx.beginPath(); ctx.arc(cx, cy, rimOuter, 0, Math.PI * 2);
    ctx.fillStyle = rim; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,12,40,.55)"; ctx.fill();
    const leds = 28;
    for (let i = 0; i < leds; i++) {
        const a = angle * 0.35 + (i / leds) * Math.PI * 2;
        const lx = cx + Math.cos(a) * (rimOuter - 7), ly = cy + Math.sin(a) * (rimOuter - 7);
        ctx.beginPath(); ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? "#fff7c2" : "#ffffff";
        ctx.shadowColor = "rgba(255,255,255,.9)"; ctx.shadowBlur = 6;
        ctx.fill(); ctx.shadowBlur = 0;
    }

    const currentActiveItems = getActiveWheelItems();

    if (currentActiveItems.length === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
        ctx.fillStyle = cssVar("--card2");
        ctx.fill();
        ctx.fillStyle = cssVar("--muted");
        ctx.font = "14px 'Be Vietnam Pro', Arial";
        ctx.textAlign = "center";
        ctx.fillText("Chưa có dữ liệu để quay", cx, cy + 60);
        return;
    }

    const n = currentActiveItems.length;
    const sliceAngle = (2 * Math.PI) / n;
    const fontSize = n > 40 ? 9 : n > 24 ? 10.5 : n > 14 ? 12 : 14;

    currentActiveItems.forEach((item, i) => {
        const startAngle = angle + i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        const base = wheelColors[i % wheelColors.length];

        const g = ctx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
        g.addColorStop(0, shadeHex(base, 0.38));
        g.addColorStop(1, base);

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.55)";
        ctx.lineWidth = n > 30 ? 0.8 : 1.6;
        ctx.stroke();

        // chữ: tự cắt bớt nếu quá dài
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#1f2340";
        ctx.font = `700 ${fontSize}px 'Be Vietnam Pro', Arial`;
        let label = String(item);
        const maxW = radius - 62;
        if (ctx.measureText(label).width > maxW) {
            while (label.length > 1 && ctx.measureText(label + "…").width > maxW) label = label.slice(0, -1);
            label += "…";
        }
        ctx.fillText(label, radius - 16, 1);
        ctx.restore();
    });

    // viền trong + nút giữa
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3; ctx.stroke();
    const hub = ctx.createRadialGradient(cx, cy, 6, cx, cy, 56);
    hub.addColorStop(0, "rgba(255,255,255,.95)"); hub.addColorStop(1, "rgba(169,154,244,.9)");
    ctx.beginPath(); ctx.arc(cx, cy, 54, 0, Math.PI * 2);
    ctx.fillStyle = hub; ctx.shadowColor = "rgba(40,30,100,.45)"; ctx.shadowBlur = 16;
    ctx.fill(); ctx.shadowBlur = 0;
}

/* ===== Thống kê trúng thưởng + dòng dự đoán (chỉ lưu trên thiết bị này, không đụng Firebase) ===== */
const WHEEL_STATS_KEY = 'class_wheel_stats_v1';
let wheelGuessName = null;
function loadWheelStats() {
    try {
        const s = JSON.parse(localStorage.getItem(WHEEL_STATS_KEY) || 'null');
        if (s && typeof s.total === 'number' && s.wins && typeof s.wins === 'object') return s;
    } catch (e) {}
    return { total: 0, wins: {} };
}
function saveWheelStats(s) { try { localStorage.setItem(WHEEL_STATS_KEY, JSON.stringify(s)); } catch (e) {} }
function recordWheelWin(name) {
    if (!name) return;
    const s = loadWheelStats();
    s.total += 1;
    s.wins[name] = (s.wins[name] || 0) + 1;
    saveWheelStats(s);
    renderWheelStats();
}
function resetWheelStats() {
    if (!confirm("Xóa toàn bộ thống kê lượt quay trên thiết bị này?")) return;
    saveWheelStats({ total: 0, wins: {} });
    renderWheelStats();
}
function renderWheelStats() {
    const pod = document.getElementById("ws-podium"), list = document.getElementById("ws-list"), sub = document.getElementById("ws-sub");
    if (!pod || !list) return;
    const s = loadWheelStats();
    const names = new Set(members.map(m => m.name).filter(Boolean));
    Object.keys(s.wins).forEach(n => names.add(n));
    const rows = [...names].map(n => ({ name: n, wins: s.wins[n] || 0, member: members.find(m => m.name === n) }));
    rows.sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name, "vi"));
    const pct = w => s.total ? (w / s.total) * 100 : 0;
    const fmt = w => (Math.round(pct(w) * 10) / 10).toString().replace(".", ",") + "%";

    if (sub) sub.textContent = s.total
        ? `Tính trên ${s.total} lượt quay · ${rows.length} thành viên · nếu hoàn toàn đều thì mỗi người khoảng ${(100 / rows.length).toFixed(1).replace(".", ",")}%`
        : "Chưa có lượt quay nào — quay thử để bảng bắt đầu xếp hạng!";

    // Top 3 (xếp 2 - 1 - 3 như bục nhận giải)
    const top = rows.filter(r => r.wins > 0).slice(0, 3);
    const medals = ["🥇", "🥈", "🥉"];
    pod.innerHTML = [1, 0, 2].map(i => {
        const r = top[i];
        if (!r) return `<div class="ws-pod p${i + 1} is-empty"><div class="ws-medal">${medals[i]}</div><div class="ws-av"><span class="pc-avatar-fallback">?</span></div><strong>—</strong><span class="ws-pod-pct">0%</span></div>`;
        const photo = r.member ? safeUrl(r.member.photo) : "";
        return `<div class="ws-pod p${i + 1}"><div class="ws-medal">${medals[i]}</div><div class="ws-av">${personAvatarHtml(r.name, photo)}</div><strong>${escapeHtml(r.name)}</strong><span class="ws-pod-pct">${fmt(r.wins)}</span><small>${r.wins} lượt trúng</small></div>`;
    }).join("");

    // Bảng xếp hạng đầy đủ tất cả thành viên
    const maxWins = rows.length ? Math.max(1, rows[0].wins) : 1;
    let lastWins = null, lastRank = 0;
    list.innerHTML = rows.map((r, idx) => {
        if (r.wins !== lastWins) { lastRank = idx + 1; lastWins = r.wins; }
        const rankTxt = r.wins > 0 ? `#${lastRank}` : "–";
        return `<div class="ws-row${r.wins > 0 ? " has" : ""}${r.wins > 0 && lastRank <= 3 ? " top" : ""}">
            <span class="ws-rank">${rankTxt}</span>
            <span class="ws-name">${escapeHtml(r.name)}</span>
            <span class="ws-bar"><i style="width:${(r.wins / maxWins) * 100}%"></i></span>
            <span class="ws-pct">${fmt(r.wins)}</span>
            <span class="ws-cnt">${r.wins} lượt</span>
        </div>`;
    }).join("") || `<p class="empty-achieve">Chưa có thành viên nào.</p>`;
}
const GUESS_LEADS = ["Linh cảm mách bảo rằng lần này sẽ là", "Có tin đồn người may mắn là", "Quả cầu pha lê thì thầm:", "Hình như vận may đang nghiêng về phía"];
function refreshWheelGuess(force) {
    const el = document.getElementById("wheel-guess");
    if (!el) return;
    const act = getActiveWheelItems();
    if (!act.length) { el.innerHTML = ""; wheelGuessName = null; return; }
    if (!force && wheelGuessName && act.includes(wheelGuessName)) return;
    wheelGuessName = act[Math.floor(Math.random() * act.length)];   // ngẫu nhiên độc lập, không liên quan kết quả vòng quay
    const lead = GUESS_LEADS[Math.floor(Math.random() * GUESS_LEADS.length)];
    el.classList.remove("show"); void el.offsetWidth;
    el.innerHTML = `<span class="wg-line"><span class="wg-ico">🔮</span> ${lead} <b>${escapeHtml(wheelGuessName)}</b>…</span>`;
    el.classList.add("show");
}

/* ===== Chế độ toàn màn hình cho Vòng quay & Đồng hồ (chỉ là giao diện) ===== */
function setFs(kind, on) {
    const page = document.getElementById(kind + "-page");
    if (!page) return;
    page.classList.toggle("is-fs", on);
    document.body.classList.toggle("has-fs", [...document.querySelectorAll(".page.is-fs")].length > 0);
    document.querySelectorAll(`[data-fs-label="${kind}"]`).forEach(b => { b.textContent = on ? "✕ Thoát toàn màn hình" : "⛶ Toàn màn hình"; });
    if (on) {
        try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
    } else if (document.fullscreenElement) {
        try { const r = document.exitFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
    }
    // vẽ lại vòng quay cho sắc nét theo kích thước mới
    requestAnimationFrame(() => requestAnimationFrame(() => { if (kind === "wheel" && !isSpinning) drawWheel(currentAngle); }));
}
function toggleFs(kind) {
    const page = document.getElementById(kind + "-page");
    if (page) setFs(kind, !page.classList.contains("is-fs"));
}
function exitAllFs() {
    ["wheel", "clock"].forEach(k => { const p = document.getElementById(k + "-page"); if (p && p.classList.contains("is-fs")) setFs(k, false); });
}
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) exitAllFs(); });
document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!document.getElementById("lightbox").classList.contains("hidden")) return;
    if (document.querySelector("#modal-container .modal-overlay")) return;
    exitAllFs();
});
window.addEventListener("resize", () => {
    const c = document.getElementById("wheel-canvas");
    if (c && c.clientWidth && !isSpinning) drawWheel(currentAngle);
});

function startWheel() {
    const currentActiveItems = getActiveWheelItems();
    if (isSpinning || currentActiveItems.length === 0) {
        if(currentActiveItems.length === 0) alert("Danh sách quay đang trống!");
        return;
    }
    isSpinning = true;
    const stage = document.getElementById("wheel-canvas-container");
    const pointer = document.getElementById("wheel-pointer");
    if (stage) stage.classList.add("spinning");

    let durationInput = parseFloat(document.getElementById("wheel-duration-input")?.value || 5.0);
    let duration = (isNaN(durationInput) || durationInput <= 0) ? 5000 : durationInput * 1000;

    // số vòng quay vừa phải (đủ "đã" nhưng không bị nhoè/giật khi hiển thị 60fps)
    const turns = Math.max(5, duration / 1000 * 1.9) + Math.random() * 3;
    let spinAngle = turns * 2 * Math.PI + Math.random() * 2 * Math.PI;
    let startTime = null;
    let lastTickIndex = -1;
    const easeOut = p => 1 - Math.pow(1 - p, 4);       // nhanh rồi giảm tốc từ từ

    function animateSpin(timestamp) {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const currentRot = currentAngle + easeOut(progress) * spinAngle;

        drawWheel(currentRot);

        const sliceAngle = (2 * Math.PI) / currentActiveItems.length;
        let normalizedAngle = (1.5 * Math.PI - currentRot) % (2 * Math.PI);
        if (normalizedAngle < 0) normalizedAngle += 2 * Math.PI;

        const currentIndex = Math.floor(normalizedAngle / sliceAngle);

        if (lastTickIndex !== -1 && lastTickIndex !== currentIndex) {
            if (typeof playSoftNumberTick === 'function') playSoftNumberTick();
            if (pointer) { pointer.classList.remove("tick"); void pointer.offsetWidth; pointer.classList.add("tick"); }
        }
        lastTickIndex = currentIndex;

        if (progress < 1) {
            requestAnimationFrame(animateSpin);
        } else {
            isSpinning = false;
            if (stage) { stage.classList.remove("spinning"); stage.classList.add("won"); setTimeout(() => stage.classList.remove("won"), 1800); }
            currentAngle = currentRot % (2 * Math.PI);

            // Tính toán người chiến thắng
            let finalNormalized = (1.5 * Math.PI - currentAngle) % (2 * Math.PI);
            if (finalNormalized < 0) finalNormalized += 2 * Math.PI;

            const winningSubIndex = Math.floor(finalNormalized / sliceAngle) % currentActiveItems.length;
            const winnerName = currentActiveItems[winningSubIndex];

            lastWinnerIndex = wheelItems.findIndex(i => i.name === winnerName && i.active);
            recordWheelWin(winnerName);
            setTimeout(() => refreshWheelGuess(true), 1200);

            // Phát tiếng Ting Ting khi trúng thưởng
            if (typeof playSoftNumberWin === 'function') playSoftNumberWin();

            setTimeout(() => {
                showWinnerModal(winnerName);
            }, 350);
        }
    }

    requestAnimationFrame(animateSpin);
}

function showWinnerModal(winnerName) {
    const labelTitle = currentWheelMode === 'number' ? 'Số may mắn được chọn là:' : 'Người may mắn được gọi tên là:';
    showModal(`
        <div style="text-align:center; padding: 10px;">
            <div style="font-size: 55px; margin-bottom: 5px;">🎉</div>
            <h3 style="color:var(--deep); font-size:18px; margin-bottom:5px;">Chúc mừng kết quả!</h3>
            <p style="font-size:14px; color:var(--muted); margin-bottom:8px;">${labelTitle}</p>
            <div style="font-size:32px; font-weight:800; color:var(--purple); background:var(--chip); padding:12px; border-radius:12px; margin-bottom:20px; border:1px solid var(--line); word-break:break-word;">
                ${escapeHtml(winnerName)} 🎁
            </div>
            
            <div style="display:flex; gap:10px;">
                <button class="btn-cancel" onclick="closeModal()" style="flex:1; padding:11px; font-weight:700; cursor:pointer;" type="button">Đóng</button>
                <button class="btn-submit" onclick="removeWinnerAndClose()" style="flex:1; padding:11px; background:var(--danger); font-weight:700; cursor:pointer;" type="button">Xóa ${currentWheelMode === 'name' ? 'tên' : 'số'} này</button>
            </div>
        </div>
    `);
}

function removeWinnerAndClose() {
    if (currentWheelMode === 'name') {
        if (lastWinnerIndex !== null && lastWinnerIndex >= 0 && lastWinnerIndex < wheelItems.length) {
            wheelItems[lastWinnerIndex].active = false;
            renderWheelList();
        }
    } else {
        const targetObj = numberGridItems.find(i => i.num === lastWinnerNumber);
        if (targetObj) targetObj.active = false;
        renderNumberGridCells(-1);
    }
    
    // Reset biến nhớ
    lastWinnerIndex = null;
    lastWinnerNumber = null;
    
    closeModal();
}

const CLASS_BACKUP_KEY = 'class_data_backup_v1';
const CLASS_BACKUP_PREVIOUS_KEY = 'class_data_backup_previous_v1';
let firebaseDocumentMissing = false;
let missingDocWarningShown = false;
let allowCreateForRestore = false;
let saveQueue = Promise.resolve();

function getClassDataPayload() {
    return {
        members, teachers, achievements, posts, bdayData, memoryFolders,
        countdownEvents, scheduleData, specialEvents
    };
}

function storeLocalClassBackup(payload) {
    if (!isAdmin) return; 

    try {
        const nextData = JSON.stringify(payload);
        const currentRaw = localStorage.getItem(CLASS_BACKUP_KEY);
        let currentData = '';
        try { currentData = currentRaw ? JSON.stringify(JSON.parse(currentRaw).data) : ''; } catch (e) {}
        if (currentRaw && currentData && currentData !== nextData) {
            localStorage.setItem(CLASS_BACKUP_PREVIOUS_KEY, currentRaw);
        }
        if (currentData !== nextData) {
            localStorage.setItem(CLASS_BACKUP_KEY, JSON.stringify({
                savedAt: new Date().toISOString(),
                data: payload
            }));
        }
    } catch (e) {
        console.warn('Không thể lưu bản sao lưu trên trình duyệt:', e);
    }
}

function applyClassData(data) {
    members = Array.isArray(data.members) ? data.members : [];
    teachers = Array.isArray(data.teachers) ? data.teachers : [];
    achievements = Array.isArray(data.achievements) ? data.achievements : [];
    posts = Array.isArray(data.posts) ? data.posts : [];
    bdayData = data.bdayData && typeof data.bdayData === 'object' ? data.bdayData : {};
    memoryFolders = Array.isArray(data.memoryFolders) ? data.memoryFolders : [];
    countdownEvents = Array.isArray(data.countdownEvents) ? data.countdownEvents : [];
    scheduleData = data.scheduleData && typeof data.scheduleData === 'object' ? data.scheduleData : {};
    specialEvents = Array.isArray(data.specialEvents) ? data.specialEvents : [];
}

function renderAllClassData() {
    renderMembers();
    renderTeachers();
    renderAchievements();
    renderTKB();
    renderPosts();
    renderBirthdays();
    renderFolders();
    renderCountdowns();
    renderHeartBubbles();
    renderSpecialEvents();
    renderHome();
    if (currentFolderId) renderMedia();
}

// Hàm tải SĐT & Gmail gốc từ kho mật (Chỉ chạy được khi đã đăng nhập Admin)
async function loadPrivateContactsForAdmin() {
    if (!isAdmin || !window.firebaseReady) return;
    try {
        const privRef = window.fbDoc(window.db, 'class_data', 'private');
        const privSnap = await window.fbGetDoc(privRef);
        if (privSnap.exists()) {
            const privData = privSnap.data();
            if (Array.isArray(privData.memberContacts)) {
                members.forEach((m, idx) => {
                    if (privData.memberContacts[idx]) {
                        if (privData.memberContacts[idx].phone) m.phone = privData.memberContacts[idx].phone;
                        if (privData.memberContacts[idx].gmail) m.gmail = privData.memberContacts[idx].gmail;
                    }
                });
            }
            if (Array.isArray(privData.teacherContacts)) {
                teachers.forEach((t, idx) => {
                    if (privData.teacherContacts[idx]) {
                        if (privData.teacherContacts[idx].phone) t.phone = privData.teacherContacts[idx].phone;
                        if (privData.teacherContacts[idx].gmail) t.gmail = privData.teacherContacts[idx].gmail;
                    }
                });
            }
            storeLocalClassBackup(getClassDataPayload());
            renderAllClassData();
        }
    } catch (e) {
        console.warn('Không thể tải dữ liệu liên hệ gốc của Admin:', e);
    }
}

async function loadDataFromFirebase() {
    while (!window.firebaseReady) await new Promise(r => setTimeout(r, 100));
    try {
        const docRef = window.fbDoc(window.db, 'class_data', 'main');
        window.fbOnSnapshot(docRef, async (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                firebaseDocumentMissing = false;
                allowCreateForRestore = false;
                applyClassData(data);
                
                if (isAdmin) {
                    await loadPrivateContactsForAdmin();
                } else {
                    renderAllClassData();
                }
            } else {
                firebaseDocumentMissing = true;
                applyClassData({});
                renderAllClassData();
                if (!missingDocWarningShown) {
                    missingDocWarningShown = true;
                    alert('CẢNH BÁO: Firebase không tìm thấy class_data/main. Hãy đăng nhập Admin và chọn Khôi phục từ file backup.');
                }
            }
        }, (error) => {
            console.error('Lỗi lắng nghe dữ liệu realtime:', error);
            alert('Không tải được dữ liệu Firebase. Hãy kiểm tra mạng/quyền truy cập rồi thử lại.');
        });
    } catch (e) {
        console.error('Lỗi kết nối Firebase:', e);
        alert('Không thể kết nối đến cơ sở dữ liệu. Vui lòng kiểm tra mạng!');
    }
}

async function saveData() {
    if (!window.firebaseReady) return false;
    if (firebaseDocumentMissing && !allowCreateForRestore) {
        alert('Đã chặn lưu vì Firebase không tìm thấy tài liệu class_data/main. Hãy khôi phục từ file backup trước.');
        return false;
    }

    const operation = saveQueue.then(async () => {
        const payload = getClassDataPayload();

        // 1. Nếu là Admin đang thao tác: Lưu SĐT và Gmail thật vào kho mật 'class_data/private'
        if (isAdmin) {
            const memberContacts = members.map(m => ({ phone: m.phone || "", gmail: m.gmail || "" }));
            const teacherContacts = teachers.map(t => ({ phone: t.phone || "", gmail: t.gmail || "" }));
            const privRef = window.fbDoc(window.db, 'class_data', 'private');
            await window.fbSetDoc(privRef, { memberContacts, teacherContacts });
            storeLocalClassBackup(payload);
        }

        // 2. Tạo bản dữ liệu Công khai (Luôn luôn biến SĐT & Gmail thành dấu *** trước khi gửi lên 'class_data/main')
        const publicPayload = {
            ...payload,
            members: members.map(m => ({
                ...m,
                phone: createMaskedPhone(m.phone),
                gmail: createMaskedGmail(m.gmail)
            })),
            teachers: teachers.map(t => ({
                ...t,
                phone: createMaskedPhone(t.phone),
                gmail: createMaskedGmail(t.gmail)
            }))
        };

        const json = JSON.stringify(publicPayload);
        const bytes = new TextEncoder().encode(json).length;
        if (bytes > 700 * 1024) {
            alert('Không thể lưu: dữ liệu đang quá lớn (' + Math.round(bytes / 1024) + ' KB). Giới hạn an toàn là 700 KB.');
            return false;
        }
        try {
            const docRef = window.fbDoc(window.db, 'class_data', 'main');
            await window.fbSetDoc(docRef, publicPayload);
            localStorage.setItem('class_my_likes', JSON.stringify(myLikes));
            allowCreateForRestore = false;
            firebaseDocumentMissing = false;
            return true;
        } catch (e) {
            console.error('Lỗi lưu dữ liệu lên Firebase:', e);
            alert('Lưu Firebase thất bại. Hãy thử tải backup và kiểm tra kết nối/quyền truy cập.');
            return false;
        }
    });
    saveQueue = operation.then(() => undefined, () => undefined);
    try { return await operation; } catch (e) { console.error(e); return false; }
}

function downloadClassBackup() {
    let backup;
    try {
        const local = localStorage.getItem(CLASS_BACKUP_KEY);
        const previous = localStorage.getItem(CLASS_BACKUP_PREVIOUS_KEY);
        if (firebaseDocumentMissing) {
            if (!local && !previous) { alert('Không tìm thấy bản sao lưu trên trình duyệt này.'); return; }
            backup = JSON.parse(local || previous);
        } else if (local && previous && !confirm('OK = tải bản sao lưu mới nhất. Cancel = tải bản sao lưu trước đó.')) {
            backup = JSON.parse(previous);
        } else {
            backup = { savedAt: new Date().toISOString(), data: getClassDataPayload() };
        }
    } catch (e) {
        alert('Không tạo được backup.');
        return;
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-lop-12a1-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

function triggerBackupRestore() {
    const input = document.getElementById('class-backup-file');
    if (input) { input.value = ''; input.click(); }
}

async function handleBackupFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!isAdmin) { alert('Chỉ Admin mới được khôi phục dữ liệu.'); return; }
    try {
        const parsed = JSON.parse(await file.text());
        const data = parsed && parsed.data ? parsed.data : parsed;
        const required = ['members', 'teachers', 'achievements', 'posts', 'bdayData', 'memoryFolders', 'countdownEvents', 'scheduleData', 'specialEvents'];
        if (!data || !required.every(k => Object.prototype.hasOwnProperty.call(data, k))) {
            alert('File backup không đúng định dạng của website lớp 12A1.');
            return;
        }
        if (!confirm('Khôi phục dữ liệu từ file này sẽ thay thế toàn bộ dữ liệu hiện tại trên Firebase. Bạn chắc chắn chứ?')) return;
        applyClassData(data);
        allowCreateForRestore = true;
        firebaseDocumentMissing = false;
        const success = await saveData();
        if (success) {
            storeLocalClassBackup(getClassDataPayload());
            renderAllClassData();
            alert('Khôi phục dữ liệu thành công!');
        } else {
            firebaseDocumentMissing = true;
            alert('Khôi phục chưa thành công; hãy kiểm tra kết nối Firebase.');
        }
    } catch (e) {
        console.error('Lỗi đọc file backup:', e);
        alert('Không đọc được file backup JSON.');
    } finally {
        event.target.value = '';
    }
}

function showCustomAlert(message, icon = "⚠️", title = "Lưu ý") {
    showModal(`
        <div style="text-align:center; padding: 15px;">
            <div style="font-size: 55px; margin-bottom: 5px;">${escapeHtml(icon)}</div>
            <h3 style="color:var(--danger); font-size:20px; margin-bottom:10px;">${escapeHtml(title)}</h3>
            <p style="font-size:15px; color:var(--text); margin-bottom:20px;">${escapeHtml(message)}</p>
            <button class="primary-btn" style="width:100%; padding:12px; margin:0;" onclick="closeModal()">Đã hiểu</button>
        </div>
    `);
}
function showModal(html){document.getElementById("modal-container").innerHTML=`<div class="modal-overlay"><div class="modal-card">${html}</div></div>`;}
function showProgressModal(title) {
    showModal(`
        <div style="text-align:center; padding: 10px;">
            <h3 style="color:var(--deep); font-size:18px; margin-bottom:12px;">${escapeHtml(title)}</h3>
            <p id="post-progress-text" style="font-size:13px; color:var(--muted); margin-bottom:12px;">Đang chuẩn bị tải lên (0%)...</p>
            <div style="width: 100%; background: var(--line); border-radius: 10px; overflow: hidden; height: 12px;">
                <div id="post-progress-bar" style="width: 0%; height: 100%; background: linear-gradient(90deg, var(--blue), var(--purple)); transition: width 0.1s ease;"></div>
            </div>
        </div>
    `);
}
function closeModal(){document.getElementById("modal-container").innerHTML="";}

let __curPage = null, __renderTok = 0;
function showPage(page){
    if (typeof exitAllFs === "function") exitAllFs();
    ["home","members","teachers","events","wheel","schedule","achieve","memory","clock"].forEach(p=>{
        const el=document.getElementById(p+"-page"); if(el) el.classList.toggle("hidden",page!==p);
        const nav=document.getElementById("nav-"+p); if(nav) nav.classList.toggle("active",page===p);
    });
    window.scrollTo(0,0);
    /* Đổi trang hiện ngay (nút sáng lên liền), phần dựng nội dung nặng chạy sau 1 khung hình
       => bấm menu không bị đơ. Lần mở web đầu tiên thì dựng luôn. */
    const tok = ++__renderTok;
    const run = () => { if (tok === __renderTok) renderPageContent(page); };
    if (__curPage === null) run(); else requestAnimationFrame(() => setTimeout(run, 0));
    __curPage = page;
}
function renderPageContent(page){
    if(page==="home"){ 
        renderPosts(); 
        renderCountdowns(); 
        renderBirthdays(); 
        renderHome();
    }
    if(page==="members"){ renderMembers(document.getElementById("search-member").value.trim()); renderHeartBubbles(); }
    if(page==="teachers"){ renderTeachers(document.getElementById("search-teacher").value.trim()); }
    if(page==="events"){ renderSpecialEvents(); }
    if(page==="wheel"){ initWheelDefault(); }
    if(page==="schedule"){ renderTKB(); }
    if(page==="achieve") renderAchievements();
    if(page==="memory"){ document.getElementById('folder-view').classList.remove('hidden'); document.getElementById('folder-detail').classList.add('hidden'); renderFolders(); }
    if(page==="clock"){ updateTimerDisplay(); }
}
const CD_ACCENTS = [["#ff8a5c", "#ff4d6d"], ["#38bdf8", "#6366f1"], ["#34d399", "#14b8a6"], ["#fbbf24", "#f97316"]];
function isThptCountdown(ev) {
    return /thpt|tốt nghiệp.{0,30}(trung học phổ thông|phổ thông)|thi.{0,30}quốc gia/i.test(String(ev.name || ""));
}
function cdUnitBoxes(withDays) {
    return `${withDays ? `<div class="time-box"><strong class="d">00</strong><span>Ngày</span></div>` : ""}
        <div class="time-box"><strong class="h">00</strong><span>Giờ</span></div>
        <div class="time-box"><strong class="m">00</strong><span>Phút</span></div>
        <div class="time-box"><strong class="s">00</strong><span>Giây</span></div>`;
}
function renderCountdowns() {
    const container = document.getElementById("countdown-list");
    if (!container) return;
    container.innerHTML = "";

    // Ưu tiên ghim sự kiện thi THPT Quốc gia lên đầu danh sách.
    const orderedEvents = [...countdownEvents];
    const thptIndex = orderedEvents.findIndex(isThptCountdown);
    if (thptIndex > 0) {
        const [thptEvent] = orderedEvents.splice(thptIndex, 1);
        orderedEvents.unshift(thptEvent);
    }

    const shown = orderedEvents.slice(0, 4);
    const hasFeature = thptIndex !== -1 && shown.length > 0;
    container.className = "cd-grid" + (hasFeature ? " has-feature" : "") + ` n${shown.length}`;

    shown.forEach((ev, index) => {
        const featured = hasFeature && index === 0;
        const acc = CD_ACCENTS[index % CD_ACCENTS.length];
        const card = document.createElement("article");
        card.className = featured ? "cd-card cd-feature" : "cd-card cd-mini";
        card.id = `ev-${ev.id}`;
        card.style.setProperty("--a1", acc[0]);
        card.style.setProperty("--a2", acc[1]);
        const dateTxt = escapeHtml(String(ev.date || "").split('-').reverse().join('/'));
        const icon = escapeHtml(ev.icon || '📅');
        if (featured) {
            card.innerHTML = `
                <button class="btn-delete-item" onclick="deleteEvent(${ev.id})">×</button>
                <span class="cd-spark s1"></span><span class="cd-spark s2"></span><span class="cd-spark s3"></span>
                <div class="cd-badge"><i></i> Cột mốc quan trọng nhất</div>
                <div class="cd-feature-head">
                    <div class="event-icon cd-icon">${icon}</div>
                    <div><h3>${escapeHtml(ev.name)}</h3><p class="event-date">📅 ${dateTxt}</p></div>
                </div>
                <div class="cd-days"><strong class="d">000</strong><span>ngày nữa</span></div>
                <div class="countdown-time cd-units">${cdUnitBoxes(false)}</div>
                <div class="cd-progress"><i class="cd-bar"></i></div>
                <div class="cd-progress-meta"><span><b class="cd-pct">0%</b> quãng đường năm học đã đi qua</span><span class="cd-chip">...</span></div>
                <p class="event-status">Đang tính...</p>`;
        } else {
            card.innerHTML = `
                <button class="btn-delete-item" onclick="deleteEvent(${ev.id})">×</button>
                <div class="cd-mini-top">
                    <div class="event-icon cd-icon">${icon}</div>
                    <div class="cd-mini-title"><h3>${escapeHtml(ev.name)}</h3><p class="event-date">${dateTxt}</p></div>
                    <span class="cd-chip">...</span>
                </div>
                <div class="cd-mini-body">
                    <div class="cd-mini-days"><strong class="d">00</strong><span>ngày</span></div>
                    <div class="countdown-time cd-units">${cdUnitBoxes(false)}</div>
                </div>
                <p class="event-status">Đang tính...</p>`;
        }
        container.appendChild(card);
    });
    updateCountdowns();
}

function setCdText(el, v) {
    if (!el || el.textContent === v) return;
    el.textContent = v;
    el.classList.remove("cd-pop");
    void el.offsetWidth;
    el.classList.add("cd-pop");
}
function updateCountdowns() {
    const now = new Date();
    countdownEvents.forEach(ev => {
        const card = document.getElementById(`ev-${ev.id}`);
        if (!card) return;

        const targetDate = new Date(ev.date + "T00:00:00");
        const remaining = targetDate - now;

        const dBox = card.querySelector(".d"), hBox = card.querySelector(".h");
        const mBox = card.querySelector(".m"), sBox = card.querySelector(".s");
        const status = card.querySelector(".event-status");
        const chip = card.querySelector(".cd-chip");
        const bar = card.querySelector(".cd-bar");
        const pct = card.querySelector(".cd-pct");

        if (remaining <= 0) {
            dBox.textContent = hBox.textContent = mBox.textContent = sBox.textContent = "00";
            status.textContent = "Đã diễn ra! ♡";
            if (chip) chip.textContent = "Đã diễn ra";
            if (bar) bar.style.width = "100%";
            if (pct) pct.textContent = "100%";
            card.classList.add("is-done");
            return;
        }
        card.classList.remove("is-done");

        const totalSec = Math.floor(remaining / 1000);
        const days = Math.floor(totalSec / 86400);
        const dayTxt = String(days).padStart(card.classList.contains("cd-feature") ? 3 : 2, "0");
        if (dBox.textContent !== dayTxt) dBox.textContent = dayTxt;
        hBox.textContent = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0");
        mBox.textContent = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
        setCdText(sBox, String(totalSec % 60).padStart(2, "0"));
        status.textContent = `Còn ${days} ngày nữa thôi! ✨`;

        card.classList.toggle("is-soon", days <= 7);
        if (chip) chip.textContent = days === 0 ? "Hôm nay!" : (days <= 7 ? "Sắp tới 🔥" : `Còn ${days} ngày`);

        if (bar) {
            // tiến độ: từ 5/9 của năm học đến ngày diễn ra sự kiện
            const y = targetDate.getFullYear() - (targetDate.getMonth() >= 8 ? 0 : 1);
            const start = new Date(y, 8, 5);
            const p = Math.max(0, Math.min(1, (now - start) / (targetDate - start)));
            bar.style.width = (p * 100).toFixed(1) + "%";
            if (pct) pct.textContent = Math.round(p * 100) + "%";
        }
    });
}

function openAddEventModal() {
    showModal(`
        <h3>Thêm ngày đếm ngược</h3>
        <div class="form-group"><label>Tên sự kiện</label><input type="text" id="e-name" maxlength="80" placeholder="VD: Tết Trung Thu, 20/11..."></div>
        <div class="form-group"><label>Biểu tượng (Icon)</label><input type="text" id="e-icon" maxlength="10" placeholder="VD: 🎉, 🎂, 🧧..." value="📅"></div>
        <div class="form-group"><label>Ngày diễn ra</label><input type="date" id="e-date"></div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" id="btn-save-event" onclick="submitAddEvent()">Thêm</button>
        </div>
    `);
}

async function submitAddEvent() {
    const btnSave = document.getElementById("btn-save-event");
    if (btnSave && btnSave.disabled) return;

    const name = document.getElementById("e-name").value.trim();
    const icon = document.getElementById("e-icon").value.trim() || "📅";
    const date = document.getElementById("e-date").value;
    if (!name || !date) return alert("Vui lòng nhập đầy đủ tên và ngày!");
    
    if (btnSave) { btnSave.disabled = true; btnSave.style.opacity = "0.6"; btnSave.innerText = "Đang thêm..."; }

    try {
        countdownEvents.push({ id: Date.now(), name, icon, date });
        countdownEvents.sort((a, b) => new Date(a.date) - new Date(b.date));
        await saveData();
        renderCountdowns();
        closeModal();
    } catch(e) {
        alert("Lỗi khi lưu sự kiện!");
        if (btnSave) { btnSave.disabled = false; btnSave.style.opacity = "1"; btnSave.innerText = "Thêm"; }
    }
}

async function deleteEvent(id) {
    if (confirm("Xóa ngày đếm ngược này?")) {
        countdownEvents = countdownEvents.filter(e => e.id !== id);
        await saveData();
        renderCountdowns();
    }
}

function renderTKB() {
    const tbody = document.getElementById('tkb-body');
    if(!tbody) return;
    let html = '';
    
    html += `<tr><td class="tkb-side-row" colspan="8">BUỔI SÁNG</td></tr>`;
    TKB_PERIODS_SANG.forEach(tiet => {
        html += `<tr>`;
        html += `<td class="tkb-side">TIẾT ${tiet}</td>`;
        TKB_DAYS.forEach(day => {
            const mon = scheduleData[day]?.[tiet] || '';
            html += `<td class="${mon?'':'empty-slot'}" onclick="editTKB('${day}', ${tiet})">${escapeHtml(mon)}</td>`;
        });
        html += `</tr>`;
    });

    html += `<tr><td class="tkb-side-row" colspan="8" style="color:var(--purple)!important;">BUỔI CHIỀU</td></tr>`;
    const displayChieu = [1, 2, 3, 4, 5]; 
    TKB_PERIODS_CHIEU.forEach((tietLuuTru, index) => {
        html += `<tr>`;
        html += `<td class="tkb-side">TIẾT ${displayChieu[index]}</td>`;
        TKB_DAYS.forEach(day => {
            const mon = scheduleData[day]?.[tietLuuTru] || '';
            html += `<td class="${mon?'':'empty-slot'}" onclick="editTKB('${day}', ${tietLuuTru})">${escapeHtml(mon)}</td>`;
        });
        html += `</tr>`;
    });

    tbody.innerHTML = html;
}

function editTKB(day, tiet) {
    if(!isAdmin) {
        alert("Chỉ Admin mới có quyền sửa thời khóa biểu!");
        return;
    }
    const currentMon = scheduleData[day]?.[tiet] || '';
    showModal(`
        <h3>Sửa lịch: ${escapeHtml(day)} - Tiết ${tiet}</h3>
        <div class="form-group">
            <label>Tên môn học (Để trống để xóa)</label>
            <input type="text" id="tkb-mon" maxlength="30" value="${escapeHtml(currentMon)}" placeholder="VD: TOÁN, VĂN, ANH..." style="text-transform:uppercase">
        </div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" onclick="saveTKB('${day}', ${tiet})">Lưu</button>
        </div>
    `);
}

async function saveTKB(day, tiet) {
    const mon = document.getElementById('tkb-mon').value.trim().toLocaleUpperCase("vi");
    if(!scheduleData[day]) scheduleData[day] = {};
    if(mon) {
        scheduleData[day][tiet] = mon;
    } else {
        delete scheduleData[day][tiet]; 
    }
    await saveData();
    renderTKB();
    closeModal();
}

function formatBirthday(d){if(!d)return"Chưa cập nhật";const p=String(d).split("-");return p.length===3?`${escapeHtml(p[2])}/${escapeHtml(p[1])}/${escapeHtml(p[0])}`:escapeHtml(d);}
function nextBirthday(dob){
    const [y,mo,d]=dob.split("-").map(Number); const now=new Date();
    const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    let next=new Date(today.getFullYear(),mo-1,d); if(next<today) next=new Date(today.getFullYear()+1,mo-1,d);
    return {days:Math.round((next-today)/86400000),date:next,age:next.getFullYear()-y};
}
function bdayKey(m){return `${nextBirthday(m.birthday).date.getFullYear()}|${m.name}`;}
function getBd(key){if(!bdayData[key])bdayData[key]={react:{},wishes:[]};return bdayData[key];}

function personAvatarHtml(name, photo) {
    if (photo) return `<img class="pc-avatar-img" src="${photo}" alt="" loading="lazy">`;
    const parts = String(name || "?").trim().split(/\s+/);
    const initial = (parts[parts.length - 1] || "?").charAt(0).toUpperCase();
    return `<span class="pc-avatar-fallback">${escapeHtml(initial)}</span>`;
}
const FB_ICON_SVG = `<svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`;
function personFbHtml(safeFb) {
    return safeFb
        ? `<a class="pc-fb" href="${safeFb}" target="_blank" rel="noopener noreferrer">${FB_ICON_SVG} Facebook</a>`
        : `<span class="pc-fb is-empty">Chưa có Facebook</span>`;
}
function genderChipHtml(g) {
    const gender = String(g || "");
    if (gender === "Nữ") return `<span class="pc-chip g-f">♀ Nữ</span>`;
    if (gender === "Nam") return `<span class="pc-chip g-m">♂ Nam</span>`;
    return `<span class="pc-chip">${escapeHtml(gender || "Chưa cập nhật")}</span>`;
}

function renderMembers(keyword=""){
    const list=document.getElementById("member-list"), count=document.getElementById("member-count");
    if(!list) return;
    list.innerHTML="";
    const filtered=members.filter(m=>(m.name||"").toLowerCase().includes(keyword.toLowerCase()));
    count.textContent=`${filtered.length} thành viên`;
    if(filtered.length===0){list.innerHTML=`<p class="empty-achieve">Không tìm thấy thành viên.</p>`;return;}
    filtered.forEach((m,index)=>{
        const realIndex=members.indexOf(m);
        const card=document.createElement("article");
        const safePhoto = safeUrl(m.photo);
        const safeFb = safeUrl(m.facebook);

        let isBday=false, bdayTxt="", bdayBadge="";
        if(m.birthday){
            const nb=nextBirthday(m.birthday);
            if(nb.days===0){
                isBday=true;
                bdayBadge=`<span class="bday-badge">🎂 sinh nhật nè 🎂</span>`;
                bdayTxt = safeFb ? `<a href="${safeFb}" target="_blank" rel="noopener noreferrer" class="bday-wish-btn" style="text-decoration:none; display:inline-block; margin-left:8px;">Gửi lời chúc</a>` : `<span style="font-size:11px; color:var(--muted); margin-left:8px;">Chưa có FB</span>`;
            } else if(nb.days<=7){
                isBday=true;
                bdayBadge=`<span class="bday-badge">🎂 Còn ${nb.days} ngày</span>`;
                bdayTxt = safeFb ? `<a href="${safeFb}" target="_blank" rel="noopener noreferrer" class="bday-wish-btn" style="text-decoration:none; display:inline-block; margin-left:8px;">Gửi lời chúc</a>` : `<span style="font-size:11px; color:var(--muted); margin-left:8px;">Chưa có FB</span>`;
            }
        }

        card.className = "person-card" + (isBday ? " is-bday" : "") + (m.gender === "Nữ" ? " is-f" : m.gender === "Nam" ? " is-m" : "");
        card.style.setProperty("--i", Math.min(index, 14));
        card.innerHTML=`
            <span class="pc-no">${String(index+1).padStart(2,"0")}</span>
            <div class="pc-top">
                <div class="pc-avatar">${personAvatarHtml(m.name, safePhoto)}</div>
                <div class="pc-id">
                    <strong class="pc-name">${escapeHtml(m.name)}</strong>
                    ${bdayBadge}
                    <div class="pc-meta">${genderChipHtml(m.gender)}<span class="pc-chip">🎂 ${formatBirthday(m.birthday)}</span></div>
                </div>
            </div>
            <div class="pc-info">
                <div class="pc-row"><span class="pc-ico">📞</span><span class="phone-blur">${maskPhone(m.phone)}</span></div>
                <div class="pc-row"><span class="pc-ico">✉️</span><span class="gmail-blur">${maskGmail(m.gmail)}</span></div>
            </div>
            <div class="pc-foot">${personFbHtml(safeFb)}</div>
            <div class="pc-admin admin-only">
                <button class="mini-btn" onclick="openMemberModal(${realIndex})">Sửa</button>
                <button class="mini-btn danger" onclick="deleteMember(${realIndex})">Xóa</button>
                ${bdayTxt}
            </div>`;
        list.appendChild(card);
    });
}
document.getElementById("search-member").addEventListener("input",function(){renderMembers(this.value.trim());});

async function deleteMember(index){
    if (!confirm("Xóa thành viên này?")) return;
    const member = members[index];
    if (!member) return;
    members.splice(index, 1);
    const saved = await saveData();
    if (!saved) return;
    await deleteCloudinaryAssets([member.photo]);
    renderMembers(document.getElementById("search-member").value.trim());
    renderHeartBubbles();
}
function openAddMemberModal(){openMemberModal(-1);}
function openMemberModal(index=-1){
    const m=index>=0?members[index]:{name:"",gender:"",birthday:"",phone:"",gmail:"",facebook:""};
    showModal(`
        <h3>${index>=0?"Sửa thành viên":"Thêm thành viên"}</h3>
        <div class="form-group"><label>Họ và tên</label><input type="text" id="m-name" maxlength="60" value="${escapeHtml(m.name)}"></div>
        <div class="form-group"><label>Giới tính</label>
            <select id="m-gender"><option value="">-- Chọn --</option><option value="Nam" ${m.gender==="Nam"?"selected":""}>Nam</option><option value="Nữ" ${m.gender==="Nữ"?"selected":""}>Nữ</option></select>
        </div>
        <div class="form-group"><label>Ngày sinh</label><input type="date" id="m-dob" value="${escapeHtml(m.birthday||"")}"></div>
        <div class="form-group"><label>Số điện thoại</label><input type="text" id="m-phone" maxlength="20" value="${escapeHtml(m.phone||"")}"></div>
        <div class="form-group"><label>Gmail</label><input type="email" id="m-gmail" maxlength="80" placeholder="vd: abc@gmail.com" value="${escapeHtml(m.gmail||"")}"></div>
        <div class="form-group"><label>Link Facebook</label><input type="url" id="m-facebook" placeholder="https://facebook.com/..." value="${escapeHtml(m.facebook||"")}"></div>
        <div class="form-group"><label>Ảnh đại diện</label><input type="file" id="m-photo" accept="image/*"></div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" id="btn-save-member" onclick="submitMember(${index})">Lưu</button>
        </div>
    `);
}

async function submitMember(index){
    const btnSave = document.getElementById("btn-save-member");
    
    // Nếu nút đang bị khóa (đang lưu) thì bỏ qua, không cho chạy tiếp
    if (btnSave && btnSave.disabled) return; 

    const name=document.getElementById("m-name").value.trim(), 
        gender=document.getElementById("m-gender").value,
        birthday=document.getElementById("m-dob").value, 
        phone=document.getElementById("m-phone").value.trim(),
        gmail=document.getElementById("m-gmail").value.trim(),
        facebook=document.getElementById("m-facebook").value.trim(),
        file=document.getElementById("m-photo").files[0];
        
    if(!name) return alert("Nhập tên!"); 
    if(!gender) return alert("Chọn giới tính!");
    
    // Khóa nút Lưu lại và đổi chữ để người dùng biết hệ thống đang xử lý
    if (btnSave) {
        btnSave.disabled = true;
        btnSave.style.opacity = "0.6";
        btnSave.innerText = "Đang lưu...";
    }
    
    try {
        const oldPhoto = index >= 0 ? (members[index].photo || "") : "";
        let photo = oldPhoto;
        if(file) { photo = await compressImage(file,400,0.75); }
        
        const data={name,gender,birthday,phone,gmail,facebook,photo};
        if(index>=0) members[index]=data; else members.push(data);
        
        const saved = await saveData();
        if (!saved) return;
        if (file && oldPhoto && oldPhoto !== photo) await deleteCloudinaryAssets([oldPhoto]);
        renderMembers(document.getElementById("search-member").value.trim());
        renderHeartBubbles(); 
        
        // Lưu xong thì đóng bảng
        closeModal(); 
    } catch(e) {
        alert("Có lỗi xảy ra, vui lòng thử lại!");
        // Nếu có lỗi (ví dụ lỗi mạng), mở khóa nút lại để người dùng bấm lại
        if (btnSave) {
            btnSave.disabled = false;
            btnSave.style.opacity = "1";
            btnSave.innerText = "Lưu";
        }
    }
}

function renderTeachers(keyword=""){
    const list=document.getElementById("teacher-list"), count=document.getElementById("teacher-count");
    if(!list) return;
    list.innerHTML="";
    const filtered=teachers.filter(t=> (t.name || "").toLowerCase().includes(keyword.toLowerCase()) || (t.subject || "").toLowerCase().includes(keyword.toLowerCase()));
    count.textContent=`${filtered.length} thầy cô`;
    if(filtered.length===0){list.innerHTML=`<p class="empty-achieve">Không tìm thấy thầy cô.</p>`;return;}

    filtered.sort((x,y)=>(y.role==="GVCN")-(x.role==="GVCN"));   // GVCN luôn đứng đầu
    filtered.forEach((t,index)=>{
        const realIndex=teachers.indexOf(t);
        const card=document.createElement("article");
        const safePhoto = safeUrl(t.photo);
        const safeFb = safeUrl(t.facebook);
        const isHead = t.role === "GVCN";
        const roleBadge = isHead
            ? `<span class="pc-role head">👑 Giáo viên chủ nhiệm</span>`
            : `<span class="pc-role">GVBM</span>`;

        card.className = "person-card teacher-card" + (isHead ? " is-head" : "");
        card.style.setProperty("--i", Math.min(index, 14));
        card.innerHTML=`
            <span class="pc-no">${String(index+1).padStart(2,"0")}</span>
            <div class="pc-top">
                <div class="pc-avatar">${personAvatarHtml(t.name, safePhoto)}</div>
                <div class="pc-id">
                    <strong class="pc-name">${escapeHtml(t.name)}</strong>
                    <div class="pc-meta">${roleBadge}${genderChipHtml(t.gender)}</div>
                </div>
            </div>
            <div class="pc-subject">📚 ${escapeHtml(t.subject || "Chưa cập nhật")}</div>
            <div class="pc-info">
                <div class="pc-row"><span class="pc-ico">🎂</span><span>${formatBirthday(t.birthday)}</span></div>
                <div class="pc-row"><span class="pc-ico">📞</span><span class="phone-blur">${maskPhone(t.phone)}</span></div>
                <div class="pc-row"><span class="pc-ico">✉️</span><span class="teacher-gmail-blur">${maskGmail(t.gmail)}</span></div>
            </div>
            <div class="pc-foot">${personFbHtml(safeFb)}</div>
            <div class="pc-admin admin-only">
                <button class="mini-btn" onclick="openTeacherModal(${realIndex})">Sửa</button>
                <button class="mini-btn danger" onclick="deleteTeacher(${realIndex})">Xóa</button>
            </div>`;
        list.appendChild(card);
    });
}
document.getElementById("search-teacher").addEventListener("input",function(){renderTeachers(this.value.trim());});

function openAddTeacherModal(){ 
    openTeacherModal(-1); 
}

function openTeacherModal(index=-1){
    const t=index>=0?teachers[index]:{name:"",role:"GVBM",subject:"",gender:"",birthday:"",phone:"",gmail:"",facebook:""};
    showModal(`
        <h3>${index>=0?"Sửa thông tin thầy cô":"Thêm thầy cô"}</h3>
        <div class="form-group"><label>Họ và tên</label><input type="text" id="t-name" maxlength="60" value="${escapeHtml(t.name)}"></div>
        <div class="form-group"><label>Phân loại giáo viên</label>
            <select id="t-role">
                <option value="GVBM" ${t.role==="GVBM"||!t.role?"selected":""}>Giáo viên bộ môn (GVBM)</option>
                <option value="GVCN" ${t.role==="GVCN"?"selected":""}>Giáo viên chủ nhiệm (GVCN)</option>
            </select>
        </div>
        <div class="form-group"><label>Bộ môn giảng dạy</label><input type="text" id="t-subject" maxlength="40" placeholder="VD: TOÁN, NGỮ VĂN..." value="${escapeHtml(t.subject||"")}" style="text-transform:uppercase;"></div>
        <div class="form-group"><label>Giới tính</label>
            <select id="t-gender"><option value="">-- Chọn --</option><option value="Nam" ${t.gender==="Nam"?"selected":""}>Nam</option><option value="Nữ" ${t.gender==="Nữ"?"selected":""}>Nữ</option></select>
        </div>
        <div class="form-group"><label>Ngày sinh</label><input type="date" id="t-dob" value="${escapeHtml(t.birthday||"")}"></div>
        <div class="form-group"><label>Số điện thoại</label><input type="text" id="t-phone" maxlength="20" value="${escapeHtml(t.phone||"")}"></div>
        <div class="form-group"><label>Gmail</label><input type="email" id="t-gmail" maxlength="80" placeholder="vd: abc@gmail.com" value="${escapeHtml(t.gmail||"")}"></div>
        <div class="form-group"><label>Link Facebook</label><input type="url" id="t-facebook" placeholder="https://facebook.com/..." value="${escapeHtml(t.facebook||"")}"></div>
        <div class="form-group"><label>Ảnh đại diện</label><input type="file" id="t-photo" accept="image/*"></div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" id="btn-save-teacher" onclick="submitTeacher(${index})">Lưu</button>
        </div>
    `);
}

async function submitTeacher(index){
    const btnSave = document.getElementById("btn-save-teacher");
    if (btnSave && btnSave.disabled) return;

    const name=document.getElementById("t-name").value.trim(), 
        role=document.getElementById("t-role").value,
        subject=document.getElementById("t-subject").value.trim().toLocaleUpperCase("vi"),
        gender=document.getElementById("t-gender").value,
        birthday=document.getElementById("t-dob").value, 
        phone=document.getElementById("t-phone").value.trim(),
        gmail=document.getElementById("t-gmail").value.trim(),
        facebook=document.getElementById("t-facebook").value.trim(),
        file=document.getElementById("t-photo").files[0];
        
    if(!name) return alert("Nhập tên!"); 
    if(!gender) return alert("Chọn giới tính!");
    
    if (btnSave) { btnSave.disabled = true; btnSave.style.opacity = "0.6"; btnSave.innerText = "Đang lưu..."; }

    try {
        const oldPhoto = index >= 0 ? (teachers[index].photo || "") : "";
        let photo = oldPhoto;
        if(file){ photo=await compressImage(file,400,0.75); }
        
        const data={name,role,subject,gender,birthday,phone,gmail,facebook,photo};
        if(index>=0) teachers[index]=data; else teachers.push(data);
        
        const saved = await saveData();
        if (!saved) return;
        if (file && oldPhoto && oldPhoto !== photo) await deleteCloudinaryAssets([oldPhoto]);
        renderTeachers(document.getElementById("search-teacher").value.trim());
        closeModal();
    } catch(e) {
        alert("Có lỗi xảy ra: " + e);
        if (btnSave) { btnSave.disabled = false; btnSave.style.opacity = "1"; btnSave.innerText = "Lưu"; }
    }
}

async function deleteTeacher(index){
    if (!confirm("Xóa thông tin thầy cô này?")) return;
    const teacher = teachers[index];
    if (!teacher) return;
    teachers.splice(index, 1);
    const saved = await saveData();
    if (!saved) return;
    await deleteCloudinaryAssets([teacher.photo]);
    renderTeachers(document.getElementById("search-teacher").value.trim());
}

// ===== CLOUDINARY: XÓA FILE AN TOÀN QUA CLOUDFLARE PAGES FUNCTION =====
function getCloudinaryUrl(value) {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") return value.url || value.src || "";
    return "";
}

async function deleteCloudinaryAsset(url) {
    if (!url || typeof url !== "string") return { skipped: true };

    let parsed;
    try { parsed = new URL(url); } catch { return { skipped: true }; }
    if (parsed.hostname !== "res.cloudinary.com") return { skipped: true };

    if (!window.fbAuth?.currentUser || !window.checkIsRealAdmin?.()) {
        throw new Error("Bạn cần đăng nhập Admin để xóa file Cloudinary.");
    }

    const idToken = await window.fbAuth.currentUser.getIdToken();
    const response = await fetch("/api/cloudinary-delete", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({ url })
    });

    let result = {};
    try { result = await response.json(); } catch (_) {}
    if (!response.ok || !result.success) {
        throw new Error(result.error || `Không thể xóa file Cloudinary (HTTP ${response.status}).`);
    }
    return result;
}

function getAllCurrentlyReferencedMediaUrls() {
    const urls = [];
    (members || []).forEach(item => urls.push(item?.photo));
    (teachers || []).forEach(item => urls.push(item?.photo));
    (achievements || []).forEach(item => urls.push(item?.image));
    (posts || []).forEach(item => urls.push(...getPostMediaUrls(item)));
    (memoryFolders || []).forEach(folder => (folder?.media || []).forEach(item => urls.push(item?.src)));
    (specialEvents || []).forEach(item => urls.push(item?.thumbnail, item?.mediaUrl));
    return new Set(urls.map(getCloudinaryUrl).filter(Boolean));
}

async function deleteCloudinaryAssets(values) {
    const stillReferenced = getAllCurrentlyReferencedMediaUrls();
    const urls = [...new Set((values || []).map(getCloudinaryUrl).filter(Boolean))]
        .filter(url => !stillReferenced.has(url));
    const errors = [];
    for (const url of urls) {
        try {
            await deleteCloudinaryAsset(url);
        } catch (error) {
            console.error("Cloudinary delete failed:", url, error);
            errors.push(error.message || String(error));
        }
    }
    if (errors.length) {
        alert(`Dữ liệu đã được xóa khỏi website, nhưng ${errors.length} file chưa xóa được khỏi Cloudinary. Hãy kiểm tra kết nối/thiết lập Cloudflare rồi thử xóa thủ công trên Cloudinary nếu cần.`);
    }
}

function getPostMediaUrls(post) {
    return (Array.isArray(post?.images) ? post.images : [])
        .map(item => typeof item === "string" ? item : item?.url || item?.src || "")
        .filter(Boolean);
}

function compressImage(file, maxSize = 900, quality = 0.7, onProgress = null) {
    return uploadToCloudinaryWithProgress(file, onProgress);
}

function uploadToCloudinaryWithProgress(file, onProgress) {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", "lop12a1");

        const xhr = new XMLHttpRequest();
        const uploadUrl = "https://api.cloudinary.com/v1_1/trtlu8uw/auto/upload";

        xhr.open("POST", uploadUrl, true);

        if (typeof onProgress === 'function') {
            xhr.upload.onprogress = function(e) {
                if (e.lengthComputable) {
                    const percentComplete = Math.round((e.loaded / e.total) * 100);
                    onProgress(percentComplete);
                }
            };
        }

        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.secure_url) {
                        resolve(data.secure_url);
                    } else {
                        reject("Lỗi Cloudinary: " + (data.error?.message || "Không xác định"));
                    }
                } catch (err) {
                    reject("Lỗi phân tích phản hồi từ máy chủ.");
                }
            } else {
                reject("Lỗi tải lên, mã lỗi HTTP: " + xhr.status);
            }
        };

        xhr.onerror = function() {
            reject("Lỗi kết nối mạng.");
        };

        xhr.send(formData);
    });
}

let achieveShowAll = false;
const ACHIEVE_PLACEHOLDER = "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23cbd5e1'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E";

function achieveCardHtml(a){
    const imgSrc = safeUrl(a.image) || ACHIEVE_PLACEHOLDER;
    const isCollective = !a.person || a.person.trim() === "";
    const titleTopText = isCollective ? "Vinh danh tập thể" : "Vinh danh học sinh";
    const displayName = isCollective ? "Tập thể lớp" : escapeHtml(a.person);
    const idx = achievements.indexOf(a);
    return `
        <article class="achieve-card">
            <div class="achieve-admin-btns admin-only">
                <button onclick="openAchieveModal(${idx})" title="Sửa">✎</button>
                <button onclick="deleteAchievement(${a.id})" title="Xóa">✕</button>
            </div>
            <div class="ac-ribbon">🏆 ${titleTopText}</div>
            <div class="achieve-title-sub">Đạt thành tích xuất sắc</div>
            <img class="achieve-photo" src="${imgSrc}" alt="${displayName}" data-cap="${displayName} — ${escapeHtml(a.title)}" loading="lazy">
            <h3>${displayName}</h3>
            <div class="achieve-desc">${escapeHtml(a.title)}</div>
            <div class="achieve-footer">
                <span>🏫 Lớp: 12A1 - K59</span>
                ${a.date ? `<span>📅 ${formatBirthday(a.date)}</span>` : ''}
            </div>
        </article>`;
}

function fillMarquee(el, cards){
    if(!el) return;
    if(!cards.length){
        el.classList.add("is-empty");
        el.innerHTML = `<p class="empty-achieve">Chưa có thành tích nào. Admin hãy thêm nhé ♡</p>`;
        return;
    }
    el.classList.remove("is-empty");
    let half = [...cards];
    while(half.length < 8) half = half.concat(cards);   // đủ dài để chạy mượt, không bị hở
    const html = half.join("");
    el.innerHTML = `<div class="marquee-track" style="--dur:${Math.max(28, half.length * 5)}s">
        <div class="marquee-half">${html}</div>
        <div class="marquee-half" aria-hidden="true">${html}</div>
    </div>`;
}


const HA_SPEED = 46;           // px mỗi giây — chỉnh số này để chạy nhanh/chậm
const haState = { slider: null, x: 0, glide: 0, speed: 0, raf: 0, last: 0, hover: false, drag: null, sig: "", suppressClick: false };

function fillHomeAchievementSlider(el, cards) {
    if (!el) return;
    if (!cards.length) {
        el.innerHTML = `<p class="empty-achieve">Chưa có thành tích nào. Admin hãy thêm nhé ♡</p>`;
        cancelAnimationFrame(haState.raf);
        haState.slider = null; haState.sig = "";
        return;
    }
    const sig = cards.join("");
    if (haState.slider === el && haState.sig === sig && el.querySelector(".ha-track")) return; // dữ liệu không đổi => không giật lại
    haState.sig = sig;
    let set = [...cards];
    while (set.length < 8) set = set.concat(cards);
    const html = set.join("");
    el.innerHTML = `<div class="ha-track"><div class="ha-half">${html}</div><div class="ha-half" aria-hidden="true">${html}</div></div>`;
    haState.slider = el;
    haState.x = 0; haState.glide = 0;
    startHomeAchievementAutoScroll(el);
}

function startHomeAchievementAutoScroll(slider) {
    if (!slider) return;
    if (!slider.dataset.haBound) {
        slider.dataset.haBound = "1";
        slider.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") haState.hover = true; });
        slider.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") haState.hover = false; });
        slider.addEventListener("focusin", () => { haState.hover = true; });
        slider.addEventListener("focusout", () => { haState.hover = false; });
        slider.addEventListener("pointerdown", e => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if (e.target.closest("button, a")) return;
            haState.drag = { sx: e.clientX, x0: haState.x, moved: false, id: e.pointerId };
        });
        slider.addEventListener("pointermove", e => {
            const d = haState.drag; if (!d) return;
            const dx = e.clientX - d.sx;
            if (!d.moved && Math.abs(dx) > 6) {
                d.moved = true;
                slider.classList.add("is-drag");
                try { slider.setPointerCapture(d.id); } catch (err) {}
            }
            if (d.moved) { haState.x = d.x0 + dx; haState.glide = 0; }
        });
        const endDrag = () => {
            const d = haState.drag; if (!d) return;
            if (d.moved) { haState.suppressClick = true; setTimeout(() => { haState.suppressClick = false; }, 0); }
            haState.drag = null;
            slider.classList.remove("is-drag");
        };
        slider.addEventListener("pointerup", endDrag);
        slider.addEventListener("pointercancel", endDrag);
        slider.addEventListener("click", e => {
            if (haState.suppressClick) { e.stopPropagation(); e.preventDefault(); }
        }, true);
    }
    cancelAnimationFrame(haState.raf);
    haState.last = 0;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = (t) => {
        const s = haState.slider;
        if (!s || !document.body.contains(s)) return;       // slider đã bị thay => dừng vòng lặp cũ
        haState.raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (t - (haState.last || t)) / 1000);
        haState.last = t;
        if (s.offsetParent === null || document.hidden) return;   // đang ở trang khác / tab ẩn
        const track = s.firstElementChild;
        const half = track && track.firstElementChild ? track.firstElementChild.offsetWidth : 0;
        if (!half) return;
        const want = (reduce || haState.hover || haState.drag) ? 0 : HA_SPEED;
        haState.speed += (want - haState.speed) * Math.min(1, dt * 4);   // tăng/giảm tốc mượt khi rê chuột
        let dx = -haState.speed * dt;
        if (Math.abs(haState.glide) > 0.4) {                // trượt mượt khi bấm mũi tên
            const g = haState.glide * Math.min(1, dt * 7);
            haState.glide -= g; dx += g;
        } else haState.glide = 0;
        haState.x += dx;
        haState.x = haState.x % half;
        if (haState.x > 0) haState.x -= half;
        track.style.transform = `translate3d(${haState.x.toFixed(2)}px,0,0)`;
    };
    haState.raf = requestAnimationFrame(frame);
}

function scrollHomeAchievements(direction) {
    const slider = document.getElementById("home-achieve-marquee");
    if (!slider) return;
    const card = slider.querySelector(".achieve-card");
    const dist = (card ? card.offsetWidth + 18 : 258) * 2;
    haState.glide += -direction * dist;
}





function renderAchievements(){
    const grid = document.getElementById("achieve-grid");
    const sorted = [...achievements].sort((a, b) => {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return new Date(b.date) - new Date(a.date);
    });
    const cards = sorted.map(achieveCardHtml);

    if(grid) grid.innerHTML = cards.length ? cards.join("") : `<p class="empty-achieve">Chưa có thành tích nào. Admin hãy thêm nhé ♡</p>`;
    fillMarquee(document.getElementById("achieve-marquee"), cards);
    fillHomeAchievementSlider(document.getElementById("home-achieve-marquee"), cards);

    const cnt = document.getElementById("achieve-count");
    if(cnt) cnt.textContent = `${achievements.length} thành tích`;
    applyAchieveView();
}

function applyAchieveView(){
    const grid = document.getElementById("achieve-grid");
    const mq = document.getElementById("achieve-marquee");
    const btn = document.getElementById("achieve-viewall-btn");
    if(grid) grid.classList.toggle("hidden", !achieveShowAll);
    if(mq) mq.classList.toggle("hidden", achieveShowAll);
    if(btn) btn.textContent = achieveShowAll ? "← Quay lại dạng chạy" : "Xem tất cả →";
}
function toggleAchieveView(){
    achieveShowAll = !achieveShowAll;
    applyAchieveView();
}
function openAchieveModal(index=-1){
    const a=index>=0?achievements[index]:{person:"",title:"",desc:"",date:"",image:""};
    showModal(`
        <h3>${index>=0?"Sửa thành tích":"Thêm thành tích"}</h3>
        <div class="form-group"><label>Thành viên</label>
            <select id="a-person">
                <option value="">-- Tập thể lớp --</option>
                ${members.map(m=>`<option value="${escapeHtml(m.name)}" ${a.person===m.name?"selected":""}>${escapeHtml(m.name)}</option>`).join("")}
            </select>
        </div>
        <div class="form-group"><label>Tên thành tích</label><input type="text" id="a-title" maxlength="120" value="${escapeHtml(a.title)}" placeholder="VD: Học sinh giỏi cấp tỉnh"></div>
        <div class="form-group"><label>Ngày đạt</label><input type="date" id="a-date" value="${escapeHtml(a.date||"")}"></div>
        <div class="form-group"><label>Ảnh thẻ (Chân dung)</label><input type="file" id="a-image" accept="image/*"></div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" id="btn-save-achieve" onclick="submitAchievement(${index})">Lưu</button>
        </div>
    `);
}

async function submitAchievement(index){
    const btnSave = document.getElementById("btn-save-achieve");
    if (btnSave && btnSave.disabled) return;

    const person=document.getElementById("a-person").value, title=document.getElementById("a-title").value.trim(),
        date=document.getElementById("a-date").value, file=document.getElementById("a-image").files[0];
    if(!title) return alert("Nhập tên thành tích!");
    
    let image=index>=0?(achievements[index].image||""):"";
    if(!image && !file && index<0) return alert("Chọn ảnh chân dung!");

    if (btnSave) { btnSave.disabled = true; btnSave.style.opacity = "0.6"; btnSave.innerText = "Đang lưu..."; }

    try {
        const oldImage = index >= 0 ? (achievements[index].image || "") : "";
        if(file){ image=await compressImage(file,600,0.8); }
        const data={id:index>=0?achievements[index].id:Date.now(),person,title,date,image};
        if(index>=0) achievements[index]=data; else achievements.unshift(data);
        
        const saved = await saveData();
        if (!saved) return;
        if (file && oldImage && oldImage !== image) await deleteCloudinaryAssets([oldImage]);
        renderAchievements(); closeModal();
    } catch(e) {
        alert("Có lỗi xảy ra: " + e);
        if (btnSave) { btnSave.disabled = false; btnSave.style.opacity = "1"; btnSave.innerText = "Lưu"; }
    }
}
async function deleteAchievement(id){
    if (!confirm("Xóa thành tích này?")) return;
    const achievement = achievements.find(a => a.id === id);
    achievements = achievements.filter(a => a.id !== id);
    const saved = await saveData();
    if (!saved) return;
    await deleteCloudinaryAssets([achievement?.image]);
    renderAchievements();
}

/* ===== DẤU MỐC HÀNH TRÌNH (dữ liệu vẫn lưu trong memoryFolders nên không mất ảnh cũ) ===== */
const MILE_TYPES = {
    hoc:       { icon: "🎓", label: "Học tập" },
    sukien:    { icon: "🎉", label: "Sự kiện" },
    dangoai:   { icon: "🏕️", label: "Dã ngoại" },
    kyniem:    { icon: "💗", label: "Kỷ niệm" },
    thanhtich: { icon: "🏆", label: "Thành tích" },
    khac:      { icon: "✨", label: "Khác" }
};
let mileSortDesc = false;

function schoolYearOf(dateStr){
    if(!dateStr) return "";
    const [y, m] = String(dateStr).split("-").map(Number);
    if(!y || !m) return "";
    return m >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}
function folderSortKey(f){ return f.date ? Date.parse(f.date) || 0 : (f.id || 0); }
function folderImages(f){ return (f.media || []).filter(m => m.type !== "video" && rawUrl(m.src)); }

function toggleMileSort(){
    mileSortDesc = !mileSortDesc;
    const b = document.getElementById("mile-sort-btn");
    if(b) b.textContent = mileSortDesc ? "↑ Mới nhất trước" : "↓ Cũ nhất trước";
    renderFolders();
}

function mileItemHtml(f, i){
    const t = MILE_TYPES[f.type] || null;
    const icon = escapeHtml(f.icon || (t ? t.icon : "📁"));
    const imgs = folderImages(f);
    const shown = imgs.slice(0, 8);
    const more = imgs.length - shown.length;
    const total = (f.media || []).length;
    const year = schoolYearOf(f.date);
    const gold = f.type === "thanhtich";
    const thumbs = shown.map((m, k) => `
        <div class="mile-ph" onclick="openFolderLightbox(${f.id}, ${k})">
            <img src="${safeUrl(m.src)}" alt="${escapeHtml(f.name)}" loading="lazy" decoding="async">
            ${k === shown.length - 1 && more > 0 ? `<span class="mile-more">+${more}</span>` : ""}
        </div>`).join("");
    const subParts = [];
    if (f.date) subParts.push(formatBirthday(f.date));
    if (year) subParts.push(year);
    return `
    <article class="mile-item${gold ? " is-gold" : ""}" style="--i:${Math.min(i, 6)}">
        <div class="mile-node"></div>
        <div class="mile-card">
            <div class="mile-admin admin-only">
                <button onclick="openFolderModal(${f.id})" title="Sửa dấu mốc">✎</button>
                <button onclick="deleteFolder(event, ${f.id})" title="Xóa dấu mốc">✕</button>
            </div>
            <h3 class="mile-title">${gold ? `<i class="mile-star">★</i>` : ""}<span class="mile-ico">${icon}</span>${escapeHtml(f.name)}</h3>
            <div class="mile-sub">${subParts.join(" · ")}${t ? `<span class="mile-type">${t.icon} ${t.label}</span>` : ""}</div>
            ${f.desc ? `<p class="mile-desc">${escapeHtml(f.desc)}</p>` : ""}
            ${imgs.length ? `<div class="mile-photos">${thumbs}</div>` : `<div class="mile-empty">Chưa có ảnh nào ♡</div>`}
            <div class="mile-foot"><button class="mile-open" onclick="openFolderDetail(${f.id})">📂 Xem tất cả (${total})</button></div>
        </div>
    </article>`;
}

function renderFolders() {
    const wrap = document.getElementById("folders-grid");
    if (!wrap) return;

    // bộ lọc: năm học + loại
    const sel = document.getElementById("mile-filter");
    const years = [...new Set(memoryFolders.map(f => schoolYearOf(f.date)).filter(Boolean))].sort().reverse();
    const types = Object.keys(MILE_TYPES).filter(k => memoryFolders.some(f => f.type === k));
    if (sel) {
        const cur = sel.value || "all";
        sel.innerHTML = `<option value="all">Mọi năm học / loại</option>`
            + (years.length ? `<optgroup label="Năm học">${years.map(y => `<option value="y:${y}">Năm học ${y}</option>`).join("")}</optgroup>` : "")
            + (types.length ? `<optgroup label="Loại">${types.map(k => `<option value="t:${k}">${MILE_TYPES[k].icon} ${MILE_TYPES[k].label}</option>`).join("")}</optgroup>` : "");
        sel.value = [...sel.options].some(o => o.value === cur) ? cur : "all";
    }
    const flt = sel ? sel.value : "all";

    let list = memoryFolders.filter(f => {
        if (flt.startsWith("y:")) return schoolYearOf(f.date) === flt.slice(2);
        if (flt.startsWith("t:")) return f.type === flt.slice(2);
        return true;
    });
    list.sort((a, b) => mileSortDesc ? folderSortKey(b) - folderSortKey(a) : folderSortKey(a) - folderSortKey(b));

    const cnt = document.getElementById("mile-count");
    if (cnt) cnt.textContent = `${list.length} dấu mốc`;

    if (memoryFolders.length === 0) {
        wrap.innerHTML = `<p class="empty-achieve">Chưa có dấu mốc nào. Admin hãy thêm nhé ♡</p>`;
        return;
    }
    if (list.length === 0) {
        wrap.innerHTML = `<p class="empty-achieve">Không có dấu mốc nào khớp bộ lọc.</p>`;
        return;
    }
    wrap.innerHTML = list.map(mileItemHtml).join("");
    setupTimelineObserver();
    requestAnimationFrame(updateTimelineProgress);
}

/* các nốt sáng dần khi cuộn tới + thanh ray tô màu theo tiến độ cuộn */
let mileIO = null;
function setupTimelineObserver(){
    if (mileIO) mileIO.disconnect();
    const items = document.querySelectorAll("#folders-grid .mile-item");
    if (!("IntersectionObserver" in window)) { items.forEach(el => el.classList.add("lit")); return; }
    mileIO = new IntersectionObserver(entries => {
        entries.forEach(en => en.target.classList.toggle("lit", en.isIntersecting || en.boundingClientRect.top < 0));
    }, { threshold: 0.2, rootMargin: "0px 0px -12% 0px" });
    items.forEach(el => mileIO.observe(el));
}
function updateTimelineProgress(){
    const tl = document.getElementById("folders-grid");
    if (!tl || tl.offsetParent === null) return;
    const r = tl.getBoundingClientRect();
    if (!r.height) return;
    const p = Math.min(1, Math.max(0, (window.innerHeight * 0.55 - r.top) / r.height));
    tl.style.setProperty("--prog", p.toFixed(3));
}
window.addEventListener("scroll", updateTimelineProgress, { passive: true });
window.addEventListener("resize", updateTimelineProgress);

function openFolderDetail(id) {
    currentFolderId = id;
    const folder = memoryFolders.find(f => f.id === id);
    if (!folder) return;
    document.getElementById('folder-view').classList.add('hidden');
    document.getElementById('folder-detail').classList.remove('hidden');
    document.getElementById('folder-detail-title').textContent = folder.name;
    renderMedia();
    window.scrollTo({ top: 0, behavior: "smooth" });
}
function closeFolderDetail() {
    currentFolderId = null;
    document.getElementById('folder-view').classList.remove('hidden');
    document.getElementById('folder-detail').classList.add('hidden');
    renderFolders();
}
function renderMedia() {
    const grid = document.getElementById('media-grid');
    const folder = memoryFolders.find(f => f.id === currentFolderId);
    if (!grid || !folder) return;
    grid.innerHTML = '';
    if (!folder.media || folder.media.length === 0) {
        grid.innerHTML = `<p class="empty-achieve" style="grid-column:1/-1;">Thư mục chưa có file nào ♡</p>`;
        return;
    }
    folder.media.forEach((m) => {
        const item = document.createElement('div');
        item.className = 'media-item';
        const safeSrc = safeUrl(m.src);
        let imgHtml = '';
        if(m.type === 'video') {
            imgHtml = `<video src="${safeSrc}" controls preload="metadata"></video>`;
        } else {
            const imgIdx = folderImages(folder).indexOf(m);
            imgHtml = `<img src="${safeSrc}" alt="" onclick="openFolderLightbox(${folder.id}, ${imgIdx})">`;
        }
        item.innerHTML = `
            <button class="media-del" onclick="deleteMedia(${m.id})">×</button>
            ${imgHtml}
        `;
        grid.appendChild(item);
    });
}
function openFolderLightbox(folderId, idx) {
    const folder = memoryFolders.find(f => f.id === folderId);
    if (!folder) return;
    const imgs = folderImages(folder).map(x => rawUrl(x.src));
    if (!imgs.length) return;
    openLightbox(imgs, Math.max(0, Math.min(Number(idx) || 0, imgs.length - 1)), folder.name);
}
async function deleteMedia(id) {
    if (!confirm("Xóa file này khỏi thư mục?")) return;
    const folder = memoryFolders.find(f => f.id === currentFolderId);
    if (!folder) return;
    const media = folder.media.find(m => m.id === id);
    folder.media = folder.media.filter(m => m.id !== id);
    const saved = await saveData();
    if (!saved) return;
    await deleteCloudinaryAssets([media?.src]);
    renderMedia();
}
function openAddFolderModal() { openFolderModal(null); }
function openFolderModal(id) {
    const f = id ? memoryFolders.find(x => x.id === id) : null;
    const v = {
        name: f ? f.name : "", icon: f ? (f.icon || "📁") : "📁",
        date: f ? (f.date || "") : new Date().toISOString().slice(0, 10),
        type: f ? (f.type || "") : "", desc: f ? (f.desc || "") : ""
    };
    showModal(`
        <h3>${f ? "Sửa dấu mốc" : "Thêm dấu mốc"}</h3>
        <div class="form-group"><label>Tên dấu mốc</label><input type="text" id="f-name" maxlength="80" placeholder="VD: Dã ngoại Đại Lải" value="${escapeHtml(v.name)}"></div>
        <div class="form-group"><label>Ngày diễn ra</label><input type="date" id="f-date" value="${escapeHtml(v.date)}"></div>
        <div class="form-group"><label>Loại</label>
            <select id="f-type"><option value="">-- Không chọn --</option>
            ${Object.entries(MILE_TYPES).map(([k, t]) => `<option value="${k}" ${v.type === k ? "selected" : ""}>${t.icon} ${t.label}</option>`).join("")}
            </select>
        </div>
        <div class="form-group"><label>Icon (emoji)</label><input type="text" id="f-icon" maxlength="10" placeholder="VD: 🌸, 🏖️" value="${escapeHtml(v.icon)}"></div>
        <div class="form-group"><label>Mô tả ngắn</label><textarea id="f-desc" maxlength="500" placeholder="Kể đôi câu về dấu mốc này...">${escapeHtml(v.desc)}</textarea></div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" id="btn-save-folder" onclick="submitFolder(${f ? f.id : "null"})">${f ? "Lưu" : "Tạo"}</button>
        </div>
    `);
}

async function submitFolder(id) {
    const btnSave = document.getElementById("btn-save-folder");
    if (btnSave && btnSave.disabled) return;

    const name = document.getElementById('f-name').value.trim();
    const icon = document.getElementById('f-icon').value.trim() || '📁';
    const date = document.getElementById('f-date').value;
    const type = document.getElementById('f-type').value;
    const desc = document.getElementById('f-desc').value.trim();
    if (!name) return alert("Nhập tên dấu mốc!");

    if (btnSave) { btnSave.disabled = true; btnSave.style.opacity = "0.6"; btnSave.innerText = "Đang lưu..."; }
    try {
        if (id) {
            const f = memoryFolders.find(x => x.id === id);
            if (f) Object.assign(f, { name, icon, date, type, desc });
            if (currentFolderId === id) document.getElementById('folder-detail-title').textContent = name;
        } else {
            memoryFolders.push({ id: Date.now(), name, icon, date, type, desc, media: [] });
        }
        await saveData();
        renderFolders();
        closeModal();
    } catch (e) {
        alert("Lỗi khi lưu dấu mốc!");
        if (btnSave) { btnSave.disabled = false; btnSave.style.opacity = "1"; btnSave.innerText = id ? "Lưu" : "Tạo"; }
    }
}
async function deleteFolder(e, id) {
    if (e && e.stopPropagation) e.stopPropagation();
    if (!confirm("Xóa dấu mốc này và toàn bộ ảnh/video bên trong?")) return;
    const folder = memoryFolders.find(f => f.id === id);
    memoryFolders = memoryFolders.filter(f => f.id !== id);
    const saved = await saveData();
    if (!saved) return;
    await deleteCloudinaryAssets((folder?.media || []).map(m => m.src));
    renderFolders();
}
function openAddMediaModal() {
    showModal(`
        <h3>Thêm ảnh/video</h3>
        <div class="form-group"><label>Chọn file (có thể chọn nhiều)</label><input type="file" id="media-files" accept="image/*,video/*" multiple></div>
        <p style="font-size:11px;color:var(--muted);margin-bottom:10px;">* Lưu ý: Video nên chọn dung lượng vừa phải để tải lên nhanh hơn!</p>
        
        <div class="upload-progress-container" id="progress-container">
            <div class="upload-progress-bar" id="progress-bar"></div>
        </div>
        <div class="upload-progress-text" id="progress-text"></div>

        <div class="modal-actions" id="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" onclick="submitAddMedia()">Tải lên</button>
        </div>
    `);
}
async function submitAddMedia() {
    const files = [...document.getElementById('media-files').files];
    if (files.length === 0) return alert("Chọn file!");
    const folder = memoryFolders.find(f => f.id === currentFolderId);
    if (!folder) return;

    const progressContainer = document.getElementById('progress-container');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    const modalActions = document.getElementById('modal-actions');

    if(progressContainer) progressContainer.style.display = 'block';
    if(modalActions) modalActions.style.display = 'none';

    let totalFiles = files.length;

    for (let i = 0; i < totalFiles; i++) {
        const file = files[i];
        try {
            if(progressText) progressText.textContent = `Đang tải file ${i + 1}/${totalFiles}: ${file.name} (0%)`;

            const src = await uploadToCloudinaryWithProgress(file, (percent) => {
                if(progressBar) progressBar.style.width = percent + '%';
                if(progressText) progressText.textContent = `Đang tải file ${i + 1}/${totalFiles}: ${file.name} (${percent}%)`;
            });

            const type = file.type.startsWith('video/') ? 'video' : 'image';
            folder.media.push({ id: Date.now() + Math.random(), src, type });

        } catch (e) { 
            console.error("Lỗi:", e); 
            alert("Lỗi tải file: " + e);
            if(modalActions) modalActions.style.display = 'flex';
            return; 
        }
    }

    if(progressText) progressText.textContent = "Đang lưu lên hệ thống...";
    const success = await saveData();
    if(success) {
        renderMedia(); 
        closeModal();
    } else {
        if(modalActions) modalActions.style.display = 'flex';
    }
}
function toggleLinkAttachment(forceState) {
  const box = document.getElementById('link-attachment');
  if (!box) return;

  // Dùng class hidden thay vì style.display vì .hidden có !important trong CSS.
  const isCurrentlyOpen = !box.classList.contains('hidden');
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !isCurrentlyOpen;

  box.classList.toggle('hidden', !shouldOpen);
  box.style.removeProperty('display');

  // Nếu đóng khung gắn link thì xóa trắng dữ liệu đang nhập để tránh đăng nhầm link cũ.
  if (!shouldOpen) {
    const urlInput = document.getElementById('post-link-url');
    const titleInput = document.getElementById('post-link-title');
    if (urlInput) urlInput.value = '';
    if (titleInput) titleInput.value = '';
  } else {
    const urlInput = document.getElementById('post-link-url');
    if (urlInput) urlInput.focus();
  }
}
function previewPostFiles() {
    const fileInput = document.getElementById("post-files");
    const newFiles = Array.from(fileInput.files);
    
    if (composerFiles.length + newFiles.length > 12) {
        showCustomAlert("Chỉ được đăng tối đa 12 ảnh/video cùng lúc!");
        fileInput.value = "";
        return;
    }
    
    composerFiles = composerFiles.concat(newFiles);
    fileInput.value = ""; // Reset input để có thể chọn tiếp
    renderComposerPreview();
}

function renderComposerPreview() {
    const preview = document.getElementById("post-preview");
    preview.innerHTML = composerFiles.map((f, index) => {
        const url = URL.createObjectURL(f);
        const isVideo = f.type.startsWith('video/');
        const mediaHtml = isVideo
            ? `<video src="${url}" style="width:60px;height:60px;border-radius:8px;object-fit:cover;"></video>`
            : `<img src="${url}" style="width:60px;height:60px;border-radius:8px;object-fit:cover;">`;
            
        return `
            <div style="position:relative; display:inline-block; margin-right:8px; margin-bottom:8px; animation: appear 0.2s ease;">
                ${mediaHtml}
                <button type="button" onclick="removeComposerFile(${index})" title="Xóa file này" style="position:absolute; top:-6px; right:-6px; background:var(--danger); color:white; border:none; border-radius:50%; width:22px; height:22px; font-size:14px; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow: 0 2px 5px rgba(0,0,0,0.5);">×</button>
            </div>
        `;
    }).join("");
}

function removeComposerFile(index) {
    composerFiles.splice(index, 1); // Xóa file khỏi mảng
    renderComposerPreview(); // Vẽ lại giao diện
}

async function submitPost(){
    const text = document.getElementById("post-text").value.trim();
    // Lấy dữ liệu link (nếu có nhập)
    const linkTitle = document.getElementById("post-link-title") ? document.getElementById("post-link-title").value.trim() : "";
    const linkUrl = document.getElementById("post-link-url") ? document.getElementById("post-link-url").value.trim() : "";
    
    const files = composerFiles;
    
    if (!text && files.length === 0 && !linkUrl) return alert("Hãy viết gì đó, chọn ảnh hoặc gắn link nhé!");
    if (linkUrl && !linkTitle) return alert("Vui lòng nhập tiêu đề cho Link!");
    
    showProgressModal("Đang đăng bài viết...");

    let mediaList = []; 
    let totalFiles = files.length;

    try {
        if (totalFiles > 0) {
            for (let i = 0; i < totalFiles; i++) {
                const f = files[i];
                const url = await uploadToCloudinaryWithProgress(f, (percent) => {
                    const overallPercent = Math.round(((i + (percent / 100)) / totalFiles) * 100);
                    const bar = document.getElementById("post-progress-bar");
                    const txt = document.getElementById("post-progress-text");
                    if (bar) bar.style.width = overallPercent + "%";
                    if (txt) txt.textContent = `Đang tải file ${i + 1}/${totalFiles}: ${f.name} (${overallPercent}%)`;
                });
                const type = f.type.startsWith('video/') ? 'video' : 'image';
                mediaList.push({ url, type });
            }
        } else {
            const bar = document.getElementById("post-progress-bar");
            const txt = document.getElementById("post-progress-text");
            if(bar) bar.style.width = "100%";
            if(txt) txt.textContent = "Hoàn tất!";
        }
    } catch(e) {
        closeModal();
        return alert("Lỗi tải file lên: " + e);
    }
    
    posts.unshift({
        id: Date.now(),
        text,
        linkTitle, // Dữ liệu mới
        linkUrl,   // Dữ liệu mới
        images: mediaList,
        time: Date.now(),
        likes: 0,
        comments: []
    });

    const saved = await saveData();
    if (!saved) {
        closeModal();
        renderPosts();
        alert("Bài viết chưa được xác nhận lưu lên Firebase. Hãy thử lại sau khi kiểm tra kết nối.");
        return;
    }
    
    document.getElementById("post-text").value = "";
    document.getElementById("post-files").value = "";
    composerFiles = [];
    renderComposerPreview(); 
    if(document.getElementById("post-link-title")) document.getElementById("post-link-title").value = "";
    if(document.getElementById("post-link-url")) document.getElementById("post-link-url").value = "";
    
    // Đóng khung link lại
    const linkDiv = document.getElementById("link-attachment");
    if(linkDiv && !linkDiv.classList.contains("hidden")) toggleLinkAttachment();

    renderPosts();
    closeModal();
}

function timeAgo(ts){
    const s=Math.floor((Date.now()-ts)/1000);
    if(s<60) return "Vừa xong";
    const m=Math.floor(s/60); if(m<60) return `${m} phút trước`;
    const h=Math.floor(m/60); if(h<24) return `${h} giờ trước`;
    const d=Math.floor(h/24); if(d<7) return `${d} ngày trước`;
    return new Date(ts).toLocaleDateString("vi-VN");
}
window.goToMember = function(name) {
    const isTeacher = teachers.some(t => (t.name || "").toLowerCase() === name.toLowerCase());
    const pageId = isTeacher ? 'teachers' : 'members';
    const listId = isTeacher ? 'teacher-list' : 'member-list';
    const searchInputId = isTeacher ? 'search-teacher' : 'search-member';
    const renderFunc = isTeacher ? renderTeachers : renderMembers;

    showPage(pageId);

    const searchInput = document.getElementById(searchInputId);
    if (searchInput) {
        searchInput.value = '';
        renderFunc(''); 
    }

    setTimeout(() => {
        const listBody = document.getElementById(listId);
        if (!listBody) return;

        const rows = listBody.querySelectorAll('.person-card');
        let targetRow = null;

        for (let row of rows) {
            const nameEl = row.querySelector('.pc-name');
            if (nameEl && nameEl.textContent.trim().toLowerCase() === name.toLowerCase()) {
                targetRow = row;
                break;
            }
        }

        if (targetRow) {
            targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            targetRow.classList.remove('highlighted-row');
            void targetRow.offsetWidth; 
            targetRow.classList.add('highlighted-row');
            
            setTimeout(() => {
                targetRow.classList.remove('highlighted-row');
            }, 5000);
        }
    }, 100); // Đợi 100ms
};

function formatMentions(text) {
    if (!text) return "";
    let safeText = escapeHtml(text); 

    // Gộp cả 2 mảng để quét tên
    const allPeople = [...members, ...teachers];
    const sortedNames = allPeople
        .map(p => (p.name || "").trim())
        .filter(n => n)
        .sort((a, b) => b.length - a.length);

    // Lọc trùng tên để tránh lỗi thay thế lặp vòng
    const uniqueNames = [...new Set(sortedNames)];

    uniqueNames.forEach(name => {
        const safeNameForRegex = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`@(${safeNameForRegex})`, 'gi');
        
        safeText = safeText.replace(regex, (match, matchedName) => {
            return `<span class="mention" onclick="goToMember('${escapeHtml(name)}')">${match}</span>`;
        });
    });

    return safeText;
}
function postHtml(p){
    const n = p.images ? p.images.length : 0;
    
    const renderMediaCell = (item, i) => {
        const isObject = typeof item === 'object' && item !== null;
        const url = safeUrl(isObject ? item.url : item);
        const type = isObject ? item.type : 'image';

        if (type === 'video') {
            return `<div class="pg-cell">
                        <video src="${url}" controls style="width:100%;height:100%;object-fit:cover;"></video>
                        ${i === 3 && n > 4 ? `<div class="pg-more">+${n-4}</div>` : ""}
                    </div>`;
        } else {
            return `<div class="pg-cell" onclick="openPostImage(${p.id},${i})">
                        <img src="${url}" alt="">
                        ${i === 3 && n > 4 ? `<div class="pg-more">+${n-4}</div>` : ""}
                    </div>`;
        }
    };

    let grid = "";
    let linkCardHtml = "";
    let titleHtml = "";
    if (p.linkTitle) {
        // Đổi escapeHtml thành formatMentions
        titleHtml = `<div class="post-main-title">${formatMentions(p.linkTitle)}</div>`;
    }
    const cleanedLinkUrl = safeUrl(p.linkUrl);
    if (cleanedLinkUrl) {
        let thumbUrl = n > 0 ? (typeof p.images[0] === 'object' ? safeUrl(p.images[0].url) : safeUrl(p.images[0])) : "";

        // Kiểm tra xem có phải link Facebook không để đổi giao diện nút
        const isFb = cleanedLinkUrl.includes("facebook.com") || cleanedLinkUrl.includes("fb.watch") || cleanedLinkUrl.includes("fb.me");

        // Tạo nút "Đi đến bài viết" (Có logo FB hoặc logo Web)
        const actionBtnHtml = isFb 
            ? `<div style="display:inline-flex; align-items:center; gap:6px; background:rgba(24,119,242,0.15); color:#1877f2; padding:6px 14px; border-radius:20px; font-size:12px; font-weight:700; margin-top:4px;">
                 <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg> 
                 Đi đến bài viết
               </div>`
            : `<div style="display:inline-flex; align-items:center; gap:6px; background:rgba(141,186,245,0.15); color:var(--blue); padding:6px 14px; border-radius:20px; font-size:12px; font-weight:700; margin-top:4px;">
                 🌐 Đi đến trang web
               </div>`;

        linkCardHtml = `
        <a href="${cleanedLinkUrl}" target="_blank" rel="noopener noreferrer" class="link-preview-card">
            ${thumbUrl ? `<img src="${thumbUrl}" class="link-image" alt="Thumbnail">` : `<div style="height:140px; background:var(--chip); display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:13px; font-weight:bold;">🔗 Bài viết không có ảnh bìa</div>`}
            <div class="link-info">
                <div style="color:var(--text); font-size:14px; margin-bottom:6px;">Xem chi tiết hơn ở:</div>
                ${actionBtnHtml}
            </div>
        </a>`;
    }
    else if (n > 0) {
        grid = `<div class="post-grid n${Math.min(n, 4)}">${p.images.slice(0, 4).map((item, i) => renderMediaCell(item, i)).join("")}</div>`;
    }
    
    const safeAdminPhoto = "";
    
    // Check trạng thái Ghim
    const pinBadge = p.pinned ? `<div class="pinned-badge">📌 Bài viết đã ghim</div>` : "";
    const pinBtn = isAdmin ? `<button class="post-pin-btn ${p.pinned ? 'is-pinned' : ''}" onclick="togglePin(${p.id})" title="${p.pinned ? 'Bỏ ghim' : 'Ghim bài'}">📌</button>` : "";

    const comments = (p.comments || []).map((c, i) => {
        // ... (phần code comment giữ nguyên không đổi)
        const isAdminComment = c.name === "Admin";
        return `
        <div class="cmt">
            ${isAdminComment && safeAdminPhoto 
            ? `<img src="${safeAdminPhoto}" style="width:30px;height:30px;border-radius:50%;object-fit:cover;flex-shrink:0;">` 
            : `<div class="cmt-avatar" style="${isAdminComment ? 'background:var(--success-soft);color:#38d9a9;' : ''}">${escapeHtml((c.name || "?").trim().charAt(0).toUpperCase())}</div>`
            }
            <div>
                <div class="cmt-bubble">
                    <strong class="${isAdminComment ? 'is-admin' : ''}">${escapeHtml(c.name)}</strong>
                    <p>${formatMentions(c.text)}</p>
                </div>
                <div class="cmt-meta">${timeAgo(c.time)}<button class="admin-only cmt-del" onclick="deleteComment(${p.id},${i})">Xóa</button></div>
            </div>
        </div>`;
    }).join("");

    const savedName = isAdmin ? "Admin" : escapeHtml(localStorage.getItem('class_visitor') || "");
    const readonly = isAdmin ? 'readonly style="background:var(--success-soft);color:#38d9a9;font-weight:700;"' : '';

    return `
        ${pinBadge}
        <div class="post-head">
            ${safeAdminPhoto ? `<img src="${safeAdminPhoto}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;flex-shrink:0;">` : `<div class="avatar-circle">12A1</div>`}
            <div><strong>Admin · 12A1-k59</strong><div class="post-time">${timeAgo(p.time)} · 🌐</div></div>
            <div class="admin-only" style="margin-left:auto; display:flex; align-items:center;">
                ${pinBtn}
                <button class="post-del" onclick="deletePost(${p.id})" title="Xóa bài">🗑</button>
            </div>
        </div>
        ${titleHtml}
        ${p.text ? `<p class="post-text">${formatMentions(p.text)}</p>` : ""}
        ${linkCardHtml}
        ${grid}
    `;
}

function renderPosts(){
    const feed = document.getElementById("post-feed"); 
    if(!feed) return;
    feed.innerHTML = "";
    if(posts.length === 0){feed.innerHTML = `<p class="empty-achieve">Chưa có bài đăng nào.</p>`;return;}
    
    // Lọc và sắp xếp: Đẩy bài Ghim lên trên cùng, sau đó xếp theo thời gian mới nhất
    const sortedPosts = [...posts].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return b.time - a.time;
    });

    sortedPosts.forEach(p => {
        const art = document.createElement("article"); 
        art.className = "post-card"; 
        art.id = `post-${p.id}`;
        // Tô viền đỏ nhẹ nếu bài viết được ghim
        if(p.pinned) art.style.borderColor = "rgba(255, 107, 107, 0.4)"; 
        art.innerHTML = postHtml(p); 
        feed.appendChild(art);
    });
}
function openPostImage(id, imgIndex) {
  const p = posts.find(item => item.id === id);
  if (!p || !Array.isArray(p.images)) return;

  const onlyImages = p.images.filter(media => {
    const url = typeof media === "string" ? media : media?.url;
    const type = typeof media === "string" ? "image" : media?.type;
    return url && type !== "video" && !/\.(mp4|webm|ogg|mov)(\?|$)/i.test(url);
  }).map(media => (typeof media === "string" ? media : media.url));

  if (!onlyImages.length) return;
  const safeIndex = Math.max(0, Math.min(imgIndex, onlyImages.length - 1));
  // Truyền onlyImages và safeIndex vào lightbox của bạn
  openLightbox(onlyImages, safeIndex);
}

async function deletePost(id){
    if (!confirm("Xóa bài đăng này?")) return;
    const post = posts.find(x => x.id === id);
    posts = posts.filter(x => x.id !== id);
    delete myLikes[id];
    const saved = await saveData();
    if (!saved) return;
    await deleteCloudinaryAssets(getPostMediaUrls(post));
    renderPosts();
}
async function togglePin(id) {
    const p = posts.find(x => x.id === id);
    if (!p) return;
    p.pinned = !p.pinned; // Đảo ngược trạng thái ghim
    await saveData();
    renderPosts(); // Tải lại bảng tin để xếp nó lên đầu
}
async function deleteComment(postId, commentIndex) {
    const p = posts.find(x => x.id === postId);
    if (!p || !Array.isArray(p.comments)) return;
    if (confirm("Xóa bình luận này?")) {
        p.comments.splice(commentIndex, 1);
        await saveData();
        renderPosts();
    }
}
const LB_FRAMES = [
    { k: "classic",  n: "Cổ điển" },
    { k: "polaroid", n: "Polaroid" },
    { k: "neon",     n: "Neon" },
    { k: "pastel",   n: "Pastel" },
    { k: "minimal",  n: "Tối giản" }
];
let lb = { list: [], i: 0, caps: "" };
let lbFrame = 0, lbZoomed = false;
try {
    const savedFrame = LB_FRAMES.findIndex(f => f.k === localStorage.getItem("class_lb_frame"));
    if (savedFrame >= 0) lbFrame = savedFrame;
} catch (e) {}

function openLightbox(list, i = 0, caps = "") {
    list = (list || []).map(u => String(u || "").replace(/&amp;/g, "&")).filter(Boolean);
    if (!list.length) return;
    lb = { list, i: Math.min(Math.max(0, i), list.length - 1), caps };
    lbZoomed = false;
    renderLightbox();
    document.getElementById("lightbox").classList.remove("hidden");
    document.body.style.overflow = "hidden";
}
function renderLightbox() {
    const multi = lb.list.length > 1;
    const cap = Array.isArray(lb.caps) ? (lb.caps[lb.i] || "") : lb.caps;
    const img = document.getElementById("lb-img");
    const frame = document.getElementById("lb-frame");
    const f = LB_FRAMES[lbFrame];
    frame.className = "lb-frame frame-" + f.k + (lbZoomed ? " zoomed" : "");
    img.style.transformOrigin = "center";
    img.src = lb.list[lb.i];
    img.alt = cap || "";
    document.getElementById("lb-frame-name").textContent = f.n;
    document.getElementById("lb-prev").style.display = multi ? "block" : "none";
    document.getElementById("lb-next").style.display = multi ? "block" : "none";
    document.getElementById("lb-count").textContent = multi ? `${lb.i + 1} / ${lb.list.length}` : "1 ảnh";
    document.getElementById("lb-cap").textContent = cap || "";
    document.getElementById("lb-download").href = lb.list[lb.i];

    const th = document.getElementById("lb-thumbs");
    if (multi) {
        th.style.display = "flex";
        th.innerHTML = lb.list.slice(0, 120).map((u, k) =>
            `<button class="lb-thumb ${k === lb.i ? "on" : ""}" onclick="lbGo(${k})"><img src="${escapeHtml(u)}" alt="" loading="lazy"></button>`).join("");
        const on = th.querySelector(".on");
        if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
        [1, -1].forEach(d => { const n = new Image(); n.src = lb.list[(lb.i + d + lb.list.length) % lb.list.length]; });
    } else {
        th.style.display = "none"; th.innerHTML = "";
    }
}
function lbGo(k) { lb.i = k; lbZoomed = false; renderLightbox(); }
function lbStep(d) { lb.i = (lb.i + d + lb.list.length) % lb.list.length; lbZoomed = false; renderLightbox(); }
function lbFrameNext() {
    lbFrame = (lbFrame + 1) % LB_FRAMES.length;
    try { localStorage.setItem("class_lb_frame", LB_FRAMES[lbFrame].k); } catch (e) {}
    renderLightbox();
}
function lbSetOrigin(e) {
    const inner = document.querySelector("#lb-frame .lb-inner");
    const img = document.getElementById("lb-img");
    if (!inner) return;
    const r = inner.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100));
    const y = Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100));
    img.style.transformOrigin = `${x}% ${y}%`;
}
function lbZoomToggle(ev) {
    lbZoomed = !lbZoomed;
    document.getElementById("lb-frame").classList.toggle("zoomed", lbZoomed);
    if (lbZoomed && ev && ev.clientX !== undefined) lbSetOrigin(ev);
    else document.getElementById("lb-img").style.transformOrigin = "center";
}
function closeLightbox() {
    document.getElementById("lightbox").classList.add("hidden");
    document.getElementById("lb-img").removeAttribute("src");
    document.body.style.overflow = "";
    lbZoomed = false;
}
document.getElementById("lb-img").addEventListener("click", e => lbZoomToggle(e));
document.getElementById("lb-img").addEventListener("mousemove", e => { if (lbZoomed) lbSetOrigin(e); });
document.addEventListener("keydown", e => {
    if (document.getElementById("lightbox").classList.contains("hidden")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft" && lb.list.length > 1) lbStep(-1);
    if (e.key === "ArrowRight" && lb.list.length > 1) lbStep(1);
    if (e.key === "f" || e.key === "F") lbFrameNext();
    if (e.key === "z" || e.key === "Z") lbZoomToggle();
});
(function () {
    const el = document.getElementById("lightbox");
    let sx = 0, sy = 0;
    el.addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", e => {
        if (lbZoomed || lb.list.length < 2) return;
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) lbStep(dx < 0 ? 1 : -1);
    }, { passive: true });
})();

/* Bấm vào BẤT KỲ ảnh nào trên web (thành viên, thành tích, dấu mốc, sự kiện...) => mở khung xem ảnh.
   Ảnh nào đã có sẵn onclick riêng (ảnh bài viết, thư mục...) thì giữ nguyên cách cũ. */
document.addEventListener("click", e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.closest("#lightbox, .heart-bubble, .mention-dropdown, .post-preview, .avatar-circle, a, button, [onclick]")) return;
    const isWeb = x => /^https?:/i.test(x.currentSrc || x.src || "");
    if (!isWeb(img)) return;                        // bỏ qua ảnh mặc định dạng data:
    const box = img.closest(".post-grid, .mile-photos, .achieve-grid, .marquee, .media-grid, .home-moments, #events-feed, .modal-card");
    const nodes = box ? [...box.querySelectorAll("img")].filter(x => isWeb(x) && !x.closest("a, button, [onclick]")) : [img];
    const urls = [], caps = []; let idx = 0;
    nodes.forEach(x => {
        const u = x.currentSrc || x.src;
        let k = urls.indexOf(u);
        if (k === -1) { urls.push(u); caps.push(x.dataset.cap || x.alt || ""); k = urls.length - 1; }
        if (x === img) idx = k;
    });
    openLightbox(urls, idx, caps);
});


function renderBirthdays(){
    const banner=document.getElementById("birthday-banner"); if(!banner) return;
    const today=members.filter(m=>m.birthday&&nextBirthday(m.birthday).days===0);
    
    if(today.length){
        banner.classList.remove("hidden");
        const namesHtml = today.map(x=>escapeHtml(x.name)).join(", ");
        
        let wishBtnHtml = "";
        const firstPerson = today[0];
        const safeFb = safeUrl(firstPerson.facebook);
        if (safeFb) {
            wishBtnHtml = `<a href="${safeFb}" target="_blank" rel="noopener noreferrer" class="banner-btn" style="text-decoration:none; display:inline-block;">Gửi lời chúc 🎉</a>`;
        } else {
            wishBtnHtml = `<span class="banner-btn" style="cursor:default; opacity:0.7;">Chưa có FB</span>`;
        }

        banner.innerHTML=`🎂 Hôm nay là sinh nhật của <b>${namesHtml}</b>! ${wishBtnHtml}`;
    } else {
        banner.classList.add("hidden");
    }
}
const WISHES=[
    "Chúc {name} luôn xinh đẹp, rạng rỡ và có thật nhiều niềm vui trong ngày 20/10 nhé! 🌷",
    "20/10 vui vẻ nha {name}! Mong bạn luôn khỏe mạnh, hạnh phúc và đạt được mọi ước mơ. ✨",
    "Cảm ơn {name} đã làm cho lớp 12A1 thêm rực rỡ. Chúc bạn luôn cười thật tươi nhé! 🌸",
    "Chúc {name} một ngày 20/10 thật ngọt ngào, được yêu thương và tự tin tỏa sáng! 💜",
    "Chúc {name} học thật giỏi, thi thật tốt và mọi điều tốt đẹp sẽ đến với bạn! 🎀",
    "Mong {name} luôn bình yên và hạnh phúc, dù mai này mỗi người một ngả. Happy 20/10! 🌷"
];
function isWomensDay(){const d=new Date();return d.getMonth()===9&&d.getDate()===20;}
function renderHeartBubbles(){
    let stage=document.getElementById("heart-stage"); 
    if(!stage) {
        const wrapper = document.createElement("div");
        wrapper.id = "heart-stage";
        wrapper.className = "heart-stage";
        const container = document.querySelector("#members-page .full-page-card");
        if(container && (previewBubbles||isWomensDay())) {
            container.insertBefore(wrapper, container.querySelector(".member-toolbar"));
            stage = wrapper;
        } else return;
    }
    if (!stage) return; 

    const show=previewBubbles||isWomensDay();
    if(!show){stage.innerHTML=""; return;}
    const girls=members.filter(m=>m.gender==="Nữ");
    stage.innerHTML="";
    if(girls.length===0){stage.innerHTML=`<p class="empty-achieve" style="padding-top:150px;">Chưa có bạn nữ nào.</p>`;return;}
    girls.forEach((m,i)=>{
        const size=100+Math.round(Math.random()*26);
        const pct=((i+0.5)/girls.length)*100;
        const shortName=m.name.trim().split(/\s+/).slice(-2).join(" ");
        const safePhoto = safeUrl(m.photo);
        const b=document.createElement("button");
        b.className="heart-bubble"; b.title=m.name;
        b.style.cssText=`width:${size}px;height:${size}px;left:calc(${pct}% - ${size/2}px);--dur:${(9+Math.random()*6).toFixed(1)}s;--delay:-${(Math.random()*12).toFixed(1)}s`;
        b.innerHTML=`${safePhoto?`<img src="${safePhoto}" alt="">`:`<span class="heart-emoji">💗</span>`}<span class="heart-name">${escapeHtml(shortName)}</span>`;
        b.addEventListener("click",()=>openWishModal(members.indexOf(m)));
        stage.appendChild(b);
    });
}
function openWishModal(index,wishIdx){
    const m=members[index]; if(!m) return;
    const i=wishIdx!==undefined?wishIdx:Math.floor(Math.random()*WISHES.length);
    const given=m.name.trim().split(/\s+/).slice(-1)[0];
    const safePhoto = safeUrl(m.photo);
    const photo=safePhoto?`<img class="wish-photo" src="${safePhoto}" alt="${escapeHtml(m.name)}">`:`<div class="wish-photo wish-photo-empty">💗</div>`;
    showModal(`
        <div style="text-align:center">
            ${photo}
            <h3 style="margin:14px 0 8px">${escapeHtml(m.name)}</h3>
            <p class="wish-text">${escapeHtml(WISHES[i].replace("{name}",given))}</p>
        </div>
        <div class="modal-actions" style="justify-content:center">
            <button class="btn-cancel" onclick="openWishModal(${index},${(i+1)%WISHES.length})">Lời chúc khác 🎁</button>
            <button class="btn-submit" onclick="closeModal()">Cảm ơn 💜</button>
        </div>
    `);
}

function openImportTKBJsonModal() {
    const currentJson = JSON.stringify(scheduleData, null, 2);
    showModal(`
        <h3>📥 Nhập Thời khóa biểu</h3>
        <p style="font-size:12px; color:var(--muted); margin-bottom:10px;">
            Dán đoạn mã TKB vào ô bên dưới. Bạn có thể dán đoạn text thô (không cần ngoặc nhọn bọc ngoài).
        </p>
        <div class="form-group">
            <textarea id="tkb-json-input" style="width:100%; min-height:250px; font-family:monospace; font-size:13px; padding:10px; border-radius:10px; border:1px solid var(--line); background:var(--field); color:var(--text);">${escapeHtml(currentJson)}</textarea>
        </div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" onclick="saveTKBFromJson()">Lưu Thời khóa biểu</button>
        </div>
    `);
}

async function saveTKBFromJson() {
    let rawInput = document.getElementById('tkb-json-input').value.trim();
    if (!rawInput) return alert("Vui lòng dán mã vào khung!");

    try {
        if (!rawInput.startsWith("{")) rawInput = "{" + rawInput;
        if (!rawInput.endsWith("}")) rawInput = rawInput + "}";
        rawInput = rawInput.replace(/,\s*}/g, "}");
        let fixedInput = rawInput.replace(/(\d+)\s*:/g, '"$1":');

        let parsedData;
        try {
            parsedData = JSON.parse(fixedInput);
        } catch (e) {
            let retryInput = fixedInput.replace(/,(\s*})/g, '$1');
            try {
                parsedData = JSON.parse(retryInput);
            } catch (e2) {
                return alert("❌ Lỗi cú pháp JSON! Hãy kiểm tra lại các dấu phẩy, ngoặc kép.\nChi tiết: " + e.message);
            }
        }

        const validDays = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];
        let newScheduleData = {};
        let hasData = false;

        validDays.forEach(day => {
            if (parsedData[day] && typeof parsedData[day] === 'object') {
                newScheduleData[day] = {};
                for (let tiet in parsedData[day]) {
                    const tietNum = parseInt(tiet);
                    const monHoc = parsedData[day][tiet];
                    if (tietNum >= 1 && tietNum <= 11 && typeof monHoc === 'string') {
                        const safeMonHoc = monHoc.replace(/[<>{}()]/g, "").trim().toUpperCase();
                        if (safeMonHoc) {
                            newScheduleData[day][tietNum] = safeMonHoc;
                            hasData = true;
                        }
                    }
                }
            }
        });

        if (!hasData) return alert("Không tìm thấy dữ liệu TKB hợp lệ!");
        if (!confirm("Hệ thống đã kiểm tra an toàn. Bạn có chắc chắn muốn ghi đè TKB hiện tại không?")) return;

        scheduleData = newScheduleData;
        const success = await saveData();
        if (success) {
            renderTKB();
            closeModal();
            alert("🎉 Đã cập nhật Thời khóa biểu an toàn thành công!");
        }
    } catch (globalError) {
        console.error(globalError);
        alert("Đã xảy ra lỗi không mong muốn. Vui lòng kiểm tra lại dữ liệu dán vào.");
    }
}

function renderSpecialEvents() {
    const feed = document.getElementById("events-feed");
    if (!feed) return;
    feed.innerHTML = "";

    if (specialEvents.length === 0) {
        feed.innerHTML = `<p class="empty-achieve">Chưa có sự kiện nào. Admin hãy đăng video/hình ảnh sự kiện nhé ♡</p>`;
        return;
    }

    specialEvents.forEach((ev, index) => {
        const card = document.createElement("article");
        card.className = "event-post-card ev-card" + (index === 0 ? " ev-first" : "");
        card.style.setProperty("--i", Math.min(index, 8));

        const thumbSrc = safeUrl(ev.thumbnail) || "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23cbd5e1'%3E%3Cpath d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z'/%3E%3C/svg%3E";
        const safeMediaUrl = safeUrl(ev.mediaUrl);
        let clickAttr = "";
        const isVideo = (ev.mediaType === 'youtube' || ev.mediaType === 'video') && safeMediaUrl;
        const isImage = ev.mediaType === 'image' && safeMediaUrl;

        if (isVideo) {
            clickAttr = `onclick="window.open('${safeMediaUrl}', '_blank', 'noopener,noreferrer')"`;
        } else if (isImage) {
            clickAttr = `onclick="openLightbox(['${safeMediaUrl}'], 0, '${escapeHtml(ev.title)}')"`;
        }

        card.innerHTML = `
            <div class="ev-media" ${clickAttr}>
                <img src="${thumbSrc}" alt="" loading="lazy">
                <div class="ev-shade"></div>
                <span class="ev-date">📅 ${ev.date ? escapeHtml(ev.date.split('-').reverse().join('/')) : 'Sự kiện đặc biệt'}</span>
                ${(ev.mediaType === 'youtube' || ev.mediaType === 'video') ? `<span class="ev-play"><i></i></span>` : ''}
                ${isImage ? `<span class="ev-zoom">🔍 Xem ảnh</span>` : ''}
            </div>
            <div class="ev-body">
                <div class="event-post-header">
                    <div class="event-post-title">🎉 ${escapeHtml(ev.title)}</div>
                    <div class="admin-only">
                        <button class="mini-btn danger" onclick="deleteSpecialEvent(${index})">Xóa sự kiện</button>
                    </div>
                </div>
                ${ev.desc ? `<p class="event-post-desc">${escapeHtml(ev.desc)}</p>` : ""}
            </div>
        `;
        feed.appendChild(card);
    });
}

function openAddEventVideoModal() {
    showModal(`
        <h3>🎉 Đăng sự kiện / Video</h3>
        <div class="form-group">
            <label>Tên sự kiện</label>
            <input type="text" id="se-title" maxlength="120" placeholder="VD: Mừng ngày Phụ Nữ Việt Nam 20/10">
        </div>
        <div class="form-group">
            <label>Ngày diễn ra</label>
            <input type="date" id="se-date">
        </div>
        <div class="form-group">
            <label>Loại nội dung:</label>
            <select id="se-media-type" onchange="toggleEventMediaType(this.value)">
                <option value="image">Tải lên ảnh (Mở to khi bấm vào)</option>
                <option value="youtube">Link YouTube (Chuyển sang YouTube khi bấm)</option>
                <option value="video">Tải lên video (Mở trình phát khi bấm)</option>
            </select>
        </div>
        <div class="form-group hidden" id="se-link-group">
            <label>Link YouTube</label>
            <input type="url" id="se-video-link" placeholder="https://www.youtube.com/watch?v=...">
        </div>
        <div class="form-group" id="se-file-group">
            <label>Chọn tệp (Ảnh hoặc Video)</label>
            <input type="file" id="se-file" accept="image/*,video/*">
        </div>
        <div class="form-group" id="se-thumb-group">
            <label id="lbl-thumbnail">Ảnh Thumbnail (Bắt buộc để hiển thị to ở ngoài)</label>
            <input type="file" id="se-thumbnail" accept="image/*">
            <p id="yt-thumb-note" class="hidden" style="font-size:11px;color:var(--muted);margin-top:4px;">
                * Không cần chọn ảnh nếu muốn tự động lấy Thumbnail từ link YouTube.
            </p>
        </div>
        <div class="form-group">
            <label>Lời chúc / Mô tả sự kiện</label>
            <textarea id="se-desc" maxlength="2000" placeholder="Viết những lời chúc tốt đẹp..."></textarea>
        </div>

        <div class="upload-progress-container" id="se-progress-container" style="display:none;">
            <div class="upload-progress-bar" id="se-progress-bar"></div>
        </div>
        <div class="upload-progress-text" id="se-progress-text"></div>

        <div class="modal-actions" id="se-modal-actions">
            <button class="btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn-submit" onclick="submitSpecialEvent()">Đăng sự kiện</button>
        </div>
    `);
}

function toggleEventMediaType(type) {
    if (type === 'youtube') {
        document.getElementById('se-file-group').classList.add('hidden');
        document.getElementById('se-link-group').classList.remove('hidden');
        document.getElementById('lbl-thumbnail').textContent = 'Ảnh Thumbnail (Tùy chọn)';
        document.getElementById('yt-thumb-note').classList.remove('hidden');
    } else {
        document.getElementById('se-file-group').classList.remove('hidden');
        document.getElementById('se-link-group').classList.add('hidden');
        document.getElementById('lbl-thumbnail').textContent = 'Ảnh Thumbnail (Bắt buộc để hiển thị to ở ngoài)';
        document.getElementById('yt-thumb-note').classList.add('hidden');
    }
}

async function submitSpecialEvent() {
    const title = document.getElementById('se-title').value.trim();
    const date = document.getElementById('se-date').value;
    const mediaType = document.getElementById('se-media-type').value;
    const desc = document.getElementById('se-desc').value.trim();
    const thumbFile = document.getElementById('se-thumbnail').files[0];
    const contentFile = document.getElementById('se-file').files[0];
    const videoLink = document.getElementById('se-video-link').value.trim();

    if (!title) return alert("Vui lòng nhập tên sự kiện!");
    
    let ytId = null;
    // Kiểm tra và lấy ID video YouTube
    if (mediaType === 'youtube') {
        if (!videoLink) return alert("Vui lòng nhập link YouTube!");
        const ytId = getYouTubeId(videoLink); 
        if (!ytId) return alert("Link YouTube không hợp lệ! Vui lòng kiểm tra lại đường dẫn.");
    } else {
        // Nếu không phải Youtube thì buộc phải up Thumbnail
        if (!thumbFile) return alert("Vui lòng chọn ảnh Thumbnail!");
    }

    const progressContainer = document.getElementById('se-progress-container');
    const progressBar = document.getElementById('se-progress-bar');
    const progressText = document.getElementById('se-progress-text');
    const modalActions = document.getElementById('se-modal-actions');

    if (progressContainer) progressContainer.style.display = 'block';
    if (modalActions) modalActions.style.display = 'none';

    try {
        let thumbUrl = "";
        
        // Nếu có up ảnh thumbnail thủ công thì ưu tiên dùng ảnh đó
        if (thumbFile) {
            if(progressText) progressText.textContent = "Đang tải ảnh Thumbnail...";
            thumbUrl = await uploadToCloudinaryWithProgress(thumbFile, (percent) => {
                if (progressBar) progressBar.style.width = percent + '%';
            });
        } else if (mediaType === 'youtube') {
            // Nếu không up ảnh và là Youtube, lấy ảnh tự động
            thumbUrl = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
        }

        let contentUrl = "";
        let finalMediaType = mediaType;

        if (mediaType === 'youtube') {
            contentUrl = videoLink;
        } else if (contentFile) {
            if(progressText) progressText.textContent = "Đang tải nội dung...";
            if (progressBar) progressBar.style.width = '0%'; // Reset bar cho content
            contentUrl = await uploadToCloudinaryWithProgress(contentFile, (percent) => {
                if (progressBar) progressBar.style.width = percent + '%';
            });
            if (contentFile.type.startsWith('image/')) finalMediaType = 'image';
            if (contentFile.type.startsWith('video/')) finalMediaType = 'video';
        }

        specialEvents.unshift({
            id: Date.now(),
            title,
            date,
            thumbnail: thumbUrl,
            mediaUrl: contentUrl,
            mediaType: finalMediaType,
            desc
        });

        await saveData();
        renderSpecialEvents();
        closeModal();
    } catch (e) {
        alert("Lỗi khi đăng sự kiện: " + e);
        if (modalActions) modalActions.style.display = 'flex';
    }
}
async function deleteSpecialEvent(index) {
    if (!confirm("Xóa bài trình chiếu sự kiện này?")) return;
    const event = specialEvents[index];
    specialEvents.splice(index, 1);
    const saved = await saveData();
    if (!saved) return;
    await deleteCloudinaryAssets([event?.thumbnail, event?.mediaUrl]);
    renderSpecialEvents();
}

let numberGridItems = [];
let isNumberSpinning = false;
let lastWinnerNumber = null;
function generateNumberGrid() {
    const fromVal = parseInt(document.getElementById("num-from").value);
    const toVal = parseInt(document.getElementById("num-to").value);

    if (isNaN(fromVal) || isNaN(toVal)) return alert("Vui lòng nhập đầy đủ khoảng số hợp lệ!");
    if (fromVal > toVal) return alert("Số bắt đầu phải nhỏ hơn hoặc bằng số kết thúc!");
    if ((toVal - fromVal + 1) > 100) return alert("Khoảng số quá lớn (tối đa 100 số)!");

    numberGridItems = [];
    for (let i = fromVal; i <= toVal; i++) {
        // Đổi thành Object để quản lý trạng thái Tắt/Bật của từng số
        numberGridItems.push({ num: i, active: true });
    }
    renderNumberGridCells(-1);
}

function renderNumberGridCells(activeIndex) {
    const grid = document.getElementById("number-cells-grid");
    if (!grid) return;
    grid.innerHTML = "";

    numberGridItems.forEach((item, index) => {
        const cell = document.createElement("div");
        const isActiveSpin = index === activeIndex;
        
        let bg = isActiveSpin ? 'var(--purple)' : 'var(--card)';
        let color = isActiveSpin ? '#fff' : 'var(--text)';
        let border = isActiveSpin ? 'var(--blue)' : 'var(--line)';
        let opacity = '1';
        let textDeco = 'none';

        // Nếu số đã bị xóa thì làm mờ và gạch ngang
        if (!item.active) {
            bg = 'transparent';
            color = 'var(--muted)';
            border = '1px dashed var(--line)';
            opacity = '0.3';
            textDeco = 'line-through';
        }

        cell.style.cssText = `
            aspect-ratio: 1; display: flex; align-items: center; justify-content: center;
            background: ${bg}; color: ${color}; font-size: 18px; font-weight: 800;
            border-radius: 12px; border: ${isActiveSpin ? '2px solid' : (item.active ? '2px solid' : border)} ${border};
            opacity: ${opacity}; text-decoration: ${textDeco};
            box-shadow: ${isActiveSpin ? '0 0 15px rgba(169,154,244,0.6)' : 'none'};
            transform: ${isActiveSpin ? 'scale(1.08)' : 'scale(1)'};
            transition: all 0.12s ease;
        `;
        cell.textContent = item.num;
        grid.appendChild(cell);
    });
}

function startNumberRandom() {
    // Lọc ra index của các số vẫn còn đang active (chưa bị xóa)
    const activeIndices = [];
    numberGridItems.forEach((item, idx) => { if(item.active) activeIndices.push(idx); });

    if (isNumberSpinning || activeIndices.length === 0) {
        if (activeIndices.length === 0 && numberGridItems.length > 0) {
            alert("Đã quay hết số! Vui lòng nhấn 'Đặt lại' để quay vòng mới.");
        } else if (numberGridItems.length === 0) {
            generateNumberGrid();
        }
        return;
    }
    isNumberSpinning = true;

    let currentIndexObj = 0; // Vị trí trong mảng activeIndices
    const totalSteps = activeIndices.length * 2 + Math.floor(Math.random() * activeIndices.length) + 15;
    const speed = 38;
    let currentStep = 0;

    function step() {
        currentIndexObj = (currentIndexObj + 1) % activeIndices.length;
        const realIndex = activeIndices[currentIndexObj];
        renderNumberGridCells(realIndex);
        playSoftNumberTick();
        currentStep++;

        if (currentStep < totalSteps) {
            setTimeout(step, speed);
        } else {
            isNumberSpinning = false;
            const winningNumber = numberGridItems[realIndex].num;
            lastWinnerNumber = winningNumber; // Lưu lại số vừa trúng
            playSoftNumberWin();
            setTimeout(() => {
                showWinnerModal(winningNumber);
            }, 150);
        }
    }
    step();
}

// Thêm hàm Đặt lại (Reset)
function resetNumberGrid() {
    if (numberGridItems.length === 0) return;
    numberGridItems.forEach(i => i.active = true);
    renderNumberGridCells(-1);
}

let numberAudioContext = null;
function playSoftNumberTone(frequency = 620, duration = 0.035, volume = 0.018, delay = 0) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!numberAudioContext) numberAudioContext = new AudioCtx();
        if (numberAudioContext.state === "suspended") numberAudioContext.resume();
        const ctx = numberAudioContext;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = ctx.currentTime + delay;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), startAt + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + duration + 0.01);
    } catch (e) {}
}
function playSoftNumberTick() {
    playSoftNumberTone(560 + Math.random() * 100, 0.028, 0.012);
}
function playSoftNumberWin() {
    playSoftNumberTone(660, 0.16, 0.025, 0);
    playSoftNumberTone(784, 0.2, 0.022, 0.11);
}


let timerInterval = null;
let timerRemaining = 0;
let timerRunning = false;
let timerEndTime = 0;
let alarmInterval = null; // Biến giữ nhịp chuông kêu liên tục

function updateTimerDisplay() {
    const el = document.getElementById('timer-display');
    if (!el) return;
    const s = Math.max(0, Math.floor(timerRemaining));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    el.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}

function startTimer() {
    if (timerRunning) return;

    if (timerRemaining <= 0) {
        const hourVal = parseInt(document.getElementById('timer-hour').value) || 0;
        const minVal  = parseInt(document.getElementById('timer-min').value)  || 0;
        const secVal  = parseInt(document.getElementById('timer-sec').value)  || 0;
        if (minVal > 59 || secVal > 59) return showCustomAlert('Phút và Giây phải nhỏ hơn 60!');
        if (hourVal > 99) return showCustomAlert('Giờ tối đa là 99!');

        const total = hourVal * 3600 + minVal * 60 + secVal;
        if (total <= 0) return showCustomAlert('Vui lòng nhập thời gian lớn hơn 0!');
        
        timerRemaining = total;
        updateTimerDisplay();
    }

    timerRunning = true;
    timerEndTime = Date.now() + timerRemaining * 1000;

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        const left = Math.round((timerEndTime - Date.now()) / 1000);
        timerRemaining = left;
        updateTimerDisplay();

        if (left <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            timerRunning = false;
            timerRemaining = 0;
            updateTimerDisplay();
            
            // Kích hoạt chuông kêu lặp lại liên tục và hiện bảng thông báo
            triggerAlarmAndModal();
        }
    }, 200);
}

function pauseTimer() {
    if (!timerRunning) return;
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;
    timerRemaining = Math.max(0, Math.round((timerEndTime - Date.now()) / 1000));
    updateTimerDisplay();
}

function resetTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    stopAlarm(); // Dừng chuông nếu đang kêu
    timerRunning = false;
    timerRemaining = 0;
    updateTimerDisplay();
    ['timer-hour','timer-min','timer-sec'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = 0;
    });
}

// Hàm phát 1 hồi chuông to
function playSingleBell() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') ctx.resume();

        const ring = (startAt, freq, dur, vol) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, startAt);
            gain.gain.setValueAtTime(0.0001, startAt);
            gain.gain.exponentialRampToValueAtTime(vol, startAt + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(startAt);
            osc.stop(startAt + dur + 0.05);
        };

        const now = ctx.currentTime;
        ring(now, 880, 0.4, 1.5);
        ring(now + 0.45, 660, 0.5, 1.3);
        ring(now + 0.9, 880, 0.4, 1.5);
    } catch (e) {}
}

// Bật chuông lặp liên tục mỗi 1.8 giây và hiện bảng thông báo chặn màn hình
function triggerAlarmAndModal() {
    playSingleBell();
    if (alarmInterval) clearInterval(alarmInterval);
    alarmInterval = setInterval(() => {
        playSingleBell();
    }, 1800);

    // Hiển thị bảng thông báo chặn giữa màn hình
    showModal(`
        <div style="text-align:center; padding: 15px;">
            <div style="font-size: 60px; margin-bottom: 10px;">⏰</div>
            <h3 style="color:var(--danger); font-size:22px; margin-bottom:10px;">HẾT GIỜ RỒI!</h3>
            <p style="font-size:14px; color:var(--text); margin-bottom:20px;">Thời gian đếm ngược đã kết thúc. Vui lòng tắt chuông báo thức.</p>
            <button class="primary-btn" style="width:100%; padding:14px; background:var(--danger); font-size:16px; font-weight:800; margin:0;" onclick="stopAlarmAndCloseModal()">🛑 Tắt chuông báo</button>
        </div>
    `);
}

// Hàm tắt chuông và đóng bảng thông báo
function stopAlarmAndCloseModal() {
    stopAlarm();
    closeModal();
}

function stopAlarm() {
    if (alarmInterval) {
        clearInterval(alarmInterval);
        alarmInterval = null;
    }
}


window.syncAdminUI = function() {
    const realAdmin = window.isAdmin;
    const btn = document.getElementById("admin-toggle-btn");
    
    if (realAdmin) {
        document.body.classList.add("admin-mode");
        if(btn) {
            btn.classList.add("logged-in"); 
            btn.innerHTML = `✓ <span>Admin</span>`;
        }
        loadPrivateContactsForAdmin();
    } else {
        document.body.classList.remove("admin-mode");
        if(btn) {
            btn.classList.remove("logged-in"); 
            btn.innerHTML = `·`;
        }
        members.forEach(m => {
            m.phone = createMaskedPhone(m.phone);
            m.gmail = createMaskedGmail(m.gmail);
        });
        teachers.forEach(t => {
            t.phone = createMaskedPhone(t.phone);
            t.gmail = createMaskedGmail(t.gmail);
        });
        renderAllClassData();
    }
};

window.setAdminState = function() {
    console.warn("Lệnh vô hiệu! Hệ thống đã được bọc thép.");
    window.syncAdminUI();
};

function openAdminModal(){
    if(isAdmin){
        window.fbSignOut(window.fbAuth).then(() => {
            alert("Đã đăng xuất!");
        });
        return;
    }
    showModal(`
        <h3>Đăng nhập Quản trị viên</h3>
        <div class="form-group"><label>Email Admin</label><input type="email" id="admin-user" placeholder=""></div>
        <div class="form-group"><label>Mật khẩu</label><input type="password" id="admin-pass" onkeydown="if(event.key==='Enter')submitAdminLogin()"></div>
        <div class="modal-actions"><button class="btn-cancel" onclick="closeModal()">Hủy</button><button class="btn-submit" onclick="submitAdminLogin()">Đăng nhập</button></div>
    `);
}

async function submitAdminLogin(){
    const u = document.getElementById("admin-user").value.trim();
    const p = document.getElementById("admin-pass").value.trim();
    
    if(!u || !p) return alert("Vui lòng nhập đầy đủ thông tin!");

    try {
        await window.fbSignIn(window.fbAuth, u, p);
        alert("Đăng nhập thành công!"); 
        closeModal();
    } catch (error) {
        alert("Sai Email hoặc Mật khẩu!");
        console.error(error);
    }
}

function toggleTheme() {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    document.documentElement.style.colorScheme = isLight ? 'light' : 'dark';
    document.getElementById('theme-toggle-btn').innerText = isLight ? '☀️' : '🌙';
    localStorage.setItem('class_theme', isLight ? 'light' : 'dark');
    if (typeof drawWheel === 'function') drawWheel(currentAngle);   // vẽ lại vòng quay theo màu mới
}
if (localStorage.getItem('class_theme') === 'light') {
    document.body.classList.add('light-mode');
    document.documentElement.style.colorScheme = 'light';
    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('theme-toggle-btn');
        if(btn) btn.innerText = '☀️';
    });
}


/* ===================== TRANG CHỦ MỚI ===================== */
let heroReady = false, lastHomeStats = "", momentsSeed = Date.now() % 1000000;

function countPhotos(){
    let n = 0;
    memoryFolders.forEach(f => n += (f.media || []).length);
    posts.forEach(p => n += (p.images || []).length);
    return n;
}
function countUp(el, to){
    if (!el) return;
    const from = parseInt(el.textContent) || 0;
    if (from === to) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 900;
    (function step(t){
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(step);
    })(t0);
}
function initHeroEffects(){
    if (heroReady) return;
    heroReady = true;
    const sp = document.getElementById("hero-sparkles");
    if (sp) {
        const marks = ["✦", "✿", "♡", "✧"];
        let h = "";
        for (let i = 0; i < 22; i++) {
            h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * 6).toFixed(1)}s;--s:${Math.round(10 + Math.random() * 14)}px">${marks[i % 4]}</i>`;
        }
        sp.innerHTML = h;
    }
    const t = document.getElementById("hero-typed");
    if (!t) return;
    const phrases = [
        "Every moment matters ✿",
        "Cùng nhau viết tiếp thanh xuân ♡",
        "12A1 — một tập thể, một gia đình",
        "Hôm nay của chúng ta là kỷ niệm của mai sau ✦"
    ];
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { t.textContent = phrases[0]; return; }
    let pi = 0, ci = 0, del = false;
    (function tick(){
        if (!document.body.contains(t)) return;
        const p = phrases[pi];
        if (t.offsetParent !== null) { ci += del ? -1 : 1; t.textContent = p.slice(0, ci); }
        let wait = del ? 30 : 65;
        if (!del && ci >= p.length) { wait = 1800; del = true; }
        else if (del && ci <= 0) { del = false; pi = (pi + 1) % phrases.length; wait = 400; }
        setTimeout(tick, wait);
    })();
}
function renderTodayCard(){
    const box = document.getElementById("today-body");
    if (!box) return;
    const now = new Date(), idx = (now.getDay() + 6) % 7, day = TKB_DAYS[idx];
    const dEl = document.getElementById("today-date");
    if (dEl) dEl.textContent = `${day}, ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
    const dayData = (scheduleData && scheduleData[day]) || {};
    const sang = TKB_PERIODS_SANG.map(t => [t, dayData[t]]).filter(x => x[1]);
    const chieu = TKB_PERIODS_CHIEU.map((t, i) => [i + 1, dayData[t]]).filter(x => x[1]);
    if (!sang.length && !chieu.length) {
        box.innerHTML = `<p class="muted-line">${idx === 6 ? "Chủ nhật — nghỉ ngơi nạp năng lượng thôi ♡" : "Hôm nay chưa có tiết học nào được nhập 🎉"}</p>`;
        return;
    }
    const row = (label, arr) => arr.length
        ? `<div class="today-row"><b>${label}</b><div>${arr.map(([t, m]) => `<span class="today-chip"><em>T${t}</em>${escapeHtml(m)}</span>`).join("")}</div></div>` : "";
    box.innerHTML = row("Sáng", sang) + row("Chiều", chieu);
}
function renderBdaySoon(){
    const box = document.getElementById("bday-soon-body");
    if (!box) return;
    const list = members
        .filter(m => m.birthday && /^\d{4}-\d{2}-\d{2}$/.test(m.birthday))
        .map(m => ({ m, ...nextBirthday(m.birthday) }))
        .sort((a, b) => a.days - b.days).slice(0, 3);
    if (!list.length) { box.innerHTML = `<p class="muted-line">Chưa có ngày sinh nào được nhập.</p>`; return; }
    box.innerHTML = list.map(x => {
        const dd = String(x.date.getDate()).padStart(2, "0") + "/" + String(x.date.getMonth() + 1).padStart(2, "0");
        return `<div class="bd-row">
            <span class="bd-ico">${x.days === 0 ? "🎂" : "🎈"}</span>
            <div class="bd-info"><b>${escapeHtml(x.m.name)}</b><span>${dd} · tròn ${x.age} tuổi</span></div>
            <span class="bd-days ${x.days === 0 ? "today" : ""}">${x.days === 0 ? "Hôm nay!" : `còn ${x.days} ngày`}</span>
        </div>`;
    }).join("");
}
function seededRand(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let momentsTimer = null, momentsSwapping = false;
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function momentsPool() {
    const all = [];
    memoryFolders.forEach(f => folderImages(f).forEach(m => all.push({ src: rawUrl(m.src), cap: f.name || "" })));
    return all;
}
function momentFigureHtml(p) {
    return `<figure data-src="${escapeHtml(p.src)}"><img class="zoomable" src="${escapeHtml(p.src)}" alt="${escapeHtml(p.cap)}" data-cap="${escapeHtml(p.cap)}" loading="lazy"></figure>`;
}
function shuffleMoments() { swapMoments(true); }
function renderMoments(){
    const sec = document.getElementById("home-moments-section"), box = document.getElementById("home-moments");
    if (!sec || !box) return;
    const all = momentsPool();
    if (!all.length) { sec.classList.add("hidden"); return; }
    sec.classList.remove("hidden");
    if (!momentsTimer) momentsTimer = setInterval(() => swapMoments(false), 4000); 
    const sig = all.map(p => p.src).join("|");
    if (box.dataset.sig === sig && box.children.length) return;   // dữ liệu không đổi => không nháy lại
    box.dataset.sig = sig;
    const rnd = seededRand(momentsSeed), arr = [...all];
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    const pick = arr.slice(0, 6);
    box.classList.toggle("few", pick.length < 6);
    box.innerHTML = pick.map(momentFigureHtml).join("");
}
function swapMoments(manual) {
    const box = document.getElementById("home-moments");
    if (!box || box.offsetParent === null || document.hidden || momentsSwapping) return;
    if (!manual && box.matches(":hover")) return;                 // đang rê chuột vào ảnh thì không đổi
    const figs = [...box.querySelectorAll("figure")];
    const all = momentsPool();
    if (!figs.length || all.length <= figs.length) return;        // không đủ ảnh để đổi
    const current = figs.map(f => f.dataset.src || "");
    let pool = all.filter(p => !current.includes(p.src));
    if (pool.length < figs.length) pool = all.filter(p => !current.includes(p.src)).concat(shuffleArr(all.filter(p => current.includes(p.src))));
    const picks = shuffleArr(pool.slice()).slice(0, figs.length);
    momentsSwapping = true;
    // tải sẵn ảnh rồi mới đổi => không bị trắng/giật
    Promise.all(picks.map(p => new Promise(res => {
        const im = new Image(); const t = setTimeout(() => res(false), 5000);
        im.onload = () => { clearTimeout(t); res(true); };
        im.onerror = () => { clearTimeout(t); res(false); };
        im.src = p.src;
    }))).then(oks => {
        figs.forEach((fig, i) => {
            if (!oks[i]) return;
            setTimeout(() => {
                if (!document.body.contains(fig)) return;
                const p = picks[i];
                const old = fig.querySelector("img");
                const img = document.createElement("img");
                img.className = "zoomable mm-in";
                img.src = p.src; img.alt = p.cap; img.dataset.cap = p.cap;
                fig.appendChild(img);
                void img.offsetWidth;
                img.classList.add("mm-show");
                setTimeout(() => {
                    if (old && old.parentNode === fig) old.remove();
                    img.classList.remove("mm-in", "mm-show");
                    fig.dataset.src = p.src;
                }, 1500);
            }, i * 160);
        });
        setTimeout(() => { momentsSwapping = false; }, figs.length * 160 + 1600);
    });
}

function initFallingDecorations() {
    if (document.getElementById("falling-decorations")) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.createElement("div");
    layer.id = "falling-decorations";
    layer.className = "falling-decorations";
    layer.setAttribute("aria-hidden", "true");
    const symbols = ["✿", "✧", "♡", "❀", "·"];
    for (let i = 0; i < 18; i++) {
        const item = document.createElement("span");
        item.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        item.style.left = `${Math.random() * 100}%`;
        item.style.setProperty("--fall-duration", `${12 + Math.random() * 13}s`);
        item.style.setProperty("--fall-delay", `${-Math.random() * 24}s`);
        item.style.setProperty("--fall-size", `${10 + Math.random() * 12}px`);
        item.style.setProperty("--fall-drift", `${-45 + Math.random() * 90}px`);
        layer.appendChild(item);
    }
    document.body.appendChild(layer);
}

function renderHome(){
    if (!document.getElementById("home-hero")) return;
    initHeroEffects();
    initFallingDecorations();
    const stats = { members: members.length, teachers: teachers.length, achieve: achievements.length, photos: countPhotos() };
    const key = JSON.stringify(stats);
    if (key !== lastHomeStats) {
        lastHomeStats = key;
        Object.entries(stats).forEach(([k, v]) => countUp(document.getElementById("stat-" + k), v));
    }
    renderTodayCard();
    renderBdaySoon();
    renderMoments();
}


/* Ánh sáng chạy theo con trỏ trên các thẻ (chỉ là hiệu ứng giao diện) */
let __glowRaf = 0, __glowEv = null;
document.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    __glowEv = e;
    if (__glowRaf) return;
    __glowRaf = requestAnimationFrame(() => {
        __glowRaf = 0;
        const ev = __glowEv; if (!ev) return;
        const c = ev.target && ev.target.closest ? ev.target.closest(".person-card, .cd-card, .ev-card, .mile-card") : null;
        if (!c) return;
        const r = c.getBoundingClientRect();
        c.style.setProperty("--mx", (ev.clientX - r.left) + "px");
        c.style.setProperty("--my", (ev.clientY - r.top) + "px");
    });
}, { passive: true });

let scrollObserver = null;

function initScrollReveal() {
    if (scrollObserver) scrollObserver.disconnect();
    const elementsToReveal = document.querySelectorAll('.post-card, .countdown-card, .event-post-card');
    
    scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                scrollObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

    elementsToReveal.forEach(el => {
        if (!el.classList.contains('reveal') && !el.classList.contains('active')) {
            el.classList.add('reveal');
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                el.classList.add('active');
            } else {
                scrollObserver.observe(el);
            }
        }
    });
}

setTimeout(initScrollReveal, 1000);

const observeDOMChanges = () => {
    const feed = document.getElementById('post-feed');
    const achieveGrid = document.getElementById('achieve-grid');
    const folders = document.getElementById('folders-grid');
    
    const mutationObserver = new MutationObserver(() => {
        initScrollReveal();
    });

    if (feed) mutationObserver.observe(feed, { childList: true });
    if (achieveGrid) mutationObserver.observe(achieveGrid, { childList: true });
    if (folders) mutationObserver.observe(folders, { childList: true });
};
setTimeout(observeDOMChanges, 1500);

document.getElementById('post-feed').innerHTML = '<p style="text-align:center;color:var(--muted);">Đang tải dữ liệu từ máy chủ...</p>';
loadDataFromFirebase();
setInterval(updateCountdowns, 1000);
showPage(window.__bootPage || "home");

// --- BẮT ĐẦU: HỆ THỐNG GỢI Ý MENTION ---
const mentionDropdown = document.createElement('div');
mentionDropdown.className = 'mention-dropdown';
document.body.appendChild(mentionDropdown);

document.addEventListener('input', (e) => {
    const target = e.target;
    // Kiểm tra xem đang gõ vào khu vực Đăng bài hoặc Bình luận
    if (target.id === 'post-text' || target.id === 'post-link-title' || (target.classList && target.classList.contains('cmt-text'))) {
        handleMentionInput(target);
    }
});

function handleMentionInput(inputEl) {
    const val = inputEl.value;
    const cursorPos = inputEl.selectionStart;
    const textBeforeCursor = val.substring(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    // Nếu có dấu @ gần con trỏ
    if (lastAtIndex !== -1) {
        const query = textBeforeCursor.substring(lastAtIndex + 1);
        // Ngăn hiển thị nếu cụm từ đã quá dài hoặc qua câu khác
        if (query.length < 35 && !query.includes(',') && !query.includes('.')) {
            showMentionSuggestions(inputEl, query, lastAtIndex);
            return;
        }
    }
    hideMentionDropdown();
}

function showMentionSuggestions(inputEl, query, atIndex) {
    const allPeople = [
        ...members.map(m => ({...m, roleTag: 'Thành viên'})), 
        ...teachers.map(t => ({...t, roleTag: 'Thầy cô'}))
    ];
    
    // Lọc danh sách theo chữ vừa gõ
    const filtered = allPeople.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
    
    if (filtered.length === 0) {
        hideMentionDropdown();
        return;
    }

    mentionDropdown.innerHTML = '';
    filtered.forEach(p => {
        const item = document.createElement('div');
        item.className = 'mention-item';
        
        const safePhoto = safeUrl(p.photo);
        const avatar = safePhoto ? `<img src="${safePhoto}" class="mention-avatar">` : `<div class="mention-avatar">${escapeHtml(p.name.charAt(0))}</div>`;
        
        item.innerHTML = `${avatar}<div><strong style="color:var(--text)">${escapeHtml(p.name)}</strong> <span style="font-size:11px;color:var(--purple);font-weight:bold;margin-left:6px">${p.roleTag}</span></div>`;
        
        // onmousedown thay vì onclick để giữ focus cho bàn phím điện thoại
        item.onmousedown = (e) => { 
            e.preventDefault(); 
            const val = inputEl.value;
            const textBefore = val.substring(0, atIndex);
            const textAfter = val.substring(inputEl.selectionStart);
            
            // Thay thế đoạn text sau @ bằng tên chuẩn
            inputEl.value = textBefore + '@' + p.name + ' ' + textAfter;
            
            // Đẩy con trỏ nháy ra sau tên vừa chèn
            const newCursorPos = textBefore.length + p.name.length + 2;
            inputEl.setSelectionRange(newCursorPos, newCursorPos);
            inputEl.focus();
            hideMentionDropdown();
        };
        mentionDropdown.appendChild(item);
    });

    // Căn tọa độ hiển thị bảng gợi ý bám sát theo ô Input
    const rect = inputEl.getBoundingClientRect();
    mentionDropdown.style.display = 'block';
    mentionDropdown.style.left = rect.left + 'px';
    mentionDropdown.style.width = rect.width + 'px';
    
    // Đăng bài thì bung xuống, bình luận thì bung lên
    if(inputEl.id === 'post-text' || inputEl.id === 'post-link-title') {
        mentionDropdown.style.top = (rect.bottom + window.scrollY + 5) + 'px';
        mentionDropdown.style.bottom = 'auto';
    } else {
        mentionDropdown.style.bottom = (window.innerHeight - rect.top + 5) + 'px';
        mentionDropdown.style.top = 'auto';
    }
}

function hideMentionDropdown() {
    mentionDropdown.style.display = 'none';
}

// Bấm ra ngoài thì tắt bảng
document.addEventListener('click', (e) => {
    if (!mentionDropdown.contains(e.target)) hideMentionDropdown();
});
function getYouTubeId(url) {
  if (!url) return null;
  const match = url.trim().match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
}