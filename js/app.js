/* NetPulse Studio - Interactive Dashboard Controller */
(function () {
  const state = {
    lang: 'es',
    online: false,
    isRemoteLan: false,
    lanUrls: [],
    runtime: 'browser-pwa',
    presets: [],
    activeTab: 'overview',
    activeFlow: 'slow',
    running: false,
    system: null,
    dns: null,
    mtu: null,
    speed: null,
    devices: null,
    ssh: null,
    roomTests: [],
    baselineSnapshot: null,
    profile: {
      planDown: 500,
      planUp: 50,
      ispType: 'fiber',
      monthlyCost: 75,
      people: 3,
      streams4k: 2,
      videoCalls: 1,
      gamers: 1,
      smartDevices: 18,
      walls: 'concrete',
    },
  };

  let pendingPresetId = null;
  const $ = (id) => document.getElementById(id);
  const T = () => window.NETPULSE_I18N[state.lang];

  function setNarrator(checks, doing, takeaway, pct, isRunning) {
    $('narChecks').textContent = checks;
    $('narDoing').textContent = doing;
    $('narTakeaway').textContent = takeaway;
    if (pct !== null && pct !== undefined) $('progressFill').style.width = `${pct}%`;
    $('pulseDot').classList.toggle('running', !!isRunning);
  }

  function markStep(stepKey, status) {
    const el = document.querySelector(`.step-pill[data-step="${stepKey}"]`);
    if (!el) return;
    el.classList.remove('active', 'done');
    if (status) el.classList.add(status);
  }

  function applyTranslations() {
    const t = T();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (t[k]) el.textContent = t[k];
    });
    $('langEs').classList.toggle('active', state.lang === 'es');
    $('langEn').classList.toggle('active', state.lang === 'en');
    if (!state.running && !state.system) {
      setNarrator(t.idleChecks, t.idleDoing, t.idleTakeaway, 0, false);
    }
    renderAll();
  }

  async function apiGet(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function apiPost(path, payload) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  function getManualMobileWifi() {
    if (!$('mobBand')) return null;
    return {
      band: $('mobBand').value,
      generation: $('mobGen').value,
      signalPct: Number($('mobSig').value) || 74,
    };
  }

  async function detectBackend() {
    const badge = $('runtimePill');
    const isLocalHost = ['localhost', '127.0.0.1', '::1', ''].includes(location.hostname);
    try {
      const h = await apiGet('/api/health');
      if (h && h.ok) {
        state.online = true;
        state.isRemoteLan = !isLocalHost;
        state.lanUrls = h.lanUrls || [];
        state.runtime = `${h.runtime} ${h.version || ''}`.trim();
        state.presets = h.presets || [];
        badge.className = 'pill ok';
        badge.innerHTML = `<span class="dot"></span> ${T().runtimeReady} (${state.runtime}${state.isRemoteLan ? ' · Mobile LAN' : ''})`;
        if (state.lanUrls.length && $('lanBanner')) {
          $('lanUrlList').textContent = state.lanUrls.join('  |  ');
          $('lanBanner').classList.add('show');
        }
        if (state.isRemoteLan && $('mobileHelper')) {
          $('mobileHelper').classList.add('show');
        }
        renderPresets();
        return;
      }
    } catch {}
    state.online = false;
    const dev = window.NetPulseBrowserProbes ? window.NetPulseBrowserProbes.detectDeviceInfo() : { osLabel: 'Browser' };
    state.runtime = `PWA (${dev.osLabel})`;
    badge.className = 'pill info';
    badge.innerHTML = `<span class="dot"></span> ${T().runtimeOffline} · ${dev.osLabel}`;
    if ($('mobileHelper')) $('mobileHelper').classList.add('show');
  }

  async function runModule(key, pctStart, pctEnd) {
    const nar = T().stepsNarration[key];
    markStep(key, 'active');
    setNarrator(nar.checks, nar.doing, nar.takeaway, pctStart, true);

    // Use browser-native engine on Mobile/PWA (no local backend) OR for Speedtest when walking with a mobile client over LAN
    const useBrowserNative = !state.online || (state.isRemoteLan && key === 'speed');

    if (useBrowserNative) {
      try {
        const bp = window.NetPulseBrowserProbes;
        if (key === 'system') {
          state.system = await bp.runBrowserSystem(getManualMobileWifi());
          markStep(key, 'done');
        } else if (key === 'dns') {
          state.dns = await bp.runBrowserDns();
          markStep(key, 'done');
        } else if (key === 'speed') {
          state.speed = await bp.runBrowserSpeedtest(false);
          markStep(key, 'done');
        } else if (key === 'mtu' || key === 'devices') {
          const msg = state.lang === 'es'
            ? `Prueba ${key.toUpperCase()} profunda (raw ICMP/ARP) requiere servidor local en Windows/Mac/Linux o Android Termux. Las demás pruebas corren en vivo desde tu navegador.`
            : `Deep ${key.toUpperCase()} probe (raw ICMP/ARP) requires the Windows/Mac/Linux or Android Termux backend. Speedtest, Bufferbloat, DoH DNS, and Room Walk Test run live in your browser.`;
          setNarrator(nar.checks, msg, nar.takeaway, pctEnd, false);
          markStep(key, '');
          return;
        }
        renderAll();
        setNarrator(nar.checks, `${state.lang === 'es' ? 'Completado (Móvil/Navegador)' : 'Completed (Mobile/Browser)'}: ${key.toUpperCase()}`, nar.takeaway, pctEnd, false);
      } catch (e) {
        markStep(key, '');
        setNarrator(nar.checks, `Error (${key}): ${e.message}`, nar.takeaway, pctEnd, false);
      }
      return;
    }

    try {
      const ep = { system: '/api/system', dns: '/api/dns', mtu: '/api/mtu', speed: '/api/speedtest', devices: '/api/devices' }[key];
      const data = await apiGet(ep);
      state[key] = data;
      if (key === 'system' && data.publicInfo && data.publicInfo.isp) {
        const isp = data.publicInfo.isp;
        if (/t-mobile|verizon wireless|at&t mobility|starlink/i.test(isp)) {
          state.profile.ispType = /starlink/i.test(isp) ? 'starlink' : '5g';
          $('inIspType').value = state.profile.ispType;
        }
      }
      markStep(key, 'done');
      renderAll();
      setNarrator(nar.checks, `${state.lang === 'es' ? 'Completado' : 'Completed'}: ${key.toUpperCase()}`, nar.takeaway, pctEnd, false);
    } catch (e) {
      markStep(key, '');
      setNarrator(nar.checks, `Error (${key}): ${e.message}`, nar.takeaway, pctEnd, false);
    }
  }

  async function runFullDiagnostic() {
    if (state.running) return;
    state.running = true;
    $('btnRunFull').disabled = true;
    try {
      await runModule('system', 12, 26);
      await runModule('dns', 32, 48);
      if (state.online) await runModule('mtu', 52, 66);
      await runModule('speed', 70, 90);
      if (state.online) await runModule('devices', 93, 100);
      const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
      setNarrator(
        state.lang === 'es'
          ? `Diagnóstico completo finalizado (${state.online ? '5/5 módulos locales' : 'Modo Móvil/PWA en vivo'}).`
          : `Full diagnostic completed (${state.online ? '5/5 local modules' : 'Live Mobile/PWA Mode'}).`,
        state.lang === 'es'
          ? `Puntuación Global: ${analysis.overall}/100 (Grado ${analysis.grade}). Revisa las pestañas de Walk Test, ROI, Flowcharts y Qué Hacer/NO Hacer.`
          : `Overall Score: ${analysis.overall}/100 (Grade ${analysis.grade}). Explore Walk Test, ROI, Flowcharts, and Do/Don't tabs.`,
        analysis.roi.headline,
        100,
        false
      );
    } finally {
      state.running = false;
      $('btnRunFull').disabled = false;
    }
  }

  function loadDemoData() {
    state.system = {
      timestamp: new Date().toISOString(),
      runtime: 'demo-sample',
      os: 'Windows 11 (x64)',
      hostname: 'CLIENT-LAPTOP',
      gateway: '192.168.50.1',
      gatewayPing: { host: '192.168.50.1', min: 2, avg: 4.2, max: 9, loss: 0, reachable: true },
      dnsServers: ['192.168.50.1'],
      wifi: {
        connected: true, ssid: 'HomeMesh_WiFi', bssid: '7C:10:C9:AA:BB:CC',
        adapter: 'Intel(R) Wi-Fi 6 AX200 160MHz', radio: '802.11ax',
        generation: 'Wi-Fi 6 (802.11ax)', band: '5 GHz', channel: 44,
        rxMbps: 866, txMbps: 780, signalPct: 76, estRssi: -62,
      },
      adapterProps: { 'Preferred Band': '3. Prefer 5GHz band', 'Roaming Aggressiveness': '2. Medium-Low' },
      publicInfo: { ip: '203.0.113.42', isp: 'Example Fiber / 5G Demo ISP', asn: 64512, city: 'Demo City', country: 'US', colo: 'MIA' },
    };
    state.dns = {
      timestamp: new Date().toISOString(),
      currentDns: '192.168.50.1',
      fastestRecommended: { id: 'cf', label: 'Cloudflare (1.1.1.1)', ip: '1.1.1.1', queryAvgMs: 28.4, pingAvg: 24.0, cdnPop: 'MIA' },
      results: [
        { id: 'current', label: 'Current DNS (ISP Default)', ip: '192.168.50.1', pingAvg: 4.2, queryAvgMs: 92.5, pingLoss: 0, cdnPop: 'ORD' },
        { id: 'cf', label: 'Cloudflare (1.1.1.1)', ip: '1.1.1.1', pingAvg: 24.0, queryAvgMs: 28.4, pingLoss: 0, cdnPop: 'MIA' },
        { id: 'cf_sec', label: 'Cloudflare Malware Block (1.1.1.2)', ip: '1.1.1.2', pingAvg: 25.1, queryAvgMs: 31.2, pingLoss: 0, cdnPop: 'MIA' },
        { id: 'google', label: 'Google DNS (8.8.8.8)', ip: '8.8.8.8', pingAvg: 29.4, queryAvgMs: 34.8, pingLoss: 0, cdnPop: 'MIA' },
        { id: 'quad9', label: 'Quad9 (9.9.9.9)', ip: '9.9.9.9', pingAvg: 33.2, queryAvgMs: 41.0, pingLoss: 0, cdnPop: 'MIA' },
      ],
    };
    state.mtu = {
      timestamp: new Date().toISOString(),
      maxPassingMtu: 1420,
      mtuMismatch: true,
      mtuProbes: [
        { ipMtu: 1500, payload: 1472, passed: false },
        { ipMtu: 1492, payload: 1464, passed: false },
        { ipMtu: 1480, payload: 1452, passed: false },
        { ipMtu: 1440, payload: 1412, passed: false },
        { ipMtu: 1420, payload: 1392, passed: true },
        { ipMtu: 1380, payload: 1352, passed: true },
        { ipMtu: 1280, payload: 1252, passed: true },
      ],
      ipv6Status: 'broken',
      globalIpv6Count: 1,
      ipv6PingOk: false,
      ipv6HttpsOk: false,
      doubleNat: true,
      has464xlat: true,
      privateHops: ['192.168.50.1', '192.168.12.1', '192.0.0.1'],
    };
    state.speed = {
      timestamp: new Date().toISOString(),
      downloadMbps: 185.4,
      uploadMbps: 24.8,
      idlePingMs: 38.2,
      jitterMs: 8.4,
      loadedDownPingMs: 174.0,
      loadedUpPingMs: 268.5,
      bufferbloatDeltaMs: 230,
      bufferbloatGrade: 'D',
      serverColo: 'MIA',
      isp: 'Demo ISP',
    };
    state.devices = {
      timestamp: new Date().toISOString(),
      count: 6,
      devices: [
        { ip: '192.168.50.1', mac: '7C:10:C9:11:22:33', vendor: 'ASUS', category: 'router', stationaryCandidate: true },
        { ip: '192.168.50.15', mac: '80:8A:BD:44:55:66', vendor: 'Samsung Smart TV', category: 'tv_appliance', stationaryCandidate: true },
        { ip: '192.168.50.22', mac: '38:42:0B:77:88:99', vendor: 'Sonos', category: 'audio', stationaryCandidate: true },
        { ip: '192.168.50.31', mac: '00:04:4B:AA:BB:CC', vendor: 'NVIDIA Shield', category: 'streaming', stationaryCandidate: true },
        { ip: '192.168.50.45', mac: '00:17:88:DD:EE:FF', vendor: 'Philips Hue', category: 'iot_hub', stationaryCandidate: true },
        { ip: '192.168.50.88', mac: 'DA:12:34:56:78:90', vendor: 'Private / Randomized MAC (Phone/Mac)', category: 'mobile', stationaryCandidate: false },
      ],
    };
    ['system', 'dns', 'mtu', 'speed', 'devices'].forEach((k) => markStep(k, 'done'));
    setNarrator(
      state.lang === 'es' ? 'Datos de demostración cargados para presentación.' : 'Demo sample loaded for presentation.',
      state.lang === 'es' ? 'Simula una casa con DNS lento, MTU 1420, IPv6 roto y Bufferbloat grado D.' : 'Simulates a real home with slow DNS, MTU 1420, broken IPv6, and Grade D Bufferbloat.',
      state.lang === 'es' ? 'Ideal para mostrarle al cliente cómo funciona NetPulse antes de escanear su red.' : 'Great for walking a client through NetPulse before scanning their live network.',
      100, false
    );
    renderAll();
  }

  function renderPresets() {
    const box = $('sshPresetsBox');
    if (!box) return;
    if (!state.presets.length) {
      box.innerHTML = `<div class="card-sub">${state.lang === 'es' ? 'Presets disponibles cuando se ejecuta el servidor local.' : 'Presets available when running local backend.'}</div>`;
      return;
    }
    box.innerHTML = state.presets.map((p) => `
      <div class="rec-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <div class="rec-title">${p.id}</div>
          <div class="rec-desc">${p.label}</div>
        </div>
        <button class="btn btn-amber btn-sm" data-preset="${p.id}">${state.lang === 'es' ? 'Aplicar con Confirmación' : 'Apply (Confirm)'}</button>
      </div>
    `).join('');
    box.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => openPresetModal(btn.getAttribute('data-preset')));
    });
  }

  function openPresetModal(presetId) {
    const p = state.presets.find((x) => x.id === presetId);
    if (!p) return;
    pendingPresetId = presetId;
    $('modalTitle').textContent = state.lang === 'es' ? `Confirmar Cambio Seguro: ${p.id}` : `Confirm Safe Router Change: ${p.id}`;
    $('modalBody').textContent = `${p.label}\n\n${state.lang === 'es'
      ? 'Antes de aplicar, NetPulse respaldará NVRAM automáticamente en /tmp/nvram_backup.txt del router. ¿Deseas continuar?'
      : 'Before applying, NetPulse will automatically back up NVRAM to /tmp/nvram_backup.txt on the router. Proceed?'}`;
    $('confirmModal').classList.add('open');
  }

  function renderWifiComparison(analysis) {
    const es = state.lang === 'es';
    const gens = [
      {
        id: 'wifi5', name: 'Wi-Fi 5 (802.11ac)', bands: '5 GHz', realSpeed: '200–450 Mbps',
        iot: es ? 'Regular (sin OFDMA)' : 'Fair (no OFDMA)',
        walls: es ? 'Buena en 5 GHz medio' : 'Good mid-range 5 GHz',
        bestFor: es ? 'Planes ≤300 Mbps, pocos equipos' : '≤300 Mbps plans, light homes',
      },
      {
        id: 'wifi6', name: 'Wi-Fi 6 (802.11ax)', bands: '2.4 + 5 GHz', realSpeed: '500–950 Mbps',
        iot: es ? 'Excelente (OFDMA + TWT)' : 'Excellent (OFDMA + TWT)',
        walls: es ? 'Mejor alcance práctico en hormigón' : 'Best practical reach in concrete',
        bestFor: es ? '90% de hogares, 20–60 dispositivos, 300–1000 Mbps' : '90% of homes, 20–60 devices, 300–1000 Mbps',
      },
      {
        id: 'wifi6e', name: 'Wi-Fi 6E (6 GHz)', bands: '2.4 + 5 + 6 GHz', realSpeed: '900–1600 Mbps',
        iot: es ? 'Excelente' : 'Excellent',
        walls: es ? 'Débil en hormigón (6 GHz corto)' : 'Weak through concrete (short 6 GHz)',
        bestFor: es ? 'Apartamentos con mucha interferencia 5 GHz y drywall' : 'Congested 5 GHz apartments with drywall',
      },
      {
        id: 'wifi7', name: 'Wi-Fi 7 (802.11be)', bands: '2.4 + 5 + 6 GHz (MLO)', realSpeed: '1500–3500+ Mbps',
        iot: es ? 'Sobresaliente + MLO multi-banda' : 'Top-tier + MLO multi-link',
        walls: es ? '6 GHz sigue sufriendo en hormigón; requiere backhaul cableado para lucir' : '6 GHz still weakens in concrete; shines with wired backhaul',
        bestFor: es ? 'Fibra ≥1–2 Gbps + clientes Wi-Fi 7 + NAS/Gaming Pro' : '≥1–2 Gbps Fiber + Wi-Fi 7 clients + NAS/Pro Gaming',
      },
    ];
    $('wifiVerdictBox').innerHTML = `
      <div class="rec-title" style="color:var(--green);margin-bottom:4px;">💡 ${analysis.wifiAdvisor.verdictTitle}</div>
      <div class="rec-desc">${analysis.wifiAdvisor.verdictBody}</div>
    `;
    $('wifiGrid').innerHTML = gens.map((g) => {
      const isRec = analysis.wifiAdvisor.recommendedGen === g.id;
      const isCur = analysis.wifiAdvisor.currentGen.toLowerCase().replace(/[^a-z0-9]/g, '').includes(g.id.replace('wifi', 'wifi'));
      return `
        <div class="wifi-card ${isRec ? 'recommended' : ''} ${isCur ? 'current-gen' : ''}">
          ${isRec ? `<span class="wifi-tag" style="background:rgba(52,211,153,0.2);color:var(--green);">${es ? '★ RECOMENDADO PARA TI' : '★ BEST FIT FOR YOU'}</span>` : ''}
          ${isCur ? `<span class="wifi-tag" style="background:rgba(56,189,248,0.2);color:var(--cyan);">${es ? 'TU EQUIPO ACTUAL' : 'YOUR CURRENT LINK'}</span>` : ''}
          <h3 style="margin:2px 0 8px;">${g.name}</h3>
          <div style="font-size:12.5px;color:var(--text-dim);display:grid;gap:5px;">
            <div><strong>${es ? 'Bandas:' : 'Bands:'}</strong> ${g.bands}</div>
            <div><strong>${es ? 'Velocidad Real:' : 'Real Speed:'}</strong> ${g.realSpeed}</div>
            <div><strong>${es ? 'Smart Home / IoT:' : 'Smart Home / IoT:'}</strong> ${g.iot}</div>
            <div><strong>${es ? 'Paredes:' : 'Walls:'}</strong> ${g.walls}</div>
            <div><strong>${es ? 'Ideal para:' : 'Best for:'}</strong> ${g.bestFor}</div>
          </div>
        </div>`;
    }).join('');
  }

  function renderDeltaBanner(analysis) {
    const b = $('deltaBanner');
    if (!state.baselineSnapshot || !state.speed) {
      b.classList.remove('show');
      return;
    }
    const prev = state.baselineSnapshot;
    const dScore = analysis.overall - (prev.analysis ? prev.analysis.overall : 0);
    const dDown = prev.speed ? +(state.speed.downloadMbps - prev.speed.downloadMbps).toFixed(1) : 0;
    const dUp = prev.speed ? +(state.speed.uploadMbps - prev.speed.uploadMbps).toFixed(1) : 0;
    const dBloat = prev.speed ? Math.round((state.speed.bufferbloatDeltaMs || 0) - (prev.speed.bufferbloatDeltaMs || 0)) : 0;
    const fmt = (v, unit, invert) => {
      const good = invert ? v <= 0 : v >= 0;
      return `<strong style="color:${good ? 'var(--green)' : 'var(--red)'};">${v > 0 ? '+' : ''}${v}${unit}</strong>`;
    };
    b.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>📊 ${state.lang === 'es' ? 'Comparación Antes vs Después' : 'Before vs After Comparison'}</strong>
          <span class="card-sub"> (${prev.savedAt || 'Baseline'})</span>
        </div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13.5px;">
          <span>Score: ${fmt(dScore, ' pts', false)}</span>
          <span>Down: ${fmt(dDown, ' Mbps', false)}</span>
          <span>Up: ${fmt(dUp, ' Mbps', false)}</span>
          <span>Bufferbloat: ${fmt(dBloat, ' ms', true)}</span>
        </div>
      </div>`;
    b.classList.add('show');
  }

  function renderAll() {
    const t = T();
    const es = state.lang === 'es';
    const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);

    // Overall Gauge & Radar
    const gradeDesc = analysis.overall >= 86 ? t.gradeExcellent : (analysis.overall >= 72 ? t.gradeGood : (analysis.overall >= 58 ? t.gradeFair : t.gradePoor));
    window.NetPulseCharts.renderGauge($('gaugeWrap'), analysis.overall, analysis.grade, gradeDesc);

    const catLabels = {
      speed: t.catSpeed, latency: t.catLatency, dns: t.catDns,
      wifi: t.catWifi, hygiene: t.catHygiene, future: t.catFuture,
    };
    window.NetPulseCharts.renderRadar($('radarWrap'), analysis.categories, catLabels);

    // 6 Category Cards
    $('catGrid').innerHTML = analysis.categories.map((c) => {
      const col = c.score >= 82 ? 'var(--green)' : (c.score >= 65 ? 'var(--amber)' : 'var(--red)');
      return `
        <div class="cat-card">
          <div class="cat-top">
            <span class="cat-name">${catLabels[c.id]}</span>
            <span class="cat-score" style="color:${col};">${c.score}/100</span>
          </div>
          <div class="cat-bar"><span style="width:${c.score}%;background:${col};"></span></div>
          <div class="cat-note">${c.note}</div>
        </div>`;
    }).join('');

    // Speed KPIs
    const sp = state.speed;
    $('kpiDownVal').textContent = sp ? `${sp.downloadMbps} Mbps` : '--';
    $('kpiUpVal').textContent = sp ? `${sp.uploadMbps} Mbps` : '--';
    $('kpiPingVal').textContent = sp ? `${sp.idlePingMs ?? '--'} ms` : '--';
    $('kpiPingSub').textContent = sp ? `Jitter: ${sp.jitterMs} ms | PoP: ${sp.serverColo || '?'}` : '--';
    $('kpiBloatVal').textContent = sp ? `${sp.bufferbloatGrade} (+${sp.bufferbloatDeltaMs} ms)` : '--';
    $('kpiBloatVal').className = 'kpi-val ' + (!sp ? '' : (sp.bufferbloatDeltaMs <= 45 ? 'c-ok' : (sp.bufferbloatDeltaMs <= 120 ? 'c-warn' : 'c-bad')));
    $('kpiBloatSub').textContent = sp ? `Down: ${sp.loadedDownPingMs} ms | Up: ${sp.loadedUpPingMs} ms` : '--';

    window.NetPulseCharts.renderBufferbloatChart($('bloatChart'), sp, state.lang);

    // System & Wi-Fi Summary Box
    const sys = state.system;
    if (sys) {
      const w = sys.wifi || {};
      $('sysSummary').innerHTML = `
        <div class="grid-2" style="gap:10px;font-size:13px;">
          <div><strong>Host / OS:</strong> ${sys.hostname} (${sys.os})</div>
          <div><strong>ISP / PoP:</strong> ${sys.publicInfo ? `${sys.publicInfo.isp} (${sys.publicInfo.colo || '?'})` : 'N/A'}</div>
          <div><strong>Gateway:</strong> ${sys.gateway || 'N/A'} (${sys.gatewayPing ? `${sys.gatewayPing.avg} ms` : 'N/A'})</div>
          <div><strong>Wi-Fi:</strong> ${w.connected ? `${w.generation} | ${w.band} Ch ${w.channel} | ${w.signalPct}% (~${w.estRssi} dBm)` : 'Wired Ethernet'}</div>
          <div><strong>PHY Link:</strong> ${w.connected ? `${w.rxMbps} ↓ / ${w.txMbps} ↑ Mbps` : 'Gigabit/Wired'}</div>
          <div><strong>DNS Local:</strong> ${(sys.dnsServers || []).join(', ') || 'Auto'}</div>
        </div>`;
    } else {
      $('sysSummary').innerHTML = `<div class="card-sub">${es ? 'Haz clic en "Ejecutar Diagnóstico Completo" para ver la telemetría en vivo.' : 'Click "Run Full Diagnostic" to capture live telemetry.'}</div>`;
    }

    // ROI Tab
    const roi = analysis.roi;
    const roiColor = roi.status === 'balanced' ? 'var(--green)' : (roi.status === 'overpaying' ? 'var(--amber)' : 'var(--red)');
    $('roiVerdict').innerHTML = `
      <div style="border-left:4px solid ${roiColor};padding-left:14px;">
        <div style="font-size:16px;font-weight:800;color:${roiColor};margin-bottom:4px;">${roi.headline}</div>
        <div style="font-size:13.5px;color:var(--text-dim);">${roi.explanation}</div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;font-size:12.5px;">
          <span class="pill info">${es ? 'Pico Hogar Estimado:' : 'Est. Peak Need:'} ${roi.neededDown} ↓ / ${roi.neededUp} ↑ Mbps</span>
          <span class="pill ok">${es ? 'Plan Recomendado:' : 'Ideal Tier:'} ${roi.idealTier}–500 Mbps</span>
          ${roi.estMonthlySavings ? `<span class="pill warn">${es ? 'Ahorro Estimado:' : 'Est. Savings:'} ~$${roi.estMonthlySavings}/m (~$${roi.estMonthlySavings * 12}/yr)</span>` : ''}
        </div>
      </div>`;
    window.NetPulseCharts.renderSpeedVsRoi($('roiChart'), sp, roi, state.lang);

    // Flowcharts & Diagnostics Tab
    window.NetPulseCharts.renderFlowchart($('flowCanvas'), state.activeFlow, state, analysis, state.lang);
    window.NetPulseCharts.renderDnsChart($('dnsChart'), state.dns, state.lang);

    // MTU & IPv6 Box
    const mtu = state.mtu;
    if (mtu) {
      $('mtuBox').innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="pill ${mtu.mtuMismatch ? 'warn' : 'ok'}">Path MTU: ${mtu.maxPassingMtu} bytes</span>
          <span class="pill ${mtu.ipv6Status === 'broken' ? 'bad' : 'ok'}">IPv6: ${mtu.ipv6Status.toUpperCase()}</span>
          <span class="pill ${mtu.doubleNat ? 'warn' : 'ok'}">Double NAT: ${mtu.doubleNat ? 'YES' : 'NO'}</span>
          ${mtu.has464xlat ? `<span class="pill info">464XLAT (5G/Cellular)</span>` : ''}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${(mtu.mtuProbes || []).map((p) => `<span class="pill ${p.passed ? 'ok' : 'bad'}">${p.ipMtu}: ${p.passed ? '✓' : '✕'}</span>`).join('')}
        </div>`;
    } else {
      $('mtuBox').innerHTML = `<div class="card-sub">${es ? 'Ejecuta la prueba MTU/IPv6 para ver los resultados.' : 'Run MTU/IPv6 probe to inspect results.'}</div>`;
    }

    // LAN Devices Table
    const devs = state.devices ? state.devices.devices : [];
    $('devCountBadge').textContent = `${devs.length} ${es ? 'equipos' : 'devices'}`;
    $('devTableBody').innerHTML = devs.length ? devs.map((d) => `
      <tr>
        <td class="mono">${d.ip}</td>
        <td class="mono">${d.mac}</td>
        <td>${d.vendor}</td>
        <td><span class="pill ${d.stationaryCandidate ? 'info' : ''}">${d.stationaryCandidate ? (es ? 'Fijo (Bind OK)' : 'Stationary (Bind OK)') : (es ? 'Móvil / Dinámico' : 'Mobile / Dynamic')}</span></td>
      </tr>`).join('') : `<tr><td colspan="4" class="card-sub">${es ? 'Sin escaneo LAN todavía.' : 'No LAN scan yet.'}</td></tr>`;

    // Wi-Fi 5/6/6E/7 Tab
    renderWifiComparison(analysis);

    // Do's & Don'ts Tab
    $('doList').innerHTML = analysis.dos.map((d) => `
      <div class="rec-item do-${d.priority}">
        <div class="rec-head">
          <span class="rec-title">${d.title}</span>
          <span class="pill ${d.priority === 'high' ? 'bad' : (d.priority === 'med' ? 'warn' : 'info')}">${d.priority.toUpperCase()}</span>
        </div>
        <p class="rec-desc">${d.desc}</p>
        <div class="rec-action">→ ${d.action}</div>
      </div>`).join('');

    $('dontList').innerHTML = analysis.donts.map((d) => `
      <div class="rec-item dont">
        <div class="rec-title" style="color:var(--red);margin-bottom:4px;">⛔ ${d.title}</div>
        <p class="rec-desc">${d.desc}</p>
      </div>`).join('');

    // Room-by-Room Walk Test Rendering
    window.NetPulseCharts.renderRoomWalkChart($('walkChart'), state.roomTests, roi.planDown, state.lang);
    if ($('walkTableBody')) {
      $('walkTableBody').innerHTML = state.roomTests.length ? state.roomTests.map((r) => `
        <tr>
          <td><strong>${r.room}</strong></td>
          <td>${r.device}</td>
          <td class="mono">${r.downloadMbps} Mbps</td>
          <td class="mono">${r.uploadMbps} Mbps</td>
          <td class="mono">${r.idlePingMs ?? '--'} ms</td>
          <td><span class="pill ${r.bufferbloatDeltaMs <= 45 ? 'ok' : (r.bufferbloatDeltaMs <= 120 ? 'warn' : 'bad')}">${r.bufferbloatGrade} (+${r.bufferbloatDeltaMs} ms)</span></td>
          <td>${r.notes || '-'}</td>
        </tr>`).join('') : `<tr><td colspan="7" class="card-sub">${es ? 'Sin habitaciones medidas todavía.' : 'No rooms measured yet.'}</td></tr>`;
    }

    renderDeltaBanner(analysis);
    renderPresets();
  }

  function getAiMarkdown() {
    const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
    const sanitize = $('chkSanitize').checked;
    return window.NetPulseExporter.buildAiMarkdown(state, analysis, state.profile, state.lang, sanitize);
  }

  function wireEvents() {
    $('langEs').addEventListener('click', () => { state.lang = 'es'; applyTranslations(); });
    $('langEn').addEventListener('click', () => { state.lang = 'en'; applyTranslations(); });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.getAttribute('data-tab');
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${state.activeTab}`));
      });
    });

    document.querySelectorAll('.flow-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeFlow = btn.getAttribute('data-flow');
        document.querySelectorAll('.flow-tab').forEach((b) => b.classList.toggle('active', b === btn));
        renderAll();
      });
    });

    document.querySelectorAll('.step-pill').forEach((el) => {
      el.addEventListener('click', () => {
        const step = el.getAttribute('data-step');
        runModule(step, 50, 100);
      });
    });

    $('btnRunFull').addEventListener('click', runFullDiagnostic);
    $('btnDemo').addEventListener('click', loadDemoData);
    $('btnRerunSpeed').addEventListener('click', () => runModule('speed', 40, 100));
    $('btnRerunSys').addEventListener('click', () => runModule('system', 40, 100));
    $('btnRerunDns').addEventListener('click', () => runModule('dns', 40, 100));
    $('btnRerunMtu').addEventListener('click', () => runModule('mtu', 40, 100));
    $('btnRerunDev').addEventListener('click', () => runModule('devices', 40, 100));

    // ROI inputs live binding
    const roiMap = {
      inPlanDown: 'planDown', inPlanUp: 'planUp', inIspType: 'ispType', inCost: 'monthlyCost',
      inPeople: 'people', inStreams: 'streams4k', inCalls: 'videoCalls', inGamers: 'gamers',
      inSmart: 'smartDevices', inWalls: 'walls',
    };
    Object.entries(roiMap).forEach(([id, key]) => {
      $(id).addEventListener('input', (e) => {
        state.profile[key] = e.target.value;
        renderAll();
      });
    });

    // Exports & Print
    const triggerAiDownload = () => {
      const md = getAiMarkdown();
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      window.NetPulseExporter.downloadText(`NetPulse-AI-Report-${ts}.md`, md);
    };
    $('btnExportAiTop').addEventListener('click', triggerAiDownload);
    $('btnDownloadAi').addEventListener('click', triggerAiDownload);
    $('btnCopyAi').addEventListener('click', async () => {
      const md = getAiMarkdown();
      try {
        await navigator.clipboard.writeText(md);
        $('exportStatus').textContent = state.lang === 'es' ? '✅ Copiado al portapapeles. Pégalo en ChatGPT, Gemini, Claude o Antigravity.' : '✅ Copied to clipboard! Paste into ChatGPT, Gemini, Claude, or Antigravity.';
      } catch {
        $('exportStatus').textContent = state.lang === 'es' ? 'Usa el botón Descargar .md si el navegador bloqueó el portapapeles.' : 'Use Download .md if clipboard was blocked.';
      }
    });
    $('btnSaveServer').addEventListener('click', async () => {
      if (!state.online) { triggerAiDownload(); return; }
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      const r = await apiPost('/api/export', { filename: `NetPulse-AI-Report-${ts}.md`, content: getAiMarkdown() });
      $('exportStatus').textContent = r.ok ? `✅ Saved: ${r.savedPath}` : `❌ ${r.error}`;
    });

    // Mobile Wi-Fi helper updates
    ['mobBand', 'mobGen', 'mobSig'].forEach((id) => {
      if ($(id)) {
        $(id).addEventListener('change', async () => {
          if (!state.online && state.system) {
            state.system = await window.NetPulseBrowserProbes.runBrowserSystem(getManualMobileWifi());
            renderAll();
          }
        });
      }
    });

    if ($('btnCopyLan')) {
      $('btnCopyLan').addEventListener('click', async () => {
        if (!state.lanUrls.length) return;
        try { await navigator.clipboard.writeText(state.lanUrls[0]); $('btnCopyLan').textContent = '✅ Copied!'; } catch {}
      });
    }

    // Room-by-Room Walk Test (always runs directly on THIS device's Wi-Fi via browser-native speedtest!)
    if ($('btnRunWalk')) {
      $('btnRunWalk').addEventListener('click', async () => {
        const room = ($('inWalkRoom').value || 'Room').trim();
        const notes = ($('inWalkNotes').value || '').trim();
        $('btnRunWalk').disabled = true;
        $('walkStatus').textContent = state.lang === 'es'
          ? `⏳ Midiendo "${room}" directamente desde el Wi-Fi de este dispositivo (~10 seg)...`
          : `⏳ Testing "${room}" directly from this device's Wi-Fi (~10 sec)...`;
        try {
          const res = await window.NetPulseBrowserProbes.runBrowserSpeedtest(true);
          const dev = window.NetPulseBrowserProbes.detectDeviceInfo();
          state.roomTests.push({
            room, notes, device: dev.osLabel,
            downloadMbps: res.downloadMbps, uploadMbps: res.uploadMbps,
            idlePingMs: res.idlePingMs, bufferbloatDeltaMs: res.bufferbloatDeltaMs,
            bufferbloatGrade: res.bufferbloatGrade,
          });
          if (!state.speed) state.speed = res;
          $('walkStatus').textContent = state.lang === 'es'
            ? `✅ "${room}" guardado: ${res.downloadMbps} ↓ / ${res.uploadMbps} ↑ Mbps | Bufferbloat ${res.bufferbloatGrade}`
            : `✅ "${room}" logged: ${res.downloadMbps} ↓ / ${res.uploadMbps} ↑ Mbps | Bufferbloat ${res.bufferbloatGrade}`;
          renderAll();
        } catch (e) {
          $('walkStatus').textContent = `❌ Error: ${e.message}`;
        } finally {
          $('btnRunWalk').disabled = false;
        }
      });
    }
    if ($('btnClearWalk')) {
      $('btnClearWalk').addEventListener('click', () => { state.roomTests = []; renderAll(); });
    }

    $('btnExportJson').addEventListener('click', () => {
      const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
      const snap = { savedAt: new Date().toISOString(), profile: state.profile, system: state.system, dns: state.dns, mtu: state.mtu, speed: state.speed, devices: state.devices, roomTests: state.roomTests, analysis };
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      window.NetPulseExporter.downloadText(`NetPulse-Snapshot-${ts}.json`, JSON.stringify(snap, null, 2), 'application/json');
    });

    $('btnImportJson').addEventListener('click', () => $('jsonFileInput').click());
    $('jsonFileInput').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!state.speed && parsed.speed) {
            // Load as current view if empty
            state.system = parsed.system; state.dns = parsed.dns; state.mtu = parsed.mtu;
            state.speed = parsed.speed; state.devices = parsed.devices;
            if (parsed.profile) state.profile = { ...state.profile, ...parsed.profile };
          } else {
            // Compare as baseline!
            state.baselineSnapshot = parsed;
          }
          renderAll();
        } catch (err) {
          alert('Invalid JSON snapshot: ' + err.message);
        }
      };
      reader.readAsText(f);
      e.target.value = '';
    });

    $('btnPrint').addEventListener('click', () => window.print());

    // SSH Read-Only Audit
    $('btnSshAudit').addEventListener('click', async () => {
      if (!state.online) {
        $('sshOutput').textContent = 'SSH Audit requires running NetPulse via Start-Windows.bat or Start-Mac-Linux.command.';
        return;
      }
      $('sshOutput').textContent = state.lang === 'es' ? 'Conectando por SSH (solo lectura + respaldo NVRAM)...' : 'Connecting via SSH (read-only + NVRAM backup)...';
      const cfg = {
        alias: $('sshAlias').value.trim(),
        host: $('sshHost').value.trim(),
        port: $('sshPort').value.trim() || 22,
        user: $('sshUser').value.trim() || 'admin',
        keyPath: $('sshKey').value.trim(),
      };
      const r = await apiPost('/api/ssh/audit', cfg);
      state.ssh = r;
      $('sshOutput').textContent = r.ok ? r.rawOutput : `Error: ${r.error}`;
      renderAll();
    });

    // Modal confirm/cancel
    $('btnModalCancel').addEventListener('click', () => {
      pendingPresetId = null;
      $('confirmModal').classList.remove('open');
    });
    $('btnModalConfirm').addEventListener('click', async () => {
      if (!pendingPresetId) return;
      const pid = pendingPresetId;
      pendingPresetId = null;
      $('confirmModal').classList.remove('open');
      $('sshOutput').textContent = `Applying safe preset: ${pid}...`;
      const cfg = {
        alias: $('sshAlias').value.trim(),
        host: $('sshHost').value.trim(),
        port: $('sshPort').value.trim() || 22,
        user: $('sshUser').value.trim() || 'admin',
        keyPath: $('sshKey').value.trim(),
        presetId: pid,
        confirmed: true,
      };
      const r = await apiPost('/api/ssh/apply', cfg);
      $('sshOutput').textContent = r.ok ? `✅ Preset applied:\n${r.output}` : `❌ Error: ${r.error || r.output}`;
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    wireEvents();
    await detectBackend();
    applyTranslations();
  });
})();
