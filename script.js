// --- 1. INISIALISASI ELEMEN & DATA ---
const contentContainer = document.querySelector('.content');
const formOverlay = document.getElementById('form-overlay');
const detailPage = document.getElementById('detail-page');
const updateOverlay = document.getElementById('update-overlay');

let daftarTabungan = JSON.parse(localStorage.getItem('dataTabungan')) || [];
let idTabunganAktif = null;
let tipeUpdate = 'masuk';
let modeEdit = false;

// --- 2. FUNGSI UTAMA (INIT) ---
function init() {
    tampilkanSemuaTabungan();
    setupEventListeners();
}

function setupEventListeners() {
    // Tombol Buka Form Tambah Baru
    document.getElementById('open-form-btn').onclick = () => {
        modeEdit = false;
        resetFormUI();
        formOverlay.style.display = 'flex';
    };

    // Tombol Tutup Form & Detail
    document.getElementById('close-form-btn').onclick = () => formOverlay.style.display = 'none';
    document.getElementById('back-to-dash').onclick = () => detailPage.style.display = 'none';
    document.getElementById('close-update-btn').onclick = () => updateOverlay.style.display = 'none';

    // Tombol Update Saldo di Halaman Detail
    document.getElementById('open-update-btn').onclick = () => {
        document.getElementById('input-update-nominal').value = '';
        updateOverlay.style.display = 'flex';
    };

    // Logika Ganti Chip Target di Form
    document.querySelectorAll('.chip-target').forEach(chip => {
        chip.onclick = function() {
            document.querySelectorAll('.chip-target').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
        };
    });

    // Logika Ganti Tipe Update (Uang Masuk / Keluar)
    document.getElementById('type-masuk').onclick = () => setUpdateType('masuk');
    document.getElementById('type-keluar').onclick = () => setUpdateType('keluar');

    // Submit Form (Tambah atau Edit)
    document.querySelector('.saving-form').onsubmit = (e) => {
        e.preventDefault();
        prosesSimpanTabungan();
    };

    // Konfirmasi Update Saldo (Tambah/Kurang)
    document.getElementById('btn-confirm-update').onclick = updateSaldo;

    // Tombol Hapus di Halaman Detail
    document.getElementById('btn-hapus-detail').onclick = hapusTabunganAktif;
}

// --- 3. LOGIKA DATA (CRUD) ---

function prosesSimpanTabungan() {
    const nama = document.getElementById('input-nama').value;
    const target = parseInt(document.getElementById('input-target').value);
    const kategori = document.getElementById('input-kategori').value;
    const periode = document.querySelector('.chip-target.active').innerText;
    const nominalPeriode = parseInt(document.getElementById('input-nominal-periode').value);

    if (modeEdit) {
        const idx = daftarTabungan.findIndex(t => t.id === idTabunganAktif);
        daftarTabungan[idx] = {
            ...daftarTabungan[idx], // Pertahankan ID, Saldo, dan History
            nama, target, kategori, periode, nominalPeriode
        };
    } else {
        const baru = {
            id: Date.now(),
            nama, target, kategori, periode, nominalPeriode,
            terkumpul: 0,
            createdAt: new Date().toLocaleDateString('id-ID'),
            history: []
        };
        daftarTabungan.push(baru);
    }

    saveData();
    tampilkanSemuaTabungan();
    formOverlay.style.display = 'none';
    if (modeEdit) bukaDetail(idTabunganAktif); // Refresh detail jika habis edit
}

function updateSaldo() {
    const nominal = parseInt(document.getElementById('input-update-nominal').value);
    const idx = daftarTabungan.findIndex(t => t.id === idTabunganAktif);

    if (nominal > 0 && idx !== -1) {
        if (tipeUpdate === 'masuk') {
            daftarTabungan[idx].terkumpul += nominal;
        } else {
            daftarTabungan[idx].terkumpul -= nominal;
        }

        // Catat Riwayat
        daftarTabungan[idx].history.unshift({
            tipe: tipeUpdate,
            jumlah: nominal,
            tanggal: new Date().toLocaleString('id-ID', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})
        });

        saveData();
        bukaDetail(idTabunganAktif);
        tampilkanSemuaTabungan();
        updateOverlay.style.display = 'none';
    }
}

function editTabungan() {
    const t = daftarTabungan.find(item => item.id === idTabunganAktif);
    modeEdit = true;

    // Isi Form dengan data yang ada
    document.getElementById('input-nama').value = t.nama;
    document.getElementById('input-target').value = t.target;
    document.getElementById('input-kategori').value = t.kategori;
    document.getElementById('input-nominal-periode').value = t.nominalPeriode || 0;
    
    document.querySelectorAll('.chip-target').forEach(c => {
        c.classList.toggle('active', c.innerText === t.periode);
    });

    document.querySelector('.form-header h2').innerText = "Edit Tabungan";
    document.querySelector('.btn-save').innerText = "Simpan Perubahan";
    
    formOverlay.style.display = 'flex';
}

function hapusTabunganAktif() {
    if (confirm("Hapus tabungan ini selamanya?")) {
        daftarTabungan = daftarTabungan.filter(t => t.id !== idTabunganAktif);
        saveData();
        tampilkanSemuaTabungan();
        detailPage.style.display = 'none';
    }
}

// --- 4. TAMPILAN (UI RENDERING) ---

function tampilkanSemuaTabungan() {
    contentContainer.innerHTML = '';
    let totalGlobal = 0;

    daftarTabungan.forEach(t => {
        totalGlobal += t.terkumpul;
        const persen = Math.min((t.terkumpul / (t.target || 1)) * 100, 100);
        const offset = 188.4 - (188.4 * persen / 100);

        contentContainer.innerHTML += `
            <div class="saving-card" onclick="bukaDetail(${t.id})">
                <div class="saving-info">
                    <div class="category-capsule">${t.kategori}</div>
                    <h3 class="saving-title">${t.nama}</h3>
                    <p class="current-price">Rp${t.terkumpul.toLocaleString('id-ID')} <span class="target-price">/ Rp${t.target.toLocaleString('id-ID')}</span></p>
                </div>
                <div class="saving-visual">
                    <svg width="65" height="65" viewBox="0 0 70 70">
                        <circle class="circle-bg" cx="35" cy="35" r="30"></circle>
                        <circle class="circle-prog" cx="35" cy="35" r="30" stroke="#00bfa5" style="stroke-dashoffset: ${offset}"></circle>
                    </svg>
                    <div class="percentage-text">${Math.round(persen)}%</div>
                </div>
            </div>
        `;
    });
    document.getElementById('total-global-balance').innerText = `Rp${totalGlobal.toLocaleString('id-ID')}`;
}

function bukaDetail(id) {
    idTabunganAktif = id;
    const t = daftarTabungan.find(item => item.id === id);
    if (!t.history) t.history = []; // Migrasi data lama

    document.getElementById('detail-nama').innerText = t.nama;
    document.getElementById('detail-category').innerText = t.kategori;
    document.getElementById('detail-target').innerText = `Rp${t.target.toLocaleString('id-ID')}`;
    document.getElementById('detail-terkumpul').innerText = `Rp${t.terkumpul.toLocaleString('id-ID')}`;
    document.getElementById('detail-created-at').innerText = `Dibuat: ${t.createdAt || 'Baru'}`;
    
    // Estimasi
    const sisaUang = t.target - t.terkumpul;
    const nominalRutin = t.nominalPeriode || 1;
    const sisaPeriode = Math.ceil(sisaUang / nominalRutin);
    let satuanWaktu = t.periode === "Mingguan" ? "Minggu" : (t.periode === "Bulanan" ? "Bulan" : "Hari");

    document.getElementById('detail-estimation').innerText = sisaUang <= 0 ? "Tercapai! 🎉" : `${sisaPeriode} ${satuanWaktu} lagi`;

    // Render Visual Progres Tengah
    const persen = Math.min((t.terkumpul / t.target) * 100, 100);
    const offset = 188.4 - (188.4 * persen / 100);
    document.getElementById('detail-visual-large').innerHTML = `
        <div class="saving-visual" style="transform: scale(1.8); margin: 0 auto;">
            <svg width="70" height="70" viewBox="0 0 70 70">
                <circle class="circle-bg" cx="35" cy="35" r="30"></circle>
                <circle class="circle-prog" cx="35" cy="35" r="30" stroke="#00bfa5" style="stroke-dashoffset: ${offset}; transition: 0.8s; stroke-dasharray: 188.4;"></circle>
            </svg>
            <div class="percentage-text" style="font-size: 10px">${Math.round(persen)}%</div>
        </div>
    `;

    // Render History
    const hList = document.getElementById('history-list');
    hList.innerHTML = t.history.length ? '' : '<p style="color:#ccc; text-align:center">Belum ada transaksi</p>';
    t.history.forEach(h => {
        hList.innerHTML += `
            <div class="history-item">
                <div>
                    <span style="font-size:14px; font-weight:600">${h.tipe === 'masuk' ? 'Uang Masuk' : 'Uang Keluar'}</span>
                    <span class="history-date">${h.tanggal}</span>
                </div>
                <span class="${h.tipe === 'masuk' ? 'amount-in' : 'amount-out'}">${h.tipe === 'masuk' ? '+' : '-'} Rp${h.jumlah.toLocaleString('id-ID')}</span>
            </div>
        `;
    });

    detailPage.style.display = 'flex';
}

// --- 5. UTILS & HELPER ---

function setUpdateType(type) {
    tipeUpdate = type;
    document.getElementById('type-masuk').classList.toggle('active', type === 'masuk');
    document.getElementById('type-keluar').classList.toggle('active', type === 'keluar');
}

function resetFormUI() {
    document.querySelector('.saving-form').reset();
    document.querySelector('.form-header h2').innerText = "Tambah Tabungan";
    document.querySelector('.btn-save').innerText = "Mulai Menabung";
}

function saveData() {
    localStorage.setItem('dataTabungan', JSON.stringify(daftarTabungan));
}

// JALANKAN APLIKASI
init();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
