/**
 * SISTEM CERDAS - LOGIC CORE
 */

document.addEventListener('DOMContentLoaded', () => {
    // Page detect
    if (document.getElementById('fuzzyForm')) initFuzzy();
    if (document.getElementById('symptomContainer')) initPakar();
});

// ==========================================
// 1. FUZZY LOGIC (MAMDANI)
// ==========================================

function initFuzzy() {
    const form = document.getElementById('fuzzyForm');
    const canvas = document.getElementById('fuzzyCanvas');
    
    drawFuzzyBase(canvas);

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const data = {
            ipk: parseFloat(document.getElementById('ipk').value),
            pen: parseFloat(document.getElementById('penghasilan').value),
            tang: parseInt(document.getElementById('tanggungan').value),
            pres: parseFloat(document.getElementById('prestasi').value)
        };

        const result = solveFuzzy(data);
        showFuzzyResult(result);
    });
}

function trimf(x, a, b, c) {
    if (x <= a || x >= c) return 0;
    if (x > a && x <= b) return (x - a) / (b - a || 1);
    if (x > b && x < c) return (c - x) / (c - b || 1);
    return 0;
}

function solveFuzzy(d) {
    // Fuzzify
    const fIpk = { low: trimf(d.ipk, 0, 0, 2.5), mid: trimf(d.ipk, 2, 3, 3.8), high: trimf(d.ipk, 3.5, 4, 4) };
    const fPen = { low: trimf(d.pen, 0, 0, 4), mid: trimf(d.pen, 3, 6, 9), high: trimf(d.pen, 8, 10, 100) };
    const fTang = { few: trimf(d.tang, 0, 0, 3), many: trimf(d.tang, 2, 6, 12) };
    const fPres = { low: trimf(d.pres, 0, 0, 50), mid: trimf(d.pres, 40, 65, 85), high: trimf(d.pres, 75, 100, 100) };

    // Inference (10 Rules)
    const rules = [
        { cat: 'layak', val: Math.min(fIpk.high, fPen.low), txt: 'IPK Tinggi & Penghasilan Rendah' },
        { cat: 'layak', val: Math.min(fIpk.high, fPen.mid), txt: 'IPK Tinggi & Penghasilan Sedang' },
        { cat: 'layak', val: Math.min(fIpk.mid, fPen.low, fTang.many), txt: 'IPK Sedang & Pen Rendah & Tanggungan Banyak' },
        { cat: 'layak', val: Math.min(fIpk.high, fPres.high), txt: 'IPK Tinggi & Prestasi Tinggi' },
        { cat: 'tidak', val: Math.min(fIpk.low, fPres.low), txt: 'IPK Rendah & Prestasi Rendah' },
        { cat: 'tidak', val: Math.min(fIpk.mid, fPen.high), txt: 'IPK Sedang & Penghasilan Tinggi' },
        { cat: 'tidak', val: Math.min(fIpk.low, fPen.high), txt: 'IPK Rendah & Penghasilan Tinggi' },
        { cat: 'diper', val: Math.min(fIpk.mid, fPen.mid, fTang.few), txt: 'IPK Sedang & Pen Sedang & Tanggungan Sedikit' },
        { cat: 'diper', val: Math.min(fIpk.mid, fPres.mid), txt: 'IPK Sedang & Prestasi Sedang' },
        { cat: 'diper', val: Math.min(fIpk.high, fPen.high), txt: 'IPK Tinggi & Penghasilan Tinggi' }
    ];

    // Aggregate
    const agg = { tidak: 0, diper: 0, layak: 0 };
    rules.forEach(r => agg[r.cat] = Math.max(agg[r.cat], r.val));

    // Defuzzify (Centroid)
    let num = 0, den = 0;
    for (let i = 0; i <= 100; i += 5) {
        const mu = Math.max(
            Math.min(agg.tidak, trimf(i, 0, 0, 50)),
            Math.min(agg.diper, trimf(i, 40, 65, 85)),
            Math.min(agg.layak, trimf(i, 75, 100, 100))
        );
        num += i * mu;
        den += mu;
    }
    const score = den === 0 ? 0 : num / den;
    let label = "Tidak Layak";
    if (score > 70) label = "Layak";
    else if (score > 40) label = "Dipertimbangkan";

    return { score, label, rules: rules.filter(r => r.val > 0) };
}

function showFuzzyResult(res) {
    document.getElementById('placeholder').style.display = 'none';
    document.getElementById('fuzzyResult').classList.add('active');
    document.getElementById('resultLabel').innerText = res.label;
    document.getElementById('resultScore').innerText = `Skor Kelayakan: ${res.score.toFixed(2)}%`;
    document.getElementById('resultBar').style.width = `${res.score}%`;
    
    const list = document.getElementById('ruleList');
    list.innerHTML = res.rules.map(r => `<li>Rule: ${r.txt} (${r.val.toFixed(2)})</li>`).join('');
}

function drawFuzzyBase(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width = canvas.offsetWidth;
    const h = canvas.height = canvas.offsetHeight;
    ctx.strokeStyle = '#CBD5E1';
    ctx.beginPath(); ctx.moveTo(0, h-20); ctx.lineTo(w, h-20); ctx.stroke();
    
    function drawT(a, b, c, col) {
        ctx.fillStyle = col; ctx.globalAlpha = 0.2;
        ctx.beginPath(); ctx.moveTo(a*w/100, h-20); ctx.lineTo(b*w/100, 20); ctx.lineTo(c*w/100, h-20); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.stroke();
    }
    drawT(0, 0, 50, '#EF4444'); drawT(40, 65, 85, '#F59E0B'); drawT(75, 100, 100, '#10B981');
}

// ==========================================
// 2. SISTEM PAKAR (FORWARD CHAINING)
// ==========================================

const PAKAR_DATA = {
    symptoms: [
        { id: 'S01', txt: 'Motor tidak menyala sama sekali' },
        { id: 'S02', txt: 'Starter elektrik lemah / bunyi cetek' },
        { id: 'S03', txt: 'Lampu depan redup / instrumen mati' },
        { id: 'S04', txt: 'Mesin brebet saat ditarik gas' },
        { id: 'S05', txt: 'Tarikan motor terasa sangat berat' },
        { id: 'S06', txt: 'Keluar asap putih dari knalpot' },
        { id: 'S07', txt: 'Oli mesin berkurang drastis' },
        { id: 'S08', txt: 'Keluar asap hitam pekat' },
        { id: 'S09', txt: 'Mesin cepat panas (Overheat)' },
        { id: 'S10', txt: 'Rem bunyi mencit saat ditekan' },
        { id: 'S11', txt: 'Rantai berisik dan kendor' },
        { id: 'S12', txt: 'Ban belakang goyang / tidak stabil' }
    ],
    rules: [
        { id: 'R1', s: ['S01', 'S02'], res: 'Aki Lemah / Soak', sol: 'Lakukan cas aki atau ganti jika sudah drop.', ref: 'Starter Lemah + Tidak Menyala' },
        { id: 'R2', s: ['S02', 'S03'], res: 'Sistem Pengisian Bermasalah', sol: 'Cek Kiprok atau Spul motor Anda.', ref: 'Starter Lemah + Lampu Redup' },
        { id: 'R3', s: ['S04', 'S05'], res: 'Filter Udara / Injeksi Kotor', sol: 'Lakukan servis pembersihan throttle body dan filter.', ref: 'Brebet + Berat' },
        { id: 'R4', s: ['S06', 'S07'], res: 'Ring Piston / Sil Klep Bocor', sol: 'Disarankan untuk turun mesin (servis besar).', ref: 'Asap Putih + Oli Boros' },
        { id: 'R5', s: ['S08'], res: 'Campuran Bahan Bakar Terlalu Boros', sol: 'Setel ulang karburator atau bersihkan sensor injeksi.', ref: 'Asap Hitam' },
        { id: 'R6', s: ['S09'], res: 'Overheat / Air Radiator Habis', sol: 'Segera tambahkan cairan pendingin radiator.', ref: 'Mesin Panas' },
        { id: 'R7', s: ['S10'], res: 'Kampas Rem Habis', sol: 'Ganti kampas rem segera demi keselamatan.', ref: 'Rem Bunyi' },
        { id: 'R8', s: ['S11'], res: 'Rantai Kering / Kendor', sol: 'Beri pelumas rantai atau kencangkan setelan rantai.', ref: 'Rantai Berisik' },
        { id: 'R9', s: ['S12'], res: 'Laher Roda Belakang Rusak', sol: 'Ganti laher/bearing roda belakang yang baru.', ref: 'Ban Goyang' },
        { id: 'R10', s: ['S01', 'S05'], res: 'Busi Mati atau Lemah', sol: 'Ganti busi dengan kode standar pabrikan.', ref: 'Tidak Menyala + Tarikan Berat' }
    ]
};

function initPakar() {
    const container = document.getElementById('symptomContainer');
    const btn = document.getElementById('diagnoseBtn');

    PAKAR_DATA.symptoms.forEach(s => {
        const item = document.createElement('label');
        item.className = 'checkbox-item';
        item.innerHTML = `<input type="checkbox" value="${s.id}"> <span>${s.txt}</span>`;
        container.appendChild(item);
    });

    btn.addEventListener('click', () => {
        const checked = Array.from(container.querySelectorAll('input:checked')).map(i => i.value);
        if (checked.length === 0) {
            alert('Pilih minimal satu gejala!');
            return;
        }

        const result = runForwardChaining(checked);
        showPakarResult(result);
    });
}

function runForwardChaining(facts) {
    let best = null;
    let maxMatch = 0;

    PAKAR_DATA.rules.forEach(rule => {
        const matches = rule.s.filter(s => facts.includes(s));
        if (matches.length > 0) {
            const score = matches.length / rule.s.length;
            if (matches.length > maxMatch || (matches.length === maxMatch && score > (best ? best.score : 0))) {
                maxMatch = matches.length;
                best = { ...rule, score };
            }
        }
    });

    return best;
}

function showPakarResult(res) {
    document.getElementById('pakarPlaceholder').style.display = 'none';
    const box = document.getElementById('pakarResult');
    box.classList.add('active');

    if (res) {
        document.getElementById('diagTitle').innerText = res.res;
        document.getElementById('diagSol').innerText = res.sol;
        document.getElementById('diagRule').innerText = `Basis Aturan: ${res.id} (${res.ref})`;
    } else {
        document.getElementById('diagTitle').innerText = 'Tidak Dikenali';
        document.getElementById('diagSol').innerText = 'Gejala tidak cocok dengan basis data. Silakan konsultasi ke mekanik.';
        document.getElementById('diagRule').innerText = '';
    }
}
