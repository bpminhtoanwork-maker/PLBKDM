let bookings = JSON.parse(localStorage.getItem('homestayData')) || [];
let slideStartDate = new Date();
let reportMode = 'date';
const HOLIDAYS = ["2026-04-30", "2026-05-01", "2026-09-02", "2026-12-31"];

// --- NAVIGATION ---
function switchTab(mode) {
    document.querySelectorAll('.tab-pane, .nav-item').forEach(el => el.classList.remove('active'));
    document.getElementById(`tab-${mode}`).classList.add('active');
    document.getElementById(`btn-${mode}`).classList.add('active');
    if(mode === 'input') renderSlideGrid(); else updateReport();
}

// --- BOOKING LOGIC ---
document.getElementById('bookingForm').onsubmit = function(e) {
    e.preventDefault();
    const room = document.getElementById('roomNumber').value, cin = document.getElementById('checkIn').value, cout = document.getElementById('checkOut').value;
    if(new Date(cin) >= new Date(cout)) return alert("Ngày trả không hợp lệ!");
    if(bookings.some(b => b.room === room && cin < b.out && cout > b.in)) return alert("Trùng lịch!");

    const manual = parseFloat(document.getElementById('manualPrice').value) || 0;
    let tRoom = 0, n = 0, d = new Date(cin), end = new Date(cout);
    while(d < end) {
        let ds = d.toISOString().split('T')[0];
        if(manual > 0) tRoom += manual;
        else if(HOLIDAYS.includes(ds)) tRoom += 2000000;
        else if(d.getDay() === 6) tRoom += 1500000;
        else tRoom += 1200000;
        d.setDate(d.getDate() + 1); n++;
    }

    bookings.push({
        name: document.getElementById('guestName').value,
        phone: document.getElementById('guestPhone').value,
        source: document.getElementById('guestSource').value,
        room, in: cin, out: cout, n, roomPrice: tRoom,
        serviceCost: 0, serviceNote: "", note: "", total: tRoom
    });
    saveData(); this.reset(); renderSlideGrid(); alert("Đã lưu!");
};

// --- REPORT & INLINE EDITING ---
function updateReport() {
    const tbody = document.getElementById('reportTableBody'); tbody.innerHTML = '';
    const dateVal = document.getElementById('reportDate').value;
    const monthVal = document.getElementById('reportMonth').value;

    bookings.forEach((b, i) => {
        let match = (reportMode === 'month') ? b.in.startsWith(monthVal) : (b.in === dateVal);
        if(match) {
            tbody.innerHTML += `
                <tr>
                    <td><b>${b.room}</b></td>
                    <td><span class="guest-name-link" onclick="openInvoice(${i})">${b.name}</span><br><small>${b.phone}</small></td>
                    <td>${b.source}</td>
                    <td>${b.in.slice(5)}➜${b.out.slice(5)}<br>(${b.n} đêm)</td>
                    <td>${b.roomPrice.toLocaleString()}</td>
                    <td><input type="number" class="inline-input" value="${b.serviceCost || 0}" onchange="updateData(${i}, 'serviceCost', this.value)"></td>
                    <td><input type="text" class="inline-input w-150" value="${b.serviceNote || ''}" onchange="updateData(${i}, 'serviceNote', this.value)"></td>
                    <td class="text-primary"><b>${(b.total || b.roomPrice).toLocaleString()}đ</b></td>
                    <td><input type="text" class="inline-input" value="${b.note || ''}" onchange="updateData(${i}, 'note', this.value)"></td>
                    <td><button class="btn-del" onclick="delB(${i})">✕</button></td>
                </tr>`;
        }
    });
    renderAlerts();
}

function updateData(i, field, val) {
    bookings[i][field] = (field === 'serviceCost') ? parseFloat(val) : val;
    bookings[i].total = (bookings[i].roomPrice || 0) + (parseFloat(bookings[i].serviceCost) || 0);
}

function saveAllChanges() { saveData(); updateReport(); alert("Hệ thống đã cập nhật dữ liệu!"); }
function saveData() { localStorage.setItem('homestayData', JSON.stringify(bookings)); }

// --- BILLING / INVOICE ---
function openInvoice(i) {
    const b = bookings[i];
    document.getElementById('modal-content').innerHTML = `
        <div class="invoice-wrap">
            <h2 class="text-center">PHỎNG VẤN THANH TOÁN</h2>
            <div class="invoice-info">
                <p>Khách hàng: <b>${b.name}</b> (${b.phone})</p>
                <p>Phòng: <b>${b.room}</b> | Check-in: ${b.in} | Check-out: ${b.out}</p>
            </div>
            <table class="invoice-table">
                <thead><tr><th>Hạng mục</th><th class="text-right">Thành tiền</th></tr></thead>
                <tbody>
                    <tr><td>Tiền phòng (${b.n} đêm)</td><td class="text-right">${b.roomPrice.toLocaleString()}đ</td></tr>
                    <tr><td>Dịch vụ kèm theo (${b.serviceNote || 'Không'})</td><td class="text-right">${(b.serviceCost || 0).toLocaleString()}đ</td></tr>
                    <tr class="grand-total"><td>TỔNG CỘNG</td><td class="text-right">${(b.total || b.roomPrice).toLocaleString()}đ</td></tr>
                </tbody>
            </table>
            <button class="btn-submit" onclick="window.print()">IN HÓA ĐƠN</button>
        </div>`;
    document.getElementById('modal-overlay').style.display = 'flex';
}

// --- CALENDAR & UTILS ---
function renderSlideGrid() {
    const header = document.getElementById('gridHeader'), body = document.getElementById('gridBody');
    header.innerHTML = '<th class="sticky-col">Phòng</th>'; body.innerHTML = '';
    let dates = [];
    for(let i=0; i<7; i++) {
        let d = new Date(slideStartDate); d.setDate(d.getDate() + i);
        dates.push(d.toISOString().split('T')[0]);
        header.innerHTML += `<th>${d.getDate()}/${d.getMonth()+1}</th>`;
    }
    for(let r=1; r<=10; r++) {
        let room = 'R' + r;
        let row = `<tr><td class="sticky-col">${room}</td>`;
        dates.forEach(date => {
            let b = bookings.find(x => x.room === room && date >= x.in && date < x.out);
            row += b ? `<td class="cell-busy">${b.name}</td>` : `<td class="cell-free">Trống</td>`;
        });
        body.innerHTML += row + '</tr>';
    }
}

function renderAlerts() {
    const container = document.getElementById('alert-container'); container.innerHTML = '';
    const today = new Date(); today.setHours(0,0,0,0);
    const limit = new Date(today); limit.setDate(limit.getDate() + 7);
    const alerts = bookings.filter(b => {
        let bd = new Date(b.in); return (bd >= today && bd <= limit);
    }).sort((a,b) => new Date(a.in) - new Date(b.in));
    alerts.forEach(b => {
        let diff = Math.ceil((new Date(b.in)-today)/86400000);
        let lbl = diff === 0 ? "HÔM NAY" : (diff === 1 ? "MAI" : `${diff} ngày`);
        container.innerHTML += `<div class="alert-item"><b>${lbl}: ${b.room}</b><p>${b.name}</p></div>`;
    });
}

// Auth, Excel, JumpToDate (Giữ nguyên logic chính đã hoàn thiện ở các bản trước)
function handleAuth() { if(document.getElementById('auth-pass').value === '123') showApp(); else alert("Mật khẩu: 123"); }
function showApp() { 
    document.getElementById('auth-overlay').style.display='none'; document.getElementById('main-content').style.display='flex';
    const now = new Date();
    document.getElementById('reportDate').value = now.toISOString().split('T')[0];
    document.getElementById('reportMonth').value = now.toISOString().slice(0, 7);
    initSlideSelectors(); switchTab('input');
}
function initSlideSelectors() {
    const monthSel = document.getElementById('slideMonth'); monthSel.innerHTML = '';
    for(let i=0; i<6; i++) {
        let d = new Date(); d.setMonth(d.getMonth() + i);
        monthSel.innerHTML += `<option value="${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}">Tháng ${d.getMonth()+1}/${d.getFullYear()}</option>`;
    }
}
function jumpToDate() { const [y, m] = document.getElementById('slideMonth').value.split('-').map(Number); slideStartDate = new Date(y, m-1, 1); renderSlideGrid(); }
function setReportMode(m, btn) {
    reportMode = m; document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('reportDate').style.display = (m === 'month') ? 'none' : 'block';
    document.getElementById('reportMonth').style.display = (m === 'month') ? 'block' : 'none';
    updateReport();
}
function moveSlide(days) { slideStartDate.setDate(slideStartDate.getDate() + days); renderSlideGrid(); }
function closeModal() { document.getElementById('modal-overlay').style.display = 'none'; }
function logout() { sessionStorage.clear(); location.reload(); }
function delB(i) { if(confirm("Xóa booking này?")) { bookings.splice(i,1); saveData(); updateReport(); } }
function exportExcel() {
    const data = bookings.map(b => ({
        "Phòng": b.room, "Khách": b.name, "SĐT": b.phone, "Nguồn": b.source, "Check-in": b.in, "Số đêm": b.n, 
        "Tiền phòng": b.roomPrice, "Dịch vụ": b.serviceCost, "Chi tiết DV": b.serviceNote, "Tổng": b.total
    }));
    XLSX.writeFile(XLSX.utils.book_append_sheet(XLSX.utils.book_new(), XLSX.utils.json_to_sheet(data), "Data"), "Homestay_Report.xlsx");
}
window.onload = () => { if(sessionStorage.getItem('isLoggedIn')) showApp(); };