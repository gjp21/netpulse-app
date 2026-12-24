/* NetPulse Studio v7 - Modern Minimalist Controller (Symmetrical + Semantic Dots) */
(function () {
  const APP_VERSION = 'v1.2';
  const PLAY_SVG = '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="margin-left:2px;"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  const STOP_SVG = '<svg class="ico" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="5" y="5" width="14" height="14" rx="2.5"/></svg>';

  const ISP_CATALOG = [
    { id: 'tmobile', name: 'T-Mobile 5G Home', match: /t-?mobile/i, type: '5g', cost: 50, modem: 'T-Mobile 5G Gateway (G4SE / G4AR)', defIdx: 1, tiers: [{ d: 100, u: 15, l: '100M' }, { d: 250, u: 25, l: '250M' }, { d: 400, u: 35, l: '400M' }, { d: 500, u: 50, l: '500M' }] },
    { id: 'liberty', name: 'Liberty (Cable / Fiber)', match: /liberty/i, type: 'cable', cost: 65, modem: 'Liberty Cable / Arris Modem', defIdx: 2, tiers: [{ d: 100, u: 15, l: '100M' }, { d: 200, u: 20, l: '200M' }, { d: 400, u: 30, l: '400M' }, { d: 1000, u: 50, l: '1 Gbps' }] },
    { id: 'claro', name: 'Claro Fiber / DSL', match: /claro|america movil|prtc/i, type: 'fiber', cost: 55, modem: 'Claro Fiber ONT / Modem', defIdx: 1, tiers: [{ d: 50, u: 10, l: '50M' }, { d: 100, u: 50, l: '100M' }, { d: 300, u: 150, l: '300M' }, { d: 1000, u: 500, l: '1 Gbps' }] },
    { id: 'optico', name: 'Optico Fiber', match: /optico|critical hub/i, type: 'fiber', cost: 70, modem: 'Optico Fiber ONT', defIdx: 1, tiers: [{ d: 100, u: 100, l: '100M' }, { d: 500, u: 500, l: '500M' }, { d: 1000, u: 1000, l: '1 Gbps' }, { d: 2000, u: 2000, l: '2 Gbps' }] },
    { id: 'att', name: 'AT&T Fiber / Internet', match: /at&t|att\b/i, type: 'fiber', cost: 65, modem: 'AT&T BGW320 Fiber Gateway', defIdx: 1, tiers: [{ d: 100, u: 100, l: '100M' }, { d: 300, u: 300, l: '300M' }, { d: 500, u: 500, l: '500M' }, { d: 1000, u: 1000, l: '1 Gbps' }] },
    { id: 'verizon', name: 'Verizon 5G Home / Fios', match: /verizon/i, type: '5g', cost: 60, modem: 'Verizon 5G / Fios Router', defIdx: 1, tiers: [{ d: 100, u: 15, l: '100M' }, { d: 300, u: 30, l: '300M' }, { d: 500, u: 500, l: '500M' }, { d: 1000, u: 880, l: '1 Gbps' }] },
    { id: 'xfinity', name: 'Xfinity / Comcast', match: /comcast|xfinity/i, type: 'cable', cost: 70, modem: 'Xfinity xFi Gateway (XB7 / XB8)', defIdx: 1, tiers: [{ d: 150, u: 20, l: '150M' }, { d: 300, u: 25, l: '300M' }, { d: 500, u: 35, l: '500M' }, { d: 1000, u: 40, l: '1 Gbps' }] },
    { id: 'spectrum', name: 'Spectrum', match: /spectrum|charter/i, type: 'cable', cost: 75, modem: 'Spectrum DOCSIS 3.1 Modem', defIdx: 1, tiers: [{ d: 100, u: 10, l: '100M' }, { d: 300, u: 15, l: '300M' }, { d: 500, u: 20, l: '500M' }, { d: 1000, u: 35, l: '1 Gbps' }] },
    { id: 'starlink', name: 'Starlink Satellite', match: /starlink|spacex/i, type: 'starlink', cost: 120, modem: 'Starlink Router (Gen 2 / Gen 3)', defIdx: 1, tiers: [{ d: 50, u: 10, l: '50M' }, { d: 150, u: 20, l: '150M' }, { d: 250, u: 30, l: '250M' }, { d: 350, u: 40, l: '350M' }] },
    { id: 'googlefiber', name: 'Google Fiber', match: /google fiber/i, type: 'fiber', cost: 70, modem: 'Google Fiber Jack / Nest Pro', defIdx: 1, tiers: [{ d: 300, u: 300, l: '300M' }, { d: 1000, u: 1000, l: '1 Gbps' }, { d: 2000, u: 1000, l: '2 Gbps' }, { d: 5000, u: 5000, l: '5 Gbps' }] },
    { id: 'generic', name: 'Other / Custom ISP', match: null, type: 'fiber', cost: 65, modem: '', defIdx: 2, tiers: [{ d: 50, u: 10, l: '50M' }, { d: 100, u: 20, l: '100M' }, { d: 300, u: 30, l: '300M' }, { d: 1000, u: 100, l: '1 Gbps' }] },
  ];

  function applyIspPreset(ispObj, rawLabel) {
    if (!ispObj) return;
    const es = state.lang === 'es';
    state.profile.ispType = ispObj.type;
    state.profile.monthlyCost = ispObj.cost;
    const defTier = ispObj.tiers[ispObj.defIdx] || ispObj.tiers[0];
    state.profile.planDown = defTier.d;
    state.profile.planUp = defTier.u;
    if ($('inIspSearch')) $('inIspSearch').value = ispObj.name;
    if ($('inIspType')) $('inIspType').value = ispObj.type;
    if ($('inPlanDown')) $('inPlanDown').value = defTier.d;
    if ($('inPlanUp')) $('inPlanUp').value = defTier.u;
    if ($('inCost')) $('inCost').value = ispObj.cost;
    if (ispObj.modem && !state.profile.ispModem) {
      state.profile.ispModem = ispObj.modem;
      if ($('inIspModem')) $('inIspModem').value = ispObj.modem;
    }

    const bar = $('planTierBar');
    if (bar) {
      bar.innerHTML = ispObj.tiers.map((tr, idx) =>
        `<button class="seg-btn ${idx === ispObj.defIdx ? 'active' : ''}" data-plan="${tr.d}" data-up="${tr.u}" type="button">${tr.l}</button>`
      ).join('');
      bar.querySelectorAll('.seg-btn').forEach((ch) => {
        ch.addEventListener('click', () => {
          bar.querySelectorAll('.seg-btn').forEach((c) => c.classList.remove('active'));
          ch.classList.add('active');
          state.profile.planDown = Number(ch.getAttribute('data-plan'));
          state.profile.planUp = Number(ch.getAttribute('data-up'));
          if ($('inPlanDown')) $('inPlanDown').value = state.profile.planDown;
          if ($('inPlanUp')) $('inPlanUp').value = state.profile.planUp;
          renderAll();
        });
      });
    }
    if ($('ispDetectedNote')) {
      $('ispDetectedNote').style.display = 'block';
      $('ispDetectedNote').textContent = rawLabel
        ? (es ? `✓ Detectado: ${rawLabel} → planes de ${ispObj.name} cargados (puedes editar abajo)` : `✓ Detected: ${rawLabel} → loaded ${ispObj.name} tiers (editable below)`)
        : (es ? `✓ Planes de ${ispObj.name} cargados (puedes elegir otro o editar en Detalles)` : `✓ Loaded ${ispObj.name} tiers (pick another or edit in Details)`);
    }
    renderAll();
  }

  async function autoDetectIsp(silent = false) {
    const es = state.lang === 'es';
    const btn = $('btnAutoDetectIsp');
    if (btn && !silent) btn.disabled = true;
    try {
      let ispRaw = state.system && state.system.publicInfo && state.system.publicInfo.isp;
      if (!ispRaw) {
        const res = await fetch('https://speed.cloudflare.com/meta', { cache: 'no-store' });
        if (res.ok) {
          const meta = await res.json();
          ispRaw = meta.asOrganization || '';
        }
      }
      if (ispRaw) {
        const matched = ISP_CATALOG.find((x) => x.match && x.match.test(ispRaw)) || ISP_CATALOG[ISP_CATALOG.length - 1];
        applyIspPreset(matched, ispRaw);
      } else if (!silent && $('ispDetectedNote')) {
        $('ispDetectedNote').style.display = 'block';
        $('ispDetectedNote').textContent = es ? 'No se pudo detectar el ISP; búscalo arriba o edita tus Mbps.' : 'Could not auto-detect ISP; search above or enter your Mbps.';
      }
    } catch {
      if (!silent && $('ispDetectedNote')) {
        $('ispDetectedNote').style.display = 'block';
        $('ispDetectedNote').textContent = es ? 'No se pudo detectar el ISP ahora; elígelo de la lista.' : 'Could not auto-detect ISP now; pick from the list.';
      }
    } finally {
      if (btn && !silent) btn.disabled = false;
    }
  }

  const detectBrowserLang = () => {
    try {
      const l = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
      return /^es\b/i.test(l) ? 'es' : 'en';
    } catch { return 'en'; }
  };

  const state = {
    lang: detectBrowserLang(),
    theme: (localStorage.getItem('np_theme') === 'light' ? 'light' : 'dark'),
    layout: (localStorage.getItem('np_layout') === 'mobile' ? 'mobile' : 'desktop'),
    online: false,
    isRemoteLan: false,
    lanUrls: [],
    runtime: 'web',
    presets: [],
    activeView: 'home',
    activeSeg: 'do',
    activeFlow: 'slow',
    glossaryCat: 'all',
    glossaryQuery: '',
    devCat: 'all',
    devQuery: '',
    speedProvider: (['cloudflare', 'mlab', 'fastly'].includes(localStorage.getItem('np_speed_provider')) ? localStorage.getItem('np_speed_provider') : 'cloudflare'),
    running: false,
    stabilityRunning: false,
    stability: null,
    system: null,
    dns: null,
    mtu: null,
    speed: null,
    devices: null,
    ssh: null,
    roomTests: [],
    providerRuns: {},
    runHistory: [],
    baselineSnapshot: null,
    profile: {
      planDown: 500, planUp: 50, ispType: 'fiber', monthlyCost: 75,
      people: 3, streams4k: 2, videoCalls: 1, gamers: 1, smartDevices: 18, walls: 'concrete',
      routerModel: '', ispModem: '',
    },
  };

  let pendingPresetId = null;
  let activeRunToken = 0;
  const $ = (id) => document.getElementById(id);
  const T = () => window.NETPULSE_I18N[state.lang];

  const SESSION_KEY = 'np_session_v1';

  function saveSession() {
    try {
      // Persist only user preferences (language, server, ISP plan profile); never stale test results across full page refresh
      const payload = {
        savedAt: Date.now(),
        lang: state.lang,
        speedProvider: state.speedProvider,
        profile: state.profile,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch {}
  }

  function restoreSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved) return;
      if (saved.lang === 'es' || saved.lang === 'en') state.lang = saved.lang;
      if (['cloudflare', 'mlab', 'fastly'].includes(saved.speedProvider)) state.speedProvider = saved.speedProvider;
      if (saved.profile) state.profile = { ...state.profile, ...saved.profile };
    } catch {}
  }

  function applyViewDOM(viewId) {
    const valid = ['home', 'walk', 'plan', 'tips', 'devices', 'more'].includes(viewId) ? viewId : 'home';
    state.activeView = valid;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${valid}`));
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-view') === valid));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchView(viewId, pushHist = true) {
    const valid = ['home', 'walk', 'plan', 'tips', 'devices', 'more'].includes(viewId) ? viewId : 'home';
    if (pushHist && valid !== state.activeView) {
      try {
        history.pushState({ view: valid, seg: state.activeSeg }, '', `#${valid}`);
      } catch {}
    }
    applyViewDOM(valid);
  }

  function syncProviderUI() {
    document.querySelectorAll('#providerDrawer .rail-opt').forEach((ch) => {
      ch.classList.toggle('active', ch.getAttribute('data-provider') === state.speedProvider);
    });
  }

  function syncProfileInputs() {
    const p = state.profile;
    const map = { inPlanDown: p.planDown, inPlanUp: p.planUp, inIspType: p.ispType, inCost: p.monthlyCost, inPeople: p.people, inStreams: p.streams4k, inCalls: p.videoCalls, inGamers: p.gamers, inSmart: p.smartDevices, inRouterModel: p.routerModel || '', inIspModem: p.ispModem || '' };
    Object.entries(map).forEach(([id, val]) => { if ($(id)) $(id).value = val; });
    document.querySelectorAll('#planTierBar .seg-btn').forEach((c) => c.classList.toggle('active', Number(c.getAttribute('data-plan')) === Number(p.planDown)));
    document.querySelectorAll('#wallTypeBar .seg-btn').forEach((c) => c.classList.toggle('active', c.getAttribute('data-wall') === p.walls));
  }

  let livePctVal = 0;
  let smoothTimer = null;
  let liveWaveSamples = [];
  let liveWavePhase = 'ping';
  const ORB_CIRC = 477.52;
  const LT_ARC_LEN = 360.6;

  function renderLiveSparkline(samples, color) {
    const line = $('ltSparkLine');
    const area = $('ltSparkArea');
    const dot = $('ltSparkDot');
    const s1 = $('ltAreaStop1');
    const s2 = $('ltAreaStop2');
    if (!line || !area) return;
    if (s1) s1.setAttribute('stop-color', color);
    if (s2) s2.setAttribute('stop-color', color);
    line.setAttribute('stroke', color);
    if (dot) dot.setAttribute('fill', color);

    if (!samples || !samples.length) {
      line.setAttribute('d', '');
      area.setAttribute('d', '');
      if (dot) dot.style.display = 'none';
      return;
    }
    const maxV = Math.max(20, ...samples) * 1.15;
    const W = 320, H = 96, padTop = 8;
    const n = samples.length;
    const pts = samples.map((v, i) => {
      const x = n === 1 ? W * 0.15 : (i / Math.max(1, n - 1)) * (W - 10) + 5;
      const y = H - ((Math.max(0, v) / maxV) * (H - padTop));
      return [x, y];
    });
    const dLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const dArea = `${dLine} L${pts[pts.length - 1][0].toFixed(1)},104 L${pts[0][0].toFixed(1)},104 Z`;
    line.setAttribute('d', dLine);
    area.setAttribute('d', dArea);
    if (dot) {
      const last = pts[pts.length - 1];
      dot.setAttribute('cx', last[0].toFixed(1));
      dot.setAttribute('cy', last[1].toFixed(1));
      dot.style.display = 'block';
    }
  }

  function resetLiveTelemetry(providerKey) {
    const es = state.lang === 'es';
    const provNames = { cloudflare: 'Cloudflare', mlab: 'M-Lab (Google)', fastly: 'Fastly CDN', multi: 'Cloudflare + M-Lab' };
    liveWaveSamples = [];
    liveWavePhase = 'ping';
    $('liveTelemetryCard').classList.toggle('mode-stability', !!state.stabilityRunning);
    $('liveTelemetryCard').style.display = 'flex';
    $('view-home').classList.add('has-results');
    $('ltProviderChip').innerHTML = `${providerIconSvg(providerKey)}<span>${provNames[providerKey] || providerKey}</span>`;
    $('ltPhasePill').className = 'lt-phase-pill phase-ping';
    $('ltPhaseText').textContent = es ? 'Conectando...' : 'Connecting...';
    $('ltBigVal').textContent = '...';
    $('ltBigUnit').textContent = 'ms';
    $('ltWaveLabel').textContent = es ? 'Telemetría en tiempo real' : 'Real-time telemetry';
    $('ltGaugeArc').setAttribute('stroke-dasharray', `0 515.2`);
    $('ltValDown').innerHTML = `--<em class="mpill-unit">Mbps</em>`;
    $('ltValUp').innerHTML = `--<em class="mpill-unit">Mbps</em>`;
    $('ltValPing').innerHTML = `--<em class="mpill-unit">ms</em>`;
    ['ltTileDown', 'ltTileUp', 'ltTilePing'].forEach((id) => $(id).classList.remove('live-active'));
    renderLiveSparkline([], '#a78bfa');
  }

  function updateLiveTelemetry(stage, live) {
    if (!state.running) return;
    const es = state.lang === 'es';
    const isLt = state.theme === 'light';
    const colDown = isLt ? '#0284c7' : '#38bdf8';
    const colUp = isLt ? '#059669' : '#34d399';
    const colPing = isLt ? '#7c3aed' : '#a78bfa';
    const d = live || {};
    if (d.activeServer) {
      $('ltProviderChip').innerHTML = `${providerIconSvg(d.serverKey || 'multi')}<span>${d.activeServer}</span>`;
    }

    if (d.pingMs !== undefined && d.pingMs !== null) {
      $('ltValPing').innerHTML = `${d.pingMs}<em class="mpill-unit">ms</em>`;
    }
    if (d.downMbps !== undefined && d.downMbps !== null && d.downMbps > 0) {
      $('ltValDown').innerHTML = `${d.downMbps}<em class="mpill-unit">Mbps</em>`;
    }
    if (d.upMbps !== undefined && d.upMbps !== null && d.upMbps > 0) {
      $('ltValUp').innerHTML = `${d.upMbps}<em class="mpill-unit">Mbps</em>`;
    }

    ['ltTileDown', 'ltTileUp', 'ltTilePing'].forEach((id) => $(id).classList.remove('live-active'));

    if (stage === 'ping') {
      if (liveWavePhase !== 'ping') { liveWavePhase = 'ping'; liveWaveSamples = []; }
      $('ltPhasePill').className = 'lt-phase-pill phase-ping';
      $('ltPhaseText').textContent = es ? 'Midiendo Latencia' : 'Measuring Latency';
      $('ltWaveLabel').textContent = es ? 'Latencia en tiempo real (ms)' : 'Live Latency (ms)';
      $('ltTilePing').classList.add('live-active');
      $('ltGaugeArc').setAttribute('stroke', 'url(#ltGradPing)');
      if (d.pingMs !== undefined && d.pingMs !== null) {
        $('ltBigVal').textContent = `${d.pingMs}`;
        $('ltBigUnit').textContent = 'ms';
        const frac = Math.min(1, Math.max(0.08, 1 - (d.pingMs / 160)));
        $('ltGaugeArc').setAttribute('stroke-dasharray', `${(LT_ARC_LEN * frac).toFixed(1)} 515.2`);
        liveWaveSamples.push(d.sample || d.pingMs);
        if (liveWaveSamples.length > 24) liveWaveSamples.shift();
        renderLiveSparkline(liveWaveSamples, colPing);
      }
    } else if (stage === 'download') {
      if (liveWavePhase !== 'download') { liveWavePhase = 'download'; liveWaveSamples = []; }
      $('ltPhasePill').className = 'lt-phase-pill phase-down';
      $('ltPhaseText').textContent = es ? 'Midiendo Descarga' : 'Measuring Download';
      $('ltWaveLabel').textContent = es ? 'Velocidad de descarga en vivo (Mbps)' : 'Live Download Speed (Mbps)';
      $('ltTileDown').classList.add('live-active');
      $('ltGaugeArc').setAttribute('stroke', 'url(#ltGradDown)');
      const val = d.liveMbps ?? d.downMbps;
      if (val !== undefined && val !== null) {
        $('ltBigVal').textContent = val > 0 ? `${val}` : '...';
        $('ltBigUnit').textContent = 'Mbps';
        // Log-friendly scale so both 30 Mbps and 1000 Mbps look lively and expressive!
        const frac = val > 0 ? Math.min(1, Math.log10(val + 1) / Math.log10(1001)) : 0.04;
        $('ltGaugeArc').setAttribute('stroke-dasharray', `${(LT_ARC_LEN * frac).toFixed(1)} 515.2`);
        if (val > 0) {
          liveWaveSamples.push(val);
          if (liveWaveSamples.length > 28) liveWaveSamples.shift();
          renderLiveSparkline(liveWaveSamples, colDown);
        }
      }
    } else if (stage === 'upload') {
      if (liveWavePhase !== 'upload') { liveWavePhase = 'upload'; liveWaveSamples = []; }
      $('ltPhasePill').className = 'lt-phase-pill phase-up';
      $('ltPhaseText').textContent = es ? 'Midiendo Subida' : 'Measuring Upload';
      $('ltWaveLabel').textContent = es ? 'Velocidad de subida en vivo (Mbps)' : 'Live Upload Speed (Mbps)';
      $('ltTileUp').classList.add('live-active');
      $('ltGaugeArc').setAttribute('stroke', 'url(#ltGradUp)');
      const val = d.liveMbps ?? d.upMbps;
      if (val !== undefined && val !== null) {
        $('ltBigVal').textContent = val > 0 ? `${val}` : '...';
        $('ltBigUnit').textContent = 'Mbps';
        const frac = val > 0 ? Math.min(1, Math.log10(val + 1) / Math.log10(501)) : 0.04;
        $('ltGaugeArc').setAttribute('stroke-dasharray', `${(LT_ARC_LEN * frac).toFixed(1)} 515.2`);
        if (val > 0) {
          liveWaveSamples.push(val);
          if (liveWaveSamples.length > 28) liveWaveSamples.shift();
          renderLiveSparkline(liveWaveSamples, colUp);
        }
      }
    }
  }

  function setOrbProgress(pct, visualState) {
    const arc = $('orbProgressArc');
    const ring = $('orbRing');
    if (arc) {
      const clamped = Math.max(0, Math.min(100, pct));
      arc.style.strokeDashoffset = (ORB_CIRC * (1 - clamped / 100)).toFixed(2);
    }
    if (ring && visualState) {
      ring.classList.remove('state-running', 'state-done', 'state-stopped');
      if (visualState !== 'idle') ring.classList.add(`state-${visualState}`);
    }
  }

  function setLiveVisualState(visualState) {
    const bar = $('liveBar');
    const badge = $('liveStateBadge');
    const txt = $('liveStateText');
    const es = state.lang === 'es';
    bar.classList.remove('state-running', 'state-done', 'state-stopped');
    badge.classList.remove('running', 'done', 'stopped');
    if (visualState === 'running') {
      bar.classList.add('state-running');
      badge.classList.add('running');
      txt.textContent = es ? 'Analizando' : 'Testing';
    } else if (visualState === 'done') {
      bar.classList.add('state-done');
      badge.classList.add('done');
      txt.textContent = es ? 'Completado' : 'Completed';
    } else if (visualState === 'stopped') {
      bar.classList.add('state-stopped');
      badge.classList.add('stopped');
      txt.textContent = es ? 'Detenido' : 'Stopped';
    }
    setOrbProgress(livePctVal, visualState);
  }

  function setLiveStep(stepId, status) {
    const el = document.querySelector(`#liveSteps .lstep[data-lstep="${stepId}"]`);
    if (!el) return;
    el.classList.remove('active', 'done');
    if (status) el.classList.add(status);
  }

  function resetLiveSteps() {
    document.querySelectorAll('#liveSteps .lstep').forEach((el) => el.classList.remove('active', 'done'));
  }

  function setLiveProgress(doing, pct, visualState = null) {
    $('liveBar').classList.add('show');
    $('liveDoing').textContent = doing;
    if (pct !== null && pct !== undefined) {
      livePctVal = Math.max(livePctVal, Math.min(100, Math.round(pct)));
      $('progressFill').style.width = `${livePctVal}%`;
      $('livePct').textContent = `${livePctVal}%`;
      if (state.running) $('orbLabel').textContent = state.lang === 'es' ? 'DETENER' : 'STOP';
      setOrbProgress(livePctVal, visualState || (state.running ? 'running' : undefined));
    }
    if (visualState) setLiveVisualState(visualState);
  }

  function startSmoothTicker(capPct) {
    stopSmoothTicker();
    smoothTimer = setInterval(() => {
      if (!state.running) { stopSmoothTicker(); return; }
      if (livePctVal < capPct) {
        livePctVal += 1;
        $('progressFill').style.width = `${livePctVal}%`;
        $('livePct').textContent = `${livePctVal}%`;
        setOrbProgress(livePctVal, 'running');
      }
    }, 320);
  }

  function stopSmoothTicker() {
    if (smoothTimer) { clearInterval(smoothTimer); smoothTimer = null; }
  }

  function updateStatusHeader() {
    const t = T();
    document.documentElement.setAttribute('data-mode', state.online ? 'local' : 'web');
    $('statusDot').className = state.online ? 'status-dot ok' : 'status-dot info';
    $('statusText').textContent = state.online ? `${t.statusLocal} · ${APP_VERSION}` : `Web · ${APP_VERSION}`;
    if ($('appVersionBadge')) $('appVersionBadge').textContent = APP_VERSION;
  }

  function applyLayout(layout, persist = true) {
    const next = layout === 'mobile' ? 'mobile' : 'desktop';
    state.layout = next;
    document.documentElement.setAttribute('data-layout', next);
    if ($('layoutDesktop')) $('layoutDesktop').classList.toggle('active', next === 'desktop');
    if ($('layoutMobile')) $('layoutMobile').classList.toggle('active', next === 'mobile');
    if (persist) { try { localStorage.setItem('np_layout', next); } catch {} }
  }

  function applyTheme(theme, persist = true) {
    const next = theme === 'light' ? 'light' : 'dark';
    state.theme = next;
    document.documentElement.setAttribute('data-theme', next);
    if ($('themeLight')) $('themeLight').classList.toggle('active', next === 'light');
    if ($('themeDark')) $('themeDark').classList.toggle('active', next === 'dark');
    const mc = $('metaThemeColor');
    if (mc) mc.setAttribute('content', next === 'light' ? '#eef2f7' : '#080b12');
    if (persist) { try { localStorage.setItem('np_theme', next); } catch {} }
    renderAll();
  }

  function applyTranslations() {
    const t = T();
    const es = state.lang === 'es';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (t[k]) el.textContent = t[k];
    });
    if (state.running) {
      $('orbLabel').textContent = es ? 'DETENER' : 'STOP';
      $('orbSub').style.display = 'none';
    }
    // Translate Room chips & active input value seamlessly when switching ES <-> EN
    const curRoomVal = $('inWalkRoom') ? $('inWalkRoom').value.trim() : '';
    document.querySelectorAll('#roomChips .opt-tile').forEach((ch) => {
      const rEs = ch.getAttribute('data-room-es');
      const rEn = ch.getAttribute('data-room-en');
      const lEs = ch.getAttribute('data-lbl-es');
      const lEn = ch.getAttribute('data-lbl-en');
      const targetRoom = es ? rEs : rEn;
      const targetLbl = es ? lEs : lEn;
      if (targetRoom) ch.setAttribute('data-room', targetRoom);
      const sp = ch.querySelector('.room-chip-lbl');
      if (sp && targetLbl) sp.textContent = targetLbl;
      if ($('inWalkRoom') && (curRoomVal === rEs || curRoomVal === rEn)) {
        $('inWalkRoom').value = targetRoom;
      }
    });
    if ($('customRoomChipLbl')) $('customRoomChipLbl').textContent = es ? '+ Otro' : '+ Custom';
    if ($('btnRunWalkLbl') && !$('btnRunWalk').disabled) {
      const cur = ($('inWalkRoom') ? $('inWalkRoom').value.trim() : '') || (es ? 'Sala' : 'Living Room');
      $('btnRunWalkLbl').textContent = es ? `Medir ${cur}` : `Measure ${cur}`;
    }
    if ($('histHintText')) {
      $('histHintText').textContent = es
        ? 'Toca cualquier prueba para ver su resumen y detalle técnico.'
        : 'Tap any test to view its summary and technical breakdown.';
    }
    if ($('btnClearHistory')) $('btnClearHistory').textContent = es ? 'Limpiar historial' : 'Clear history';
    if ($('guideModalTitle')) $('guideModalTitle').textContent = es ? 'Guía Rápida' : 'Quick Guide';
    if ($('guideRows')) {
      const rows = es
        ? [
            ['INICIAR', 'Mide tu red, puntuación y estabilidad en ~15 seg'],
            ['Cuartos', 'Camina por la casa para detectar zonas débiles'],
            ['Plan', 'Compara tu plan ISP y recomendación Wi-Fi 6 / 7'],
            ['Consejos', 'Toca cualquier tarjeta para ver el detalle paso a paso'],
            ['Avanzado', 'Exportar PDF, reporte para IA (.md) y datos técnicos'],
          ]
        : [
            ['START', 'Measures your speed, score, and stability in ~15s'],
            ['Rooms', 'Walk around your home to spot weak Wi-Fi zones'],
            ['Plan', 'Check ISP plan value and Wi-Fi 6 / 7 advice'],
            ['Tips', 'Tap any card for clear step-by-step fixes'],
            ['Advanced', 'Export PDF, AI report (.md), and pro diagnostics'],
          ];
      $('guideRows').innerHTML = rows.map((r, i) => `<div class="guide-row"><span class="guide-num">${i + 1}</span><div><strong>${r[0]}</strong><div class="card-sub">${r[1]}</div></div></div>`).join('');
    }
    $('langEs').classList.toggle('active', es);
    $('langEn').classList.toggle('active', !es);
    syncProviderUI();
    updateStatusHeader();
    renderAll();
  }

  async function apiGet(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function apiPost(path, payload) {
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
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
        $('btnSaveServer').style.display = 'inline-flex';
        updateStatusHeader();
        renderPresets();
        return;
      }
    } catch {}
    state.online = false;
    updateStatusHeader();
  }

  function setControlsLocked(locked) {
    $('providerDrawer').classList.toggle('locked', locked);
    document.querySelectorAll('#providerDrawer .rail-opt, #planTierBar .seg-btn, #wallTypeBar .seg-btn, #btnRunWalk').forEach((el) => {
      el.disabled = locked;
    });
    document.querySelectorAll('#view-plan input, #view-plan select').forEach((el) => {
      el.disabled = locked;
    });
    $('orbSub').style.display = 'none';
  }

  function stopActiveRun() {
    if (!state.running) return;
    activeRunToken += 1; // invalidates in-flight promises immediately
    stopSmoothTicker();
    state.running = false;
    $('liveTelemetryCard').style.display = 'none';
    setControlsLocked(false);
    $('btnRunFull').classList.remove('scanning');
    $('orbIco').innerHTML = PLAY_SVG;
    $('orbLabel').textContent = T().orbStart;
    setLiveVisualState('stopped');
    $('liveDoing').textContent = state.lang === 'es' ? 'Prueba detenida — ya puedes cambiar servidor o ajustes' : 'Test stopped — safe to change server or settings';
    renderAll();
  }

  function providerIconSvg(p) {
    if (p === 'mlab') return '<svg class="ico ico-sm" width="14" height="14" viewBox="0 0 24 24" fill="rgba(96,165,250,0.24)" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" fill="none"/></svg>';
    if (p === 'fastly') return '<svg class="ico ico-sm" width="14" height="14" viewBox="0 0 24 24" fill="rgba(251,113,133,0.3)" stroke="#fb7185" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
    if (p === 'multi') return '<svg class="ico ico-sm" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>';
    return '<svg class="ico ico-sm" width="14" height="14" viewBox="0 0 24 24" fill="rgba(249,115,22,0.28)" stroke="#f97316" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>';
  }

  async function runModule(key, pctStart, pctEnd, deferRender = false, runToken = activeRunToken, runProvider = state.speedProvider) {
    if (runToken !== activeRunToken) return;
    const es = state.lang === 'es';
    setLiveProgress(T().stepsDoing[key] || key, pctStart);
    if (key === 'system') setLiveStep('wifi', 'active');
    if (key === 'dns') setLiveStep('dns', 'active');
    if (key === 'speed') setLiveStep('down', 'active');

    const useBrowserNative = !state.online || (state.isRemoteLan && key === 'speed') || (key === 'speed' && runProvider !== 'cloudflare');

    const onSpeedStage = (stage, pct, live = null) => {
      if (runToken !== activeRunToken) return;
      updateLiveTelemetry(stage, live);
      if (stage === 'ping') {
        setLiveProgress(es ? 'Midiendo latencia en reposo...' : 'Measuring idle latency...', pct);
        startSmoothTicker(55);
      } else if (stage === 'download') {
        setLiveStep('down', 'active');
        setLiveProgress(es ? 'Midiendo velocidad de descarga...' : 'Measuring download speed...', pct);
        startSmoothTicker(75);
      } else if (stage === 'upload') {
        setLiveStep('down', 'done');
        setLiveStep('up', 'active');
        setLiveProgress(es ? 'Midiendo subida y Bufferbloat...' : 'Measuring upload & Bufferbloat...', pct);
        startSmoothTicker(92);
      } else if (stage === 'scoring') {
        setLiveStep('up', 'done');
        stopSmoothTicker();
        setLiveProgress(es ? 'Calculando puntuación final...' : 'Calculating final score...', pct);
      }
    };

    if (useBrowserNative) {
      try {
        const bp = window.NetPulseBrowserProbes;
        let res = null;
        if (key === 'system') res = await bp.runBrowserSystem(getManualMobileWifi());
        else if (key === 'dns') res = await bp.runBrowserDns();
        else if (key === 'speed') res = await bp.runBrowserSpeedtest(false, runProvider, onSpeedStage);
        else return;
        if (runToken !== activeRunToken) return;
        state[key] = res;
        if (key === 'system') setLiveStep('wifi', 'done');
        if (key === 'dns') setLiveStep('dns', 'done');
        if (key === 'speed') { setLiveStep('down', 'done'); setLiveStep('up', 'done'); }
        stopSmoothTicker();
        if (!deferRender) renderAll();
        setLiveProgress(`${T().stepsDoing[key] || key}`, pctEnd);
      } catch (e) {
        if (runToken !== activeRunToken) return;
        stopSmoothTicker();
        setLiveProgress(`Error: ${e.message}`, pctEnd);
      }
      return;
    }

    try {
      if (key === 'speed') startSmoothTicker(92);
      const ep = { system: '/api/system', dns: '/api/dns', mtu: '/api/mtu', speed: '/api/speedtest', devices: '/api/devices' }[key];
      const data = await apiGet(ep);
      if (runToken !== activeRunToken) return;
      stopSmoothTicker();
      state[key] = data;
      if (key === 'system') setLiveStep('wifi', 'done');
      if (key === 'dns') setLiveStep('dns', 'done');
      if (key === 'speed') { setLiveStep('down', 'done'); setLiveStep('up', 'done'); }
      if (key === 'system' && data.publicInfo && data.publicInfo.isp && /t-mobile|verizon wireless|at&t mobility|starlink/i.test(data.publicInfo.isp)) {
        state.profile.ispType = /starlink/i.test(data.publicInfo.isp) ? 'starlink' : '5g';
        $('inIspType').value = state.profile.ispType;
      }
      if (!deferRender) renderAll();
      setLiveProgress(`${T().stepsDoing[key] || key}`, pctEnd);
    } catch (e) {
      if (runToken !== activeRunToken) return;
      stopSmoothTicker();
      setLiveProgress(`Error: ${e.message}`, pctEnd);
    }
  }

  async function runFullDiagnostic() {
    if (state.running) return;
    switchView('home');
    const myToken = ++activeRunToken;
    const lockedProvider = state.speedProvider;
    state.running = true;
    livePctVal = 0;
    resetLiveSteps();
    setControlsLocked(true);
    $('resultSummaryCard').style.display = 'none';
    $('accRunHistory').style.display = 'none';
    $('accTechSummary').style.display = 'none';
    resetLiveTelemetry(lockedProvider);
    $('btnRunFull').classList.add('scanning');
    $('orbIco').innerHTML = STOP_SVG;
    $('orbLabel').textContent = state.lang === 'es' ? 'DETENER' : 'STOP';

    try {
      const provNames = { cloudflare: 'Cloudflare', mlab: 'M-Lab (Google)', fastly: 'Fastly CDN', multi: 'Cloudflare + M-Lab' };
      setLiveVisualState('running');
      setLiveProgress(`${provNames[lockedProvider] || lockedProvider} · ${T().stepsDoing.system}`, 5, 'running');
      startSmoothTicker(18);
      await runModule('system', 10, 20, true, myToken, lockedProvider);
      if (myToken !== activeRunToken) return;
      startSmoothTicker(36);
      await runModule('dns', 24, 38, true, myToken, lockedProvider);
      if (myToken !== activeRunToken) return;
      if (state.online) await runModule('mtu', 40, 46, true, myToken, lockedProvider);
      if (myToken !== activeRunToken) return;
      await runModule('speed', 48, 94, true, myToken, lockedProvider);
      if (myToken !== activeRunToken) return;
      if (state.online) await runModule('devices', 95, 99, true, myToken, lockedProvider);
      if (myToken !== activeRunToken) return;

      stopSmoothTicker();
      state.running = false;
      const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
      // Save latest per provider + prepend chronological run history (up to 10 runs)
      if (state.speed) {
        const pKey = state.speed.provider || lockedProvider;
        const entry = {
          provider: pKey,
          label: state.speed.providerLabel || provNames[pKey] || pKey,
          colo: state.speed.serverColo || '',
          down: state.speed.downloadMbps,
          up: state.speed.uploadMbps,
          ping: state.speed.idlePingMs,
          bloat: state.speed.bufferbloatGrade,
          bloatDelta: state.speed.bufferbloatDeltaMs || 0,
          score: analysis.overall,
          grade: analysis.grade,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          speedSnap: JSON.parse(JSON.stringify(state.speed)),
        };
        state.providerRuns[pKey] = entry;
        state.runHistory = [entry, ...(state.runHistory || [])].slice(0, 10);
        // Auto-open full-width Performance Breakdown on Desktop (>=920px) or whenever Compare mode ran!
        $('accTechSummary').open = true;
      }
      renderAll();
      // Hide progress bar & return orb ring to clean idle once Network Summary takes over
      $('liveBar').classList.remove('show', 'state-running', 'state-done', 'state-stopped');
      setOrbProgress(0, 'idle');
      if (analysis.dos && analysis.dos.length > 0) {
        showTipsToast(analysis.dos.length);
      }
    } finally {
      if (myToken === activeRunToken) {
        stopSmoothTicker();
        state.running = false;
        $('liveTelemetryCard').style.display = 'none';
        setControlsLocked(false);
        $('btnRunFull').disabled = false;
        $('btnRunFull').classList.remove('scanning');
        $('orbIco').innerHTML = PLAY_SVG;
        $('orbLabel').textContent = T().orbStart;
        renderAll();
      }
    }
  }

  function loadDemoData() {
    state.system = {
      timestamp: new Date().toISOString(), runtime: 'demo', os: 'Demo Client', hostname: 'CLIENT-PHONE',
      gateway: '192.168.1.1', gatewayPing: { host: '192.168.1.1', avg: 4.2, loss: 0, reachable: true }, dnsServers: ['192.168.1.1'],
      wifi: { connected: true, ssid: 'HomeMesh', generation: 'Wi-Fi 6 (802.11ax)', band: '5 GHz', channel: 44, rxMbps: 866, txMbps: 780, signalPct: 76, estRssi: -62 },
      adapterProps: {}, publicInfo: { ip: '203.0.113.42', isp: 'Example Fiber ISP', asn: 64512, city: 'Demo City', country: 'US', colo: 'MIA' },
    };
    state.dns = {
      timestamp: new Date().toISOString(), currentDns: '192.168.1.1',
      fastestRecommended: { id: 'cf', label: 'Cloudflare (1.1.1.1)', ip: '1.1.1.1', queryAvgMs: 28.4, pingAvg: 24.0, cdnPop: 'MIA' },
      results: [
        { id: 'current', label: 'ISP DNS', ip: '192.168.1.1', pingAvg: 4.2, queryAvgMs: 92.5, pingLoss: 0, cdnPop: 'ORD' },
        { id: 'cf', label: 'Cloudflare (1.1.1.1)', ip: '1.1.1.1', pingAvg: 24.0, queryAvgMs: 28.4, pingLoss: 0, cdnPop: 'MIA' },
        { id: 'google', label: 'Google (8.8.8.8)', ip: '8.8.8.8', pingAvg: 29.4, queryAvgMs: 34.8, pingLoss: 0, cdnPop: 'MIA' },
      ],
    };
    state.mtu = { timestamp: new Date().toISOString(), maxPassingMtu: 1420, mtuMismatch: true, mtuProbes: [{ ipMtu: 1500, passed: false }, { ipMtu: 1420, passed: true }], ipv6Status: 'broken', globalIpv6Count: 1, doubleNat: true, has464xlat: true, privateHops: ['192.168.1.1'] };
    state.speed = { timestamp: new Date().toISOString(), provider: 'cloudflare', providerLabel: 'Cloudflare Speed', downloadMbps: 185.4, uploadMbps: 24.8, idlePingMs: 38.2, jitterMs: 8.4, loadedDownPingMs: 174.0, loadedUpPingMs: 268.5, bufferbloatDeltaMs: 230, bufferbloatGrade: 'D', serverColo: 'MIA' };
    state.devices = { timestamp: new Date().toISOString(), count: 4, devices: [
      { ip: '192.168.1.15', mac: '80:8A:BD:44:55:66', vendor: 'Samsung Smart TV', stationaryCandidate: true },
      { ip: '192.168.1.22', mac: '38:42:0B:77:88:99', vendor: 'Sonos', stationaryCandidate: true },
      { ip: '192.168.1.31', mac: '00:04:4B:AA:BB:CC', vendor: 'NVIDIA Shield', stationaryCandidate: true },
      { ip: '192.168.1.88', mac: 'DA:12:34:56:78:90', vendor: 'Phone', stationaryCandidate: false },
    ] };
    state.roomTests = [
      { room: 'Sala', device: 'Demo', downloadMbps: 210, uploadMbps: 26, idlePingMs: 34, bufferbloatDeltaMs: 95, bufferbloatGrade: 'B' },
      { room: 'Cuarto', device: 'Demo', downloadMbps: 92, uploadMbps: 18, idlePingMs: 41, bufferbloatDeltaMs: 140, bufferbloatGrade: 'C' },
      { room: 'Patio', device: 'Demo', downloadMbps: 18, uploadMbps: 4, idlePingMs: 68, bufferbloatDeltaMs: 310, bufferbloatGrade: 'F' },
    ];
    switchView('home');
    renderAll();
  }

  function renderPresets() {
    const box = $('sshPresetsBox');
    if (!state.presets.length) { box.innerHTML = ''; return; }
    box.innerHTML = state.presets.map((p) => `
      <div class="verdict-badge" style="margin-bottom:6px;font-size:12px;">
        <span>${p.id}</span>
        <button class="btn btn-accent btn-sm" data-preset="${p.id}">Apply</button>
      </div>`).join('');
    box.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-preset');
        const p = state.presets.find((x) => x.id === pid);
        if (!p) return;
        pendingPresetId = pid;
        $('modalTitle').textContent = `Confirm: ${p.id}`;
        $('modalBody').textContent = `${p.label}\n\nAuto NVRAM backup runs first. Proceed?`;
        $('confirmModal').classList.add('open');
      });
    });
  }

  function dotClass(score) { return score >= 80 ? 'dot-ok' : (score >= 60 ? 'dot-warn' : 'dot-bad'); }

  function bloatPillClass(grade) {
    const g = (grade || '').charAt(0);
    if (g === 'A') return 'mpill-bloat-ok';
    if (g === 'B') return 'mpill-bloat-cyan';
    if (g === 'C') return 'mpill-bloat-warn';
    if (g === 'D') return 'mpill-bloat-orange';
    return 'mpill-bloat-bad';
  }

  const ICONS = {
    down: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="8 12 12 16 16 12"/><line x1="12" y1="8" x2="12" y2="16"/></svg>',
    up: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="16 12 12 8 8 12"/><line x1="12" y1="16" x2="12" y2="8"/></svg>',
    ping: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    bloat: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    bloatColored: (col) => `<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    award: '<svg class="ico ico-xs" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    clock: '<svg class="ico ico-xs" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    wifi: '<svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
    wifiColored: (col) => `<svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`,
    plan: '<svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    pin: '<svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fb923c" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    check: '<svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    warn: '<svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    ban: '<svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>',
    radio: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>',
    lock: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    phone: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fb923c" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
    sliders: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f472b6" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    globe: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    layers: '<svg class="ico ico-xs" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  };

  function playbookTagIcon(tag) {
    if (/dBm|Señal|Signal/i.test(tag)) return ICONS.wifi;
    if (/RF|Banda|Canal|Band/i.test(tag)) return ICONS.radio;
    if (/Bind|Mesh|Wi-Fi 6/i.test(tag)) return ICONS.lock;
    if (/App|ISP|Router/i.test(tag)) return ICONS.phone;
    return ICONS.sliders;
  }

  function renderRunCard(r, isCurrent, badgeText, isWinner = false, histIdx = -1) {
    const metaText = [r.colo, r.time].filter(Boolean).join(' · ');
    return `
      <div class="cmp-card ${isWinner ? 'winner' : (isCurrent ? 'current' : '')} ${histIdx >= 0 ? 'hist-clickable' : ''}" ${histIdx >= 0 ? `data-hist-idx="${histIdx}" role="button" tabindex="0"` : ''}>
        <div class="cmp-head">
          <span class="cmp-title">${providerIconSvg(r.provider)}<span>${r.label}</span></span>
          <span class="cmp-badges">
            ${badgeText ? `<span class="pill ${isWinner ? 'ok' : 'info'}">${badgeText}</span>` : ''}
            ${r.score !== undefined ? `<span class="pill pill-ico">${ICONS.award}<span>${r.score}/100</span></span>` : ''}
          </span>
        </div>
        <div class="metric-pills">
          <span class="mpill mpill-down"><small class="mpill-lbl">${ICONS.down}<span>Down</span></small><span class="mpill-val">${r.down}<em class="mpill-unit">Mbps</em></span></span>
          <span class="mpill mpill-up"><small class="mpill-lbl">${ICONS.up}<span>Up</span></small><span class="mpill-val">${r.up}<em class="mpill-unit">Mbps</em></span></span>
          <span class="mpill mpill-ping"><small class="mpill-lbl">${ICONS.ping}<span>Ping</span></small><span class="mpill-val">${r.ping ?? '-'}<em class="mpill-unit">ms</em></span></span>
          <span class="mpill ${bloatPillClass(r.bloat)}"><small class="mpill-lbl">${ICONS.bloat}<span>Bloat</span></small><span class="mpill-val">${r.bloat || '-'}</span></span>
        </div>
        ${metaText ? `<div class="cmp-meta" style="display:inline-flex;align-items:center;gap:5px;">${ICONS.clock}<span>${metaText}</span></div>` : ''}
      </div>`;
  }

  function renderCompareSection(items, es, isDirectMulti) {
    if (!items || items.length < 2) return '';
    const sortedDown = [...items].sort((a, b) => (b.down || 0) - (a.down || 0));
    const sortedPing = [...items].filter((x) => x.ping != null).sort((a, b) => a.ping - b.ping);
    const best = sortedDown[0];
    const second = sortedDown[1];
    const bestPing = sortedPing[0];
    const diffMbps = +(best.down - second.down).toFixed(1);
    const diffPct = second.down > 0 ? Math.round((diffMbps / second.down) * 100) : 0;
    const vsTitle = items.map((x) => x.label).join(' vs ');

    const insight = diffPct <= 20
      ? (es
        ? `Ambos servidores coinciden (diferencia de ${diffPct}%): confirman la velocidad real de tu red Wi-Fi / ISP.`
        : `Both servers agree (${diffPct}% variance): confirms your true Wi-Fi / ISP speed.`)
      : (es
        ? `${best.label} fue ${diffPct}% más rápido (+${diffMbps} Mbps): tu ISP tiene mejor ruta hacia ${best.label} que hacia ${second.label}.`
        : `${best.label} was ${diffPct}% faster (+${diffMbps} Mbps): your ISP peers better with ${best.label} than ${second.label}.`);

    const headerTitle = isDirectMulti
      ? (es ? `Comparativa Directa: ${vsTitle}` : `Head-to-Head Compare: ${vsTitle}`)
      : (es ? `Comparativa entre Servidores Probados: ${vsTitle}` : `Tested Servers Comparison: ${vsTitle}`);

    return `
      <div class="cmp-banner">
        <div class="cmp-banner-top">
          <span style="display:inline-flex;align-items:center;gap:6px;">${providerIconSvg('multi')}<span>${headerTitle}</span></span>
          <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="pill ok pill-ico">${ICONS.award}<span>${es ? 'Más rápido' : 'Fastest'}: ${best.label}</span></span>
            ${bestPing ? `<span class="pill info pill-ico">${ICONS.ping}<span>${es ? 'Menor ping' : 'Best ping'}: ${bestPing.ping} ms</span></span>` : ''}
          </span>
        </div>
        <div class="cmp-banner-sub">${insight}</div>
      </div>
      <div class="cmp-grid">${items.map((r) => {
        const isWin = r.label === best.label && diffMbps > 0.5;
        const tag = isWin ? (es ? 'Más rápido' : 'Fastest') : (r.active ? (es ? 'Actual' : 'Active') : '');
        return renderRunCard(r, !!r.active, tag, isWin);
      }).join('')}</div>`;
  }

  function renderGlossary() {
    const listEl = $('glossaryList');
    if (!listEl || !window.NETPULSE_GLOSSARY) return;
    const lang = state.lang === 'en' ? 'en' : 'es';
    const q = (state.glossaryQuery || '').trim().toLowerCase();
    const cat = state.glossaryCat || 'all';
    const allTerms = window.NETPULSE_GLOSSARY;
    const catOrder = ['speed', 'wifi', 'mesh', 'isp'];
    const catMeta = {
      speed: { cls: 'g-badge-speed', lbl: lang === 'es' ? 'Velocidad y Latencia' : 'Speed & Latency', short: lang === 'es' ? 'Velocidad' : 'Speed', ico: ICONS.down },
      wifi: { cls: 'g-badge-wifi', lbl: lang === 'es' ? 'Wi-Fi y Señal (RF)' : 'Wi-Fi & Signal (RF)', short: 'Wi-Fi / RF', ico: ICONS.wifi },
      mesh: { cls: 'g-badge-mesh', lbl: 'Router & Mesh', short: 'Router / Mesh', ico: ICONS.lock },
      isp: { cls: 'g-badge-isp', lbl: lang === 'es' ? 'ISP, DNS y Red' : 'ISP, DNS & Network', short: lang === 'es' ? 'ISP / Red' : 'ISP / Net', ico: ICONS.globe },
    };
    const counts = { all: allTerms.length, speed: 0, wifi: 0, mesh: 0, isp: 0 };
    allTerms.forEach((it) => { if (counts[it.cat] !== undefined) counts[it.cat] += 1; });

    if ($('glossarySearch')) {
      $('glossarySearch').placeholder = lang === 'es'
        ? 'Buscar término (ej. Bufferbloat, dBm, MTU, Mesh, OFDMA...)'
        : 'Search term (e.g. Bufferbloat, dBm, MTU, Mesh, OFDMA...)';
    }
    const catLabels = {
      all: `${lang === 'es' ? 'Todos' : 'All'} (${counts.all})`,
      speed: `${catMeta.speed.short} (${counts.speed})`,
      wifi: `${catMeta.wifi.short} (${counts.wifi})`,
      mesh: `${catMeta.mesh.short} (${counts.mesh})`,
      isp: `${catMeta.isp.short} (${counts.isp})`,
    };
    document.querySelectorAll('#glossaryCats .gcat-btn').forEach((b) => {
      const k = b.getAttribute('data-gcat');
      const sp = b.querySelector('span');
      if (sp && catLabels[k]) sp.textContent = catLabels[k];
    });

    const renderTermCard = (it) => {
      const m = catMeta[it.cat] || catMeta.isp;
      return `
        <details class="tip-card">
          <summary>
            <span class="tip-title-wrap" style="align-items:flex-start;">
              <span class="pill pill-ico ${m.cls}" style="margin-top:2px;">${m.ico}<span>${m.short}</span></span>
              <span><strong>${it.term[lang]}</strong><span class="g-short">${it.short[lang]}</span></span>
            </span>
          </summary>
          <div class="tip-body">
            <div class="tip-desc">${it.desc[lang]}</div>
            <div class="tip-action-box"><div class="tip-step-single">${it.tip[lang]}</div></div>
          </div>
        </details>`;
    };

    // Grouped collapsible categories when viewing "All" without a search query (prevents 24-card wall!)
    if (cat === 'all' && !q) {
      listEl.classList.add('is-grouped');
      listEl.innerHTML = catOrder.map((cKey, idx) => {
        const m = catMeta[cKey];
        const groupItems = allTerms.filter((it) => it.cat === cKey);
        return `
          <details class="acc acc-top g-group" ${idx === 0 ? 'open' : ''}>
            <summary>
              <span class="sum-left">
                <span class="pill pill-ico ${m.cls}">${m.ico}<span>${m.lbl}</span></span>
                <span class="pill" style="font-size:10.5px;">${groupItems.length} ${lang === 'es' ? 'términos' : 'terms'}</span>
              </span>
            </summary>
            <div class="acc-body g-group-grid">${groupItems.map(renderTermCard).join('')}</div>
          </details>`;
      }).join('');
      return;
    }

    listEl.classList.remove('is-grouped');
    const items = allTerms.filter((it) => {
      if (cat !== 'all' && it.cat !== cat) return false;
      if (!q) return true;
      const hay = `${it.term[lang]} ${it.short[lang]} ${it.desc[lang]} ${it.tip[lang]} ${it.term.en} ${it.term.es}`.toLowerCase();
      return hay.includes(q);
    });
    if (!items.length) {
      listEl.innerHTML = `<div class="card-sub" style="text-align:center;padding:24px;">${lang === 'es' ? 'No se encontraron términos para esa búsqueda.' : 'No matching terms found.'}</div>`;
      return;
    }
    listEl.innerHTML = items.map(renderTermCard).join('');
  }

  function renderDevicesView(devs, es) {
    const kpiEl = $('devKpiGrid');
    const advEl = $('devAdviceList');
    const tbEl = $('devFullTableBody');
    if (!kpiEl || !advEl || !tbEl) return;

    const list = Array.isArray(devs) ? devs : [];
    const isIot = (d) => /iot|appliance|smart_speaker/i.test(d.category || '') || /hue|espressif|tizen|smartthings|kasa|tp-link|ac|nest|google home/i.test(d.vendor || '');
    const isMedia = (d) => /audio|streaming|tv_appliance|iot_media/i.test(d.category || '') || /sonos|shield|tv|hue sync/i.test(d.vendor || '');
    const isBind = (d) => !!d.stationaryCandidate && !/router|isp_gateway/i.test(d.category || '');
    const isMobile = (d) => !d.stationaryCandidate;

    const nTotal = list.length;
    const nBind = list.filter(isBind).length;
    const nIot = list.filter(isIot).length;
    const nMedia = list.filter(isMedia).length;
    const nMob = list.filter(isMobile).length;

    kpiEl.innerHTML = `
      <div class="mpill">
        <span class="mpill-top"><small class="mpill-lbl">${ICONS.layers}<span>${es ? 'Total LAN' : 'Total LAN'}</span></small><span class="mpill-status ms-teal">${es ? 'Activos' : 'Active'}</span></span>
        <span class="mpill-val">${nTotal}</span>
        <span class="mpill-ctx">${es ? 'Detectados en tu red' : 'Detected on your LAN'}</span>
      </div>
      <div class="mpill">
        <span class="mpill-top"><small class="mpill-lbl">${ICONS.lock}<span>${es ? 'Fijos / Bind' : 'Stationary / Bind'}</span></small><span class="mpill-status ms-ok">${es ? 'Fijar' : 'Bind'}</span></span>
        <span class="mpill-val">${nBind}</span>
        <span class="mpill-ctx">${es ? 'TVs, Sonos, Hubs, IoT' : 'TVs, Sonos, Hubs, IoT'}</span>
      </div>
      <div class="mpill">
        <span class="mpill-top"><small class="mpill-lbl">${ICONS.radio}<span>IoT / 2.4 GHz</span></small><span class="mpill-status ${nIot >= 10 ? 'ms-warn' : 'ms-teal'}">${nIot >= 10 ? (es ? 'Denso' : 'Dense') : 'OK'}</span></span>
        <span class="mpill-val">${nIot}</span>
        <span class="mpill-ctx">${es ? 'Usar 20 MHz en 2.4 GHz' : 'Keep 2.4 GHz at 20 MHz'}</span>
      </div>
      <div class="mpill">
        <span class="mpill-top"><small class="mpill-lbl">${ICONS.phone}<span>${es ? 'Móviles / PC' : 'Mobile / PC'}</span></small><span class="mpill-status ms-teal">${es ? 'Libre' : 'Free'}</span></span>
        <span class="mpill-val">${nMob}</span>
        <span class="mpill-ctx">${es ? 'Nunca fijar (roaming)' : 'Never bind (roaming)'}</span>
      </div>`;

    // Tailored LAN recommendations based on actually detected hardware
    const advice = [];
    const hasHue = list.some((d) => /hue|signify/i.test(d.vendor || ''));
    const hasSonosOrTv = nMedia >= 2;
    const hasIspGw = list.some((d) => /isp_gateway|t-mobile|sercomm/i.test(`${d.category} ${d.vendor}`));

    if (hasHue) {
      advice.push({
        cls: 'tip-high', pillCls: 'warn', pillLbl: 'Hue / Zigbee',
        title: es ? 'Philips Hue detectado: protege tus switches Zigbee' : 'Philips Hue detected: protect Zigbee switches',
        desc: es ? 'Los switches de Hue hablan por Zigbee (2.4 GHz). Si el Wi-Fi 2.4 GHz choca con Zigbee o usa 40 MHz / APSD, los botones fallan.' : 'Hue switches run on 2.4 GHz Zigbee. Overlapping 2.4 GHz Wi-Fi channels, 40 MHz width, or APSD cause missed button presses.',
        act: es ? 'Deja Wi-Fi 2.4 GHz en Canal 1 (20 MHz), Implicit Beamforming OFF, APSD OFF y Zigbee en Canal 25 (en la app de Hue).' : 'Set 2.4 GHz Wi-Fi to Channel 1 (20 MHz), Implicit Beamforming OFF, APSD OFF, and Hue Zigbee to Channel 25.',
      });
    }
    if (hasSonosOrTv) {
      advice.push({
        cls: 'tip-ok', pillCls: 'info', pillLbl: `${nMedia} Media`,
        title: es ? `Fija tus ${nMedia} equipos de Audio/TV al nodo más cercano` : `Bind your ${nMedia} Audio/TV devices to their nearest node`,
        desc: es ? 'Sonos, NVIDIA Shield y Smart TVs nunca se mueven. Fijarlos (AiMesh Bind) evita que se peguen a un nodo lejano tras un reinicio.' : 'Sonos, NVIDIA Shield, and Smart TVs never move. Binding them to the nearest Mesh node prevents slow far-node lockups after reboots.',
        act: es ? 'Si alguno está junto a un nodo Mesh, conéctalo por cable Ethernet para máxima estabilidad y liberar aire Wi-Fi.' : 'If any sits right next to a Mesh node, wire it with Ethernet for rock-solid playback and cleaner Wi-Fi airtime.',
      });
    }
    if (nIot >= 8) {
      advice.push({
        cls: 'tip-med', pillCls: 'warn', pillLbl: `${nIot} IoT`,
        title: es ? `Alta densidad IoT (${nIot} equipos): optimiza 2.4 GHz` : `High IoT density (${nIot} devices): optimize 2.4 GHz`,
        desc: es ? 'Muchos equipos 2.4 GHz compiten por el mismo aire. 40 MHz o Airtime Fairness causan desconexiones en aires, enchufes y sensores.' : 'Many 2.4 GHz devices share limited airtime. 40 MHz width or Airtime Fairness cause drops on smart ACs, plugs, and sensors.',
        act: es ? 'Usa estrictamente 20 MHz en 2.4 GHz, canal fijo (1, 6 u 11), Airtime Fairness OFF y Roaming Assistant OFF en 2.4 GHz.' : 'Use strict 20 MHz on 2.4 GHz, fixed channel (1, 6, or 11), Airtime Fairness OFF, and Roaming Assistant OFF on 2.4 GHz.',
      });
    }
    if (hasIspGw) {
      advice.push({
        cls: 'tip-med', pillCls: 'bad', pillLbl: 'ISP Modem',
        title: es ? 'Módem ISP detectado en tu red: confirma su Wi-Fi apagado' : 'ISP Gateway detected: verify its built-in Wi-Fi is OFF',
        desc: es ? 'Si el módem del proveedor transmite Wi-Fi al lado de tu router/Mesh, genera interferencia constante en 2.4 y 5 GHz.' : 'If your ISP modem broadcasts Wi-Fi next to your router/Mesh, it causes constant co-channel interference.',
        act: es ? 'Apaga el Wi-Fi del módem ISP (ej. con HINT Control en T-Mobile G4SE) y deja solo tu sistema Mesh transmitiendo.' : 'Disable the ISP modem Wi-Fi (e.g. via HINT Control on T-Mobile G4SE) so only your Mesh broadcasts.',
      });
    }

    advEl.innerHTML = advice.length ? advice.map((a) => `
      <details class="tip-card ${a.cls}" open>
        <summary><span class="tip-title-wrap"><span class="pill ${a.pillCls}" style="font-size:10px;padding:2px 8px;">${a.pillLbl}</span><span>${a.title}</span></span></summary>
        <div class="tip-body"><div class="tip-desc">${a.desc}</div><div class="tip-action-box"><div class="tip-step-single">${a.act}</div></div></div>
      </details>`).join('') : `<div class="card-sub">${es ? 'Corre un diagnóstico en Inicio o toca Re-escanear para analizar los equipos de tu red.' : 'Run a scan on Home or click Rescan to analyze your LAN devices.'}</div>`;

    // Update filter chip labels & counts
    const fLabels = {
      all: `${es ? 'Todos' : 'All'} (${nTotal})`,
      bind: `${es ? 'Fijos / Bind' : 'Stationary / Bind'} (${nBind})`,
      iot: `IoT / 2.4 GHz (${nIot})`,
      media: `TV / Audio (${nMedia})`,
      mobile: `${es ? 'Móviles / PC' : 'Mobile / PC'} (${nMob})`,
    };
    document.querySelectorAll('#devFilterCats .gcat-btn').forEach((b) => {
      const k = b.getAttribute('data-dcat');
      const sp = b.querySelector('span');
      if (sp && fLabels[k]) sp.textContent = fLabels[k];
    });
    if ($('devSearchInput')) {
      $('devSearchInput').placeholder = es
        ? 'Buscar por IP, MAC o fabricante (ej. Sonos, Hue, Samsung...)'
        : 'Search by IP, MAC or vendor (e.g. Sonos, Hue, Samsung...)';
    }

    const q = (state.devQuery || '').trim().toLowerCase();
    const cat = state.devCat || 'all';
    const filtered = list.filter((d) => {
      if (cat === 'bind' && !isBind(d)) return false;
      if (cat === 'iot' && !isIot(d)) return false;
      if (cat === 'media' && !isMedia(d)) return false;
      if (cat === 'mobile' && !isMobile(d)) return false;
      if (!q) return true;
      return `${d.ip} ${d.mac} ${d.vendor} ${d.category}`.toLowerCase().includes(q);
    });

    tbEl.innerHTML = filtered.length ? filtered.map((d) => {
      const bandRec = /router|isp_gateway|iot_hub/i.test(d.category || '')
        ? 'Ethernet'
        : (isIot(d) ? '2.4 GHz (20 MHz)' : '5 GHz');
      const actRec = /router|isp_gateway/i.test(d.category || '')
        ? `<span class="pill info">${es ? 'Infraestructura' : 'Core Network'}</span>`
        : (isBind(d)
          ? `<span class="pill ok pill-ico">${ICONS.lock}<span>${es ? 'Fijar al nodo (Bind)' : 'Bind to nearest node'}</span></span>`
          : `<span class="pill pill-ico">${ICONS.phone}<span>${es ? 'Roaming libre (No fijar)' : 'Free roaming (Do not bind)'}</span></span>`);
      return `<tr><td class="mono">${d.ip}</td><td class="mono">${d.mac}</td><td><strong>${d.vendor}</strong></td><td><span class="pill">${bandRec}</span></td><td>${actRec}</td></tr>`;
    }).join('') : `<tr><td colspan="5" class="card-sub" style="text-align:center;padding:18px;">${es ? 'No hay equipos para este filtro. Toca Re-escanear.' : 'No matching devices. Click Rescan.'}</td></tr>`;
  }

  function renderRoomsView(es, planDown) {
    const grid = $('walkCardsGrid');
    const sumEl = $('walkSummaryBanner');
    const clrBtn = $('btnClearWalk');
    if (!grid) return;

    if ($('walkSubtitle')) {
      $('walkSubtitle').textContent = es
        ? 'Camina a cada cuarto, selecciónalo y toca Medir para encontrar puntos débiles.'
        : 'Walk to each room, select it, and tap Measure to spot weak Wi-Fi zones.';
    }
    if ($('inWalkRoom')) {
      $('inWalkRoom').placeholder = es ? 'Nombre del cuarto...' : 'Room name...';
    }
    if (clrBtn) clrBtn.style.display = state.roomTests.length ? 'inline-flex' : 'none';

    const list = state.roomTests || [];
    if (!list.length) {
      if (sumEl) sumEl.style.display = 'none';
      grid.innerHTML = `
        <div class="walk-empty-state">
          <svg class="ico" width="28" height="28" viewBox="0 0 24 24" fill="rgba(251,146,60,0.18)" stroke="#fb923c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <strong>${es ? 'Aún no has medido ningún cuarto' : 'No rooms measured yet'}</strong>
          <p>${es ? 'Elige un cuarto arriba y toca "Medir este cuarto" desde tu celular, tablet o laptop.' : 'Pick a room above and tap "Measure Room" from your phone, tablet, or laptop.'}</p>
        </div>`;
      return;
    }

    const isLt = state.theme === 'light';
    const maxDown = Math.max(...list.map((r) => r.downloadMbps || 0), 100);
    // Absolute, independent room grade (never shifts retroactively when other rooms are measured!)
    const gradeForRoom = (r) => {
      const down = r.downloadMbps || 0;
      const ping = r.idlePingMs ?? 40;
      const bloatF = String(r.bufferbloatGrade || '').startsWith('F');
      if (down < 12 || ping > 400) return { g: 'F', col: isLt ? '#dc2626' : '#f87171', lbl: es ? 'Crítica' : 'Poor' };
      if (down >= 120 && ping <= 65 && !bloatF) return { g: 'A', col: isLt ? '#059669' : '#34d399', lbl: es ? 'Excelente' : 'Great' };
      if (down >= 60 && ping <= 95 && !bloatF) return { g: 'B', col: isLt ? '#0d9488' : '#2dd4bf', lbl: es ? 'Buena' : 'Good' };
      if (down >= 25 && ping <= 160) return { g: 'C', col: isLt ? '#d97706' : '#fbbf24', lbl: es ? 'Regular' : 'Fair' };
      return { g: 'D', col: isLt ? '#ea580c' : '#fb923c', lbl: es ? 'Lenta' : 'Slow' };
    };

    const roomIconBadge = (name) => {
      const n = String(name || '').toLowerCase();
      if (/sala|living/.test(n)) return '<span class="room-ico-pill ri-cyan"><svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="12" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="19" x2="12" y2="21"/></svg></span>';
      if (/master|principal/.test(n)) return '<span class="room-ico-pill ri-violet"><svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="rgba(167,139,250,0.26)" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg></span>';
      if (/oficina|office|estudio|desk/.test(n)) return '<span class="room-ico-pill ri-green"><svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="rgba(52,211,153,0.24)" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/></svg></span>';
      if (/cocina|kitchen/.test(n)) return '<span class="room-ico-pill ri-amber"><svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1" fill="none"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/></svg></span>';
      if (/cuarto|bed|room|habit/.test(n)) return '<span class="room-ico-pill ri-pink"><svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="rgba(244,114,182,0.24)" stroke="#f472b6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22" fill="none"/></svg></span>';
      if (/patio|garaje|garage|parking|balc/.test(n)) return '<span class="room-ico-pill ri-orange"><svg class="ico ico-xs" width="13" height="13" viewBox="0 0 24 24" fill="rgba(251,146,60,0.28)" stroke="#fb923c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg></span>';
      return `<span class="room-ico-pill ri-cyan">${ICONS.pin}</span>`;
    };

    if (sumEl) {
      if (list.length >= 2) {
        const sorted = [...list].sort((a, b) => (b.downloadMbps || 0) - (a.downloadMbps || 0));
        const best = sorted[0];
        const worst = sorted[sorted.length - 1];
        const dropPct = best.downloadMbps > 0 ? Math.round(((best.downloadMbps - worst.downloadMbps) / best.downloadMbps) * 100) : 0;
        const tip = dropPct >= 40
          ? (es ? `Caída de -${dropPct}% en ${worst.room}: acerca un nodo Mesh o revisa si te conectaste en 2.4 GHz.` : `-${dropPct}% drop in ${worst.room}: move a Mesh node closer or check if on 2.4 GHz.`)
          : (es ? `Cobertura pareja entre cuartos (variación de ${dropPct}%).` : `Consistent coverage across rooms (${dropPct}% variance).`);
        const rankScale = Math.max(best.downloadMbps || 10, 50);
        const rankHtml = sorted.map((r) => {
          const rm = gradeForRoom(r);
          const wPct = Math.max(6, Math.min(100, Math.round(((r.downloadMbps || 0) / rankScale) * 100)));
          return `<div class="walk-rank-row"><span class="walk-rank-name" style="display:inline-flex;align-items:center;gap:7px;">${roomIconBadge(r.room)}<span style="overflow:hidden;text-overflow:ellipsis;">${r.room}</span></span><span class="walk-rank-track"><span class="walk-rank-fill" style="width:${wPct}%;background:${rm.col};"></span></span><span class="walk-rank-val mono">${r.downloadMbps}M</span></div>`;
        }).join('');
        sumEl.style.display = 'flex';
        sumEl.innerHTML = `
          <div class="walk-sum-top">
            <div class="walk-sum-stats">
              <span class="walk-sum-pill"><span class="dot-ind dot-ok"></span>${es ? 'Mejor' : 'Best'}: <strong>${best.room}</strong> (${best.downloadMbps}M)</span>
              <span class="walk-sum-pill"><span class="dot-ind ${dropPct >= 40 ? 'dot-bad' : 'dot-warn'}"></span>${es ? 'Más débil' : 'Weakest'}: <strong>${worst.room}</strong> (${worst.downloadMbps}M)</span>
            </div>
            <div class="walk-sum-tip">${tip}</div>
          </div>
          <div class="walk-rank-bars">${rankHtml}</div>`;
      } else {
        sumEl.style.display = 'flex';
        sumEl.innerHTML = `
          <div class="walk-sum-top">
            <div class="walk-sum-stats"><span class="walk-sum-pill"><span class="dot-ind dot-info"></span>${es ? '1 cuarto medido' : '1 room measured'}</span></div>
            <div class="walk-sum-tip">${es ? 'Camina a un segundo cuarto y mídelo para ver el ranking visual de tu casa.' : 'Walk to a second room and measure it to see your visual home coverage ranking.'}</div>
          </div>`;
      }
    }

    const sigBarsHtml = (g, col) => {
      const lit = g === 'A' ? 4 : (g === 'B' ? 3 : (g === 'C' ? 2 : 1));
      return `<span class="sig-bars" aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i style="${n <= lit ? `background:${col};` : ''}"></i>`).join('')}</span>`;
    };

    grid.innerHTML = list.map((r, idx) => {
      const m = gradeForRoom(r);
      const pctBar = Math.max(8, Math.min(100, Math.round(((r.downloadMbps || 0) / maxDown) * 100)));
      const bgPill = isLt ? `${m.col}1c` : `${m.col}22`;
      const tv4k = (r.downloadMbps || 0) >= 25 ? 'ok' : ((r.downloadMbps || 0) >= 12 ? 'warn' : 'bad');
      const calls = (r.uploadMbps || 0) >= 5 && (r.idlePingMs ?? 50) <= 120 ? 'ok' : ((r.uploadMbps || 0) >= 2 && (r.idlePingMs ?? 50) <= 200 ? 'warn' : 'bad');
      const gaming = (r.idlePingMs ?? 99) <= 55 && !String(r.bufferbloatGrade || '').match(/^[DF]/) ? 'ok' : ((r.idlePingMs ?? 99) <= 100 ? 'warn' : 'bad');
      const ico = (s) => s === 'ok' ? '✓' : (s === 'warn' ? '!' : '✕');
      return `
        <div class="walk-room-card">
          <div class="walk-rc-top">
            <div class="walk-rc-title">${roomIconBadge(r.room)}<span>${r.room}</span>${sigBarsHtml(m.g, m.col)}</div>
            <div class="walk-rc-right">
              <span class="cat-score-pill" style="background:${bgPill};border-color:${m.col}66;color:${m.col};"><strong>${m.g}</strong> · ${m.lbl}</span>
              <button class="walk-rc-del" data-del-room="${idx}" type="button" title="${es ? 'Quitar' : 'Remove'}">×</button>
            </div>
          </div>
          <div class="walk-rc-bar"><span style="width:${pctBar}%;background:${m.col};"></span></div>
          <div class="walk-rc-kpis">
            <div class="walk-rc-kpi"><small>${es ? 'Bajada' : 'Down'}</small><strong>${r.downloadMbps}M</strong></div>
            <div class="walk-rc-kpi"><small>${es ? 'Subida' : 'Up'}</small><strong>${r.uploadMbps}M</strong></div>
            <div class="walk-rc-kpi"><small>Ping</small><strong>${r.idlePingMs ?? '-'}ms</strong></div>
            <div class="walk-rc-kpi"><small>Bloat</small><strong>${r.bufferbloatGrade || '-'}</strong></div>
          </div>
          <div class="walk-rc-ready">
            <span class="walk-ready-pill ${tv4k}">${ico(tv4k)} TV 4K</span>
            <span class="walk-ready-pill ${calls}">${ico(calls)} ${es ? 'Videollamadas' : 'Video Calls'}</span>
            <span class="walk-ready-pill ${gaming}">${ico(gaming)} Gaming</span>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-del-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-del-room'));
        if (!Number.isNaN(i)) { state.roomTests.splice(i, 1); renderAll(); }
      });
    });
  }

  function renderStabilityCard(es) {
    const el = $('stabilityResultCard');
    if (!el) return;
    const st = state.stability;
    if (!st || state.running) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    const isLt = state.theme === 'light';
    const col = st.grade === 'A' ? (isLt ? '#059669' : '#34d399')
      : (st.grade === 'B' ? (isLt ? '#0d9488' : '#2dd4bf')
        : (st.grade === 'C' ? (isLt ? '#d97706' : '#fbbf24')
          : (st.grade === 'D' ? (isLt ? '#ea580c' : '#fb923c') : (isLt ? '#dc2626' : '#f87171'))));
    const pillBg = isLt ? `${col}1c` : `${col}22`;
    const callsOk = st.lossPct <= 1 && st.jitterMs <= 20 && st.maxMs <= 160;
    const gameOk = st.lossPct === 0 && st.jitterMs <= 12 && st.avgMs <= 55;

    const samples = st.samples || [];
    const maxY = Math.max(100, ...samples.map((x) => x || 0));
    const w = 520, h = 68;
    const pts = samples.map((v, i) => {
      const x = samples.length > 1 ? (i / (samples.length - 1)) * w : w / 2;
      const y = v === null ? 4 : h - Math.max(4, Math.min(h - 4, (v / maxY) * (h - 8)));
      return { x, y, v };
    });
    const pathD = pts.filter((p) => p.v !== null).map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dropDots = pts.filter((p) => p.v === null).map((p) => `<circle cx="${p.x.toFixed(1)}" cy="8" r="3.5" fill="#f87171"/>`).join('');

    el.innerHTML = `
      <div class="stab-head">
        <div class="card-title-row">
          <span class="card-ico-badge cib-violet">${ICONS.ping}</span>
          <h2>${es ? 'Test de Estabilidad (30s)' : '30s Stability Test'}</h2>
          <span class="cat-score-pill" style="background:${pillBg};border-color:${col}66;color:${col};"><strong>${es ? 'Grado' : 'Grade'} ${st.grade}</strong></span>
        </div>
        <div class="stab-badges">
          <span class="pill ${callsOk ? 'ok' : 'warn'}">${es ? 'Videollamadas' : 'Video Calls'}: ${callsOk ? 'OK' : (es ? 'Picos' : 'Spikes')}</span>
          <span class="pill ${gameOk ? 'ok' : 'warn'}">Gaming: ${gameOk ? 'OK' : (es ? 'Variable' : 'Variable')}</span>
          <span class="pill">${st.totalCount} ${es ? 'muestras' : 'samples'}</span>
        </div>
      </div>
      <div class="stab-kpi-row">
        <div class="stab-kpi"><small>${es ? 'Ping Promedio' : 'Avg Ping'}</small><strong>${st.avgMs} ms</strong></div>
        <div class="stab-kpi"><small>Jitter</small><strong>±${st.jitterMs} ms</strong></div>
        <div class="stab-kpi"><small>${es ? 'Pico Máximo' : 'Max Spike'}</small><strong>${st.maxMs} ms</strong></div>
        <div class="stab-kpi"><small>${es ? 'Pérdida / Cortes' : 'Packet Loss'}</small><strong style="color:${st.lossPct > 0 ? '#f87171' : col};">${st.lossPct}%</strong></div>
      </div>
      <div class="stab-timeline-box">
        <div class="stab-timeline-head">
          <span>${es ? 'Línea de latencia (30s)' : 'Latency timeline (30s)'}</span>
          <span>Min ${st.minMs} ms · Max ${st.maxMs} ms</span>
        </div>
        <svg viewBox="0 0 ${w} ${h}" width="100%" height="68" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1="${h * 0.5}" x2="${w}" y2="${h * 0.5}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="4 4"/>
          <path d="${pathD}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          ${dropDots}
        </svg>
      </div>`;
  }

  async function runStabilityTest() {
    if (state.running) {
      if (state.stabilityRunning) stopActiveRun();
      return;
    }
    const es = state.lang === 'es';
    const myToken = ++activeRunToken;
    state.running = true;
    state.stabilityRunning = true;
    const stabBtn = $('btnRunStability');
    if (stabBtn) stabBtn.classList.add('is-running');
    if ($('btnRunStabilityLbl')) $('btnRunStabilityLbl').textContent = es ? 'Detener 30s' : 'Stop 30s';
    setControlsLocked(true);
    $('btnRunFull').classList.add('scanning');
    $('orbIco').innerHTML = STOP_SVG;
    $('orbLabel').textContent = es ? 'DETENER' : 'STOP';
    resetLiveTelemetry('cloudflare');
    setLiveVisualState('running');
    $('resultSummaryCard').style.display = 'none';
    if ($('stabilityResultCard')) $('stabilityResultCard').style.display = 'none';

    const samples = [];
    let dropped = 0;
    const totalProbes = 38;
    const startedAt = Date.now();
    const durationMs = 30000;

    try {
      for (let i = 0; i < totalProbes; i++) {
        if (activeRunToken !== myToken) break;
        const elapsed = Date.now() - startedAt;
        if (elapsed >= durationMs) break;
        const remSec = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));
        const pct = Math.min(99, Math.round((elapsed / durationMs) * 100));
        setLiveProgress(es ? `Midiendo estabilidad... ${remSec}s restantes` : `Measuring stability... ${remSec}s left`, pct, 'running');

        const t0 = performance.now();
        let ms = null;
        try {
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), 2200);
          await fetch(`https://speed.cloudflare.com/__down?bytes=0&t=${Date.now()}_${i}`, { cache: 'no-store', signal: ac.signal });
          clearTimeout(timer);
          ms = Math.round(performance.now() - t0);
        } catch {
          dropped += 1;
          ms = null;
        }
        samples.push(ms);
        if (ms !== null) {
          updateLiveTelemetry('ping', { pingMs: ms, sample: ms, activeServer: `Cloudflare · ${remSec}s`, serverKey: 'cloudflare' });
        }
        const waitMs = Math.max(120, 760 - (performance.now() - t0));
        await new Promise((r) => setTimeout(r, waitMs));
      }

      if (activeRunToken === myToken && samples.length >= 4) {
        const valid = samples.filter((v) => v !== null);
        const avgMs = valid.length ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length) : 0;
        const minMs = valid.length ? Math.min(...valid) : 0;
        const maxMs = valid.length ? Math.max(...valid) : 0;
        let jitSum = 0;
        for (let j = 1; j < valid.length; j++) jitSum += Math.abs(valid[j] - valid[j - 1]);
        const jitterMs = valid.length > 1 ? +(jitSum / (valid.length - 1)).toFixed(1) : 0;
        const lossPct = +(dropped / samples.length * 100).toFixed(1);
        const spikes = valid.filter((v) => v > Math.max(120, avgMs * 2.2)).length;
        let grade = 'A';
        if (lossPct >= 5 || jitterMs > 45 || spikes >= 6) grade = 'F';
        else if (lossPct >= 2 || jitterMs > 28 || spikes >= 4) grade = 'D';
        else if (lossPct > 0 || jitterMs > 16 || spikes >= 2) grade = 'C';
        else if (jitterMs > 8 || avgMs > 55) grade = 'B';

        state.stability = {
          timestamp: new Date().toISOString(),
          totalCount: samples.length,
          dropped, lossPct, avgMs, minMs, maxMs, jitterMs, spikes, grade, samples,
        };
      }
    } finally {
      if (activeRunToken === myToken) {
        state.running = false;
        state.stabilityRunning = false;
        setControlsLocked(false);
        $('btnRunFull').classList.remove('scanning');
        $('orbIco').innerHTML = PLAY_SVG;
        $('orbLabel').textContent = T().orbStart;
        $('liveBar').classList.remove('show');
        if (stabBtn) stabBtn.classList.remove('is-running');
        if ($('btnRunStabilityLbl')) $('btnRunStabilityLbl').textContent = es ? 'Estabilidad 30s' : '30s Stability';
        renderAll();
        if ($('stabilityResultCard') && state.stability) {
          $('stabilityResultCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }
  }

  function exportExecutivePdf() {
    const es = state.lang === 'es';
    const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
    const sp = state.speed || {};
    const sys = state.system || {};
    const w = sys.wifi || {};
    const modeLbl = state.online ? 'Local Studio' : 'Web App';
    const dateStr = new Date().toLocaleString();
    const topDos = (analysis.dos || []).slice(0, 3);
    const rooms = state.roomTests || [];
    const st = state.stability;

    const html = `<!doctype html><html lang="${state.lang}"><head><meta charset="utf-8"/><title>NetPulse Executive Report</title>
<style>
  @page { size: letter; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 18px; background: #fff; font-size: 12.5px; line-height: 1.45; }
  .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0ea5e9; padding-bottom: 10px; margin-bottom: 16px; }
  .brand { font-size: 20px; font-weight: 800; color: #0f172a; }
  .brand small { display: block; font-size: 11px; font-weight: 600; color: #64748b; }
  .meta { text-align: right; font-size: 11px; color: #475569; }
  .hero { display: grid; grid-template-columns: 140px 1fr; gap: 14px; margin-bottom: 16px; }
  .score-box { border: 2px solid #0ea5e9; border-radius: 12px; padding: 14px; text-align: center; background: #f0f9ff; }
  .score-num { font-size: 36px; font-weight: 800; color: #0369a1; line-height: 1; }
  .score-g { font-size: 13px; font-weight: 700; margin-top: 4px; color: #0f172a; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; background: #f8fafc; }
  .kpi small { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
  .kpi strong { display: block; font-size: 18px; margin-top: 3px; }
  h3 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; color: #0369a1; margin: 14px 0 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  .cat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .cat { border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; }
  .cat b { float: right; color: #0369a1; }
  .tip { border-left: 3px solid #0ea5e9; background: #f8fafc; padding: 8px 10px; margin-bottom: 7px; border-radius: 0 8px 8px 0; }
  .tip strong { display: block; font-size: 12.5px; margin-bottom: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; }
  .foot { margin-top: 16px; font-size: 10.5px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
</style></head><body>
  <div class="head">
    <div class="brand">NetPulse <small>${es ? 'Reporte Ejecutivo de Red' : 'Executive Network Report'} · ${modeLbl} ${APP_VERSION}</small></div>
    <div class="meta">${dateStr}<br/>${w.connected ? `${w.generation || 'Wi-Fi'} · ${w.band || ''} · ${w.signalPct || ''}%` : (sys.hostname || 'Web Client')}</div>
  </div>
  <div class="hero">
    <div class="score-box"><div class="score-num">${analysis.overall}</div><div class="score-g">${es ? 'Grado' : 'Grade'} ${analysis.grade}</div></div>
    <div class="kpi-grid">
      <div class="kpi"><small>${es ? 'Descarga' : 'Download'}</small><strong>${sp.downloadMbps ?? '-'} Mbps</strong></div>
      <div class="kpi"><small>${es ? 'Subida' : 'Upload'}</small><strong>${sp.uploadMbps ?? '-'} Mbps</strong></div>
      <div class="kpi"><small>${es ? 'Latencia' : 'Latency'}</small><strong>${sp.idlePingMs ?? '-'} ms</strong></div>
      <div class="kpi"><small>${es ? 'Estabilidad' : 'Stability'}</small><strong>${sp.bufferbloatGrade || '-'} (+${sp.bufferbloatDeltaMs ?? 0}ms)</strong></div>
    </div>
  </div>
  <h3>${es ? 'Desglose por Categoría' : 'Category Breakdown'}</h3>
  <div class="cat-row">${analysis.categories.map((c) => `<div class="cat"><span>${c.id.toUpperCase()}</span><b>${c.score}/100</b><div style="font-size:10.5px;color:#64748b;margin-top:2px;">${c.note}</div></div>`).join('')}</div>
  ${st ? `<h3>${es ? 'Test de Estabilidad (30s)' : '30s Stability Test'}</h3><p style="margin:0 0 6px;"><strong>${es ? 'Grado' : 'Grade'} ${st.grade}</strong> · Avg ${st.avgMs} ms · Jitter ±${st.jitterMs} ms · Max ${st.maxMs} ms · ${es ? 'Pérdida' : 'Loss'} ${st.lossPct}%</p>` : ''}
  ${rooms.length ? `<h3>${es ? 'Cobertura por Cuartos' : 'Room Coverage'}</h3><table><thead><tr><th>${es ? 'Cuarto' : 'Room'}</th><th>Down</th><th>Up</th><th>Ping</th><th>Bloat</th></tr></thead><tbody>${rooms.map((r) => `<tr><td><strong>${r.room}</strong></td><td>${r.downloadMbps} Mbps</td><td>${r.uploadMbps} Mbps</td><td>${r.idlePingMs ?? '-'} ms</td><td>${r.bufferbloatGrade || '-'}</td></tr>`).join('')}</tbody></table>` : ''}
  <h3>${es ? 'Top 3 Acciones Prioritarias' : 'Top 3 Priority Actions'}</h3>
  ${topDos.length ? topDos.map((d, i) => `<div class="tip"><strong>${i + 1}. ${d.title}</strong><div>${d.action || d.desc}</div></div>`).join('') : `<p>${es ? 'Tu red está en excelente estado; no se detectaron problemas urgentes.' : 'Your network looks healthy; no urgent issues detected.'}</p>`}
  <div class="foot">NetPulse Studio ${APP_VERSION} · https://gjp21.github.io/netpulse-app/</div>
  <script>window.onload = () => { setTimeout(() => window.print(), 250); };</script>
</body></html>`;

    const win = window.open('', '_blank', 'width=900,height=760');
    if (win) { win.document.open(); win.document.write(html); win.document.close(); }
    else { window.print(); }
  }

  function renderAll() {
    const t = T();
    const es = state.lang === 'es';
    const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
    // Only reveal final Score Card once Speedtest actually completed AND we are not mid-scan!
    const hasCompleteResult = !state.running && !!state.speed;
    $('view-home').classList.toggle('has-results', hasCompleteResult || state.running);
    if (!state.running) {
      $('liveTelemetryCard').classList.remove('mode-stability');
      $('liveTelemetryCard').style.display = 'none';
    }

    $('resultSummaryCard').style.display = hasCompleteResult ? 'flex' : 'none';
    $('accTechSummary').style.display = hasCompleteResult ? 'block' : 'none';

    const gradeLetter = (analysis.grade || 'F').charAt(0);
    const gradeDesc = gradeLetter === 'A' ? t.gradeExcellent : (gradeLetter === 'B' ? t.gradeGood : (gradeLetter === 'C' ? t.gradeFair : t.gradePoor));
    const catLabels = { speed: t.catSpeed, latency: t.catLatency, dns: t.catDns, wifi: t.catWifi, hygiene: t.catHygiene, future: t.catFuture };
    window.NetPulseCharts.renderRadar($('radarWrap'), analysis.categories, catLabels);
    const catWeights = { speed: '24%', latency: '24%', wifi: '18%', dns: '14%', hygiene: '12%', future: '8%' };
    const catIcons = { speed: ICONS.down, latency: ICONS.ping, dns: ICONS.globe, wifi: ICONS.wifi, hygiene: ICONS.layers, future: ICONS.sliders };
    const isLtCat = state.theme === 'light';
    const catColHex = (s) => s >= 86 ? (isLtCat ? '#059669' : '#34d399') : (s >= 70 ? (isLtCat ? '#0d9488' : '#2dd4bf') : (s >= 60 ? (isLtCat ? '#d97706' : '#fbbf24') : (s >= 48 ? (isLtCat ? '#ea580c' : '#fb923c') : (isLtCat ? '#dc2626' : '#f87171'))));
    $('catGrid').innerHTML = analysis.categories.map((c) => {
      const col = catColHex(c.score);
      const pillBg = isLtCat ? `${col}1c` : `${col}22`;
      return `<div class="cat-card"><div class="cat-top"><strong class="cat-name">${catIcons[c.id] || ''}<span>${catLabels[c.id]}</span><span class="cat-wt">${catWeights[c.id] || ''}</span></strong><span class="cat-score-pill" style="background:${pillBg};border-color:${col}66;color:${col};"><strong>${c.score}</strong><span class="cat-score-den">/100</span></span></div><div class="cat-bar"><span style="width:${c.score}%;background:${col};"></span></div><div class="cat-note">${c.note}</div></div>`;
    }).join('');

    const sp = state.speed;
    // Prominent Visual Score Ring + Grade Hero right inside Summary (5 distinct colors: A=Green, B=Cyan, C=Amber, D=Orange, F=Red)
    const shTile = $('summaryScoreHero');
    const isLt = state.theme === 'light';
    const shColor = gradeLetter === 'A'
      ? (isLt ? '#059669' : '#34d399')
      : (gradeLetter === 'B'
        ? (isLt ? '#0d9488' : '#2dd4bf')
        : (gradeLetter === 'C'
          ? (isLt ? '#d97706' : '#fbbf24')
          : (gradeLetter === 'D' ? (isLt ? '#ea580c' : '#fb923c') : (isLt ? '#dc2626' : '#f87171'))));
    const shCls = gradeLetter === 'A' ? 'sh-ok' : (gradeLetter === 'B' ? 'sh-cyan' : (gradeLetter === 'C' ? 'sh-warn' : (gradeLetter === 'D' ? 'sh-orange' : 'sh-bad')));
    const shCirc = 169.65; // 2 * PI * 27
    const shOff = (shCirc * (1 - Math.max(0, Math.min(100, analysis.overall)) / 100)).toFixed(2);
    shTile.className = `score-hero-tile ${shCls}`;
    shTile.innerHTML = `
      <div class="sh-ring-wrap">
        <svg class="sh-ring-svg" width="66" height="66" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="none" stroke="${isLt ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.18)'}" stroke-width="5.5" />
          <circle cx="32" cy="32" r="27" fill="none" stroke="${shColor}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${shCirc}" stroke-dashoffset="${shOff}" style="filter:drop-shadow(0 0 4px ${shColor}55);" />
        </svg>
        <span class="sh-num" style="color:${shColor};">${analysis.overall}</span>
      </div>
      <div class="sh-meta">
        <div class="sh-grade" style="color:${shColor};">${es ? 'Grado' : 'Grade'} ${analysis.grade}</div>
        <div class="sh-desc">${gradeDesc}</div>
      </div>`;

    if (sp) {
      const pKey = sp.provider || 'cloudflare';
      const ts = sp.timestamp ? new Date(sp.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      const runLbl = `${sp.providerLabel || 'Cloudflare Speed'}${sp.serverColo ? ' · ' + sp.serverColo : ''}${ts ? ' · ' + ts : ''}`;
      $('speedProviderBadge').innerHTML = `${providerIconSvg(pKey)}<span>${runLbl}</span>`;
      $('techRunBadge').innerHTML = `${providerIconSvg(pKey)}<span>${sp.providerLabel || 'Cloudflare'}${ts ? ' · ' + ts : ''}</span>`;
      const planDown = analysis.roi.planDown || 500;
      const pctPlan = Math.min(130, Math.round(((sp.downloadMbps || 0) / Math.max(10, planDown)) * 100));
      const downUse = sp.downloadMbps >= 100
        ? (es ? '4+ TVs 4K' : '4+ 4K TVs')
        : (sp.downloadMbps >= 50 ? (es ? '2–3 TVs 4K' : '2–3 4K TVs') : (sp.downloadMbps >= 25 ? (es ? '1 TV 4K' : '1 4K TV') : (es ? 'Solo HD básico' : 'Basic HD only')));
      const downTag = sp.downloadMbps >= 100
        ? { cls: 'ms-ok', lbl: es ? 'Rápida' : 'Fast' }
        : (sp.downloadMbps >= 50 ? { cls: 'ms-teal', lbl: es ? 'Buena' : 'Good' } : (sp.downloadMbps >= 25 ? { cls: 'ms-warn', lbl: es ? 'Media' : 'Fair' } : { cls: 'ms-bad', lbl: es ? 'Lenta' : 'Slow' }));
      const upUse = sp.uploadMbps >= 25
        ? (es ? '4+ llamadas / backups' : '4+ calls & backups')
        : (sp.uploadMbps >= 10 ? (es ? '2+ videollamadas' : '2+ video calls') : (es ? 'Subida ajustada' : 'Tight upload'));
      const upTag = sp.uploadMbps >= 25
        ? { cls: 'ms-ok', lbl: es ? 'Excelente' : 'Great' }
        : (sp.uploadMbps >= 10 ? { cls: 'ms-teal', lbl: es ? 'Buena' : 'Good' } : { cls: 'ms-orange', lbl: es ? 'Baja' : 'Low' });
      const pingCtx = (sp.idlePingMs || 0) <= 30
        ? (es ? 'Ideal gaming y llamadas' : 'Great for gaming & calls')
        : ((sp.idlePingMs || 0) <= 65 ? (es ? 'Respuesta normal' : 'Normal response') : (es ? 'Retraso perceptible' : 'Noticeable delay'));
      const pingTag = (sp.idlePingMs || 0) <= 30
        ? { cls: 'ms-ok', lbl: es ? 'Baja' : 'Low' }
        : ((sp.idlePingMs || 0) <= 65 ? { cls: 'ms-teal', lbl: 'OK' } : ((sp.idlePingMs || 0) <= 110 ? { cls: 'ms-warn', lbl: es ? 'Media' : 'Mid' } : { cls: 'ms-bad', lbl: es ? 'Alta' : 'High' }));
      const bLet = (sp.bufferbloatGrade || 'F').charAt(0);
      const bloatCol = bLet === 'A' ? (isLt ? '#059669' : '#34d399') : (bLet === 'B' ? (isLt ? '#0d9488' : '#2dd4bf') : (bLet === 'C' ? (isLt ? '#d97706' : '#fbbf24') : (bLet === 'D' ? (isLt ? '#ea580c' : '#fb923c') : (isLt ? '#dc2626' : '#f87171'))));
      const bloatTag = bLet === 'A'
        ? { cls: 'ms-ok', lbl: es ? 'Fluida' : 'Smooth' }
        : (bLet === 'B' ? { cls: 'ms-teal', lbl: es ? 'Buena' : 'Good' } : (bLet === 'C' ? { cls: 'ms-warn', lbl: es ? 'Regular' : 'Fair' } : (bLet === 'D' ? { cls: 'ms-orange', lbl: es ? 'Con lag' : 'Laggy' } : { cls: 'ms-bad', lbl: es ? 'Crítica' : 'Poor' })));
      const bloatCtx = (sp.bufferbloatDeltaMs || 0) <= 45
        ? (es ? 'Sin lag bajo carga' : 'Smooth under load')
        : ((sp.bufferbloatDeltaMs || 0) <= 140 ? (es ? 'Lag leve bajo carga' : 'Mild lag under load') : (es ? 'Pico de lag bajo carga' : 'Lag spike under load'));

      $('summaryQuickPills').innerHTML = `
        <span class="mpill mpill-down">
          <span class="mpill-top"><small class="mpill-lbl">${ICONS.down}<span>${t.kpiDown}</span></small><span class="mpill-status ${downTag.cls}">${downTag.lbl}</span></span>
          <span class="mpill-val">${sp.downloadMbps}<em class="mpill-unit">Mbps</em></span>
          <span class="mpill-ctx">${pctPlan}% ${es ? 'de' : 'of'} ${planDown}M · ${downUse}</span>
        </span>
        <span class="mpill mpill-up">
          <span class="mpill-top"><small class="mpill-lbl">${ICONS.up}<span>${t.kpiUp}</span></small><span class="mpill-status ${upTag.cls}">${upTag.lbl}</span></span>
          <span class="mpill-val">${sp.uploadMbps}<em class="mpill-unit">Mbps</em></span>
          <span class="mpill-ctx">${upUse}</span>
        </span>
        <span class="mpill mpill-ping">
          <span class="mpill-top"><small class="mpill-lbl">${ICONS.ping}<span>${t.kpiPing}</span></small><span class="mpill-status ${pingTag.cls}">${pingTag.lbl}</span></span>
          <span class="mpill-val">${sp.idlePingMs ?? '-'}<em class="mpill-unit">ms</em>${sp.jitterMs !== undefined ? `<em class="mpill-sub">±${sp.jitterMs}</em>` : ''}</span>
          <span class="mpill-ctx">${pingCtx}</span>
        </span>
        <span class="mpill ${bloatPillClass(sp.bufferbloatGrade)}">
          <span class="mpill-top"><small class="mpill-lbl">${ICONS.bloatColored(bloatCol)}<span>${t.kpiBloat}</span></small><span class="mpill-status ${bloatTag.cls}">${bloatTag.lbl}</span></span>
          <span class="mpill-val" style="color:${bloatCol};">${sp.bufferbloatGrade || '-'}${sp.bufferbloatDeltaMs !== undefined ? `<em class="mpill-sub">+${sp.bufferbloatDeltaMs}ms</em>` : ''}</span>
          <span class="mpill-ctx">${bloatCtx}</span>
        </span>
      `;
    } else {
      $('speedProviderBadge').innerHTML = '';
      $('techRunBadge').innerHTML = '';
      $('summaryQuickPills').innerHTML = '';
    }

    // Highlight Tips nav tab with live count badge whenever tips are ready
    const nTips = hasCompleteResult ? (analysis.dos || []).length : 0;
    const navBadge = $('navTipsBadge');
    const mnavBadge = $('mnavTipsBadge');
    if (navBadge) { navBadge.textContent = nTips; navBadge.style.display = nTips > 0 ? 'inline-flex' : 'none'; }
    if (mnavBadge) { mnavBadge.textContent = nTips; mnavBadge.style.display = nTips > 0 ? 'inline-block' : 'none'; }
    document.querySelectorAll('.nav-tips').forEach((el) => el.classList.toggle('has-tips', nTips > 0));

    const cmpBox = $('providerCompareBox');
    if (cmpBox) cmpBox.style.display = 'none';

    // Collapsible Recent Run History (AFTER Technical Drill-Down; click any run to inspect its Summary & Drill-Down!)
    const hist = state.runHistory || [];
    $('accRunHistory').style.display = (!state.running && hist.length > 0) ? 'block' : 'none';
    $('runHistorySummary').textContent = es ? `Historial de pruebas recientes (${hist.length})` : `Recent test history (${hist.length})`;
    if ($('customRoomChipLbl')) $('customRoomChipLbl').textContent = es ? '+ Otro' : '+ Custom';
    if ($('btnRunWalkLbl') && !$('btnRunWalk').disabled) {
      const cur = ($('inWalkRoom') ? $('inWalkRoom').value.trim() : '') || (es ? 'Sala' : 'Living Room');
      $('btnRunWalkLbl').textContent = es ? `Medir ${cur}` : `Measure ${cur}`;
    }
    if ($('histHintText')) {
      $('histHintText').textContent = es
        ? 'Toca cualquier prueba para cargar su resumen y detalle técnico.'
        : 'Click any past run to view its summary and technical drill-down.';
    }
    const activeTs = sp && sp.timestamp ? sp.timestamp : '';
    $('runHistoryList').innerHTML = hist.map((r, idx) => {
      const isViewing = r.speedSnap && r.speedSnap.timestamp && r.speedSnap.timestamp === activeTs;
      const badge = isViewing ? (es ? 'Viendo' : 'Viewing') : (idx === 0 ? (es ? 'Más reciente' : 'Latest') : `#${hist.length - idx}`);
      return renderRunCard(r, isViewing, badge, false, idx);
    }).join('');
    $('runHistoryList').querySelectorAll('[data-hist-idx]').forEach((card) => {
      card.addEventListener('click', () => {
        const idx = Number(card.getAttribute('data-hist-idx'));
        const entry = state.runHistory[idx];
        if (!entry) return;
        state.speed = entry.speedSnap ? JSON.parse(JSON.stringify(entry.speedSnap)) : {
          timestamp: new Date().toISOString(),
          provider: entry.provider,
          providerLabel: entry.label,
          downloadMbps: entry.down,
          uploadMbps: entry.up,
          idlePingMs: entry.ping,
          jitterMs: 0,
          loadedDownPingMs: (entry.ping || 0) + (entry.bloatDelta || 0),
          loadedUpPingMs: (entry.ping || 0) + (entry.bloatDelta || 0),
          bufferbloatDeltaMs: entry.bloatDelta || 0,
          bufferbloatGrade: entry.bloat || 'B',
          serverColo: entry.colo || '',
        };
        renderAll();
        $('resultSummaryCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    window.NetPulseCharts.renderBufferbloatChart($('bloatChart'), sp, state.lang);

    // Symmetrical 3-Column Health Drill-Down Pills with Icons + Status Dots
    const wifiCat = analysis.categories.find((c) => c.id === 'wifi');
    const roiDotCls = analysis.roi.status === 'balanced' ? 'dot-ok' : (analysis.roi.status === 'overpaying' ? 'dot-warn' : 'dot-bad');
    const highFixes = analysis.dos.filter((d) => d.priority === 'high').length;
    const hpEl = $('healthPills');
    if (hpEl) {
      hpEl.innerHTML = `
        <button class="health-pill" data-jump-pill="plan" type="button"><span class="dot-ind ${roiDotCls}"></span>${ICONS.plan}<span>${es ? 'Plan ISP' : 'ISP Plan'}</span></button>
        <button class="health-pill" data-jump-pill="walk" type="button"><span class="dot-ind ${dotClass(wifiCat ? wifiCat.score : 80)}"></span>${ICONS.pin}<span>${es ? 'Wi-Fi / Cuartos' : 'Wi-Fi / Rooms'}</span></button>
        <button class="health-pill" data-jump-pill="tips" type="button"><span class="dot-ind ${highFixes ? 'dot-bad' : 'dot-ok'}"></span>${ICONS.check}<span>${analysis.dos.length} ${es ? (analysis.dos.length === 1 ? 'Consejo' : 'Consejos') : (analysis.dos.length === 1 ? 'Tip' : 'Tips')}</span></button>
      `;
      hpEl.querySelectorAll('[data-jump-pill]').forEach((b) => {
        b.addEventListener('click', () => switchView(b.getAttribute('data-jump-pill')));
      });
    }

    if (state.system) {
      const sys = state.system; const w = sys.wifi || {};
      const hostLbl = sys.hostname === 'Browser-Client' ? (es ? 'Navegador Web' : 'Web Browser') : sys.hostname;
      const wifiPill = w.connected
        ? `<span class="pill pill-ico">${ICONS.wifi}<span>${w.generation.replace(/\s*\([^)]*\)/, '')} · ${w.band} · ${w.signalPct}%</span></span>`
        : `<span class="pill pill-ico">${ICONS.layers}<span>Ethernet</span></span>`;
      const gwPill = sys.gateway ? `<span class="pill pill-ico">${ICONS.globe}<span>GW ${sys.gateway}</span></span>` : '';
      $('sysSummary').innerHTML = `
        <span class="pill pill-ico">${ICONS.phone}<span>${hostLbl}</span></span>
        ${wifiPill}${gwPill}
      `;
    }

    // Update bilingual labels on Export menu & 30s Stability pill
    if ($('btnExportMenuLbl')) $('btnExportMenuLbl').textContent = es ? 'Exportar' : 'Export';
    if ($('expAiSub')) $('expAiSub').textContent = es ? 'Reporte técnico para ChatGPT / Claude / Gemini' : 'Technical bundle for ChatGPT / Claude / Gemini';
    if ($('expPdfTitle')) $('expPdfTitle').textContent = es ? 'Reporte Ejecutivo (PDF)' : 'Executive Report (PDF)';
    if ($('expPdfSub')) $('expPdfSub').textContent = es ? 'Resumen limpio de 1 página para compartir' : 'Clean 1-page printable summary';
    if ($('btnRunStabilityLbl') && !state.stabilityRunning) $('btnRunStabilityLbl').textContent = es ? 'Estabilidad 30s' : '30s Stability';

    // 30s Stability Card + Clean Visual Rooms View
    renderStabilityCard(es);
    renderRoomsView(es, analysis.roi.planDown);

    // Plan ROI
    const roi = analysis.roi;
    $('statPaid').textContent = `${roi.planDown}M`;
    $('statNeed').textContent = `~${roi.neededDown}M`;
    $('statGot').textContent = roi.measuredDown !== null ? `${Math.round(roi.measuredDown)}M` : '--';
    $('statGot').className = roi.measuredDown === null ? '' : (roi.utilDownPct >= 65 ? 'c-ok' : (roi.utilDownPct >= 40 ? 'c-warn' : 'c-bad'));

    const shortRoi = roi.status === 'overpaying'
      ? (es ? `Plan sobrado · Ahorra ~$${roi.estMonthlySavings}/m` : `Overpaying · Save ~$${roi.estMonthlySavings}/mo`)
      : roi.status === 'wifi_bottleneck'
        ? (es ? `Límite Wi-Fi (${roi.utilDownPct}% del plan)` : `Wi-Fi Bottleneck (${roi.utilDownPct}%)`)
        : roi.status === 'isp_underdelivering'
          ? (es ? `ISP bajo (${roi.utilDownPct}% contratado)` : `Low ISP Delivery (${roi.utilDownPct}%)`)
          : roi.status === 'upload_tight'
            ? (es ? 'Subida ajustada' : 'Tight Upload')
            : (es ? 'Plan bien equilibrado' : 'Well-Balanced Plan');

    $('roiBadge').innerHTML = `
      <span class="verdict-left"><span class="dot-ind ${roiDotCls}"></span>${ICONS.plan}<span>${shortRoi}</span></span>
      <span class="pill info pill-ico">${ICONS.award}<span>${es ? 'Ideal' : 'Ideal'}: ${roi.idealTier}–500M</span></span>`;
    const ispModeHint = roi.ispType === '5g'
      ? (es ? 'Modo 5G Home activo: la velocidad varía en hora pico (QCI 9) y los consejos desactivan QoS automático.' : '5G Home mode active: speeds vary during peak hours (QCI 9) and tips disable auto-QoS.')
      : (roi.ispType === 'starlink'
        ? (es ? 'Modo Starlink activo: latencia satelital variable (~25–60 ms).' : 'Starlink mode active: variable satellite latency (~25–60 ms).')
        : (es ? 'Modo Fiber / Cable activo: velocidad estable 24/7 y consejos optimizados con QoS/SQM.' : 'Fiber / Cable mode active: steady 24/7 throughput and QoS/SQM-ready tips.'));
    $('roiExplainText').textContent = `${roi.headline}. ${roi.explanation} ${ispModeHint}`;
    const wallLbl = roi.walls === 'concrete' ? (es ? 'Hormigón' : 'Concrete') : 'Drywall';
    if ($('inIspSearch')) {
      $('inIspSearch').placeholder = es
        ? 'Buscar o escribir tu ISP (ej. T-Mobile, Liberty, Claro, AT&T...)'
        : 'Search or type your ISP (e.g. T-Mobile, Liberty, AT&T, Xfinity...)';
    }
    if ($('lblPlanStep1')) $('lblPlanStep1').textContent = es ? '1. ¿Cuántas personas y equipos hay en casa?' : '1. Who uses internet at home?';
    if ($('lblPlanStep2')) $('lblPlanStep2').textContent = es ? '2. Tu proveedor y velocidad contratada' : '2. Your ISP & current plan';
    document.querySelectorAll('#householdPresetBar .hh-lbl').forEach((sp) => {
      sp.textContent = es ? sp.getAttribute('data-es') : sp.getAttribute('data-en');
    });
    if ($('btnAutoDetectIspLbl')) $('btnAutoDetectIspLbl').textContent = es ? 'Detectar ISP' : 'Detect ISP';
    if ($('lblWallConcrete')) $('lblWallConcrete').textContent = es ? 'Hormigón / Bloque' : 'Concrete / Block';
    if ($('lblWallDrywall')) $('lblWallDrywall').textContent = es ? 'Drywall / Madera' : 'Drywall / Wood';
    if ($('lblCost')) $('lblCost').textContent = es ? '$ / Mes' : '$ / Month';
    if ($('lblPeople')) $('lblPeople').textContent = es ? 'Personas' : 'People';
    if ($('lblCalls')) $('lblCalls').textContent = es ? 'Videollamadas' : 'Video Calls';
    if ($('lblRouterModel')) $('lblRouterModel').textContent = es ? 'Router / Mesh (opcional)' : 'Router / Mesh (optional)';
    if ($('lblIspModem')) $('lblIspModem').textContent = es ? 'Módem ISP (opcional)' : 'ISP Modem (optional)';
    if ($('inRouterModel')) $('inRouterModel').placeholder = es ? 'Elige de la lista o escribe...' : 'Pick from list or type...';
    if ($('inIspModem')) $('inIspModem').placeholder = es ? 'Elige de la lista o escribe...' : 'Pick from list or type...';
    if ($('planSubtitle')) {
      $('planSubtitle').textContent = es
        ? 'Elige tu plan y tipo de internet para ver si pagas de más o si tu Wi-Fi lo frena.'
        : 'Pick your current plan & connection type to check if you are overpaying or Wi-Fi limited.';
    }
    document.querySelectorAll('#ispQuickBar .seg-btn').forEach((b) => {
      const k = b.getAttribute('data-isp');
      b.classList.toggle('active', k === '5g' ? state.profile.ispType === '5g' : state.profile.ispType !== '5g');
    });
    $('planCustomizeSummary').textContent = `${es ? 'Ajuste fino (opcional)' : 'Fine-tune (optional)'} · ${roi.planDown}M · ${wallLbl} · ${state.profile.people} ${es ? 'pers.' : 'ppl'}`;
    window.NetPulseCharts.renderSpeedVsRoi($('roiChart'), sp, roi, state.lang);

    // Wi-Fi 6/7 Verdict
    const wa = analysis.wifiAdvisor;
    const shortWifi = wa.recommendedGen === 'wifi6'
      ? (es ? 'Wi-Fi 6 recomendado (OFDMA, estabilidad y gran alcance)' : 'Wi-Fi 6 recommended (OFDMA, stability & strong reach)')
      : wa.recommendedGen === 'wifi7'
        ? (es ? 'Wi-Fi 7 ideal para planes ≥1 Gbps (y 5 GHz fuerte en hormigón)' : 'Wi-Fi 7 ideal for ≥1 Gbps plans (strong 5 GHz + 6 GHz)')
        : 'Wi-Fi OK';
    $('wifiBadge').innerHTML = `<span class="verdict-left"><span class="dot-ind dot-ok"></span>${ICONS.wifi}<span>${shortWifi}</span></span>`;
    $('wifiExplainText').textContent = `${wa.verdictTitle}. ${wa.verdictBody}`;

    const gens = [
      { id: 'wifi5', col: '#94a3b8', name: 'Wi-Fi 5 (ac)', s: '200–450 Mbps', w: es ? 'Sin OFDMA · Básico' : 'No OFDMA · Basic' },
      { id: 'wifi6', col: '#34d399', name: 'Wi-Fi 6 (ax)', s: '500–950 Mbps', w: es ? '2.4/5 GHz + OFDMA · Excelente en hormigón' : '2.4/5 GHz + OFDMA · Great in concrete' },
      { id: 'wifi6e', col: '#38bdf8', name: 'Wi-Fi 6E', s: '900–1600 Mbps', w: es ? 'Suma 6 GHz (menor alcance en pared gruesa)' : 'Adds 6 GHz (shorter range through thick walls)' },
      { id: 'wifi7', col: '#a78bfa', name: 'Wi-Fi 7 (be)', s: '1500–3500 Mbps', w: es ? 'MLO + 5/6 GHz · Ideal con ≥1 Gbps o cable' : 'MLO + 5/6 GHz · Best on ≥1 Gbps or wired' },
    ];
    $('wifiGrid').innerHTML = gens.map((g) => `
      <div class="wifi-card ${wa.recommendedGen === g.id ? 'recommended' : ''}">
        ${wa.recommendedGen === g.id ? `<span class="wifi-tag pill-ico" style="background:var(--green-soft);color:var(--green);">${ICONS.award}<span>IDEAL</span></span>` : ''}
        <div style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:13.5px;margin-bottom:3px;color:var(--text);">${ICONS.wifiColored(g.col)}<span>${g.name}</span></div>
        <div style="font-size:11.5px;color:var(--text-dim);">${g.s} · ${g.w}</div>
      </div>`).join('');

    // Visual Action Cards (Priority Pill + Concise Diagnosis + Structured Step-by-Step Box)
    const capFirst = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
    const formatActionSteps = (raw) => {
      if (!raw) return '';
      const cleaned = raw.replace(/^(Paso a paso:|Steps\s*\([^)]*\):|Steps:|Acción:)\s*/i, '').trim();
      // Split ONLY on explicit numbered steps "1) ... 2) ..." — NEVER split menu paths containing "→"!
      const parts = cleaned.split(/\s*\d+\)\s+/).map((s) => capFirst(s.trim())).filter(Boolean);
      if (parts.length >= 2) {
        return `<ol class="tip-steps">${parts.map((s) => `<li>${s}</li>`).join('')}</ol>`;
      }
      return `<div class="tip-step-single">${capFirst(cleaned)}</div>`;
    };

    // Update live counts on Tips sub-tabs
    const segCounts = {
      do: `${t.segDo} (${analysis.dos.length})`,
      dont: `${t.segDont} (${analysis.donts.length})`,
      flow: t.segFlow,
      glossary: `${t.segGlossary} (${(window.NETPULSE_GLOSSARY || []).length})`,
    };
    document.querySelectorAll('#tipsSegBar .seg-btn').forEach((btn) => {
      const k = btn.getAttribute('data-seg');
      const sp = btn.querySelector('span');
      if (sp && segCounts[k]) sp.textContent = segCounts[k];
    });

    $('doList').innerHTML = analysis.dos.map((d, idx) => {
      const pCls = d.priority === 'high' ? 'bad' : (d.priority === 'med' ? 'warn' : 'ok');
      const pLbl = d.priority === 'high' ? (es ? 'ALTA' : 'HIGH') : (d.priority === 'med' ? (es ? 'MEDIA' : 'MED') : 'OK');
      const cardCls = d.priority === 'high' ? 'tip-high' : (d.priority === 'med' ? 'tip-med' : 'tip-ok');
      return `
        <details class="tip-card ${cardCls}" ${d.priority === 'high' || idx === 0 ? 'open' : ''}>
          <summary>
            <span class="tip-title-wrap">
              <span class="pill ${pCls}" style="font-size:10px;padding:2px 8px;">${pLbl}</span>
              <span>${d.title}</span>
            </span>
          </summary>
          <div class="tip-body">
            <div class="tip-desc">${d.desc}</div>
            <div class="tip-action-box">
              <div class="tip-action-lbl">${es ? 'Cómo solucionarlo' : 'How to fix'}</div>
              ${formatActionSteps(d.action)}
            </div>
          </div>
        </details>`;
    }).join('');

    $('proPlaybookList').innerHTML = (analysis.proPlaybook || []).map((p) => {
      const lines = (p.body || '').split('\n').map((l) => l.trim()).filter(Boolean);
      const bodyHtml = lines.length > 1
        ? `<ul class="pb-list">${lines.map((l) => `<li>${l.replace(/^[•\-]\s*/, '')}</li>`).join('')}</ul>`
        : `<div>${p.body}</div>`;
      return `
      <details class="tip-card">
        <summary><span class="tip-title-wrap"><span class="pill info pill-ico">${playbookTagIcon(p.tag)}<span>${p.tag}</span></span><span>${p.title}</span></span></summary>
        <div class="tip-body pb-body">${bodyHtml}</div>
      </details>`;
    }).join('');

    $('dontList').innerHTML = analysis.donts.map((d) => `
      <details class="tip-card tip-avoid" open>
        <summary><span class="tip-title-wrap"><span class="pill bad pill-ico" style="font-size:10px;padding:2px 8px;">${ICONS.ban}<span>${es ? 'EVITAR' : 'AVOID'}</span></span><span>${d.title}</span></span></summary>
        <div class="tip-body"><div class="tip-desc">${d.desc}</div></div>
      </details>`).join('');

    window.NetPulseCharts.renderFlowchart($('flowCanvas'), state.activeFlow, state, analysis, state.lang);
    renderGlossary();

    // Deep Technical
    window.NetPulseCharts.renderDnsChart($('dnsChart'), state.dns, state.lang);
    $('mtuBox').innerHTML = state.mtu
      ? `<div style="display:flex;gap:8px;flex-wrap:wrap;"><span class="pill pill-ico ${state.mtu.mtuMismatch ? 'warn' : 'ok'}">${ICONS.layers}<span>MTU ${state.mtu.maxPassingMtu}</span></span><span class="pill pill-ico ${state.mtu.ipv6Status === 'broken' ? 'bad' : 'ok'}">${ICONS.globe}<span>IPv6 ${state.mtu.ipv6Status}</span></span><span class="pill pill-ico ${state.mtu.doubleNat ? 'warn' : 'ok'}">${ICONS.bloat}<span>2xNAT: ${state.mtu.doubleNat ? 'YES' : 'NO'}</span></span></div>`
      : `<div class="card-sub">${es ? 'Disponible con servidor local PC / Mac.' : 'Available on PC / Mac local server.'}</div>`;

    const devs = state.devices ? state.devices.devices : [];
    $('devCountBadge').textContent = devs.length;
    $('devTableBody').innerHTML = devs.length ? devs.map((d) => `<tr><td class="mono">${d.ip}</td><td class="mono">${d.mac}</td><td>${d.vendor}</td><td><span class="pill pill-ico ${d.stationaryCandidate ? 'info' : ''}">${d.stationaryCandidate ? ICONS.lock : ICONS.phone}<span>${d.stationaryCandidate ? 'Bind' : 'Mobile'}</span></span></td></tr>`).join('') : `<tr><td colspan="4" class="card-sub">-</td></tr>`;
    renderDevicesView(devs, es);

    const b = $('deltaBanner');
    if (state.baselineSnapshot && state.speed) {
      const prev = state.baselineSnapshot;
      const dScore = analysis.overall - (prev.analysis ? prev.analysis.overall : 0);
      const dDown = prev.speed ? +(state.speed.downloadMbps - prev.speed.downloadMbps).toFixed(1) : 0;
      b.innerHTML = `<strong>Antes vs Después:</strong> Score ${dScore >= 0 ? '+' : ''}${dScore} · Down ${dDown >= 0 ? '+' : ''}${dDown} Mbps`;
      b.classList.add('show');
    } else { b.classList.remove('show'); }

    saveSession();
  }

  function getAiMarkdown() {
    const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
    return window.NetPulseExporter.buildAiMarkdown(state, analysis, state.profile, state.lang, $('chkSanitize').checked);
  }

  function wireEvents() {
    if ($('layoutDesktop')) $('layoutDesktop').addEventListener('click', () => applyLayout('desktop'));
    if ($('layoutMobile')) $('layoutMobile').addEventListener('click', () => applyLayout('mobile'));
    $('themeLight').addEventListener('click', () => applyTheme('light'));
    $('themeDark').addEventListener('click', () => applyTheme('dark'));
    $('langEs').addEventListener('click', () => { state.lang = 'es'; applyTranslations(); });
    $('langEn').addEventListener('click', () => { state.lang = 'en'; applyTranslations(); });
    $('brandHome').addEventListener('click', () => switchView('home'));

    document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => switchView(b.getAttribute('data-view'))));
    document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => switchView(b.getAttribute('data-jump'))));
    $('btnRunFull').addEventListener('click', () => {
      if (state.running) stopActiveRun();
      else runFullDiagnostic();
    });
    $('btnClearHistory').addEventListener('click', () => {
      state.runHistory = [];
      state.providerRuns = {};
      renderAll();
    });

    // Side-by-Side Vertical Server Rail (locked while running!)
    document.querySelectorAll('#providerDrawer .rail-opt').forEach((ch) => {
      ch.addEventListener('click', () => {
        if (state.running) return;
        state.speedProvider = ch.getAttribute('data-provider');
        try { localStorage.setItem('np_speed_provider', state.speedProvider); } catch {}
        syncProviderUI();
      });
    });

    // Guide Modal (integrated with Browser/Mobile Back button)
    const openGuide = () => {
      $('guideModal').classList.add('open');
      try { history.pushState({ view: state.activeView, modal: 'guide' }, '', `#${state.activeView}-guide`); } catch {}
    };
    const closeGuide = () => {
      if (!$('guideModal').classList.contains('open')) return;
      $('guideModal').classList.remove('open');
      if (history.state && history.state.modal === 'guide') { try { history.back(); } catch {} }
    };
    $('btnOpenGuide').addEventListener('click', openGuide);
    $('btnCloseGuide').addEventListener('click', closeGuide);
    $('guideModal').addEventListener('click', (e) => { if (e.target === $('guideModal')) closeGuide(); });

    // Handle Browser / Android / iOS Back & Forward smoothly inside the app!
    window.addEventListener('popstate', (ev) => {
      const st = ev.state;
      // Close modals first if Back navigated away from a modal state
      if (!st || st.modal !== 'guide') $('guideModal').classList.remove('open');
      if ($('confirmModal').classList.contains('open')) {
        pendingPresetId = null;
        $('confirmModal').classList.remove('open');
      }
      const hashView = (location.hash || '').replace(/^#/, '').split('-')[0];
      const targetView = (st && st.view) || (['home', 'walk', 'plan', 'tips', 'more'].includes(hashView) ? hashView : 'home');
      applyViewDOM(targetView);
      if (st && st.seg && targetView === 'tips') {
        state.activeSeg = st.seg;
        document.querySelectorAll('#tipsSegBar .seg-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-seg') === st.seg));
        document.querySelectorAll('.seg-panel').forEach((p) => { p.style.display = p.id === `seg-${st.seg}` ? 'block' : 'none'; });
      }
    });

    // Clear sticky touch focus cleanly on any button tap
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (btn && window.matchMedia('(hover: none)').matches) {
        try { btn.blur(); } catch {}
      }
    });

    // Segmented Tips & Flowcharts (strictly scoped by explicit IDs!)
    document.querySelectorAll('#tipsSegBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextSeg = btn.getAttribute('data-seg');
        if (nextSeg !== state.activeSeg) {
          state.activeSeg = nextSeg;
          try { history.pushState({ view: 'tips', seg: nextSeg }, '', `#tips-${nextSeg}`); } catch {}
        }
        document.querySelectorAll('#tipsSegBar .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.seg-panel').forEach((p) => { p.style.display = p.id === `seg-${state.activeSeg}` ? 'block' : 'none'; });
      });
    });
    document.querySelectorAll('#flowSegBar .flow-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeFlow = btn.getAttribute('data-flow');
        document.querySelectorAll('#flowSegBar .flow-tab').forEach((b) => b.classList.toggle('active', b === btn));
        renderAll();
      });
    });

    // Glossary Search & Category Filter
    $('glossarySearch').addEventListener('input', (e) => {
      state.glossaryQuery = e.target.value || '';
      renderGlossary();
    });
    document.querySelectorAll('#glossaryCats .gcat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.glossaryCat = btn.getAttribute('data-gcat') || 'all';
        document.querySelectorAll('#glossaryCats .gcat-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderGlossary();
      });
    });

    // Consolidated Room Chips (+ optional Custom inline input)
    const syncWalkBtnLabel = () => {
      const es = state.lang === 'es';
      const cur = ($('inWalkRoom') ? $('inWalkRoom').value.trim() : '') || (es ? 'Sala' : 'Living Room');
      if ($('btnRunWalkLbl') && !$('btnRunWalk').disabled) {
        $('btnRunWalkLbl').textContent = es ? `Medir ${cur}` : `Measure ${cur}`;
      }
    };
    document.querySelectorAll('#roomChips .opt-tile').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#roomChips .opt-tile').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        if (ch.getAttribute('data-custom') === '1') {
          if ($('walkCustomRow')) $('walkCustomRow').style.display = 'block';
          if ($('inWalkRoom')) { $('inWalkRoom').value = ''; $('inWalkRoom').focus(); }
        } else {
          if ($('walkCustomRow')) $('walkCustomRow').style.display = 'none';
          $('inWalkRoom').value = ch.getAttribute('data-room') || '';
        }
        syncWalkBtnLabel();
      });
    });
    if ($('inWalkRoom')) $('inWalkRoom').addEventListener('input', syncWalkBtnLabel);
    $('btnRunWalk').addEventListener('click', async () => {
      const es = state.lang === 'es';
      const room = ($('inWalkRoom').value || 'Sala').trim();
      const notes = ($('inWalkNotes').value || '').trim();
      const btn = $('btnRunWalk');
      const btnLbl = btn.querySelector('span');
      const origLbl = btnLbl ? btnLbl.textContent : '';
      const liveBox = $('walkLiveBox');
      const stageEl = $('walkLiveStage');
      const metricEl = $('walkLiveMetric');
      const pctEl = $('walkLivePct');
      const fillEl = $('walkProgressFill');

      btn.disabled = true;
      if (btnLbl) btnLbl.textContent = es ? 'Midiendo...' : 'Measuring...';
      $('walkStatus').textContent = '';
      if (liveBox) liveBox.style.display = 'flex';
      if (stageEl) stageEl.textContent = es ? `Conectando en ${room}...` : `Connecting in ${room}...`;
      if (metricEl) metricEl.textContent = '';
      if (pctEl) pctEl.textContent = '8%';
      if (fillEl) fillEl.style.width = '8%';

      const onWalkStage = (stage, pct, live) => {
        const p = Math.max(8, Math.min(98, Math.round(pct || 10)));
        if (pctEl) pctEl.textContent = `${p}%`;
        if (fillEl) fillEl.style.width = `${p}%`;
        const d = live || {};
        if (stage === 'ping') {
          if (stageEl) stageEl.textContent = es ? `${room} · Midiendo latencia...` : `${room} · Measuring latency...`;
          if (metricEl && d.pingMs != null) metricEl.textContent = `${d.pingMs} ms`;
        } else if (stage === 'download') {
          if (stageEl) stageEl.textContent = es ? `${room} · Midiendo descarga...` : `${room} · Measuring download...`;
          const v = d.liveMbps ?? d.downMbps;
          if (metricEl && v > 0) metricEl.textContent = `↓ ${v} Mbps`;
        } else if (stage === 'upload') {
          if (stageEl) stageEl.textContent = es ? `${room} · Midiendo subida...` : `${room} · Measuring upload...`;
          const v = d.liveMbps ?? d.upMbps;
          if (metricEl && v > 0) metricEl.textContent = `↑ ${v} Mbps`;
        } else if (stage === 'scoring') {
          if (stageEl) stageEl.textContent = es ? `${room} · Finalizando...` : `${room} · Finishing...`;
        }
      };

      try {
        const res = await window.NetPulseBrowserProbes.runBrowserSpeedtest(true, state.speedProvider, onWalkStage);
        const dev = window.NetPulseBrowserProbes.detectDeviceInfo();
        const roomEntry = { room, notes, device: dev.osLabel, downloadMbps: res.downloadMbps, uploadMbps: res.uploadMbps, idlePingMs: res.idlePingMs, bufferbloatDeltaMs: res.bufferbloatDeltaMs, bufferbloatGrade: res.bufferbloatGrade };
        const existIdx = state.roomTests.findIndex((x) => (x.room || '').trim().toLowerCase() === room.toLowerCase());
        if (existIdx >= 0) state.roomTests[existIdx] = roomEntry;
        else state.roomTests.push(roomEntry);
        if (!state.speed) state.speed = res;
        if (pctEl) pctEl.textContent = '100%';
        if (fillEl) fillEl.style.width = '100%';
        $('walkStatus').textContent = es
          ? `✓ ${room} medido: ${res.downloadMbps}↓ / ${res.uploadMbps}↑ Mbps · ${res.idlePingMs ?? '-'} ms (Bloat ${res.bufferbloatGrade})`
          : `✓ ${room} measured: ${res.downloadMbps}↓ / ${res.uploadMbps}↑ Mbps · ${res.idlePingMs ?? '-'} ms (Bloat ${res.bufferbloatGrade})`;
        renderAll();
      } catch (e) { $('walkStatus').textContent = `Error: ${e.message}`; }
      finally {
        btn.disabled = false;
        if (btnLbl) btnLbl.textContent = origLbl || T().walkBtn;
        if (liveBox) liveBox.style.display = 'none';
      }
    });
    $('btnClearWalk').addEventListener('click', () => { state.roomTests = []; $('walkStatus').textContent = ''; renderAll(); });

    // 1-Tap Household Lifestyle Presets (replaces manual 11-field form for 95% of users!)
    const HH_PRESETS = {
      solo:   { people: 1, streams4k: 1, videoCalls: 1, gamers: 0, smartDevices: 6 },
      couple: { people: 3, streams4k: 2, videoCalls: 1, gamers: 1, smartDevices: 18 },
      family: { people: 5, streams4k: 3, videoCalls: 2, gamers: 2, smartDevices: 28 },
      smart:  { people: 4, streams4k: 3, videoCalls: 2, gamers: 2, smartDevices: 45 },
    };
    document.querySelectorAll('#householdPresetBar .opt-tile').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#householdPresetBar .opt-tile').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        const p = HH_PRESETS[ch.getAttribute('data-hh')];
        if (p) {
          Object.assign(state.profile, p);
          syncProfileInputs();
          renderAll();
        }
      });
    });

    // Populate ISP Catalog datalist & wire Search + Auto-Detect ISP
    if ($('ispCatalogList')) {
      $('ispCatalogList').innerHTML = ISP_CATALOG.map((x) => `<option value="${x.name}"></option>`).join('');
    }
    if ($('inIspSearch')) {
      $('inIspSearch').addEventListener('change', (e) => {
        const val = (e.target.value || '').trim();
        if (!val) return;
        const found = ISP_CATALOG.find((x) => x.name.toLowerCase() === val.toLowerCase() || (x.match && x.match.test(val)));
        if (found) applyIspPreset(found, null);
      });
    }
    if ($('btnAutoDetectIsp')) {
      $('btnAutoDetectIsp').addEventListener('click', () => autoDetectIsp(false));
    }

    // Symmetrical Plan Tier (4-col) & Wall Type (2-col) Bars
    document.querySelectorAll('#planTierBar .seg-btn').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#planTierBar .seg-btn').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        state.profile.planDown = Number(ch.getAttribute('data-plan'));
        state.profile.planUp = Number(ch.getAttribute('data-up'));
        $('inPlanDown').value = state.profile.planDown; $('inPlanUp').value = state.profile.planUp;
        renderAll();
      });
    });
    document.querySelectorAll('#ispQuickBar .seg-btn').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#ispQuickBar .seg-btn').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        const isp = ch.getAttribute('data-isp');
        state.profile.ispType = isp;
        if ($('inIspType')) $('inIspType').value = isp;
        if (isp === '5g' && Number(state.profile.planDown) >= 500) {
          state.profile.planDown = 250;
          state.profile.planUp = 25;
          if ($('inPlanDown')) $('inPlanDown').value = 250;
          if ($('inPlanUp')) $('inPlanUp').value = 25;
          document.querySelectorAll('#planTierBar .seg-btn').forEach((b) => b.classList.toggle('active', Number(b.getAttribute('data-plan')) === 250));
        }
        renderAll();
      });
    });
    document.querySelectorAll('#wallTypeBar .seg-btn').forEach((ch) => {
      ch.addEventListener('click', () => {
        document.querySelectorAll('#wallTypeBar .seg-btn').forEach((c) => c.classList.remove('active'));
        ch.classList.add('active');
        state.profile.walls = ch.getAttribute('data-wall');
        renderAll();
      });
    });

    const roiMap = { inPlanDown: 'planDown', inPlanUp: 'planUp', inIspType: 'ispType', inCost: 'monthlyCost', inPeople: 'people', inStreams: 'streams4k', inCalls: 'videoCalls', inGamers: 'gamers', inSmart: 'smartDevices', inRouterModel: 'routerModel', inIspModem: 'ispModem' };
    Object.entries(roiMap).forEach(([id, key]) => {
      $(id).addEventListener('input', (e) => {
        state.profile[key] = e.target.value;
        syncProfileInputs();
        renderAll();
      });
    });

    ['mobBand', 'mobGen', 'mobSig'].forEach((id) => {
      $(id).addEventListener('change', async () => {
        if (!state.online && state.system) { state.system = await window.NetPulseBrowserProbes.runBrowserSystem(getManualMobileWifi()); renderAll(); }
      });
    });

    $('btnRerunDns').addEventListener('click', () => runModule('dns', 50, 100));
    $('btnRerunMtu').addEventListener('click', () => runModule('mtu', 50, 100));
    $('btnRerunDev').addEventListener('click', () => runModule('devices', 50, 100));
    if ($('btnScanDevicesView')) $('btnScanDevicesView').addEventListener('click', () => runModule('devices', 50, 100));
    if ($('devSearchInput')) {
      $('devSearchInput').addEventListener('input', (e) => {
        state.devQuery = e.target.value || '';
        renderDevicesView(state.devices ? state.devices.devices : [], state.lang === 'es');
      });
    }
    document.querySelectorAll('#devFilterCats .gcat-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#devFilterCats .gcat-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        state.devCat = b.getAttribute('data-dcat') || 'all';
        renderDevicesView(state.devices ? state.devices.devices : [], state.lang === 'es');
      });
    });

    let toastTimer = null;
    window.showTipsToast = function (count) {
      const toast = $('npToast');
      if (!toast) return;
      const es = state.lang === 'es';
      $('npToastText').textContent = es
        ? `${count} ${count === 1 ? 'recomendación lista' : 'recomendaciones listas'} en Consejos`
        : `${count} ${count === 1 ? 'recommendation ready' : 'recommendations ready'} in Tips`;
      $('npToastAction').textContent = es ? 'Ver →' : 'View →';
      toast.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 7500);
    };
    if ($('npToastAction')) {
      $('npToastAction').addEventListener('click', () => {
        $('npToast').classList.remove('show');
        switchView('tips');
      });
    }
    if ($('npToastClose')) {
      $('npToastClose').addEventListener('click', () => $('npToast').classList.remove('show'));
    }

    if ($('btnRunStability')) {
      $('btnRunStability').addEventListener('click', () => runStabilityTest());
    }
    if ($('btnExportMenuToggle') && $('exportMenuWrap')) {
      $('btnExportMenuToggle').addEventListener('click', (e) => {
        e.stopPropagation();
        const open = $('exportMenuWrap').classList.toggle('open');
        $('btnExportMenuToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', (e) => {
        if ($('exportMenuWrap') && !$('exportMenuWrap').contains(e.target)) {
          $('exportMenuWrap').classList.remove('open');
          $('btnExportMenuToggle').setAttribute('aria-expanded', 'false');
        }
      });
    }
    if ($('btnQuickExportAi')) {
      $('btnQuickExportAi').addEventListener('click', () => {
        if ($('exportMenuWrap')) $('exportMenuWrap').classList.remove('open');
        const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
        window.NetPulseExporter.downloadText(`NetPulse-AI-Report-${ts}.md`, getAiMarkdown());
      });
    }
    if ($('btnQuickExportPdf')) {
      $('btnQuickExportPdf').addEventListener('click', () => {
        if ($('exportMenuWrap')) $('exportMenuWrap').classList.remove('open');
        exportExecutivePdf();
      });
    }

    $('btnDownloadAi').addEventListener('click', () => {
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      window.NetPulseExporter.downloadText(`NetPulse-AI-Report-${ts}.md`, getAiMarkdown());
    });
    $('btnCopyAi').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(getAiMarkdown()); $('exportStatus').textContent = 'Copied to clipboard.'; }
      catch { $('exportStatus').textContent = 'Use Download .md'; }
    });
    $('btnSaveServer').addEventListener('click', async () => {
      const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      const r = await apiPost('/api/export', { filename: `NetPulse-AI-Report-${ts}.md`, content: getAiMarkdown() });
      $('exportStatus').textContent = r.ok ? `Saved: ${r.filename}` : `Error: ${r.error}`;
    });
    $('btnPrint').addEventListener('click', () => window.print());
    $('btnDemo').addEventListener('click', loadDemoData);
    $('btnExportJson').addEventListener('click', () => {
      const analysis = window.NetPulseAnalyzer.evaluate(state, state.profile, state.lang);
      const snap = { savedAt: new Date().toISOString(), profile: state.profile, system: state.system, dns: state.dns, mtu: state.mtu, speed: state.speed, devices: state.devices, roomTests: state.roomTests, runHistory: state.runHistory, analysis };
      window.NetPulseExporter.downloadText(`NetPulse-${Date.now()}.json`, JSON.stringify(snap, null, 2), 'application/json');
    });
    $('btnImportJson').addEventListener('click', () => $('jsonFileInput').click());
    $('jsonFileInput').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const p = JSON.parse(reader.result);
          if (!state.speed && p.speed) { state.system = p.system; state.dns = p.dns; state.mtu = p.mtu; state.speed = p.speed; state.devices = p.devices; state.roomTests = p.roomTests || []; if (p.profile) state.profile = { ...state.profile, ...p.profile }; }
          else { state.baselineSnapshot = p; }
          switchView('home'); renderAll();
        } catch (err) { alert(err.message); }
      };
      reader.readAsText(f); e.target.value = '';
    });
    $('btnCopyLan').addEventListener('click', async () => { if (state.lanUrls.length) try { await navigator.clipboard.writeText(state.lanUrls[0]); $('btnCopyLan').textContent = 'Copied'; } catch {} });

    $('btnSshAudit').addEventListener('click', async () => {
      if (!state.online) { $('sshOutput').textContent = 'Local PC/Mac backend only.'; return; }
      $('sshOutput').textContent = 'Auditing...';
      const r = await apiPost('/api/ssh/audit', { alias: $('sshAlias').value.trim(), host: $('sshHost').value.trim(), port: $('sshPort').value.trim() || 22, user: $('sshUser').value.trim() || 'admin', keyPath: $('sshKey').value.trim() });
      state.ssh = r; $('sshOutput').textContent = r.ok ? r.rawOutput : `Error: ${r.error}`; renderAll();
    });
    $('btnModalCancel').addEventListener('click', () => { pendingPresetId = null; $('confirmModal').classList.remove('open'); });
    $('btnModalConfirm').addEventListener('click', async () => {
      if (!pendingPresetId) return;
      const pid = pendingPresetId; pendingPresetId = null; $('confirmModal').classList.remove('open');
      const r = await apiPost('/api/ssh/apply', { alias: $('sshAlias').value.trim(), host: $('sshHost').value.trim(), port: $('sshPort').value.trim() || 22, user: $('sshUser').value.trim() || 'admin', keyPath: $('sshKey').value.trim(), presetId: pid, confirmed: true });
      $('sshOutput').textContent = r.ok ? `Applied:\n${r.output}` : `Error: ${r.error}`;
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    restoreSession();
    wireEvents();
    applyLayout(state.layout, false);
    applyTheme(state.theme, false);
    syncProviderUI();
    syncProfileInputs();
    // Seed initial History entry so Back stays inside NetPulse
    const initHash = (location.hash || '').replace(/^#/, '').split('-')[0];
    const startView = ['home', 'walk', 'plan', 'tips', 'more'].includes(initHash) ? initHash : 'home';
    try { history.replaceState({ view: startView, seg: state.activeSeg }, '', `#${startView}`); } catch {}
    applyViewDOM(startView);

    await detectBackend();
    applyTranslations();
  });
})();
