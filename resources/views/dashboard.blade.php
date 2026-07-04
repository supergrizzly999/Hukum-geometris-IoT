@extends('layouts.app')

@section('title', 'Dashboard - Simulasi Akustik Geometris HC-SR04')

@section('content')
<div class="dashboard-grid">

    {{-- ================================
         CARD 1: INPUT PARAMETER
         ================================ --}}
    <div class="card input-card">
        <div class="card-header">
            <div class="card-icon icon-cyan">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
            </div>
            <h2>Input Parameter</h2>
        </div>

        <div class="slider-group">
            {{-- Slider Jarak --}}
            <div class="slider-item">
                <div class="slider-label">
                    <span>Jarak Objek Target (S)</span>
                    <span class="slider-value" id="display-jarak">50 cm</span>
                </div>
                <input type="range" id="slider-jarak" min="5" max="400" value="50" step="1">
                <div class="slider-hint">Jarak perpendicular dari sensor ke permukaan target (5 − 400 cm)</div>
            </div>

            {{-- Slider Sudut --}}
            <div class="slider-item">
                <div class="slider-label">
                    <span>Sudut Kemiringan Objek (θ)</span>
                    <span class="slider-value" id="display-sudut">0°</span>
                </div>
                <input type="range" id="slider-sudut" min="0" max="45" value="0" step="1">
                <div class="slider-hint">Sudut kemiringan permukaan target dari posisi tegak lurus (0° − 45°)</div>
            </div>
        </div>
    </div>

    {{-- ================================
         CARD 2: HASIL SIMULASI
         ================================ --}}
    <div class="card simulasi-card">
        <div class="card-header">
            <div class="card-icon icon-violet">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
            </div>
            <h2>Hasil Simulasi (Teoritis)</h2>
        </div>

        <div class="simulasi-results">
            {{-- Deviasi Pantulan --}}
            <div class="result-block">
                <div class="result-label">Sudut Deviasi Pantulan</div>
                <div class="result-main" id="display-alpha">0°</div>
                <div class="result-formula">α = 2θ = 2 × 0° = 0°</div>
            </div>

            {{-- Estimasi Jarak Terbaca --}}
            <div class="result-block highlight-block">
                <div class="result-label">Estimasi Jarak Terbaca Sensor</div>
                <div class="result-main result-large" id="display-estimasi">50.0 cm</div>
                <div class="result-formula" id="formula-estimasi">S<sub>est</sub> = S / cos(θ) = 50 / cos(0°) = 50.0 cm</div>
            </div>

            {{-- Status Pantulan --}}
            <div class="result-block">
                <div class="result-label">Status Pantulan</div>
                <div class="result-main" id="display-status">
                    <span class="badge badge-success">Specular Perfect (Ideal)</span>
                </div>
                <div class="result-formula" id="status-reason">θ ≤ 10° → Pantulan sempurna, gelombang kembali ke receiver</div>
            </div>
        </div>
    </div>

    {{-- ================================
         CARD 3: VISUALISASI PANTULAN
         ================================ --}}
    <div class="card diagram-card full-width">
        <div class="card-header">
            <div class="card-icon icon-emerald">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                    <polyline points="2 17 12 22 22 17"/>
                    <polyline points="2 12 12 17 22 12"/>
                </svg>
            </div>
            <h2>Visualisasi Geometri Pantulan Gelombang Ultrasonik</h2>
        </div>
        <div class="diagram-container">
            <canvas id="wave-diagram" width="800" height="280"></canvas>
        </div>
    </div>

    {{-- ================================
         CARD 4: OUTPUT IoT (HC-SR04)
         ================================ --}}
    <div class="card iot-card">
        <div class="card-header">
            <div class="card-icon icon-amber">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12.55a11 11 0 0 1 14.08 0"/>
                    <path d="M1.42 9a16 16 0 0 1 21.16 0"/>
                    <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
                    <circle cx="12" cy="20" r="1"/>
                </svg>
            </div>
            <h2>Output IoT (HC-SR04)</h2>
        </div>

        <div class="iot-display">
            <div class="iot-value-large" id="iot-jarak">-- cm</div>
            <div class="iot-label">Jarak Terbaca Sensor (S<sub>iot</sub>)</div>
        </div>

        <div class="iot-actions">
            <button class="btn btn-amber" id="btn-mock-data">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
                </svg>
                Generate Mock IoT
            </button>
        </div>

        <div class="iot-info">
            <div class="iot-info-item">
                <span class="iot-info-label">Mode</span>
                <span class="badge badge-warning" id="iot-mode">Mock Mode</span>
            </div>
            <div class="iot-info-item">
                <span class="iot-info-label">MQTT Broker</span>
                <code class="iot-endpoint" id="iot-broker">broker.hivemq.com</code>
            </div>
            <div class="iot-info-item">
                <span class="iot-info-label">MQTT Topic</span>
                <code class="iot-endpoint" id="iot-topic" style="color: var(--accent-cyan); border-color: rgba(6, 182, 212, 0.2); background: rgba(6, 182, 212, 0.05);">hukum_geometris/sensor</code>
            </div>
        </div>
    </div>

    {{-- ================================
         CARD 5: KOMPARASI & VALIDASI
         ================================ --}}
    <div class="card komparasi-card">
        <div class="card-header">
            <div class="card-icon icon-rose">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
            </div>
            <h2>Komparasi &amp; Validasi</h2>
        </div>

        {{-- Summary comparison --}}
        <div class="komparasi-summary">
            <div class="komparasi-item komparasi-sim">
                <div class="komparasi-label">S<sub>estimasi</sub> (Simulasi)</div>
                <div class="komparasi-value" id="comp-sim">50.0 cm</div>
            </div>
            <div class="komparasi-vs">VS</div>
            <div class="komparasi-item komparasi-iot">
                <div class="komparasi-label">S<sub>iot</sub> (Sensor)</div>
                <div class="komparasi-value" id="comp-iot">-- cm</div>
            </div>
        </div>

        <div class="komparasi-summary" style="margin-top: var(--space-sm); background: rgba(6, 182, 212, 0.04); border-color: rgba(6, 182, 212, 0.08);">
            <div class="komparasi-item komparasi-sim">
                <div class="komparasi-label">α<sub>simulasi</sub> (Teoritis)</div>
                <div class="komparasi-value" id="comp-alpha-sim" style="color: var(--accent-cyan);">0°</div>
            </div>
            <div class="komparasi-vs">VS</div>
            <div class="komparasi-item komparasi-iot">
                <div class="komparasi-label">α<sub>iot</sub> (Eksperimen)</div>
                <div class="komparasi-value" id="comp-alpha-iot" style="color: var(--accent-amber);">--</div>
            </div>
        </div>

        {{-- Error & Anomaly --}}
        <div class="komparasi-detail">
            <div class="error-display">
                <div class="error-label">Galat Jarak (E<sub>s</sub>)</div>
                <div class="error-value" id="error-value">-- cm</div>
                <div class="error-formula">|S<sub>iot</sub> − S<sub>est</sub>|</div>
            </div>
            <div class="error-display">
                <div class="error-label">Error Relatif Jarak</div>
                <div class="error-value" id="error-percent">-- %</div>
                <div class="error-formula">(E<sub>s</sub>/S<sub>est</sub>)×100%</div>
            </div>
            <div class="error-display">
                <div class="error-label">Galat Deviasi (E<sub>α</sub>)</div>
                <div class="error-value" id="error-alpha">--°</div>
                <div class="error-formula">|α<sub>iot</sub> − α<sub>sim</sub>|</div>
            </div>
            <div class="error-display">
                <div class="error-label">θ<sub>iot</sub> (Eksperimen)</div>
                <div class="error-value" id="theta-iot">--°</div>
                <div class="error-formula">acos(S/S<sub>iot</sub>)</div>
            </div>
        </div>

        {{-- Anomaly Indicator --}}
        <div class="anomaly-display anomaly-normal" id="anomaly-indicator">
            <div class="anomaly-icon">📋</div>
            <div class="anomaly-title">Menunggu Data</div>
            <div class="anomaly-desc">Kunci data IoT untuk memulai validasi.</div>
        </div>

        {{-- Lock & Log Button --}}
        <div class="iot-actions" style="margin-top: var(--space-lg);">
            <button class="btn btn-primary" id="btn-kunci-data">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                Kunci &amp; Log Data
            </button>
        </div>
    </div>

    {{-- ================================
         CARD 6: GRAFIK KOMPARASI
         ================================ --}}
    <div class="card chart-card full-width">
        <div class="card-header">
            <div class="card-icon icon-violet">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10"/>
                    <line x1="12" y1="20" x2="12" y2="4"/>
                    <line x1="6" y1="20" x2="6" y2="14"/>
                </svg>
            </div>
            <h2>Grafik Komparasi: S<sub>estimasi</sub> vs S<sub>iot</sub></h2>
        </div>
        <div class="chart-container">
            <canvas id="comparison-chart"></canvas>
        </div>
    </div>

    {{-- ================================
         CARD 7: LOG DATA EKSPERIMEN
         ================================ --}}
    <div class="card log-card full-width">
        <div class="log-header">
            <div class="card-header" style="margin-bottom: 0;">
                <div class="card-icon icon-cyan">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                        <line x1="16" y1="13" x2="8" y2="13"/>
                        <line x1="16" y1="17" x2="8" y2="17"/>
                    </svg>
                </div>
                <h2>Log Data Eksperimen</h2>
            </div>
            <button class="btn btn-danger" id="btn-clear-log" style="width: auto; padding: 8px 16px; font-size: 0.78rem;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
                Hapus Log
            </button>
        </div>

        <div class="table-wrapper">
            <table id="data-log-table">
                <thead>
                    <tr>
                        <th>No</th>
                        <th>S (cm)</th>
                        <th>θ (°)</th>
                        <th>α<sub>sim</sub> (°)</th>
                        <th>α<sub>iot</sub> (°)</th>
                        <th>S<sub>est</sub> (cm)</th>
                        <th>S<sub>iot</sub> (cm)</th>
                        <th>E<sub>s</sub> (cm)</th>
                        <th>E<sub>s</sub> (%)</th>
                        <th>E<sub>α</sub> (°)</th>
                        <th>Status</th>
                        <th>Waktu</th>
                    </tr>
                </thead>
                <tbody id="log-body">
                </tbody>
            </table>
        </div>
        <div class="empty-state" id="empty-state">
            <div class="empty-state-icon">📋</div>
            <div class="empty-state-text">Belum ada data tercatat</div>
            <div class="empty-state-sub">Atur jarak &amp; sudut → Generate Mock IoT → Kunci &amp; Log Data</div>
        </div>
    </div>

</div>
@endsection
