/**
 * ============================================
 * Dashboard Akustik Geometris - Main JavaScript
 * HC-SR04 Ultrasonic Sensor Simulation & IoT MQTT Integration
 * ============================================
 */

document.addEventListener('DOMContentLoaded', () => {
    // ============================================
    // STATE
    // ============================================
    const state = {
        jarak: 50,          // S (cm) - Jarak perpendicular ke target
        sudut: 0,           // θ (derajat) - Sudut kemiringan target
        alpha: 0,           // α = 2θ (derajat) - Sudut deviasi
        estimasi: 50.0,     // S_est = S / cos(θ) - Jarak lintasan teoritis
        iotJarak: null,     // S_iot (cm) - Jarak terbaca sensor
        logData: [],        // Array log eksperimen
        chart: null,        // Chart.js instance
        mqttClient: null,   // MQTT Client instance
    };

    // ============================================
    // DOM ELEMENTS
    // ============================================
    const el = {
        sliderJarak: document.getElementById('slider-jarak'),
        sliderSudut: document.getElementById('slider-sudut'),
        displayJarak: document.getElementById('display-jarak'),
        displaySudut: document.getElementById('display-sudut'),
        displayAlpha: document.getElementById('display-alpha'),
        displayEstimasi: document.getElementById('display-estimasi'),
        formulaEstimasi: document.getElementById('formula-estimasi'),
        displayStatus: document.getElementById('display-status'),
        statusReason: document.getElementById('status-reason'),
        
        iotJarak: document.getElementById('iot-jarak'),
        btnMockData: document.getElementById('btn-mock-data'),
        btnKunciData: document.getElementById('btn-kunci-data'),
        btnClearLog: document.getElementById('btn-clear-log'),
        
        compSim: document.getElementById('comp-sim'),
        compIot: document.getElementById('comp-iot'),
        compAlphaSim: document.getElementById('comp-alpha-sim'),
        compAlphaIot: document.getElementById('comp-alpha-iot'),
        
        errorValue: document.getElementById('error-value'),
        errorPercent: document.getElementById('error-percent'),
        errorAlpha: document.getElementById('error-alpha'),
        thetaIot: document.getElementById('theta-iot'),
        anomalyIndicator: document.getElementById('anomaly-indicator'),
        
        logBody: document.getElementById('log-body'),
        emptyState: document.getElementById('empty-state'),
        comparisonChart: document.getElementById('comparison-chart'),
        waveDiagram: document.getElementById('wave-diagram'),

        // Connection Status elements
        connectionDot: document.getElementById('connection-dot'),
        connectionText: document.getElementById('connection-text'),
        iotModeBadge: document.getElementById('iot-mode'),
    };

    // ============================================
    // MQTT INTEGRATION
    // ============================================
    const MQTT_CONFIG = {
        broker: 'wss://broker.hivemq.com:8884/mqtt', // Secure WebSocket broker port
        topic: 'hukum_geometris/sensor',
    };

    function initMQTT() {
        console.log('Connecting to MQTT Broker:', MQTT_CONFIG.broker);
        
        // Update UI to connecting
        el.connectionText.textContent = 'MQTT Connecting...';
        el.connectionDot.style.background = 'var(--accent-amber)';
        el.connectionDot.style.boxShadow = '0 0 8px var(--accent-amber-glow)';

        const clientId = 'web_client_' + Math.random().toString(16).substring(2, 8);
        
        try {
            state.mqttClient = mqtt.connect(MQTT_CONFIG.broker, {
                clientId: clientId,
                clean: true,
                connectTimeout: 5000,
                reconnectPeriod: 2000,
            });

            state.mqttClient.on('connect', () => {
                console.log('Connected to MQTT successfully!');
                el.connectionText.textContent = 'MQTT Connected';
                el.connectionDot.style.background = 'var(--accent-emerald)';
                el.connectionDot.style.boxShadow = '0 0 12px var(--accent-emerald-glow)';
                el.iotModeBadge.textContent = 'MQTT Live';
                el.iotModeBadge.className = 'badge badge-success';

                // Subscribe to topic
                state.mqttClient.subscribe(MQTT_CONFIG.topic, (err) => {
                    if (!err) {
                        console.log('Subscribed to topic:', MQTT_CONFIG.topic);
                    } else {
                        console.error('Subscription error:', err);
                    }
                });
            });

            state.mqttClient.on('message', (topic, message) => {
                const rawPayload = message.toString().trim();
                console.log(`MQTT Received [${topic}]: ${rawPayload}`);
                
                try {
                    let parsedVal = null;
                    
                    // Check if payload is JSON
                    if (rawPayload.startsWith('{')) {
                        const json = JSON.parse(rawPayload);
                        // Support both s_iot or distance fields
                        parsedVal = parseFloat(json.s_iot !== undefined ? json.s_iot : json.distance);
                    } else {
                        parsedVal = parseFloat(rawPayload);
                    }

                    if (!isNaN(parsedVal)) {
                        updateIoTDisplay(parsedVal);
                    }
                } catch (e) {
                    console.error('Failed to parse MQTT message payload:', e);
                }
            });

            state.mqttClient.on('offline', () => {
                console.log('MQTT Client went offline');
                el.connectionText.textContent = 'MQTT Offline';
                el.connectionDot.style.background = 'var(--accent-rose)';
                el.connectionDot.style.boxShadow = '0 0 8px var(--accent-rose-glow)';
                el.iotModeBadge.textContent = 'Offline';
                el.iotModeBadge.className = 'badge badge-danger';
            });

            state.mqttClient.on('error', (err) => {
                console.error('MQTT error:', err);
            });

        } catch (error) {
            console.error('MQTT connection setup failed:', error);
            el.connectionText.textContent = 'MQTT Error';
            el.connectionDot.style.background = 'var(--accent-rose)';
        }
    }

    // ============================================
    // CALCULATIONS & PHYSICS LOGIC
    // ============================================

    /**
     * Hitung estimasi jarak lintasan teoritis (S_est)
     * S_est = S / cos(θ)
     */
    function hitungEstimasi(S, theta) {
        if (theta === 0) return S;
        const rad = (theta * Math.PI) / 180;
        return S / Math.cos(rad);
    }

    /**
     * Inferred / Back-calculated Angle θ from Measured S_iot
     * θ_iot = acos(S / S_iot)
     */
    function hitungThetaIot(S, S_iot) {
        if (S_iot === null || S_iot === 0 || S_iot >= 999) return NaN;
        if (S_iot < S) return 0; // Physics correction
        const ratio = S / S_iot;
        const rad = Math.acos(ratio);
        return (rad * 180) / Math.PI;
    }

    /**
     * Tentukan status pantulan berdasarkan sudut θ
     */
    function getStatusPantulan(theta) {
        if (theta <= 10) {
            return {
                label: 'Specular Perfect (Ideal)',
                class: 'badge-success',
                reason: 'θ ≤ 10° → Pantulan sempurna, gelombang kembali ke receiver dengan intensitas kuat'
            };
        } else if (theta <= 15) {
            return {
                label: 'Noise / Scattering Risk',
                class: 'badge-warning',
                reason: '10° < θ ≤ 15° → Energi gelombang mulai tersebar, memicu fluktuasi/noise pembacaan'
            };
        } else {
            return {
                label: 'Multipath / Timeout Risk',
                class: 'badge-danger',
                reason: 'θ > 15° → Sudut terlalu miring, gelombang meleset atau memantul ganda (multipath)'
            };
        }
    }

    /**
     * Simulasi data IoT dengan noise fisik realistis (Hanya untuk mock generator)
     */
    function generateMockIoT(jarakEst, theta) {
        if (theta <= 10) {
            const noise = (Math.random() - 0.5) * 0.02 * jarakEst;
            return Math.max(2, Math.round((jarakEst + noise) * 10) / 10);
        } else if (theta <= 15) {
            const noise = (Math.random() - 0.5) * 0.16 * jarakEst;
            return Math.max(2, Math.round((jarakEst + noise) * 10) / 10);
        } else {
            const rand = Math.random();
            if (rand < 0.25) {
                return 0; 
            } else if (rand < 0.6) {
                const multipathFactor = 1.4 + Math.random() * 1.5;
                return Math.round((jarakEst * multipathFactor) * 10) / 10;
            } else {
                const noise = (Math.random() - 0.5) * 0.5 * jarakEst;
                return Math.max(2, Math.round((jarakEst + noise) * 10) / 10);
            }
        }
    }

    /**
     * Deteksi Anomali Komparasi
     */
    function detectAnomaly(est, iot, theta, errorPercent) {
        if (iot === null) {
            return {
                type: 'none',
                icon: '📋',
                title: 'Menunggu Data IoT',
                desc: 'Tunggu data masuk via MQTT atau klik "Generate Mock IoT" untuk simulasi.',
                class: 'anomaly-normal'
            };
        }

        if (iot === 0 || iot >= 999) {
            return {
                type: 'timeout',
                icon: '⏱️',
                title: 'Sensor Timeout (Gelombang Hilang)',
                desc: `Sensor HC-SR04 gagal menerima pantulan pulsa ultrasonik karena sudut kemiringan terlalu besar (θ = ${theta}°). Gelombang memantul menjauhi receiver.`,
                class: 'anomaly-danger'
            };
        }

        if (theta > 15 && errorPercent > 30) {
            return {
                type: 'multipath',
                icon: '🔄',
                title: 'Terdeteksi Anomali Multipath Propagation',
                desc: `Jarak terbaca (${iot} cm) jauh lebih besar dari estimasi simulasi (${est.toFixed(1)} cm). Gelombang memantul ke dinding/langit-langit sebelum kembali ke sensor.`,
                class: 'anomaly-danger'
            };
        }

        if (errorPercent > 12) {
            return {
                type: 'scattering',
                icon: '⚡',
                title: 'Noise / Hamburan Gelombang (Scattering)',
                desc: `Terjadi deviasi jarak sebesar ${errorPercent.toFixed(1)}%. Sudut kemiringan θ = ${theta}° menyebabkan sebagian besar energi akustik menyebar dan melemahkan pulsa pantul.`,
                class: 'anomaly-warning'
            };
        }

        return {
            type: 'normal',
            icon: '✅',
            title: 'Validasi Berhasil (Sesuai Teori)',
            desc: `Deviasi sangat rendah (${errorPercent.toFixed(1)}%). Output sensor IoT sesuai dengan hukum pemantulan akustik geometris Snellius.`,
            class: 'anomaly-normal'
        };
    }

    // ============================================
    // UI UPDATES
    // ============================================

    function animateValue(element) {
        if (!element) return;
        element.classList.remove('value-updating');
        void element.offsetWidth; // Force reflow
        element.classList.add('value-updating');
    }

    function updateSimulator() {
        state.jarak = parseInt(el.sliderJarak.value);
        state.sudut = parseInt(el.sliderSudut.value);
        state.alpha = 2 * state.sudut;
        state.estimasi = hitungEstimasi(state.jarak, state.sudut);

        // Update simulator display
        el.displayJarak.textContent = `${state.jarak} cm`;
        el.displaySudut.textContent = `${state.sudut}°`;
        el.displayAlpha.textContent = `${state.alpha}°`;
        el.displayEstimasi.textContent = `${state.estimasi.toFixed(1)} cm`;
        
        // Formula display text
        const rad = (state.sudut * Math.PI) / 180;
        const cosVal = Math.cos(rad).toFixed(4);
        el.formulaEstimasi.innerHTML = `S<sub>est</sub> = S / cos(θ) = ${state.jarak} / cos(${state.sudut}°) = ${state.jarak} / ${cosVal} = ${state.estimasi.toFixed(1)} cm`;
        
        // Status & reason
        const status = getStatusPantulan(state.sudut);
        el.displayStatus.innerHTML = `<span class="badge ${status.class}">${status.label}</span>`;
        el.statusReason.textContent = status.reason;

        // Visual validation updates
        el.compSim.textContent = `${state.estimasi.toFixed(1)} cm`;
        el.compAlphaSim.textContent = `${state.alpha}°`;

        animateValue(el.displayJarak);
        animateValue(el.displaySudut);
        animateValue(el.displayAlpha);
        animateValue(el.displayEstimasi);
        animateValue(el.compSim);
        animateValue(el.compAlphaSim);

        // Slider tracks styling
        updateSliderTrack(el.sliderJarak, 5, 400);
        updateSliderTrack(el.sliderSudut, 0, 45);

        // Update canvas diagram
        drawWaveDiagram();

        // Update komparasi live
        updateComparison();
    }

    function updateSliderTrack(slider, min, max) {
        const percent = ((slider.value - min) / (max - min)) * 100;
        slider.style.background = `linear-gradient(to right, var(--accent-cyan) 0%, var(--accent-cyan) ${percent}%, rgba(148, 163, 184, 0.15) ${percent}%)`;
    }

    function updateIoTDisplay(value) {
        state.iotJarak = value;

        if (value === null) {
            el.iotJarak.textContent = '-- cm';
            el.compIot.textContent = '-- cm';
        } else if (value === 0) {
            el.iotJarak.textContent = 'Timeout';
            el.compIot.textContent = 'Timeout (0)';
        } else {
            el.iotJarak.textContent = `${value} cm`;
            el.compIot.textContent = `${value} cm`;
        }

        // Apply styled class for large displays
        if (value === 0) {
            el.iotJarak.style.background = 'linear-gradient(135deg, var(--accent-rose), #dc2626)';
            el.iotJarak.style.webkitBackgroundClip = 'text';
        } else if (value !== null) {
            el.iotJarak.style.background = 'linear-gradient(135deg, var(--accent-amber), #fbbf24)';
            el.iotJarak.style.webkitBackgroundClip = 'text';
        }

        animateValue(el.iotJarak);
        animateValue(el.compIot);
        updateComparison();
    }

    function updateComparison() {
        if (state.iotJarak === null) {
            el.errorValue.textContent = '-- cm';
            el.errorPercent.textContent = '-- %';
            el.compAlphaIot.textContent = '--';
            el.errorAlpha.textContent = '--°';
            el.thetaIot.textContent = '--°';
            const anomaly = detectAnomaly(state.estimasi, null, state.sudut, 0);
            updateAnomalyUI(anomaly);
            return;
        }

        const iot = state.iotJarak;
        const est = state.estimasi;
        const S = state.jarak;

        let errorValText = '--';
        let errorPercentVal = 0;
        let errorPercentText = '--';
        let thetaIotVal = NaN;
        let alphaIotVal = NaN;
        let errorAlphaText = '--';

        if (iot === 0) {
            errorValText = '∞ cm';
            errorPercentText = '100 %';
            errorPercentVal = 100;
            el.compAlphaIot.textContent = 'Undetected';
            el.thetaIot.textContent = 'Undetected';
            el.errorAlpha.textContent = '∞';
        } else {
            const error = Math.abs(iot - est);
            errorPercentVal = (error / est) * 100;
            errorValText = `${error.toFixed(1)} cm`;
            errorPercentText = `${errorPercentVal.toFixed(1)} %`;

            // Hitung theta & alpha hasil eksperimen (inferred from IoT)
            thetaIotVal = hitungThetaIot(S, iot);
            
            if (!isNaN(thetaIotVal)) {
                alphaIotVal = 2 * thetaIotVal;
                el.compAlphaIot.textContent = `${alphaIotVal.toFixed(1)}°`;
                el.thetaIot.textContent = `${thetaIotVal.toFixed(1)}°`;

                // Hitung galat deviasi sudut
                const errorAlphaVal = Math.abs(alphaIotVal - state.alpha);
                errorAlphaText = `${errorAlphaVal.toFixed(1)}°`;
            } else {
                el.compAlphaIot.textContent = 'N/A';
                el.thetaIot.textContent = 'N/A';
                errorAlphaText = 'N/A';
            }
        }

        el.errorValue.textContent = errorValText;
        el.errorPercent.textContent = errorPercentText;
        el.errorAlpha.textContent = errorAlphaText;

        animateValue(el.errorValue);
        animateValue(el.errorPercent);
        animateValue(el.errorAlpha);
        animateValue(el.thetaIot);
        animateValue(el.compAlphaIot);

        const anomaly = detectAnomaly(est, iot, state.sudut, errorPercentVal);
        updateAnomalyUI(anomaly);
    }

    function updateAnomalyUI(anomaly) {
        el.anomalyIndicator.className = `anomaly-display ${anomaly.class}`;
        el.anomalyIndicator.innerHTML = `
            <div class="anomaly-icon">${anomaly.icon}</div>
            <div class="anomaly-title">${anomaly.title}</div>
            <div class="anomaly-desc">${anomaly.desc}</div>
        `;
    }

    // ============================================
    // DIAGRAM CANVAS DRAWING
    // ============================================

    function drawWaveDiagram() {
        const canvas = el.waveDiagram;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width * 2;
        canvas.height = rect.height * 2;
        canvas.style.width = rect.width + 'px';
        canvas.style.height = rect.height + 'px';
        ctx.scale(2, 2);

        const w = rect.width;
        const h = rect.height;
        const theta = state.sudut;
        const thetaRad = (theta * Math.PI) / 180;

        ctx.clearRect(0, 0, w, h);

        const sensorX = 70;
        const sensorY = h / 2 - 15;
        const targetX = w - 100;
        const targetCenterY = h / 2 - 15;

        // 1. Draw Axis Reference (Garis Normal / Tengah)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(sensorX, sensorY);
        ctx.lineTo(targetX + 50, sensorY);
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Draw Sensor HC-SR04
        ctx.fillStyle = '#06b6d4';
        ctx.shadowColor = 'rgba(6, 182, 212, 0.3)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(sensorX - 25, sensorY - 20, 50, 40, 6);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Sensor Transducers (Dua silinder mata HC-SR04)
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(sensorX - 12, sensorY, 8, 0, Math.PI * 2);
        ctx.arc(sensorX + 12, sensorY, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sensorX - 12, sensorY, 5, 0, Math.PI * 2);
        ctx.arc(sensorX + 12, sensorY, 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HC-SR04', sensorX, sensorY - 26);

        // 3. Draw Target Surface (kemiringan sudut θ)
        const surfaceLen = 90;
        const cos = Math.cos(thetaRad);
        const sin = Math.sin(thetaRad);

        const tX1 = targetX - (surfaceLen / 2) * sin;
        const tY1 = targetCenterY - (surfaceLen / 2) * cos;
        const tX2 = targetX + (surfaceLen / 2) * sin;
        const tY2 = targetCenterY + (surfaceLen / 2) * cos;

        // Draw rotated surface line
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.shadowColor = 'rgba(245, 158, 11, 0.4)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(tX1, tY1);
        ctx.lineTo(tX2, tY2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Normal Line to Target Surface
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(targetX, targetCenterY);
        ctx.lineTo(targetX - 60 * cos, targetCenterY + 60 * sin);
        ctx.stroke();
        ctx.setLineDash([]);

        // Label Target
        ctx.fillStyle = '#f59e0b';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Target', targetX, targetCenterY - surfaceLen/2 - 12);

        // Angle theta visualizer
        if (theta > 0) {
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(targetX, targetCenterY, 30, -Math.PI/2, -Math.PI/2 + thetaRad);
            ctx.stroke();
            ctx.fillStyle = '#f59e0b';
            ctx.font = '500 10px JetBrains Mono, monospace';
            ctx.fillText(`θ=${theta}°`, targetX + 18, targetCenterY - 35);
        }

        // 4. Incident wave (Tegak lurus ke target center)
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sensorX + 25, sensorY);
        ctx.lineTo(targetX, targetCenterY);
        ctx.stroke();

        // Wavefronts of incident wave
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
        ctx.lineWidth = 1.5;
        const waveStep = (targetX - (sensorX + 25)) / 4;
        for (let i = 1; i < 4; i++) {
            const wx = (sensorX + 25) + waveStep * i;
            ctx.beginPath();
            ctx.arc(wx, sensorY, 15, -Math.PI/3, Math.PI/3);
            ctx.stroke();
        }
        drawArrow(ctx, sensorX + 25, sensorY, (sensorX + targetX)/2 + 20, sensorY, '#06b6d4');

        // 5. Reflected wave (Menyimpang sebesar α = 2θ)
        const alphaRad = 2 * thetaRad;
        const refLen = targetX - (sensorX + 25);
        const refX = targetX - refLen * Math.cos(alphaRad);
        const refY = targetCenterY + refLen * Math.sin(alphaRad);

        const isGoodReflection = theta <= 10;
        const refColor = isGoodReflection ? 'rgba(16, 185, 129, 0.8)' : 
                         (theta <= 15 ? 'rgba(245, 158, 11, 0.8)' : 'rgba(244, 63, 94, 0.8)');

        ctx.strokeStyle = refColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(targetX, targetCenterY);
        ctx.lineTo(refX, refY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Reflected Wavefronts
        ctx.strokeStyle = refColor.replace('0.8', '0.2');
        ctx.lineWidth = 1.5;
        for (let i = 1; i < 4; i++) {
            const rx = targetX - (waveStep * i) * Math.cos(alphaRad);
            const ry = targetCenterY + (waveStep * i) * Math.sin(alphaRad);
            ctx.beginPath();
            ctx.arc(rx, ry, 12, Math.PI - alphaRad - Math.PI/4, Math.PI - alphaRad + Math.PI/4);
            ctx.stroke();
        }

        // Draw Alpha indicator (deviasi)
        if (theta > 0) {
            ctx.strokeStyle = refColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(targetX, targetCenterY, 45, Math.PI, Math.PI + alphaRad);
            ctx.stroke();

            ctx.fillStyle = refColor.replace('0.8', '1');
            ctx.font = '600 10px JetBrains Mono, monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`α = 2θ = ${state.alpha}°`, targetX - 55, targetCenterY + 20 + alphaRad * 10);
        }

        // Distance indicators underneath
        ctx.fillStyle = '#64748b';
        ctx.font = '500 10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`S (Jarak Tegak Lurus) = ${state.jarak} cm`, w / 2, h - 22);
        ctx.fillText(`S_est (Jarak Lintasan) = ${state.estimasi.toFixed(1)} cm`, w / 2, h - 8);

        // Dimension markers
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sensorX, h - 35);
        ctx.lineTo(sensorX, h - 18);
        ctx.moveTo(targetX, h - 35);
        ctx.lineTo(targetX, h - 18);
        ctx.moveTo(sensorX, h - 25);
        ctx.lineTo(targetX, h - 25);
        ctx.stroke();
    }

    function drawArrow(ctx, fromX, fromY, toX, toY, color) {
        const headLen = 8;
        const angle = Math.atan2(toY - fromY, toX - fromX);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
    }

    // ============================================
    // CHART.JS SETUP
    // ============================================

    function initChart() {
        const ctx = el.comparisonChart.getContext('2d');

        state.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'S estimasi (Simulasi) [cm]',
                        data: [],
                        backgroundColor: 'rgba(139, 92, 246, 0.7)',
                        borderColor: '#8b5cf6',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false,
                    },
                    {
                        label: 'S iot (Aktual Sensor) [cm]',
                        data: [],
                        backgroundColor: 'rgba(245, 158, 11, 0.7)',
                        borderColor: '#f59e0b',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index',
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            color: '#94a3b8',
                            font: { family: 'Inter', size: 12, weight: '500' },
                            padding: 20,
                            usePointStyle: true,
                            pointStyleWidth: 12,
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(10, 17, 40, 0.95)',
                        titleColor: '#e2e8f0',
                        bodyColor: '#94a3b8',
                        borderColor: 'rgba(56, 189, 248, 0.2)',
                        borderWidth: 1,
                        cornerRadius: 8,
                        padding: 12,
                        titleFont: { family: 'Inter', size: 13, weight: '600' },
                        bodyFont: { family: 'JetBrains Mono', size: 12 },
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(148, 163, 184, 0.06)', drawBorder: false },
                        ticks: {
                            color: '#64748b',
                            font: { family: 'JetBrains Mono', size: 11 }
                        }
                    },
                    y: {
                        grid: { color: 'rgba(148, 163, 184, 0.06)', drawBorder: false },
                        ticks: {
                            color: '#64748b',
                            font: { family: 'JetBrains Mono', size: 11 },
                            callback: (val) => val + ' cm'
                        },
                        beginAtZero: true,
                    }
                }
            }
        });
    }

    function updateChart() {
        if (!state.chart) return;

        const labels = state.logData.map((d, i) => `#${i + 1} (θ=${d.sudut}°)`);
        const estData = state.logData.map(d => d.estimasi);
        const iotData = state.logData.map(d => d.iotJarak === 0 ? null : d.iotJarak);

        state.chart.data.labels = labels;
        state.chart.data.datasets[0].data = estData;
        state.chart.data.datasets[1].data = iotData;
        state.chart.update();
    }

    // ============================================
    // LOG EXPERIMENT DATA
    // ============================================

    function logData() {
        if (state.iotJarak === null) {
            generateMock();
        }

        const currentStatus = getStatusPantulan(state.sudut);
        const error = state.iotJarak === 0 ? Infinity : Math.abs(state.iotJarak - state.estimasi);
        const errorPercent = state.iotJarak === 0 ? 100 : (error / state.estimasi) * 100;
        
        const thetaIotVal = hitungThetaIot(state.jarak, state.iotJarak);
        const alphaIotVal = isNaN(thetaIotVal) ? NaN : 2 * thetaIotVal;
        const errorAlphaVal = isNaN(alphaIotVal) ? Infinity : Math.abs(alphaIotVal - state.alpha);

        const entry = {
            no: state.logData.length + 1,
            jarak: state.jarak,
            sudut: state.sudut,
            alpha: state.alpha,
            alphaIot: alphaIotVal,
            estimasi: state.estimasi,
            iotJarak: state.iotJarak,
            error: error,
            errorPercent: errorPercent,
            errorAlpha: errorAlphaVal,
            status: currentStatus,
            waktu: new Date().toLocaleTimeString('id-ID'),
        };

        state.logData.push(entry);
        renderLogTable();
        updateChart();
    }

    function renderLogTable() {
        if (state.logData.length === 0) {
            el.emptyState.style.display = 'block';
            el.logBody.innerHTML = '';
            return;
        }

        el.emptyState.style.display = 'none';

        el.logBody.innerHTML = state.logData.map(d => {
            const iotText = d.iotJarak === 0 ? 'Timeout' : `${d.iotJarak} cm`;
            const alphaIotText = isNaN(d.alphaIot) ? 'N/A' : `${d.alphaIot.toFixed(1)}°`;
            const errorValText = isFinite(d.error) ? `${d.error.toFixed(1)} cm` : '∞';
            const errorPercentText = isFinite(d.error) ? `${d.errorPercent.toFixed(1)}%` : '100%';
            const errorAlphaText = isFinite(d.errorAlpha) ? `${d.errorAlpha.toFixed(1)}°` : '∞';

            return `
                <tr>
                    <td>${d.no}</td>
                    <td>${d.jarak} cm</td>
                    <td>${d.sudut}°</td>
                    <td>${d.alpha}°</td>
                    <td>${alphaIotText}</td>
                    <td>${d.estimasi.toFixed(1)} cm</td>
                    <td>${iotText}</td>
                    <td>${errorValText}</td>
                    <td>${errorPercentText}</td>
                    <td>${errorAlphaText}</td>
                    <td><span class="badge ${d.status.class}">${d.status.label.split(' ')[0]}</span></td>
                    <td>${d.waktu}</td>
                </tr>
            `;
        }).join('');
    }

    function clearLog() {
        state.logData = [];
        renderLogTable();
        updateChart();
    }

    // ============================================
    // INTERACTION HANDLERS
    // ============================================

    function generateMock() {
        const mockValue = generateMockIoT(state.estimasi, state.sudut);
        updateIoTDisplay(mockValue);
    }

    // Connect slider inputs to updating simulator
    el.sliderJarak.addEventListener('input', updateSimulator);
    el.sliderSudut.addEventListener('input', updateSimulator);
    el.btnMockData.addEventListener('click', generateMock);
    el.btnKunciData.addEventListener('click', logData);
    el.btnClearLog.addEventListener('click', clearLog);

    // Initial setup
    updateSimulator();
    initChart();
    
    // MQTT connection setup
    initMQTT();
    
    // Resize handler for diagram
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(drawWaveDiagram, 200);
    });
});
