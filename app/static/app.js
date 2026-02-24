const MEMBERS = ["국승현", "김유민", "오예지", "정다솜", "정승호", "최윤석"];
const DAY_NAMES = ["월", "화", "수", "목", "금", "토", "일"];

let currentWeekOffset = 0;
let selectedMember = null;
let votesData = {};
let currentMonth = new Date(); // 캘린더 표시용

// --- 날짜 유틸 ---

function getMonday(offset) {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff + offset * 7);
    monday.setHours(0, 0, 0, 0);
    return monday;
}

function getWeekDates(offset) {
    const monday = getMonday(offset);
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        return d;
    });
}

function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function getISOWeek(d) {
    const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((tmp - yearStart) / 86400000 + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function getWeekString() {
    return getISOWeek(getMonday(currentWeekOffset));
}

// --- API ---

async function fetchVotes() {
    const week = getWeekString();
    const res = await fetch(`/api/votes?week=${week}`);
    const data = await res.json();
    votesData = {};
    for (const v of data.votes) {
        if (!votesData[v.voter_name]) votesData[v.voter_name] = new Set();
        votesData[v.voter_name].add(v.date);
    }
    render();
}

async function saveVotes(name, dates) {
    const week = getWeekString();
    await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week, voter_name: name, dates }),
    });
    await fetchVotes();
}

async function clearVotes(name) {
    const week = getWeekString();
    await fetch(`/api/votes?week=${week}&name=${encodeURIComponent(name)}`, {
        method: "DELETE",
    });
    await fetchVotes();
}

// --- 캘린더 ---

function renderCalendar() {
    const cal = document.getElementById("calendar");
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const selectedMonday = getMonday(currentWeekOffset);

    // 해당 월 1일과 마지막 날
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // 캘린더 시작: 1일이 속한 주의 월요일
    const startDow = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // 0=월
    const calStart = new Date(firstDay);
    calStart.setDate(firstDay.getDate() - startDow);

    // 캘린더 끝: 마지막 날이 속한 주의 일요일
    const endDow = lastDay.getDay() === 0 ? 6 : lastDay.getDay() - 1;
    const calEnd = new Date(lastDay);
    calEnd.setDate(lastDay.getDate() + (6 - endDow));

    // 주 단위로 묶기
    const weeks = [];
    const cursor = new Date(calStart);
    while (cursor <= calEnd) {
        const week = [];
        for (let i = 0; i < 7; i++) {
            week.push(new Date(cursor));
            cursor.setDate(cursor.getDate() + 1);
        }
        weeks.push(week);
    }

    const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월",
                         "7월", "8월", "9월", "10월", "11월", "12월"];

    let html = `<div class="cal-nav">
        <button id="prev-month">&lt;</button>
        <span class="cal-title">${year}년 ${monthNames[month]}</span>
        <button id="next-month">&gt;</button>
    </div>`;

    html += `<div class="cal-grid">`;

    // 요일 헤더
    const dowLabels = ["월", "화", "수", "목", "금", "토", "일"];
    dowLabels.forEach((d, i) => {
        const cls = i >= 5 ? " weekend" : "";
        html += `<div class="cal-dow${cls}">${d}</div>`;
    });

    // 주 행
    weeks.forEach((week) => {
        const weekMonday = week[0];
        const isSelected = weekMonday.getTime() === selectedMonday.getTime();
        html += `<div class="week-row${isSelected ? " selected" : ""}" data-monday="${formatDate(weekMonday)}">`;
        week.forEach((d) => {
            const classes = ["cal-day"];
            if (d.getMonth() !== month) classes.push("other-month");
            if (d.getTime() === today.getTime()) classes.push("today");
            html += `<div class="${classes.join(" ")}">${d.getDate()}</div>`;
        });
        html += `</div>`;
    });

    html += `</div>`;
    cal.innerHTML = html;

    // 이벤트 바인딩
    document.getElementById("prev-month").addEventListener("click", () => {
        currentMonth = new Date(year, month - 1, 1);
        renderCalendar();
    });
    document.getElementById("next-month").addEventListener("click", () => {
        currentMonth = new Date(year, month + 1, 1);
        renderCalendar();
    });

    cal.querySelectorAll(".week-row").forEach((row) => {
        row.addEventListener("click", () => {
            const mondayStr = row.dataset.monday;
            const [y, m, d] = mondayStr.split("-").map(Number);
            const clickedMonday = new Date(y, m - 1, d);

            // currentWeekOffset 계산: 오늘 기준 이번 주 월요일과의 차이
            const todayMonday = getMonday(0);
            const diffDays = Math.round((clickedMonday - todayMonday) / 86400000);
            currentWeekOffset = Math.round(diffDays / 7);

            selectedMember = null;
            fetchVotes();
        });
    });
}

// --- 렌더링 ---

function render() {
    const dates = getWeekDates(currentWeekOffset);
    const weekStr = getWeekString();
    const monday = dates[0];
    const sunday = dates[6];

    document.getElementById("week-label").textContent =
        `${weekStr}  (${formatDate(monday)} ~ ${formatDate(sunday)})`;

    // 헤더
    const headerRow = document.getElementById("header-row");
    headerRow.innerHTML = "<th>이름</th>";
    dates.forEach((d, i) => {
        const th = document.createElement("th");
        th.textContent = `${DAY_NAMES[i]} ${d.getDate()}일`;
        if (i >= 5) th.className = "weekend";
        headerRow.appendChild(th);
    });

    // 바디
    const body = document.getElementById("vote-body");
    body.innerHTML = "";

    MEMBERS.forEach((name) => {
        const tr = document.createElement("tr");
        const isActive = selectedMember === name;
        if (isActive) tr.classList.add("active");

        const nameTd = document.createElement("td");
        nameTd.className = "name-cell" + (isActive ? " selected" : "");
        nameTd.textContent = name;
        nameTd.addEventListener("click", () => toggleMember(name));
        tr.appendChild(nameTd);

        dates.forEach((d) => {
            const td = document.createElement("td");
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.dataset.date = formatDate(d);
            cb.dataset.name = name;
            const checked = votesData[name]?.has(formatDate(d)) || false;
            cb.checked = checked;
            cb.disabled = selectedMember !== name;
            td.appendChild(cb);
            tr.appendChild(td);
        });

        body.appendChild(tr);
    });

    // 합계
    const totalRow = document.getElementById("total-row");
    totalRow.innerHTML = "<td>합계</td>";
    const counts = dates.map((d) => {
        const ds = formatDate(d);
        let count = 0;
        for (const name of MEMBERS) {
            if (votesData[name]?.has(ds)) count++;
        }
        return count;
    });

    const maxCount = Math.max(...counts);

    counts.forEach((c) => {
        const td = document.createElement("td");
        td.textContent = c;
        if (c > 0 && c === maxCount) td.className = "highlight";
        totalRow.appendChild(td);
    });

    // 최적 날짜
    const bestEl = document.getElementById("best-day");
    if (maxCount > 0) {
        const bestDates = dates
            .filter((_, i) => counts[i] === maxCount)
            .map((d) => `${DAY_NAMES[dates.indexOf(d)]}(${formatDate(d)})`);
        bestEl.textContent = `최적 날짜: ${bestDates.join(", ")} — ${maxCount}명 가능`;
        bestEl.classList.add("show");
    } else {
        bestEl.classList.remove("show");
    }

    // 버튼
    renderButtons();

    // 캘린더 (선택된 주에 맞게 월 동기화)
    const calMonth = new Date(monday.getFullYear(), monday.getMonth(), 1);
    if (calMonth.getTime() !== new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getTime()) {
        currentMonth = calMonth;
    }
    renderCalendar();
}

function renderButtons() {
    let group = document.getElementById("btn-group");
    if (!group) {
        group = document.createElement("div");
        group.id = "btn-group";
        group.className = "btn-group";
        document.getElementById("vote-panel").appendChild(group);
    }
    group.innerHTML = "";
    if (!selectedMember) {
        group.classList.remove("show");
        return;
    }
    group.classList.add("show");

    const saveBtn = document.createElement("button");
    saveBtn.className = "btn-save";
    saveBtn.textContent = "저장";
    saveBtn.addEventListener("click", async () => {
        const checkboxes = document.querySelectorAll(
            `input[data-name="${selectedMember}"]:checked`
        );
        const dates = Array.from(checkboxes).map((cb) => cb.dataset.date);
        await saveVotes(selectedMember, dates);
        selectedMember = null;
        render();
    });

    const clearBtn = document.createElement("button");
    clearBtn.className = "btn-clear";
    clearBtn.textContent = "초기화";
    clearBtn.addEventListener("click", async () => {
        await clearVotes(selectedMember);
        selectedMember = null;
        render();
    });

    group.appendChild(saveBtn);
    group.appendChild(clearBtn);
}

function toggleMember(name) {
    selectedMember = selectedMember === name ? null : name;
    render();
}

// --- 이벤트 ---

document.getElementById("prev-week").addEventListener("click", () => {
    currentWeekOffset--;
    selectedMember = null;
    fetchVotes();
});

document.getElementById("next-week").addEventListener("click", () => {
    currentWeekOffset++;
    selectedMember = null;
    fetchVotes();
});

// --- 초기화 ---
fetchVotes();
