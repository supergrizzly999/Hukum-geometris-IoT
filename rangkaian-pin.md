# Panduan Rangkaian Pin ESP32 & HC-SR04

Dokumen ini menjelaskan koneksi fisik antara **ESP32 NodeMCU Development Board** dan **Transduser Ultrasonik HC-SR04**.

---

## 📌 Tabel Pemetaan Pin

| Sensor HC-SR04 | ESP32 Board | Deskripsi | level Tegangan |
| :--- | :--- | :--- | :--- |
| **VCC** | **5V / VIN** | Sumber Daya Utama Sensor | 5V DC |
| **GND** | **GND** | Ground bersama | 0V |
| **TRIG** | **GPIO 5 / D5** | Trigger sinyal ultrasonik (Input Sensor) | 3.3V / 5V |
| **ECHO** | **GPIO 18 / D18** | Penerima pulsa pantul (Output Sensor) | 5V (Gunakan Pembagi Tegangan) |

---

## ⚡ Skema Proteksi Pin (Penting!)
Sensor HC-SR04 bekerja pada tegangan **5V**, sehingga pin **ECHO** mengeluarkan output sinyal bertegangan **5V** saat aktif. Di sisi lain, pin input ESP32 hanya toleran terhadap tegangan **3.3V**. 

Untuk mencegah kerusakan jangka panjang pada pin GPIO ESP32, Anda **sangat disarankan** membuat rangkaian pembagi tegangan (*Voltage Divider*) menggunakan dua buah resistor antara pin **ECHO** dan **GND** sebelum masuk ke pin **GPIO 18**.

### Diagram Pembagi Tegangan (Voltage Divider)
```text
HC-SR04 ECHO (5V) ────[ R1: 1k Ohm ]────┬──── GPIO 18 ESP32 (3.3V)
                                        │
                                 [ R2: 2k Ohm ]
                                        │
                                       GND
```

* **R1:** 1k Ohm (menghubungkan pin ECHO ke pin GPIO 18)
* **R2:** 2k Ohm (menghubungkan pin GPIO 18 ke GND)

*Rumus:* 
$$V_{out} = V_{in} \times \frac{R_2}{R_1 + R_2} = 5\text{V} \times \frac{2\text{k}\Omega}{1\text{k}\Omega + 2\text{k}\Omega} = 3.33\text{V}$$
*(Tegangan ini sangat aman untuk input GPIO ESP32)*

---

## 📐 Diagram Skematik Rangkaian

```text
  +------------------+                    +------------------+
  |    HC-SR04       |                    |      ESP32       |
  |                  |                    |                  |
  |             VCC  |<-------------------|  VIN / 5V        |
  |                  |                    |                  |
  |             TRIG |<-------------------|  GPIO 5 (D5)     |
  |                  |                    |                  |
  |             ECHO |----[ 1k Ohm ]--+-->|  GPIO 18 (D18)   |
  |                  |                |   |                  |
  |             GND  |<------------+  |   |  GND             |
  +------------------+             |  |   +------------------+
                                   |  [ 2k Ohm ]
                                   |  |
                                  === ===
                                  GND GND
```
*(Catatan: Jika Anda terpaksa tidak menggunakan resistor pembagi tegangan, pin ESP32 mungkin masih dapat berfungsi sementara, namun berisiko terbakar atau rusak permanen di kemudian hari).*
