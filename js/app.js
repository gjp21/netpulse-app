/* NetPulse Studio v3 - Mobile-First + Desktop Progressive Disclosure Controller */
(function () {
  const state = {
    lang: 'es',
    online: false,
    isRemoteLan: false,
    lanUrls: [],
    runtime: 'mobile-pwa',
    presets: [],
    activeView: 'home',
    activeSeg: 'do',
    activeFlow: 'slow',
    speedProvider: (localStorage.getItem('np_speed_provider') || 'cloudflare'),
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

  function switchView(viewId) {
    state.activeView = viewId;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewId}`));
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-view') === viewId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setLiveProgress(doing, takeaway, pct) {
    $('liveStrip').classList.add('show');
    $('liveDoing').textContent = doing;
    $('liveTakeaway').textContent = takeaway || '';
    if (pct !== null && pct !== undefined) {
      $('progressFill').style.width = `${pct}%`;
      $('livePct').textContent = `${pct}%`;
    }
  }

  function applyTranslations() {
    const t = T();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (t[k]) el.textContent = t[k];
    });
    $('langEs').classList.toggle('active', state.lang === 'es');
    $('langEn').classList.toggle('active', state.lang === 'en');
    updateStatusHeader();
    renderAll();
  }

  function updateStatusHeader() {
    const t = T();
    const dot = $('statusDot');
    const txt = $('statusText');
    if (state.online) {
      dot.className = 'status-dot ok';
      txt.textContent = `${t.statusLocal} (${state.runtime})`;
    } else {
      dot.className = 'status-dot info';
      txt.textContent = `${t.statusMobile}`;
    }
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
    return {
      band: $('mobBand') ? $('mobBand').value : '5 GHz',
      generation: $('mobGen') ? $('mobGen').value : 'Wi-Fi 6 (802.11ax)',
      signalPct: $('mobSig') ? (Number($('mobSig').value) || 74) : 74,
    };
  }

  async function detectBackend() {
    const isLocalHost = ['localhost', '127.0.0.1', '::1', ''].includes(location.hostname);
    try {
      const h = await apiGet('/api/health');
      if (h && h.ok) {
        state.online = true;
        state.isRemoteLan = !isLocalHost;
        state.lanUrls = h.lanUrls || [];
        state.runtime = `${h.runtime}`;
        state.presets = h.presets || [];
        if (state.lanUrls.length) {
          $('lanUrlList').textContent = state.lanUrls.join('  |  ');
          $('lanBanner').classList.add('show');
        }
        if ($('btnSaveServer')) $('btnSaveServer').style.display = 'inline-flex';
        updateStatusHeader();
        renderPresets();
        return;
      }
    } catch {}
    state.online = false;
    updateStatusHeader();
  }

  async function runModule(key, pctStart, pctEnd) {
    const nar = T().stepsNarration[key];
    setLiveProgress(nar.doing, nar.takeaway, pctStart);
    const useBrowserNative = !state.online || (state.isRemoteLan && key === 'speed') || (key === 'speed' && state.speedProvider !== 'cloudflare');

    if (useBrowserNative) {
      try {
        const bp = window.NetPulseBrowserProbes;
        if (key === 'system') state.system = await bp.runBrowserSystem(getManualMobileWifi());
        else if (key === 'dns') state.dns = await bp.runBrowserDns();
        else if (key === 'speed') state.speed = await bp.runBrowserSpeedtest(false, state.speedProvider);
        else {
          setLiveProgress(
            state.lang === 'es' ? `${key.toUpperCase()} profundo requiere servidor local PC/Mac.` : `Deep ${key.toUpperCase()} requires PC/Mac local server.`,
            nar.takeaway, pctEnd
          );
          return;
        }
        renderAll();
        setLiveProgress(`${key.toUpperCase()} ✓`, nar.takeaway, pctEnd);
      } catch (e) {
        setLiveProgress(`Error (${key}): ${e.message}`, nar.takeaway, pctEnd);
      }
      return;
    }

    try {
      const ep = { system: '/api/system', dns: '/api/dns', mtu: '/api/mtu', speed: '/api/speedtest', devices: '/api/devices' }[key];
      const data = await apiGet(ep);
      state[key] = data;
      if (key === 'system' && data.publicInfo && data.publicInfo.isp) {
        if (/t-mobile|verizon wireless|at&t mobility|starlink/i.test(data.publicInfo.isp)) {
          state.profile.ispType = /starlink/i.test(data.publicInfo.isp) ? 'starlink' : '5g';
          if ($('inIspType')) $('inIspType').value = state.profile.ispType;
        }
      }
      renderAll();
      setLiveProgress(`${key.toUpperCase()} ✓`, nar.takeaway, pctEnd);
    } catch (e) {
      setLiveProgress(`Error (${key}): ${e.message}`, nar.takeaway, pctEnd);
    }
  }

  async function runFullDiagnostic() {
    if (state.running) return;
    switchView('home');
    state.running = true;
    $('btnRunFull').disabled = true;
    $('btnRunFull').textContent = T().btnScanning;
    if ($('homeGuideAcc')) $('homeGuideAcc').open = false;

    try {
      await runModule('system', 15, 28);
      await runModule('dns', 35, 50);
      if (state.online) await runModule('mtu', 55, 68);
      await runModule('speed', 72, 92);
      if (state.online) await runModule('devices', 95, 100);
      const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
      setLiveProgress(
        state.lang === 'es' ? `✅ Listo — Puntuación ${analysis.overall}/100 (Grado ${analysis.grade})` : `✅ Done — Score ${analysis.overall}/100 (Grade ${analysis.grade})`,
        analysis.roi.headline,
        100
      );
    } finally {
      state.running = false;
      $('btnRunFull').disabled = false;
      $('btnRunFull').textContent = T().btnScanMain;
    }
  }

  function loadDemoData() {
    state.system = {
      timestamp: new Date().toISOString(),
      runtime: 'demo-sample',
      os: 'Demo Client Device',
      hostname: 'CLIENT-DEVICE',
      gateway: '192.168.1.1',
      gatewayPing: { host: '192.168.1.1', min: 2, avg: 4.2, max: 9, loss: 0, reachable: true },
      dnsServers: ['192.168.1.1'],
      wifi: {
        connected: true, ssid: 'HomeMesh_WiFi', adapter: 'Wi-Fi 6 Client', radio: '802.11ax',
        generation: 'Wi-Fi 6 (802.11ax)', band: '5 GHz', channel: 44,
        rxMbps: 866, txMbps: 780, signalPct: 76, estRssi: -62,
      },
      adapterProps: {},
      publicInfo: { ip: '203.0.113.42', isp: 'Example Fiber / 5G Demo ISP', asn: 64512, city: 'Demo City', country: 'US', colo: 'MIA' },
    };
    state.dns = {
      timestamp: new Date().toISOString(),
      currentDns: '192.168.1.1',
      fastestRecommended: { id: 'cf', label: 'Cloudflare (1.1.1.1)', ip: '1.1.1.1', queryAvgMs: 28.4, pingAvg: 24.0, cdnPop: 'MIA' },
      results: [
        { id: 'current', label: 'ISP Default DNS', ip: '192.168.1.1', pingAvg: 4.2, queryAvgMs: 92.5, pingLoss: 0, cdnPop: 'ORD' },
        { id: 'cf', label: 'Cloudflare (1.1.1.1)', ip: '1.1.1.1', pingAvg: 24.0, queryAvgMs: 28.4, pingLoss: 0, cdnPop: 'MIA' },
        { id: 'cf_sec', label: 'Cloudflare Malware (1.1.1.2)', ip: '1.1.1.2', pingAvg: 25.1, queryAvgMs: 31.2, pingLoss: 0, cdnPop: 'MIA' },
        { id: 'google', label: 'Google DNS (8.8.8.8)', ip: '8.8.8.8', pingAvg: 29.4, queryAvgMs: 34.8, pingLoss: 0, cdnPop: 'MIA' },
      ],
    };
    state.mtu = {
      timestamp: new Date().toISOString(),
      maxPassingMtu: 1420,
      mtuMismatch: true,
      mtuProbes: [
        { ipMtu: 1500, payload: 1472, passed: false },
        { ipMtu: 1440, payload: 1412, passed: false },
        { ipMtu: 1420, payload: 1392, passed: true },
        { ipMtu: 1280, payload: 1252, passed: true },
      ],
      ipv6Status: 'broken', globalIpv6Count: 1, ipv6PingOk: false, ipv6HttpsOk: false,
      doubleNat: true, has464xlat: true, privateHops: ['192.168.1.1', '192.0.0.1'],
    };
    state.speed = {
      timestamp: new Date().toISOString(),
      downloadMbps: 185.4, uploadMbps: 24.8, idlePingMs: 38.2, jitterMs: 8.4,
      loadedDownPingMs: 174.0, loadedUpPingMs: 268.5, bufferbloatDeltaMs: 230, bufferbloatGrade: 'D',
      serverColo: 'MIA', isp: 'Demo ISP',
    };
    state.devices = {
      timestamp: new Date().toISOString(),
      count: 4,
      devices: [
        { ip: '192.168.1.15', mac: '80:8A:BD:44:55:66', vendor: 'Samsung Smart TV', category: 'tv_appliance', stationaryCandidate: true },
        { ip: '192.168.1.22', mac: '38:42:0B:77:88:99', vendor: 'Sonos', category: 'audio', stationaryCandidate: true },
        { ip: '192.168.1.31', mac: '00:04:4B:AA:BB:CC', vendor: 'NVIDIA Shield', category: 'streaming', stationaryCandidate: true },
        { ip: '192.168.1.88', mac: 'DA:12:34:56:78:90', vendor: 'Phone / Tablet', category: 'mobile', stationaryCandidate: false },
      ],
    };
    state.roomTests = [
      { room: 'Sala / Living Room', device: 'Demo Phone', downloadMbps: 210, uploadMbps: 26, idlePingMs: 34, bufferbloatDeltaMs: 95, bufferbloatGrade: 'B', notes: 'Near router' },
      { room: 'Cuarto Principal / Master', device: 'Demo Phone', downloadMbps: 92, uploadMbps: 18, idlePingMs: 41, bufferbloatDeltaMs: 140, bufferbloatGrade: 'C', notes: '1 wall' },
      { room: 'Patio / Terrace', device: 'Demo Phone', downloadMbps: 18, uploadMbps: 4, idlePingMs: 68, bufferbloatDeltaMs: 310, bufferbloatGrade: 'F', notes: 'Dead zone' },
    ];
    if ($('homeGuideAcc')) $('homeGuideAcc').open = false;
    switchView('home');
    setLiveProgress(state.lang === 'es' ? '✨ Ejemplo Demo cargado' : '✨ Demo sample loaded', '', 100);
    renderAll();
  }

  function renderPresets() {
    const box = $('sshPresetsBox');
    if (!box) return;
    if (!state.presets.length) { box.innerHTML = ''; return; }
    box.innerHTML = state.presets.map((p) => `
      <div class="rec-item" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div><div class="rec-title">${p.id}</div><div class="rec-desc">${p.label}</div></div>
        <button class="btn btn-amber btn-sm" data-preset="${p.id}">Apply</button>
      </div>`).join('');
    box.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-preset');
        const p = state.presets.find((x) => x.id === pid);
        if (!p) return;
        pendingPresetId = pid;
        $('modalTitle').textContent = `Confirm: ${p.id}`;
        $('modalBody').textContent = `${p.label}\n\nAuto NVRAM backup runs first (/tmp/nvram_backup.txt). Proceed?`;
        $('confirmModal').classList.add('open');
      });
    });
  }

  function renderWifiComparison(analysis) {
    const es = state.lang === 'es';
    const gens = [
      { id: 'wifi5', name: 'Wi-Fi 5 (ac)', speed: '200–450 Mbps', walls: es ? 'Media' : 'Medium', best: es ? 'Planes ≤300 Mbps' : '≤300 Mbps plans' },
      { id: 'wifi6', name: 'Wi-Fi 6 (ax)', speed: '500–950 Mbps', walls: es ? 'Mejor en hormigón' : 'Best in concrete', best: es ? '90% de hogares (20–60 equipos)' : '90% of homes (20–60 devs)' },
      { id: 'wifi6e', name: 'Wi-Fi 6E (6 GHz)', speed: '900–1600 Mbps', walls: es ? 'Débil en hormigón' : 'Weak in concrete', best: es ? 'Aptos drywall saturados' : 'Crowded drywall apts' },
      { id: 'wifi7', name: 'Wi-Fi 7 (be)', speed: '1500–3500+ Mbps', walls: es ? '6 GHz corto; pide cable' : 'Short 6 GHz; needs Ethernet', best: es ? 'Fibra ≥1–2 Gbps + clientes Wi-Fi 7' : '≥1–2 Gbps Fiber + Wi-Fi 7' },
    ];
    $('wifiVerdictBox').innerHTML = `
      <div class="rec-title" style="color:var(--green);margin-bottom:3px;">💡 ${analysis.wifiAdvisor.verdictTitle}</div>
      <div class="rec-desc">${analysis.wifiAdvisor.verdictBody}</div>`;
    $('wifiGrid').innerHTML = gens.map((g) => {
      const isRec = analysis.wifiAdvisor.recommendedGen === g.id;
      return `
        <div class="wifi-card ${isRec ? 'recommended' : ''}">
          ${isRec ? `<span class="wifi-tag" style="background:rgba(52,211,153,0.2);color:var(--green);">${es ? '★ IDEAL PARA TI' : '★ BEST FIT'}</span>` : ''}
          <h3 style="margin:0 0 5px;">${g.name}</h3>
          <div style="font-size:12px;color:var(--text-dim);display:grid;gap:3px;">
            <div><strong>Speed:</strong> ${g.speed}</div>
            <div><strong>${es ? 'Paredes:' : 'Walls:'}</strong> ${g.walls}</div>
            <div><strong>${es ? 'Ideal:' : 'Best:'}</strong> ${g.best}</div>
          </div>
        </div>`;
    }).join('');
  }

  function renderDeltaBanner(analysis) {
    const b = $('deltaBanner');
    if (!state.baselineSnapshot || !state.speed) { b.classList.remove('show'); return; }
    const prev = state.baselineSnapshot;
    const dScore = analysis.overall - (prev.analysis ? prev.analysis.overall : 0);
    const dDown = prev.speed ? +(state.speed.downloadMbps - prev.speed.downloadMbps).toFixed(1) : 0;
    const dBloat = prev.speed ? Math.round((state.speed.bufferbloatDeltaMs || 0) - (prev.speed.bufferbloatDeltaMs || 0)) : 0;
    const fmt = (v, u, inv) => `<strong style="color:${(inv ? v <= 0 : v >= 0) ? 'var(--green)' : 'var(--red)'};">${v > 0 ? '+' : ''}${v}${u}</strong>`;
    b.innerHTML = `<div><strong>📊 Antes vs Después:</strong> Score ${fmt(dScore, ' pts', false)} · Down ${fmt(dDown, ' Mbps', false)} · Bloat ${fmt(dBloat, ' ms', true)}</div>`;
    b.classList.add('show');
  }

  function renderAll() {
    const t = T();
    const es = state.lang === 'es';
    const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
    const hasData = !!(state.system || state.speed || state.dns);

    // Show clean result cards only after running a test (keeps landing super simple!)
    $('resultSummaryCard').style.display = hasData ? 'block' : 'none';
    $('accTechSummary').style.display = hasData ? 'block' : 'none';

    const gradeDesc = analysis.overall >= 86 ? t.gradeExcellent : (analysis.overall >= 72 ? t.gradeGood : (analysis.overall >= 58 ? t.gradeFair : t.gradePoor));
    window.NetPulseCharts.renderGauge($('gaugeWrap'), analysis.overall, analysis.grade, gradeDesc);

    const catLabels = { speed: t.catSpeed, latency: t.catLatency, dns: t.catDns, wifi: t.catWifi, hygiene: t.catHygiene, future: t.catFuture };
    window.NetPulseCharts.renderRadar($('radarWrap'), analysis.categories, catLabels);

    $('catGrid').innerHTML = analysis.categories.map((c) => {
      const col = c.score >= 82 ? 'var(--green)' : (c.score >= 65 ? 'var(--amber)' : 'var(--red)');
      return `
        <div class="cat-card">
          <div class="cat-top"><strong>${catLabels[c.id]}</strong><strong style="color:${col};">${c.score}</strong></div>
          <div class="cat-bar"><span style="width:${c.score}%;background:${col};"></span></div>
          <div class="cat-note">${c.note}</div>
        </div>`;
    }).join('');

    const sp = state.speed;
    $('speedProviderBadge').textContent = sp ? `${sp.providerLabel || 'Cloudflare Speed'}${sp.serverColo ? ' · ' + sp.serverColo : ''}` : '';
    const cmpBox = $('providerCompareBox');
    if (sp && sp.comparison && sp.comparison.length) {
      cmpBox.style.display = 'flex';
      cmpBox.style.gap = '8px';
      cmpBox.style.flexWrap = 'wrap';
      cmpBox.innerHTML = sp.comparison.map((c) =>
        `<span class="pill info">${c.name} (${c.colo || 'Edge'}): <strong>${c.down}↓ / ${c.up}↑ Mbps</strong> · ${c.ping}ms · Bloat ${c.bloat}</span>`
      ).join('');
    } else {
      cmpBox.style.display = 'none';
    }
    $('kpiDownVal').textContent = sp ? `${sp.downloadMbps}` : '--';
    $('kpiUpVal').textContent = sp ? `${sp.uploadMbps}` : '--';
    $('kpiPingVal').textContent = sp ? `${sp.idlePingMs ?? '--'} ms` : '--';
    $('kpiPingSub').textContent = sp ? `Jitter ${sp.jitterMs} ms` : '--';
    $('kpiBloatVal').textContent = sp ? `${sp.bufferbloatGrade}` : '--';
    $('kpiBloatVal').className = 'kpi-val ' + (!sp ? '' : (sp.bufferbloatDeltaMs <= 45 ? 'c-ok' : (sp.bufferbloatDeltaMs <= 120 ? 'c-warn' : 'c-bad')));
    $('kpiBloatSub').textContent = sp ? `+${sp.bufferbloatDeltaMs} ms` : '--';

    window.NetPulseCharts.renderBufferbloatChart($('bloatChart'), sp, state.lang);

    if (state.system) {
      const sys = state.system;
      const w = sys.wifi || {};
      $('sysSummary').innerHTML = `
        <strong>${sys.hostname}</strong> (${sys.os}) ·
        ${w.connected ? `${w.generation} (${w.band} ${w.signalPct}%)` : 'Ethernet'}
        ${sys.gateway ? ` · GW ${sys.gateway} (${sys.gatewayPing ? sys.gatewayPing.avg + ' ms' : '-'})` : ''}
        ${sys.publicInfo && sys.publicInfo.colo ? ` · Edge ${sys.publicInfo.colo}` : ''}`;
    }

    // Room Walk Test
    window.NetPulseCharts.renderRoomWalkChart($('walkChart'), state.roomTests, analysis.roi.planDown, state.lang);
    $('walkTableAcc').style.display = state.roomTests.length ? 'block' : 'none';
    $('walkTableBody').innerHTML = state.roomTests.map((r) => `
      <tr>
        <td><strong>${r.room}</strong></td>
        <td class="mono">${r.downloadMbps} Mbps</td>
        <td class="mono">${r.uploadMbps} Mbps</td>
        <td class="mono">${r.idlePingMs ?? '--'} ms</td>
        <td><span class="pill ${r.bufferbloatDeltaMs <= 45 ? 'ok' : (r.bufferbloatDeltaMs <= 120 ? 'warn' : 'bad')}">${r.bufferbloatGrade}</span></td>
        <td>${r.device}</td>
      </tr>`).join('');

    // Plan & ROI
    const roi = analysis.roi;
    const roiCol = roi.status === 'balanced' ? 'var(--green)' : (roi.status === 'overpaying' ? 'var(--amber)' : 'var(--red)');
    $('roiVerdict').innerHTML = `
      <div style="border-left:4px solid ${roiCol};padding-left:12px;">
        <div style="font-size:14.5px;font-weight:800;color:${roiCol};margin-bottom:3px;">${roi.headline}</div>
        <div style="font-size:12.5px;color:var(--text-dim);">${roi.explanation}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
          <span class="pill info">${es ? 'Pico Hogar:' : 'Peak Need:'} ~${roi.neededDown} Mbps</span>
          <span class="pill ok">${es ? 'Ideal:' : 'Ideal:'} ${roi.idealTier}–500 Mbps</span>
          ${roi.estMonthlySavings ? `<span class="pill warn">~$${roi.estMonthlySavings}/m (~$${roi.estMonthlySavings * 12}/yr)</span>` : ''}
        </div>
      </div>`;
    window.NetPulseCharts.renderSpeedVsRoi($('roiChart'), sp, roi, state.lang);
    renderWifiComparison(analysis);

    // Tips & Flowcharts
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
        <div class="rec-title" style="color:var(--red);margin-bottom:3px;">⛔ ${d.title}</div>
        <p class="rec-desc">${d.desc}</p>
      </div>`).join('');

    window.NetPulseCharts.renderFlowchart($('flowCanvas'), state.activeFlow, state, analysis, state.lang);

    // Deep Technical inside "More"
    window.NetPulseCharts.renderDnsChart($('dnsChart'), state.dns, state.lang);
    if (state.mtu) {
      const m = state.mtu;
      $('mtuBox').innerHTML = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="pill ${m.mtuMismatch ? 'warn' : 'ok'}">MTU ${m.maxPassingMtu}</span>
          <span class="pill ${m.ipv6Status === 'broken' ? 'bad' : 'ok'}">IPv6 ${m.ipv6Status.toUpperCase()}</span>
          <span class="pill ${m.doubleNat ? 'warn' : 'ok'}">Double NAT: ${m.doubleNat ? 'YES' : 'NO'}</span>
        </div>`;
    } else {
      $('mtuBox').innerHTML = `<div class="card-sub">${es ? 'Disponible con servidor local PC/Mac.' : 'Available on PC/Mac local server.'}</div>`;
    }

    const devs = state.devices ? state.devices.devices : [];
    $('devCountBadge').textContent = devs.length;
    $('devTableBody').innerHTML = devs.length ? devs.map((d) => `
      <tr>
        <td class="mono">${d.ip}</td><td class="mono">${d.mac}</td><td>${d.vendor}</td>
        <td><span class="pill ${d.stationaryCandidate ? 'info' : ''}">${d.stationaryCandidate ? 'Bind OK' : 'Mobile'}</span></td>
      </tr>`).join('') : `<tr><td colspan="4" class="card-sub">${es ? 'Sin escaneo LAN.' : 'No LAN scan.'}</td></tr>`;

    renderDeltaBanner(analysis);
  }

  function getAiMarkdown() {
    const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
    return window.NetPulseExporter.buildAiMarkdown(state, analysis, state.profile, state.lang, $('chkSanitize').checked);
  }

  function wireEvents() {
    $('langEs').addEventListener('click', () => { state.lang = 'es'; applyTranslations(); });
    $('langEn').addEventListener('click', () => { state.lang = 'en'; applyTranslations(); });
    $('brandHome').addEventListener('click', () => switchView('home'));

    // Navigation (both desktop + mobile bottom bar)
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });
    document.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-jump')));
    });
    $('qtScan').addEventListener('click', runFullDiagnostic);
    $('btnRunFull').addEventListener('click', runFullDiagnostic);
    $('btnQuickRescan').addEventListener('click', runFullDiagnostic);
    $('btnJumpTips').addEventListener('click', () => switchView('tips'));
    $('btnQuickAi').addEventListener('click', () => switchView('more'));

    // Guide modal
    $('btnOpenGuide').addEventListener('click', () => $('guideModal').classList.add('open'));
    $('btnCloseGuide').addEventListener('click', () => $('guideModal').classList.remove('open'));
    $('guideModal').addEventListener('click', (e) => { if (e.target === $('guideModal')) $('guideModal').classList.remove('open'); });

    // Tips Segmented Control
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeSeg = btn.getAttribute('data-seg');
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.seg-panel').forEach((p) => { p.style.display = p.id === `seg-${state.activeSeg}` ? 'block' : 'none'; });
      });
    });

    // Flowcharts
    document.querySelectorAll('.flow-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeFlow = btn.getAttribute('data-flow');
        document.querySelectorAll('.flow-tab').forEach((b) => b.classList.toggle('active', b === btn));
        renderAll();
      });
    });

    // 1-Tap Speedtest Provider Chips
    document.querySelectorAll('#providerChips .chip').forEach((ch) => {
      ch.classList.toggle('active', ch.getAttribute('data-provider') === state.speedProvider);
      ch.addEventListener('click', () => {
        state.speedProvider = ch.getAttribute('data-provider');
        try { localStorage.setItem('np_speed_provider', state.speedProvider); } catch {}
        document.querySelectorAll('#providerChips .chip').forEach((c) => c.classList.toggle('active', c === ch));
      });
    });

    // 1-Tap Room Chips
    document.querySelectorAll('#roomChips .chip').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#roomChips .chip').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        $('inWalkRoom').value = ch.getAttribute('data-room');
      });
    });

    // Run Room Walk Test
    $('btnRunWalk').addEventListener('click', async () => {
      const room = ($('inWalkRoom').value || 'Room').trim();
      const notes = ($('inWalkNotes').value || '').trim();
      $('btnRunWalk').disabled = true;
      $('walkStatus').textContent = state.lang === 'es' ? `⏳ Midiendo "${room}" (~10 seg)...` : `⏳ Testing "${room}" (~10 sec)...`;
      try {
        const res = await window.NetPulseBrowserProbes.runBrowserSpeedtest(true, state.speedProvider);
        const dev = window.NetPulseBrowserProbes.detectDeviceInfo();
        state.roomTests.push({
          room, notes, device: dev.osLabel,
          downloadMbps: res.downloadMbps, uploadMbps: res.uploadMbps,
          idlePingMs: res.idlePingMs, bufferbloatDeltaMs: res.bufferbloatDeltaMs,
          bufferbloatGrade: res.bufferbloatGrade,
        });
        if (!state.speed) state.speed = res;
        $('walkStatus').textContent = `✅ ${room}: ${res.downloadMbps} ↓ / ${res.uploadMbps} ↑ Mbps (${res.bufferbloatGrade})`;
        renderAll();
      } catch (e) {
        $('walkStatus').textContent = `❌ Error: ${e.message}`;
      } finally {
        $('btnRunWalk').disabled = false;
      }
    });
    $('btnClearWalk').addEventListener('click', () => { state.roomTests = []; $('walkStatus').textContent = ''; renderAll(); });

    // 1-Tap Plan & Wall Chips
    document.querySelectorAll('#planChips .chip').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#planChips .chip').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        state.profile.planDown = Number(ch.getAttribute('data-plan'));
        state.profile.planUp = Number(ch.getAttribute('data-up'));
        $('inPlanDown').value = state.profile.planDown;
        $('inPlanUp').value = state.profile.planUp;
        renderAll();
      });
    });
    document.querySelectorAll('#wallChips .chip').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#wallChips .chip').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        state.profile.walls = ch.getAttribute('data-wall');
        renderAll();
      });
    });

    // Detailed ROI Inputs
    const roiMap = { inPlanDown: 'planDown', inPlanUp: 'planUp', inIspType: 'ispType', inCost: 'monthlyCost', inPeople: 'people', inStreams: 'streams4k', inCalls: 'videoCalls', inGamers: 'gamers', inSmart: 'smartDevices' };
    Object.entries(roiMap).forEach(([id, key]) => {
      if ($(id)) $(id).addEventListener('input', (e) => { state.profile[key] = e.target.value; renderAll(); });
    });

    // Mobile Wi-Fi Context
    ['mobBand', 'mobGen', 'mobSig'].forEach((id) => {
      if ($(id)) $(id).addEventListener('change', async () => {
        if (!state.online && state.system) {
          state.system = await window.NetPulseBrowserProbes.runBrowserSystem(getManualMobileWifi());
          renderAll();
        }
      });
    });

    // Deep Tech individual re-runs
    $('btnRerunDns').addEventListener('click', () => runModule('dns', 50, 100));
    $('btnRerunMtu').addEventListener('click', () => runModule('mtu', 50, 100));
    $('btnRerunDev').addEventListener('click', () => runModule('devices', 50, 100));

    // Exports, Print, JSON Compare, Demo
    $('btnDownloadAi').addEventListener('click', () => {
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      window.NetPulseExporter.downloadText(`NetPulse-AI-Report-${ts}.md`, getAiMarkdown());
    });
    $('btnCopyAi').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(getAiMarkdown());
        $('exportStatus').textContent = state.lang === 'es' ? '✅ Copiado. Pégalo en ChatGPT, Gemini, Claude o Antigravity.' : '✅ Copied! Paste into ChatGPT, Gemini, Claude, or Antigravity.';
      } catch {
        $('exportStatus').textContent = 'Use Download .md';
      }
    });
    $('btnSaveServer').addEventListener('click', async () => {
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      const r = await apiPost('/api/export', { filename: `NetPulse-AI-Report-${ts}.md`, content: getAiMarkdown() });
      $('exportStatus').textContent = r.ok ? `✅ Saved: ${r.savedPath}` : `❌ ${r.error}`;
    });
    $('btnPrint').addEventListener('click', () => window.print());
    $('btnDemo').addEventListener('click', loadDemoData);
    $('btnExportJson').addEventListener('click', () => {
      const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
      const snap = { savedAt: new Date().toISOString(), profile: state.profile, system: state.system, dns: state.dns, mtu: state.mtu, speed: state.speed, devices: state.devices, roomTests: state.roomTests, analysis };
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      window.NetPulseExporter.downloadText(`NetPulse-Snapshot-${ts}.json`, JSON.stringify(snap, null, 2), 'application/json');
    });
    $('btnImportJson').addEventListener('click', () => $('jsonFileInput').click());
    $('jsonFileInput').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!state.speed && parsed.speed) {
            state.system = parsed.system; state.dns = parsed.dns; state.mtu = parsed.mtu;
            state.speed = parsed.speed; state.devices = parsed.devices; state.roomTests = parsed.roomTests || [];
            if (parsed.profile) state.profile = { ...state.profile, ...parsed.profile };
          } else {
            state.baselineSnapshot = parsed;
          }
          switchView('home');
          renderAll();
        } catch (err) { alert('Invalid JSON: ' + err.message); }
      };
      reader.readAsText(f);
      e.target.value = '';
    });

    $('btnCopyLan').addEventListener('click', async () => {
      if (!state.lanUrls.length) return;
      try { await navigator.clipboard.writeText(state.lanUrls[0]); $('btnCopyLan').textContent = '✅'; } catch {}
    });

    // SSH Audit & Preset Apply
    $('btnSshAudit').addEventListener('click', async () => {
      if (!state.online) { $('sshOutput').textContent = 'Requires local PC/Mac backend (Start-Windows.bat / Start-Mac-Linux.command).'; return; }
      $('sshOutput').textContent = 'Running read-only SSH audit + NVRAM backup...';
      const r = await apiPost('/api/ssh/audit', { alias: $('sshAlias').value.trim(), host: $('sshHost').value.trim(), port: $('sshPort').value.trim() || 22, user: $('sshUser').value.trim() || 'admin', keyPath: $('sshKey').value.trim() });
      state.ssh = r;
      $('sshOutput').textContent = r.ok ? r.rawOutput : `Error: ${r.error}`;
      renderAll();
    });
    $('btnModalCancel').addEventListener('click', () => { pendingPresetId = null; $('confirmModal').classList.remove('open'); });
    $('btnModalConfirm').addEventListener('click', async () => {
      if (!pendingPresetId) return;
      const pid = pendingPresetId; pendingPresetId = null; $('confirmModal').classList.remove('open');
      $('sshOutput').textContent = `Applying preset ${pid}...`;
      const r = await apiPost('/api/ssh/apply', { alias: $('sshAlias').value.trim(), host: $('sshHost').value.trim(), port: $('sshPort').value.trim() || 22, user: $('sshUser').value.trim() || 'admin', keyPath: $('sshKey').value.trim(), presetId: pid, confirmed: true });
      $('sshOutput').textContent = r.ok ? `✅ Applied:\n${r.output}` : `❌ ${r.error || r.output}`;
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
