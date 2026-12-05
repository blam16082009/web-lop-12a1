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
            <button onclick="removeWheelItem(${index})" title="Xóa" type="button" style="background:transparent; border:none; color:var(--muted); width:28px; height:28px; border-radius:50%; font-size:15px; cursor:pointer; display:flex; align-items:center; justify-content:center;">🗑️</button>
        `;
        container.appendChild(div);
    });
    drawWheel(currentAngle);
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

function drawWheel(angle) {
    const canvas = document.getElementById("wheel-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const pusatX = canvas.width / 2;
    const pusatY = canvas.height / 2;
    const radius = canvas.width / 2 - 5;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const currentActiveItems = getActiveWheelItems();
    if (currentActiveItems.length === 0) {
        ctx.beginPath(); ctx.arc(pusatX, pusatY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = "#17171c"; ctx.fill();
        ctx.fillStyle = "#8c8fab"; ctx.font = "14px Arial"; ctx.textAlign = "center";
        ctx.fillText("Chưa có dữ liệu để quay", pusatX, pusatY);
        return;
    }
    const sliceAngle = (2 * Math.PI) / currentActiveItems.length;
    currentActiveItems.forEach((item, i) => {
        const startAngle = angle + i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        ctx.beginPath(); ctx.moveTo(pusatX, pusatY); ctx.arc(pusatX, pusatY, radius, startAngle, endAngle);
        ctx.closePath(); ctx.fillStyle = wheelColors[i % wheelColors.length]; ctx.fill();
        ctx.strokeStyle = "#111114"; ctx.lineWidth = 2; ctx.stroke();
        ctx.save(); ctx.translate(pusatX, pusatY); ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = "right"; ctx.fillStyle = "#0e0e11"; ctx.font = "bold 13px Arial";
        ctx.fillText(item, radius - 25, 5); ctx.restore();
    });
}

function startWheel() {
    const currentActiveItems = getActiveWheelItems();
    if (isSpinning || currentActiveItems.length === 0) {
        if(currentActiveItems.length === 0) alert("Danh sách quay đang trống!");
        return;
    }
    isSpinning = true;
    let durationInput = parseFloat(document.getElementById("wheel-duration-input")?.value || 5.0);
    let duration = (isNaN(durationInput) || durationInput <= 0) ? 5000 : durationInput * 1000;
    let spinAngle = Math.random() * 2500 + 4000; 
    let startTime = null;
    let lastTickIndex = -1; 

    function animateSpin(timestamp) {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeProgress = 1 - (1 - progress) * (1 - progress);
        const currentRot = currentAngle + easeProgress * spinAngle;
        drawWheel(currentRot);
        const sliceAngle = (2 * Math.PI) / currentActiveItems.length;
        let normalizedAngle = (1.5 * Math.PI - currentRot) % (2 * Math.PI);
        if (normalizedAngle < 0) normalizedAngle += 2 * Math.PI;
        const currentIndex = Math.floor(normalizedAngle / sliceAngle);
        if (lastTickIndex !== -1 && lastTickIndex !== currentIndex) {
            if (typeof playSoftNumberTick === 'function') playSoftNumberTick();
        }
        lastTickIndex = currentIndex;
        if (progress < 1) {
            requestAnimationFrame(animateSpin);
        } else {
            isSpinning = false;
            currentAngle = currentRot % (2 * Math.PI);
            let finalNormalized = (1.5 * Math.PI - currentAngle) % (2 * Math.PI);
            if (finalNormalized < 0) finalNormalized += 2 * Math.PI;
            const winningSubIndex = Math.floor(finalNormalized / sliceAngle) % currentActiveItems.length;
            const winnerName = currentActiveItems[winningSubIndex];
            lastWinnerIndex = wheelItems.findIndex(i => i.name === winnerName && i.active);
            if (typeof playSoftNumberWin === 'function') playSoftNumberWin();
            setTimeout(() => { showWinnerModal(winnerName); }, 150);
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
    return { members, teachers, achievements, posts, bdayData, memoryFolders, countdownEvents, scheduleData, specialEvents };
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
            localStorage.setItem(CLASS_BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), data: payload }));
        }
    } catch (e) {}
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
    renderMembers(); renderTeachers(); renderAchievements(); renderTKB();
    renderPosts(); renderBirthdays(); renderFolders(); renderCountdowns();
    renderHeartBubbles(); renderSpecialEvents();
    if (currentFolderId) renderMedia();
}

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
    } catch (e) {}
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
                if (isAdmin) { await loadPrivateContactsForAdmin(); } else { renderAllClassData(); }
            } else {
                firebaseDocumentMissing = true;
                applyClassData({});
                renderAllClassData();
            }
        });
    } catch (e) {}
}

async function saveData() {
    if (!window.firebaseReady) return false;
    const operation = saveQueue.then(async () => {
        const payload = getClassDataPayload();
        if (isAdmin) {
            const memberContacts = members.map(m => ({ phone: m.phone || "", gmail: m.gmail || "" }));
            const teacherContacts = teachers.map(t => ({ phone: t.phone || "", gmail: t.gmail || "" }));
            const privRef = window.fbDoc(window.db, 'class_data', 'private');
            await window.fbSetDoc(privRef, { memberContacts, teacherContacts });
            storeLocalClassBackup(payload);
        }
        const publicPayload = {
            ...payload,
            members: members.map(m => ({ ...m, phone: createMaskedPhone(m.phone), gmail: createMaskedGmail(m.gmail) })),
            teachers: teachers.map(t => ({ ...t, phone: createMaskedPhone(t.phone), gmail: createMaskedGmail(t.gmail) }))
        };
        try {
            const docRef = window.fbDoc(window.db, 'class_data', 'main');
            await window.fbSetDoc(docRef, publicPayload);
            localStorage.setItem('class_my_likes', JSON.stringify(myLikes));
            return true;
        } catch (e) { return false; }
    });
    saveQueue = operation.then(() => undefined, () => undefined);
    try { return await operation; } catch (e) { return false; }
}

function showModal(html){document.getElementById("modal-container").innerHTML=`<div class="modal-overlay"><div class="modal-card">${html}</div></div>`;}
function showProgressModal(title) {
    showModal(`
        <div style="text-align:center; padding: 10px;">
            <h3 style="color:var(--deep); font-size:18px; margin-bottom:12px;">${escapeHtml(title)}</h3>
            <p id="post-progress-text" style="font-size:13px; color:var(--muted); margin-bottom:12px;">Đang chuẩn bị tải lên (0%)...</p>
            <div style="width: 100%; background: #2a2a36; border-radius: 10px; overflow: hidden; height: 12px;">
                <div id="post-progress-bar" style="width: 0%; height: 100%; background: linear-gradient(90deg, var(--blue), var(--purple)); transition: width 0.1s ease;"></div>
            </div>
        </div>
    `);
}
function closeModal(){document.getElementById("modal-container").innerHTML="";}

function showPage(page){
    ["home","members","teachers","events","wheel","schedule","achieve","memory","clock"].forEach(p=>{
        const el=document.getElementById(p+"-page"); if(el) el.classList.toggle("hidden",page!==p);
        const nav=document.getElementById("nav-"+p); if(nav) nav.classList.toggle("active",page===p);
    });
    window.scrollTo({top:0,behavior:"smooth"});
    if(page==="home"){ renderPosts(); renderCountdowns(); renderBirthdays(); }
    if(page==="members"){ renderMembers(document.getElementById("search-member").value.trim()); renderHeartBubbles(); }
    if(page==="teachers"){ renderTeachers(document.getElementById("search-teacher").value.trim()); }
    if(page==="events"){ renderSpecialEvents(); }
    if(page==="wheel"){ initWheelDefault(); }
    if(page==="schedule"){ renderTKB(); }
    if(page==="achieve") renderAchievements();
    if(page==="memory"){ document.getElementById('folder-view').classList.remove('hidden'); document.getElementById('folder-detail').classList.add('hidden'); renderFolders(); }
    if(page==="clock"){ updateTimerDisplay(); }
}

// COUNTDOWN
function renderCountdowns() {
    const container = document.getElementById("countdown-list");
    if (!container) return;
    container.innerHTML = "";
    countdownEvents.forEach(ev => {
        const card = document.createElement("article");
        card.className = "countdown-card";
        card.id = `ev-${ev.id}`;
        card.innerHTML = `
            <button class="btn-delete-item" onclick="deleteEvent(${ev.id})">×</button>
            <div class="event-icon">${escapeHtml(ev.icon || '📅')}</div>
            <h3>${escapeHtml(ev.name)}</h3>
            <p class="event-date">${escapeHtml(String(ev.date || "").split('-').reverse().join('/'))}</p>
            <div class="countdown-time">
                <div class="time-box"><strong class="d">00</strong><span>Ngày</span></div>
                <div class="time-box"><strong class="h">00</strong><span>Giờ</span></div>
                <div class="time-box"><strong class="m">00</strong><span>Phút</span></div>
                <div class="time-box"><strong class="s">00</strong><span>Giây</span></div>
            </div>
            <p class="event-status">Đang tính...</p>
        `;
        container.appendChild(card);
    });
    updateCountdowns();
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
        if (remaining <= 0) {
            dBox.textContent = hBox.textContent = mBox.textContent = sBox.textContent = "00";
            status.textContent = "Đã diễn ra! ♡";
            return;
        }
        const totalSec = Math.floor(remaining / 1000);
        const days = Math.floor(totalSec / 86400);
        dBox.textContent = String(days).padStart(2, "0");
        hBox.textContent = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0");
        mBox.textContent = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
        sBox.textContent = String(totalSec % 60).padStart(2, "0");
        status.textContent = `Còn ${days} ngày nữa thôi! ✨`;
    });
}

// TKB
function renderTKB() {
    const tbody = document.getElementById('tkb-body');
    if(!tbody) return;
    let html = '';
    html += `<tr><td class="tkb-side-row" colspan="8">BUỔI SÁNG</td></tr>`;
    TKB_PERIODS_SANG.forEach(tiet => {
        html += `<tr><td class="tkb-side">TIẾT ${tiet}</td>`;
        TKB_DAYS.forEach(day => {
            const mon = scheduleData[day]?.[tiet] || '';
            html += `<td class="${mon?'':'empty-slot'}" onclick="editTKB('${day}', ${tiet})">${escapeHtml(mon)}</td>`;
        });
        html += `</tr>`;
    });
    html += `<tr><td class="tkb-side-row" colspan="8" style="color:var(--purple)!important;">BUỔI CHIỀU</td></tr>`;
    const displayChieu = [1, 2, 3, 4, 5]; 
    TKB_PERIODS_CHIEU.forEach((tietLuuTru, index) => {
        html += `<tr><td class="tkb-side">TIẾT ${displayChieu[index]}</td>`;
        TKB_DAYS.forEach(day => {
            const mon = scheduleData[day]?.[tietLuuTru] || '';
            html += `<td class="${mon?'':'empty-slot'}" onclick="editTKB('${day}', ${tietLuuTru})">${escapeHtml(mon)}</td>`;
        });
        html += `</tr>`;
    });
    tbody.innerHTML = html;
}

function editTKB(day, tiet) {
    if(!isAdmin) return alert("Chỉ Admin mới có quyền sửa thời khóa biểu!");
    const currentMon = scheduleData[day]?.[tiet] || '';
    showModal(`
        <h3>Sửa lịch: ${escapeHtml(day)} - Tiết ${tiet}</h3>
        <div class="form-group"><label>Tên môn học</label><input type="text" id="tkb-mon" maxlength="30" value="${escapeHtml(currentMon)}" style="text-transform:uppercase"></div>
        <div class="modal-actions"><button class="btn-cancel" onclick="closeModal()">Hủy</button><button class="btn-submit" onclick="saveTKB('${day}', ${tiet})">Lưu</button></div>
    `);
}

async function saveTKB(day, tiet) {
    const mon = document.getElementById('tkb-mon').value.trim().toLocaleUpperCase("vi");
    if(!scheduleData[day]) scheduleData[day] = {};
    if(mon) scheduleData[day][tiet] = mon; else delete scheduleData[day][tiet];
    await saveData(); renderTKB(); closeModal();
}

// MEMBERS & TEACHERS & BIRTHDAY
function formatBirthday(d){if(!d)return"Chưa cập nhật";const p=String(d).split("-");return p.length===3?`${escapeHtml(p[2])}/${escapeHtml(p[1])}/${escapeHtml(p[0])}`:escapeHtml(d);}
function nextBirthday(dob){
    const [y,mo,d]=dob.split("-").map(Number); const now=new Date();
    const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    let next=new Date(today.getFullYear(),mo-1,d); if(next<today) next=new Date(today.getFullYear()+1,mo-1,d);
    return {days:Math.round((next-today)/86400000),date:next,age:next.getFullYear()-y};
}

function renderMembers(keyword=""){
    const list=document.getElementById("member-list"), count=document.getElementById("member-count");
    if(!list) return; list.innerHTML="";
    const filtered=members.filter(m=>(m.name||"").toLowerCase().includes(keyword.toLowerCase()));
    count.textContent=`${filtered.length} thành viên`;
    if(filtered.length===0){list.innerHTML=`<tr><td colspan="8" style="text-align:center;">Không tìm thấy thành viên.</td></tr>`;return;}
    filtered.forEach((m,index)=>{
        const realIndex=members.indexOf(m);
        const tr=document.createElement("tr");
        const safePhoto = safeUrl(m.photo);
        const avatar=safePhoto?`<img src="${safePhoto}" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:8px;">`:"";
        const safeFb = safeUrl(m.facebook);
        let isBday=false, bdayBadge="";
        if(m.birthday){
            const nb=nextBirthday(m.birthday);
            if(nb.days<=7) isBday=true;
            if(nb.days===0) bdayBadge=`<span class="bday-badge">🎂 sinh nhật nè 🎂</span>`;
        }
        const fbBtn = safeFb ? `<a href="${safeFb}" target="_blank" rel="noopener noreferrer" style="color:var(--fb-color);text-decoration:none;font-weight:700;">Facebook</a>` : `--`;
        tr.className=isBday?"bday-row":"";
        tr.innerHTML=`
            <td>${index+1}</td>
            <td>${avatar}<strong>${escapeHtml(m.name)}</strong>${bdayBadge}</td>
            <td>${formatBirthday(m.birthday)}</td>
            <td>${escapeHtml(m.gender||"Chưa cập nhật")}</td>
            <td><span class="phone-blur">${maskPhone(m.phone)}</span></td>
            <td>${fbBtn}</td>
            <td><span class="gmail-blur">${maskGmail(m.gmail)}</span></td>
            <td class="admin-only">
                <button class="mini-btn" onclick="openMemberModal(${realIndex})">Sửa</button>
                <button class="mini-btn danger" onclick="deleteMember(${realIndex})">Xóa</button>
            </td>`;
        list.appendChild(tr);
    });
}
document.getElementById("search-member").addEventListener("input",function(){renderMembers(this.value.trim());});

function renderTeachers(keyword=""){
    const list=document.getElementById("teacher-list"), count=document.getElementById("teacher-count");
    if(!list) return; list.innerHTML="";
    const filtered=teachers.filter(t=> (t.name || "").toLowerCase().includes(keyword.toLowerCase()));
    count.textContent=`${filtered.length} thầy cô`;
    if(filtered.length===0){list.innerHTML=`<tr><td colspan="9" style="text-align:center;">Không tìm thấy thầy cô.</td></tr>`;return;}
    filtered.forEach((t,index)=>{
        const realIndex=teachers.indexOf(t);
        const tr=document.createElement("tr");
        const safePhoto = safeUrl(t.photo);
        const avatar=safePhoto?`<img src="${safePhoto}" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:8px;">`:"";
        const roleBadge = t.role === "GVCN" ? `<span style="padding:2px 8px; border-radius:10px; background:var(--purple); color:#fff; font-size:10px;">GVCN</span>` : ``;
        tr.innerHTML=`
            <td>${index+1}</td>
            <td>${avatar}<strong>${escapeHtml(t.name)}</strong> ${roleBadge}</td>
            <td><strong>${escapeHtml(t.subject || "--")}</strong></td>
            <td>${formatBirthday(t.birthday)}</td>
            <td>${escapeHtml(t.gender||"")}</td>
            <td><span class="phone-blur">${maskPhone(t.phone)}</span></td>
            <td>${safeUrl(t.facebook)?`<a href="${safeUrl(t.facebook)}" target="_blank" style="color:var(--fb-color);">Facebook</a>`:'--'}</td>
            <td><span class="gmail-blur">${maskGmail(t.gmail)}</span></td>
            <td class="admin-only">
                <button class="mini-btn" onclick="openTeacherModal(${realIndex})">Sửa</button>
                <button class="mini-btn danger" onclick="deleteTeacher(${realIndex})">Xóa</button>
            </td>`;
        list.appendChild(tr);
    });
}
document.getElementById("search-teacher")?.addEventListener("input",function(){renderTeachers(this.value.trim());});

// =========================================================
// THÀNH TÍCH: TRƯỢT NGANG GIỐNG BKTIN + NÚT XEM TẤT CẢ
// =========================================================
let isAchieveGridMode = false;

function renderAchievements() {
    const grid = document.getElementById("achieve-grid");
    if (!grid) return;
    if (achievements.length === 0) {
        grid.innerHTML = `<p class="empty-achieve" style="padding:40px; text-align:center;">Chưa có thành tích nào. Admin hãy thêm nhé ♡</p>`;
        return;
    }
    const sortedAchievements = [...achievements].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    let cardsHtml = "";
    sortedAchievements.forEach((a) => {
        const imgSrc = safeUrl(a.image);
        let photosHtml = imgSrc ? `<div class="achieve-card-photos"><img src="${imgSrc}" alt="" onclick="openLightbox(['${imgSrc}'], 0, '${escapeHtml(a.title)}')"></div>` : "";
        cardsHtml += `
            <div class="achieve-slider-card">
                <div class="achieve-admin-btns admin-only" style="position:absolute; top:15px; right:15px;">
                    <button class="mini-btn" onclick="openAchieveModal(${achievements.indexOf(a)})">Sửa</button>
                    <button class="mini-btn danger" onclick="deleteAchievement(${a.id})">Xóa</button>
                </div>
                <div>
                    <div class="achieve-card-top">
                        <span>🏆 ${escapeHtml(a.person || 'Tập thể lớp 12A1')}</span>
                        <span>•</span>
                        <span>📅 ${formatBirthday(a.date)}</span>
                    </div>
                    <div class="achieve-card-title">${escapeHtml(a.title)}</div>
                    <div class="achieve-card-desc">${escapeHtml(a.desc || a.title)}</div>
                </div>
                ${photosHtml}
            </div>
        `;
    });

    const wrapper = document.getElementById("achieve-section-wrapper") || document.createElement("div");
    wrapper.id = "achieve-section-wrapper";
    wrapper.className = "achieve-section-wrapper";
    wrapper.innerHTML = `
        <div class="achieve-slider-header">
            <div>
                <span class="tag">ACHIEVEMENTS</span>
                <h2 style="font-size:20px; font-weight:800; color:var(--deep); margin-top:5px;">Bảng vinh danh thành tích</h2>
            </div>
            <button class="primary-btn" style="margin:0; padding:8px 16px; font-size:12px; background:var(--chip); color:var(--deep); border:1px solid var(--line);" onclick="toggleAchieveViewMode()">
                ${isAchieveGridMode ? '◀ Chế độ chạy trượt' : '📂 Xem tất cả dạng lưới'}
            </button>
        </div>
        <div class="${isAchieveGridMode ? '' : 'achieve-slider-container'}">
            <div class="${isAchieveGridMode ? '' : 'achieve-track'}" style="${isAchieveGridMode ? 'display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:20px; padding:0 5% 30px;' : ''}">
                ${cardsHtml}
            </div>
        </div>
    `;
    grid.parentNode.replaceChild(wrapper, grid);
    grid.id = "achieve-grid";
}

function toggleAchieveViewMode() {
    isAchieveGridMode = !isAchieveGridMode;
    renderAchievements();
}

// =========================================================
// KỶ NIỆM: TIMELINE CHUẨN XÁC HỆT SỰ KIỆN + LIGHTBOX
// =========================================================
function renderFolders() {
    const feed = document.getElementById('folders-grid');
    if (!feed) return;
    feed.innerHTML = '';
    
    if (memoryFolders.length === 0) {
        feed.innerHTML = `
            <div class="empty-timeline-box">
                <div class="empty-icon-glow">📸</div>
                <h3>Chưa có mốc kỷ niệm nào</h3>
                <p>Hãy tạo album để lưu giữ những khoảnh khắc tuyệt đẹp qua từng tháng của 12A1!</p>
                <button class="primary-btn admin-only" onclick="openAddFolderModal()">+ Tạo album đầu tiên</button>
            </div>`;
        return;
    }

    let html = `<div class="timeline-container">`;
    memoryFolders.forEach((f) => {
        const count = (f.media || []).length;
        let mediaGridHtml = "";
        if (f.media && f.media.length > 0) {
            mediaGridHtml = `<div class="post-grid n${Math.min(count, 4)}" style="margin-top:12px;">`;
            f.media.slice(0, 4).forEach((m, idx) => {
                const safeSrc = safeUrl(m.src);
                if (m.type === 'video') {
                    mediaGridHtml += `<div class="pg-cell"><video src="${safeSrc}" controls style="width:100%;height:100%;object-fit:cover;"></video></div>`;
                } else {
                    mediaGridHtml += `<div class="pg-cell" onclick="openFolderLightbox(${f.id}, '${safeSrc}')">
                        <img src="${safeSrc}" alt="">
                        ${idx === 3 && count > 4 ? `<div class="pg-more">+${count - 4}</div>` : ""}
                    </div>`;
                }
            });
            mediaGridHtml += `</div>`;
        } else {
            mediaGridHtml = `<p style="color:var(--muted); font-size:13px; margin-top:10px; font-style:italic;">Album này chưa có ảnh/video nào.</p>`;
        }

        html += `
            <div class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-date-badge">${escapeHtml(f.icon || '📁')} Thư mục kỷ niệm</div>
                <article class="timeline-card" style="cursor:pointer;" onclick="if(!event.target.closest('button, .pg-cell, video')) openFolderDetail(${f.id})">
                    <div class="event-post-header" style="margin-bottom:8px;">
                        <h3 class="event-post-title">${escapeHtml(f.name)} <span style="font-size:12px; font-weight:normal; color:var(--muted);">(${count} file)</span></h3>
                        <div class="admin-only" style="display:flex; gap:6px;">
                            <button class="mini-btn" onclick="openAddMediaModalForFolder(${f.id})" title="Thêm ảnh">+ Ảnh</button>
                            <button class="mini-btn danger" onclick="deleteFolder(event, ${f.id})">Xóa</button>
                        </div>
                    </div>
                    ${mediaGridHtml}
                    <div style="margin-top:12px; font-size:12px; color:var(--purple); font-weight:700;">Nhấn để xem toàn bộ album ➔</div>
                </article>
            </div>
        `;
    });
    html += `</div>`;
    feed.innerHTML = html;
}

function openAddMediaModalForFolder(folderId) {
    currentFolderId = folderId;
    openAddMediaModal();
}

function openFolderDetail(id) {
    currentFolderId = id;
    const folder = memoryFolders.find(f => f.id === id);
    if (!folder) return;
    document.getElementById('folder-view').classList.add('hidden');
    document.getElementById('folder-detail').classList.remove('hidden');
    document.getElementById('folder-detail-title').textContent = folder.name;
    renderMedia();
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
        grid.innerHTML = `<div class="empty-media-box"><p>Thư mục này chưa có ảnh hoặc video nào.</p></div>`;
        return;
    }
    folder.media.forEach((m) => {
        const item = document.createElement('div');
        item.className = 'media-item';
        const safeSrc = safeUrl(m.src);
        let imgHtml = m.type === 'video' ? `<video src="${safeSrc}" controls></video>` : `<img src="${safeSrc}" alt="" onclick="openFolderLightbox(${folder.id}, '${safeSrc}')">`;
        item.innerHTML = `<button class="media-del" onclick="deleteMedia(${m.id})">×</button>${imgHtml}`;
        grid.appendChild(item);
    });
}

function openFolderLightbox(folderId, currentSrc) {
    const folder = memoryFolders.find(f => f.id === folderId);
    if (!folder) return;
    const imgs = folder.media.filter(x => x.type === 'image').map(x => safeUrl(x.src)).filter(Boolean);
    const idx = Math.max(0, imgs.indexOf(currentSrc));
    openLightbox(imgs, idx, folder.name);
}

// POSTS & LIGHTBOX
function openLightbox(list,i=0,caps=""){lb={list,i,caps};renderLightbox();document.getElementById("lightbox").classList.remove("hidden");}
function renderLightbox(){
    const multi=lb.list.length>1; const cap=Array.isArray(lb.caps)?(lb.caps[lb.i]||""):lb.caps;
    document.getElementById("lb-img").src=lb.list[lb.i] || "";
    document.getElementById("lb-prev").style.display=multi?"block":"none";
    document.getElementById("lb-next").style.display=multi?"block":"none";
    document.getElementById("lb-cap").textContent=[multi?`${lb.i+1}/${lb.list.length}`:"",cap].filter(Boolean).join(" · ");
}
function lbStep(d){lb.i=(lb.i+d+lb.list.length)%lb.list.length;renderLightbox();}
function closeLightbox(){document.getElementById("lightbox").classList.add("hidden");document.getElementById("lb-img").src="";}

function renderPosts(){
    const feed = document.getElementById("post-feed"); if(!feed) return;
    feed.innerHTML = "";
    if(posts.length === 0){feed.innerHTML = `<p class="empty-achieve">Chưa có bài đăng nào.</p>`;return;}
    posts.forEach(p => {
        const art = document.createElement("article"); art.className = "post-card";
        let grid = p.images && p.images.length > 0 ? `<div class="post-grid n1"><div class="pg-cell"><img src="${safeUrl(p.images[0].url || p.images[0])}"></div></div>` : "";
        art.innerHTML = `<div class="post-head"><strong>Admin</strong></div><p class="post-text">${escapeHtml(p.text)}</p>${grid}`;
        feed.appendChild(art);
    });
}

// THEME & ADMIN
function toggleTheme() {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    document.getElementById('theme-toggle-btn').innerText = isLight ? '☀️' : '🌙';
    localStorage.setItem('class_theme', isLight ? 'light' : 'dark');
}
if (localStorage.getItem('class_theme') === 'light') {
    document.body.classList.add('light-mode');
    window.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('theme-toggle-btn');
        if(btn) btn.innerText = '☀️';
    });
}

function openAdminModal(){
    if(isAdmin){ window.fbSignOut(window.fbAuth).then(() => alert("Đã đăng xuất!")); return; }
    showModal(`
        <h3>Đăng nhập Quản trị viên</h3>
        <div class="form-group"><label>Email</label><input type="email" id="admin-user"></div>
        <div class="form-group"><label>Mật khẩu</label><input type="password" id="admin-pass"></div>
        <div class="modal-actions"><button class="btn-cancel" onclick="closeModal()">Hủy</button><button class="btn-submit" onclick="submitAdminLogin()">Đăng nhập</button></div>
    `);
}

async function submitAdminLogin(){
    const u = document.getElementById("admin-user").value.trim();
    const p = document.getElementById("admin-pass").value.trim();
    if(!u || !p) return alert("Nhập đủ thông tin!");
    try { await window.fbSignIn(window.fbAuth, u, p); alert("Đăng nhập thành công!"); closeModal(); } catch(e){ alert("Sai tài khoản hoặc mật khẩu!"); }
}

loadDataFromFirebase();
showPage("home");