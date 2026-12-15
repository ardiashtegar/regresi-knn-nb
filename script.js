const form = document.getElementById("form-prediksi");
const daftarInput = document.querySelectorAll("#form-prediksi input");
const infoModel = document.getElementById("info-model");
const teksHarga = document.getElementById("hasil-harga");
const teksKeterangan = document.getElementById("hasil-keterangan");

// Muat model
let model;

try {
    const respon = await fetch("model_regresi.json");
    model = await respon.json();
} catch {
    teksKeterangan.textContent = "Model gagal dimuat";
    teksKeterangan.classList.add("error");
    throw new Error("Model gagal dimuat");
}

const { intercept, koefisien, metrik } = model;

const formatAngka = (angka, desimal = 0) => {
    return angka.toLocaleString("id-ID", {
        minimumFractionDigits: desimal,
        maximumFractionDigits: desimal,
    });
};

// Info pembagian data
const jumlahData = model.jumlah_train + model.jumlah_test;
const persenTest = Math.round((model.jumlah_test / jumlahData) * 100);
const persenTrain = 100 - persenTest;

infoModel.textContent = `Dilatih dengan ${formatAngka(model.jumlah_train)} data, diuji dengan ${formatAngka(model.jumlah_test)} data (${persenTrain}% : ${persenTest}%).`;

// Harga = intercept + jumlah (koefisien x fitur)
const hitungHarga = (fitur) => {
    let harga = intercept;
    for (let i = 0; i < fitur.length; i++) {
        harga += koefisien[i] * fitur[i];
    }
    return harga;
};

const tampilkanHasil = (harga) => {
    if (harga <= 0) {
        teksHarga.textContent = "";
        teksKeterangan.textContent = "Hasil tidak valid";
        return;
    }

    teksHarga.textContent = `Rp ${formatAngka(harga)} juta`;
    let keterangan = `Rata-rata meleset sekitar ${formatAngka(metrik.MAE)} juta`;

    if (harga >= 1000) {
        keterangan = `atau Rp ${formatAngka(harga / 1000, 2)} miliar\n` + keterangan;
    }

    teksKeterangan.textContent = keterangan;
};

form.addEventListener("submit", (e) => {
    e.preventDefault();

    const fitur = [];
    for (const input of daftarInput) {
        fitur.push(parseFloat(input.value));
    }

    tampilkanHasil(hitungHarga(fitur));
});