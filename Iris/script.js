const form = document.getElementById("form-prediksi");
const pilihanModel = document.querySelectorAll('input[name="model"]');
const daftarInput = document.querySelectorAll("#form-prediksi input");
const infoModel = document.getElementById("info-model");
const teksSpesies = document.getElementById("hasil-spesies");
const teksKeterangan = document.getElementById("hasil-keterangan");

const daftarSpesies = ["Iris-setosa", "Iris-versicolor", "Iris-virginica"];
const petunjuk = "Isi ukuran bunga, lalu klik Prediksi";

// Muat model
let modelKnn;
let modelNb;

try {
    const responKnn = await fetch("model_knn.json");
    modelKnn = await responKnn.json();

    const responNb = await fetch("model_nb.json");
    modelNb = await responNb.json();
} catch {
    teksKeterangan.textContent = "Model gagal dimuat";
    teksKeterangan.classList.add("error");
    throw new Error("Model gagal dimuat");
}

const { k, data_min, data_max, x_train, y_train } = modelKnn;
const { gaussian, categorical } = modelNb;

// "Iris-setosa" menjadi "setosa"
const singkatNama = (spesies) => {
    return spesies.replace("Iris-", "");
};

const modelDipilih = () => {
    return document.querySelector('input[name="model"]:checked').value;
};

const tampilkanInfoModel = () => {
    const model = modelDipilih() === "knn" ? modelKnn : modelNb;
    const jumlahData = model.jumlah_train + model.jumlah_test;
    const persenTest = Math.round((model.jumlah_test / jumlahData) * 100);
    const persenTrain = 100 - persenTest;
    const infoK = modelDipilih() === "knn" ? ` (K = ${k})` : "";

    infoModel.textContent = `Train : Test = ${persenTrain}% : ${persenTest}%${infoK}`;
};

tampilkanInfoModel();

// KNN, ambil K data latih terdekat lalu pilih spesies terbanyak
const hitungJarak = (titikA, titikB) => {
    let jumlah = 0;
    for (let i = 0; i < titikA.length; i++) {
        jumlah += (titikA[i] - titikB[i]) ** 2;
    }
    return Math.sqrt(jumlah);
};

const prediksiKnn = (fitur) => {
    // Data latih sudah diskalakan ke 0-1, jadi input juga harus
    const fiturSkala = fitur.map((nilai, i) => {
        return (nilai - data_min[i]) / (data_max[i] - data_min[i]);
    });

    const tetangga = x_train
        .map((dataLatih, i) => ({
            jarak: hitungJarak(dataLatih, fiturSkala),
            spesies: y_train[i],
        }))
        .sort((a, b) => a.jarak - b.jarak)
        .slice(0, k);

    const jumlah = daftarSpesies.map((nama) => {
        return tetangga.filter((t) => t.spesies === nama).length;
    });
    const rincian = daftarSpesies.map((nama, i) => `${jumlah[i]} ${singkatNama(nama)}`);

    return {
        spesies: daftarSpesies[jumlah.indexOf(Math.max(...jumlah))],
        keterangan: `Dari ${k} tetangga terdekat:\n${rincian.join(", ")}`,
    };
};

// Ubah skor Naive Bayes menjadi peluang lalu pilih yang terbesar
const hasilDariSkor = (daftarSkor) => {
    const skorTerbesar = Math.max(...daftarSkor);
    const nilai = daftarSkor.map((skor) => Math.exp(skor - skorTerbesar));
    const total = nilai.reduce((a, b) => a + b);
    const peluang = nilai.map((n) => n / total);

    const rincian = peluang.map((p, i) => {
        return `${(p * 100).toFixed(1)}% ${singkatNama(daftarSpesies[i])}`;
    });

    return {
        spesies: daftarSpesies[peluang.indexOf(Math.max(...peluang))],
        keterangan: `Peluang tiap spesies:\n${rincian.join(", ")}`,
    };
};

// Gaussian NB
const prediksiGaussian = (fitur) => {
    const daftarSkor = [];

    for (let s = 0; s < daftarSpesies.length; s++) {
        let skor = Math.log(gaussian.class_prior[s]);

        for (let u = 0; u < fitur.length; u++) {
            const rataRata = gaussian.theta[s][u];
            const varian = gaussian.var[s][u];
            const selisihKuadrat = (fitur[u] - rataRata) ** 2;

            skor += -0.5 * Math.log(2 * Math.PI * varian) - selisihKuadrat / (2 * varian);
        }
        daftarSkor.push(skor);
    }

    return hasilDariSkor(daftarSkor);
};

// Cari nilai masuk ke bin nomor berapa
const cariBin = (nilai, batasBin) => {
    let bin = 0;
    for (const batas of batasBin.slice(1, -1)) {
        if (nilai >= batas) bin += 1;
    }
    return bin;
};

// Categorical NB
const prediksiCategorical = (fitur) => {
    const daftarBin = fitur.map((nilai, u) => cariBin(nilai, categorical.bin_edges[u]));
    const daftarSkor = [];

    for (let s = 0; s < daftarSpesies.length; s++) {
        let skor = categorical.class_log_prior[s];

        for (let u = 0; u < fitur.length; u++) {
            skor += categorical.feature_log_prob[u][s][daftarBin[u]];
        }
        daftarSkor.push(skor);
    }

    return hasilDariSkor(daftarSkor);
};

// Pilih fungsi prediksi sesuai model yang dipilih
const fungsiPrediksi = {
    knn: prediksiKnn,
    gaussian: prediksiGaussian,
    categorical: prediksiCategorical,
};

form.addEventListener("submit", (e) => {
    e.preventDefault();

    const fitur = [];
    for (const input of daftarInput) {
        fitur.push(parseFloat(input.value));
    }

    const hasil = fungsiPrediksi[modelDipilih()](fitur);

    teksSpesies.textContent = singkatNama(hasil.spesies);
    teksKeterangan.textContent = hasil.keterangan;
});

// Ganti model, perbarui info dan kosongkan hasil
for (const pilihan of pilihanModel) {
    pilihan.addEventListener("change", () => {
        tampilkanInfoModel();
        teksSpesies.textContent = "";
        teksKeterangan.textContent = petunjuk;
    });
}