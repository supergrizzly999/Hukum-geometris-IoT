<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Dashboard IoT & Simulasi Akustik Geometris - Validasi sensor HC-SR04 berdasarkan Hukum Snellius Akustik">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Dashboard Akustik Geometris')</title>

    {{-- Google Fonts --}}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">

    {{-- Chart.js --}}
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"></script>

    {{-- MQTT.js --}}
    <script src="https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js"></script>

    {{-- Dashboard CSS --}}
    <link rel="stylesheet" href="{{ asset('css/dashboard.css') }}">
</head>
<body>
    {{-- Animated background particles --}}
    <div class="bg-particles" aria-hidden="true">
        <div class="particle particle-1"></div>
        <div class="particle particle-2"></div>
        <div class="particle particle-3"></div>
        <div class="particle particle-4"></div>
        <div class="particle particle-5"></div>
    </div>

    {{-- Navigation --}}
    <nav class="navbar">
        <div class="navbar-inner">
            <div class="navbar-brand">
                <div class="brand-icon">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                        <circle cx="12" cy="12" r="3"/>
                    </svg>
                </div>
                <div class="brand-text">
                    <h1>Akustik Geometris</h1>
                    <span class="brand-subtitle">HC-SR04 · Hukum Snellius</span>
                </div>
            </div>
            <div class="navbar-status">
                <div class="status-dot" id="connection-dot"></div>
                <span class="status-text" id="connection-text">Mock Mode</span>
            </div>
        </div>
    </nav>

    {{-- Main Content --}}
    <main class="main-content">
        @yield('content')
    </main>

    {{-- Footer --}}
    <footer class="footer">
        <p>&copy; {{ date('Y') }} Dashboard Akustik Geometris &mdash; Hukum Pemantulan Bunyi (Snellius)</p>
    </footer>

    {{-- Dashboard JS --}}
    <script src="{{ asset('js/dashboard.js') }}"></script>
</body>
</html>
