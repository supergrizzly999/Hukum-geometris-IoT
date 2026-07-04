# Product Requirement Document (PRD)
## Proyek: Dashboard IoT & Simulasi Akustik Geometris (HC-SR04)

---

## 1. Pendahuluan & Latar Belakang
Penelitian ini bertujuan untuk menguji batas operasional transduser ultrasonik HC-SR04 berdasarkan Hukum Pemantulan Bunyi (Hukum Snellius akustik). Ketika objek target dimiringkan sebesar sudut $\theta$, gelombang pantul akan menyimpang sebesar $2\theta$. 

Proyek ini memerlukan sebuah platform berbasis **Web dan IoT** yang dapat:
1. Menampilkan data eksperimen real-time dari perangkat IoT.
2. Menyediakan simulator matematis interaktif (input manual jarak dan sudut).
3. Membandingkan hasil simulasi teoritis dengan output riil hardware IoT untuk mendeteksi anomali (seperti *multipath propagation* atau *timeout*).

---

## 2. Tujuan Proyek (Objectives)
* **Validasi Data:** Mempermudah peneliti memvalidasi hasil pembacaan sensor IoT dengan model matematika dalam satu layar.
* **Visualisasi Komparatif:** Menampilkan grafik perbandingan antara jarak simulasi (teoritis) dan jarak IoT (aktual).
* **Identifikasi Anomali:** Sistem dapat otomatis mendeteksi dan memberi label jika terjadi fenomena *Multipath* atau *Timeout* berdasarkan deviasi sudut.

---

## 3. Pengguna Sistem (User Persona)
* **Peneliti / Mahasiswa:** Mengatur posisi mekanis sensor, menginput parameter di web, dan menganalisis grafik deviasi untuk kebutuhan jurnal ilmiah.

---

## 5. Kebutuhan Fitur (Functional Requirements)

### 5.1. Fitur Simulator (Sisi Web Client)
* **FR-1.1 (Input Parameter):** User dapat memasukkan atau menggeser *slider* untuk dua variabel:
  * Jarak Aktual Target ($S$) ── rentang: 5 cm hingga 400 cm.
  * Sudut Kemiringan Objek ($\theta$) ── rentang: $0^\circ$ hingga $45^\circ$.
* **FR-1.2 (Kalkulasi Otomatis):** Sistem secara *real-time* menghitung:
  * Sudut Deviasi Pantulan: $\alpha = 2\theta$
  * Estimasi Status Pantulan berdasarkan kondisi:
    * $\theta \le 10^\circ \rightarrow$ "Specular Perfect (Ideal)"
    * $10^\circ < \theta \le 15^\circ \rightarrow$ "Noise / Scattering Risk"
    * $\theta > 15^\circ \rightarrow$ "Multipath / Timeout Risk"

### 5.2. Fitur Integrasi IoT (Sisi Hardware & Data)
* **FR-2.1 (Penerimaan Data):** Web dashboard harus dapat menerima data kiriman dari perangkat IoT berupa:
  * `S_iot` (Jarak yang terbaca oleh sensor HC-SR04).
* **FR-2.2 (Data Pairing):** Menyediakan tombol "Kunci Data IoT" atau "Log Data" untuk memasangkan hasil bacaan IoT saat ini dengan parameter sudut $\theta$ yang sedang diuji di simulator.

### 5.3. Fitur Komparasi & Visualisasi (Dashboard Utama)
* **FR-3.1 (Grafik Komparasi):** Menampilkan grafik batang (*Bar Chart*) berdampingan antara **Jarak Simulasi ($S$)** vs **Jarak IoT ($S_{iot}$)**.
* **FR-3.2 (Kalkulasi Galat):** Menghitung nilai error secara otomatis:
  $$E = |S_{iot} - S_{simulasi}|$$
* **FR-3.3 (Indikator Anomali):** Jika $\theta > 15^\circ$ dan $S_{iot} \gg S$, dashboard menampilkan peringatan: `"Terdeteksi Anomali Multipath Propagation (Pantulan Sekunder)"`. Jika $S_{iot} = 0$ atau $\infty$, tampilkan `"Sensor Timeout (Gelombang Hilang)"`.

---

## 6. Kebutuhan Non-Fungsional (Non-Functional Requirements)
* **NFR-1 (Real-time Latency):** Pembaruan data IoT ke dashboard maksimal memiliki delay 1-2 detik (menggunakan WebSocket atau HTTP Polling cepat).
* **NFR-2 (Responsiveness):** Antarmuka web harus *mobile-friendly* dan rapi saat dibuka di laptop/tablet laboratorium.
* **NFR-3 (UI/UX):** Menggunakan visualisasi yang bersih (misal dengan Chart.js atau ApexCharts) dengan warna kontras untuk membedakan data simulasi dan data IoT.

## 8. Alur Pengujian (Test Cases)
1. **Uji Kasus Normal ($\theta = 0^\circ$):** Input $S = 50\text{ cm}$, sudut $0^\circ$. Jarak IoT harus mendekati 50 cm. Grafik seimbang, Error $\approx 0$.
2. **Uji Kasus Kritis ($\theta = 12^\circ$):** Grafik mulai menunjukkan sedikit deviasi antara simulasi dan IoT karena faktor dispersi energi gelombang.
3. **Uji Kasus Multipath ($\theta = 25^\circ$):** Gelombang meleset ke dinding lab. Jarak IoT melonjak ke (misal) 150 cm sedangkan simulasi tetap di 50 cm. Sistem harus memicu peringatan *Multipath*.