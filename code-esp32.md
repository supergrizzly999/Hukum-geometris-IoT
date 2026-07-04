# Kode ESP32 - Pembacaan Sensor HC-SR04 & Integrasi MQTT Broker

Gunakan kode di bawah ini pada Arduino IDE atau VS Code (PlatformIO) untuk memprogram ESP32 Anda. Kode ini bertugas membaca jarak dari sensor HC-SR04 secara real-time dan mempublikasikan data tersebut ke **MQTT Broker** via WiFi. Dashboard web akan langsung mendengarkan topic ini dan menampilkan data secara instan tanpa delay backend!

### 📦 Library yang Dibutuhkan (Install di Arduino Library Manager):
1. **PubSubClient** oleh Nick O'Leary (untuk protokol MQTT)

---

```cpp
#include <WiFi.h>
#include <PubSubClient.h>

// ============================================
// KONFIGURASI WIFI & MQTT BROKER
// ============================================
const char* ssid         = "p";
const char* password     = "11111111";
const char* mqttServer   = "broker.hivemq.com";
const int mqttPort       = 1883;
const char* mqttTopic    = "hukum_geometris/sensor";

// ============================================
// KONFIGURASI PIN SENSOR HC-SR04
// ============================================
const int trigPin = 5;
const int echoPin = 18;

// ============================================
// VARIABEL PENDUKUNG
// ============================================
long duration;
float distanceCm;
unsigned long lastTime = 0;
const unsigned long timerDelay = 1500; // Publish data setiap 1.5 detik (sesuai NFR-1)

WiFiClient espClient;
PubSubClient client(espClient);

void setupWiFi() {
  delay(10);
  Serial.println();
  Serial.print("Menghubungkan ke WiFi: ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi terhubung!");
  Serial.print("IP Address ESP32: ");
  Serial.println(WiFi.localIP());
}

void reconnect() {
  // Loop sampai terhubung kembali ke broker MQTT
  while (!client.connected()) {
    Serial.print("Menghubungkan ke MQTT Broker...");
    // Buat Client ID unik berdasarkan MAC Address
    String clientId = "ESP32Client-";
    clientId += String(random(0xffff), HEX);
    
    if (client.connect(clientId.c_str())) {
      Serial.println("Connected!");
    } else {
      Serial.print("Gagal, status=");
      Serial.print(client.state());
      Serial.println(" Coba lagi dalam 5 detik...");
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);

  // Inisialisasi Pin Sensor
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);

  // Setup WiFi & MQTT
  setupWiFi();
  client.setServer(mqttServer, mqttPort);
}

void loop() {
  // Pastikan koneksi MQTT tetap aktif
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Jalankan pembacaan berdasarkan interval timer
  if ((millis() - lastTime) > timerDelay) {
    
    // 1. MEMBACA DATA HC-SR04
    // Bersihkan trigger pin
    digitalWrite(trigPin, LOW);
    delayMicroseconds(2);
    // Set trigger pin HIGH selama 10 mikrodetik
    digitalWrite(trigPin, HIGH);
    delayMicroseconds(10);
    digitalWrite(trigPin, LOW);
    
    // Baca durasi pulsa pantulan (Echo) dengan timeout 26ms (~400cm batas sensor)
    duration = pulseIn(echoPin, HIGH, 26000);
    
    // Hitung jarak (Kecepatan suara = 343 m/s atau 0.0343 cm/mikrodetik)
    if (duration == 0) {
      distanceCm = 0.0; // 0 menandakan Timeout / Gelombang hilang
      Serial.println("Sensor Timeout (Gelombang Hilang)");
    } else {
      distanceCm = (duration * 0.0343) / 2;
      Serial.print("Jarak Terbaca: ");
      Serial.print(distanceCm);
      Serial.println(" cm");
    }

    // 2. MEMPUBLIKASIKAN DATA KE MQTT
    // Format payload JSON: {"s_iot": 45.2}
    String payload = "{\"s_iot\":" + String(distanceCm, 1) + "}";
    
    Serial.print("Mempublikasikan payload ke topic [");
    Serial.print(mqttTopic);
    Serial.print("]: ");
    Serial.println(payload);
    
    // Kirim pesan MQTT
    if(client.publish(mqttTopic, payload.c_str())) {
      Serial.println("Berhasil dikirim ke Broker!");
    } else {
      Serial.println("Gagal mengirim ke Broker.");
    }
    
    lastTime = millis();
  }
}
```

## 🛠️ Langkah-langkah Penggunaan:
1. Buka Library Manager di Arduino IDE (`Ctrl + Shift + I` / `Cmd + Shift + I`) dan cari **"PubSubClient"** oleh Nick O'Leary. Klik **Install**.
2. Unggah (Upload) kode ini ke board ESP32 Anda.
3. Buka Serial Monitor pada baud rate `115200` untuk melihat status debugging.
4. Buka dashboard web Anda di **http://127.0.0.1:8000** — sensor ESP32 akan langsung mengirimkan data ke broker publik HiveMQ, dan dashboard web Anda akan menerimanya secara real-time!
