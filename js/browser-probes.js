/* NetPulse Studio - Multi-Provider Browser-Native Diagnostic Engine (iOS, iPadOS, Android, macOS, Windows) */
window.NetPulseBrowserProbes = (function () {
  function detectDeviceInfo() {
    const ua = navigator.userAgent || '';
    const plat = navigator.platform || '';
    const isIpad = /iPad/i.test(ua) || (plat === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isIphone = /iPhone|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isMac = /Mac/i.test(plat) && !isIpad;
    const isWin = /Win/i.test(plat);
    const isLinux = /Linux/i.test(plat) && !isAndroid;

    let osLabel = 'Browser Device';
    if (isIpad) osLabel = 'iPadOS (Safari/PWA)';
    else if (isIphone) osLabel = 'iOS (iPhone Safari/PWA)';
    else if (isAndroid) osLabel = 'Android (Mobile Browser/PWA)';
    else if (isMac) osLabel = 'macOS (Browser Mode)';
    else if (isWin) osLabel = 'Windows (Browser Mode)';
    else if (isLinux) osLabel = 'Linux (Browser Mode)';

    return { osLabel, isMobile: isIpad || isIphone || isAndroid, isIpad, isIphone, isAndroid };
  }

  function gradeBloat(delta) {
    if (delta > 300) return 'F';
    if (delta > 180) return 'D';
    if (delta > 100) return 'C';
    if (delta > 45) return 'B';
    if (delta > 15) return 'A';
    return 'A+';
  }

  async function fetchCfTrace() {
    try {
      const res = await fetch('https://cloudflare.com/cdn-cgi/trace', { cache: 'no-store' });
      const text = await res.text();
      const map = {};
      for (const line of text.split('\n')) {
        const idx = line.indexOf('=');
        if (idx > 0) map[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
      return map;
    } catch { return null; }
  }

  async function runBrowserSystem(manualWifi) {
    const dev = detectDeviceInfo();
    const trace = await fetchCfTrace();
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;

    const bandInput = manualWifi && manualWifi.band ? manualWifi.band : null;
    const sigInput = manualWifi && manualWifi.signalPct ? Number(manualWifi.signalPct) : null;
    const genInput = manualWifi && manualWifi.generation ? manualWifi.generation : null;

    const wifi = {
      connected: bandInput !== 'Ethernet',
      ssid: '(Mobile/Browser Mode)',
      adapter: dev.osLabel,
      band: bandInput || '5 GHz',
      generation: genInput || 'Wi-Fi 6 (802.11ax)',
      signalPct: sigInput || (conn && conn.rtt > 150 ? 60 : 80),
      estRssi: sigInput ? Math.round((sigInput / 2) - 100) : -60,
      rxMbps: conn && conn.downlink ? Math.round(conn.downlink * 20) : 400,
      txMbps: conn && conn.downlink ? Math.round(conn.downlink * 20) : 400,
      channel: 0,
    };

    return {
      timestamp: new Date().toISOString(),
      runtime: `browser-pwa (${dev.osLabel})`,
      os: dev.osLabel,
      hostname: dev.isMobile ? (dev.isIpad ? 'iPad' : dev.isIphone ? 'iPhone' : 'Android-Device') : 'Browser-Client',
      gateway: null, gatewayPing: null, dnsServers: [], wifi,
      adapterProps: { 'Protocol': trace && trace.http ? trace.http : 'HTTPS' },
      interfaces: [],
      publicInfo: trace ? {
        ip: trace.ip || null, isp: 'Cloudflare Edge', asn: null, city: null,
        country: trace.loc || null, colo: trace.colo || null,
      } : null,
      browserOnly: true,
    };
  }

  // ---------- PROVIDER 1: CLOUDFLARE ----------
  async function probeCfLatency() {
    const t0 = performance.now();
    try {
      const r = await fetch(`https://speed.cloudflare.com/__down?bytes=0&r=${Math.random()}`, { cache: 'no-store' });
      await r.arrayBuffer();
      return Math.round((performance.now() - t0) * 10) / 10;
    } catch { return null; }
  }

  async function cfDownloadStream(bytes, onChunk) {
    try {
      const r = await fetch(`https://speed.cloudflare.com/__down?bytes=${bytes}&r=${Math.random()}`, { cache: 'no-store' });
      if (r.body && r.body.getReader) {
        const reader = r.body.getReader();
        let total = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            total += value.byteLength;
            if (onChunk) onChunk(value.byteLength);
          }
        }
        return total;
      }
      const len = (await r.arrayBuffer()).byteLength;
      if (onChunk) onChunk(len);
      return len;
    } catch { return 0; }
  }

  function cfUploadStream(bytes, onDelta) {
    return new Promise((resolve) => {
      try {
        const payload = new Uint8Array(bytes);
        payload.fill(97);
        const xhr = new XMLHttpRequest();
        let lastLoaded = 0;
        xhr.open('POST', `https://speed.cloudflare.com/__up?r=${Math.random()}`, true);
        if (xhr.upload && onDelta) {
          xhr.upload.onprogress = (ev) => {
            if (ev.loaded > lastLoaded) {
              onDelta(ev.loaded - lastLoaded);
              lastLoaded = ev.loaded;
            }
          };
        }
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            if (onDelta && bytes > lastLoaded) onDelta(bytes - lastLoaded);
            resolve(bytes);
          } else resolve(0);
        };
        xhr.onerror = () => resolve(0);
        xhr.ontimeout = () => resolve(0);
        xhr.timeout = 18000;
        xhr.send(payload);
      } catch { resolve(0); }
    });
  }

  async function runCloudflareSpeedtest(quickMode = false, onProgress = null) {
    const emit = (stage, pct, live = null) => { if (typeof onProgress === 'function') onProgress(stage, pct, live); };
    emit('ping', 44, { phase: 'ping' });
    const trace = await fetchCfTrace();
    await probeCfLatency();
    const idleSamples = [];
    const pingCount = quickMode ? 4 : 6;
    for (let i = 0; i < pingCount; i++) {
      const ms = await probeCfLatency();
      if (ms !== null) {
        idleSamples.push(ms);
        const avgSoFar = Math.round((idleSamples.reduce((a, b) => a + b, 0) / idleSamples.length) * 10) / 10;
        emit('ping', 44 + Math.round(((i + 1) / pingCount) * 10), { phase: 'ping', pingMs: avgSoFar, sample: ms });
      }
    }
    const idlePing = idleSamples.length ? Math.round((idleSamples.reduce((a, b) => a + b, 0) / idleSamples.length) * 10) / 10 : null;
    let jitter = 0;
    if (idleSamples.length > 1) {
      let diffs = 0;
      for (let i = 1; i < idleSamples.length; i++) diffs += Math.abs(idleSamples[i] - idleSamples[i - 1]);
      jitter = Math.round((diffs / (idleSamples.length - 1)) * 10) / 10;
    }

    emit('download', 56, { phase: 'download', pingMs: idlePing, downMbps: 0 });
    const loadedDown = [];
    let dlDone = false;
    const dlLoop = (async () => {
      while (!dlDone && loadedDown.length < 5) {
        const ms = await probeCfLatency();
        if (ms !== null && !dlDone) loadedDown.push(ms);
      }
    })();
    const t0 = performance.now();
    let dlBytesLive = 0, lastDlEmit = 0;
    const dlStreams = quickMode ? 2 : 3;
    const dlTargetBytes = dlStreams * (quickMode ? 4_000_000 : 8_000_000);
    const onDlChunk = (n) => {
      dlBytesLive += n;
      const now = performance.now();
      if (now - lastDlEmit >= 120 && (now - t0) > 150) {
        lastDlEmit = now;
        const sec = (now - t0) / 1000;
        const mbps = Math.round(((dlBytesLive * 8) / sec / 1_000_000) * 10) / 10;
        const frac = Math.min(1, dlBytesLive / dlTargetBytes);
        emit('download', 56 + Math.round(frac * 19), { phase: 'download', liveMbps: mbps, downMbps: mbps, pingMs: idlePing });
      }
    };
    const dlArr = await Promise.all(Array.from({ length: dlStreams }, () => cfDownloadStream(quickMode ? 4_000_000 : 8_000_000, onDlChunk)));
    const dlSec = (performance.now() - t0) / 1000;
    dlDone = true; await dlLoop;
    const downloadMbps = dlSec > 0 ? Math.round(((dlArr.reduce((a, b) => a + b, 0) * 8) / dlSec / 1_000_000) * 100) / 100 : 0;
    const loadedDownPing = loadedDown.length ? Math.round((loadedDown.reduce((a, b) => a + b, 0) / loadedDown.length) * 10) / 10 : idlePing;
    emit('download', 76, { phase: 'download', liveMbps: downloadMbps, downMbps: downloadMbps, pingMs: idlePing });

    emit('upload', 78, { phase: 'upload', downMbps: downloadMbps, upMbps: 0, pingMs: idlePing });
    const loadedUp = [];
    let ulDone = false;
    const ulLoop = (async () => {
      while (!ulDone && loadedUp.length < 5) {
        const ms = await probeCfLatency();
        if (ms !== null && !ulDone) loadedUp.push(ms);
      }
    })();
    const t1 = performance.now();
    let ulBytesLive = 0, lastUlEmit = 0;
    const ulStreams = quickMode ? 2 : 3;
    const ulTargetBytes = ulStreams * 1_000_000;
    const onUlDelta = (n) => {
      ulBytesLive += n;
      const now = performance.now();
      if (now - lastUlEmit >= 120 && (now - t1) > 150) {
        lastUlEmit = now;
        const sec = (now - t1) / 1000;
        const mbps = Math.round(((ulBytesLive * 8) / sec / 1_000_000) * 10) / 10;
        const frac = Math.min(1, ulBytesLive / ulTargetBytes);
        emit('upload', 78 + Math.round(frac * 13), { phase: 'upload', liveMbps: mbps, downMbps: downloadMbps, upMbps: mbps, pingMs: idlePing });
      }
    };
    const ulArr = await Promise.all(Array.from({ length: ulStreams }, () => cfUploadStream(1_000_000, onUlDelta)));
    const ulSec = (performance.now() - t1) / 1000;
    ulDone = true; await ulLoop;
    const uploadMbps = ulSec > 0 ? Math.round(((ulArr.reduce((a, b) => a + b, 0) * 8) / ulSec / 1_000_000) * 100) / 100 : 0;
    const loadedUpPing = loadedUp.length ? Math.round((loadedUp.reduce((a, b) => a + b, 0) / loadedUp.length) * 10) / 10 : idlePing;
    emit('upload', 92, { phase: 'upload', liveMbps: uploadMbps, downMbps: downloadMbps, upMbps: uploadMbps, pingMs: idlePing });

    emit('scoring', 94, { phase: 'scoring', downMbps: downloadMbps, upMbps: uploadMbps, pingMs: idlePing });
    const bloatDelta = Math.max((loadedDownPing || 0) - (idlePing || 0), (loadedUpPing || 0) - (idlePing || 0));
    return {
      timestamp: new Date().toISOString(),
      provider: 'cloudflare',
      providerLabel: 'Cloudflare Speed',
      downloadMbps, uploadMbps,
      idlePingMs: idlePing, jitterMs: jitter,
      loadedDownPingMs: loadedDownPing, loadedUpPingMs: loadedUpPing,
      bufferbloatDeltaMs: Math.round(bloatDelta),
      bufferbloatGrade: gradeBloat(bloatDelta),
      serverColo: trace ? trace.colo : 'Edge',
      isp: 'Cloudflare Edge',
      clientIp: trace ? trace.ip : null,
    };
  }

  // ---------- PROVIDER 2: GOOGLE / M-LAB NDT7 (WebSocket) ----------
  function mlabWsDownload(url, durationMs, onSample) {
    return new Promise((resolve) => {
      let bytes = 0, minRttMs = null, loadedRttMs = null;
      const t0 = performance.now();
      let settled = false, tickId = null;
      const ws = new WebSocket(url, 'net.measurementlab.ndt.v7');
      ws.binaryType = 'arraybuffer';
      const finish = () => {
        if (settled) return;
        settled = true;
        if (tickId) clearInterval(tickId);
        try { ws.close(); } catch {}
        const sec = Math.max(0.2, (performance.now() - t0) / 1000);
        resolve({ mbps: Math.round(((bytes * 8) / sec / 1_000_000) * 100) / 100, minRttMs, loadedRttMs });
      };
      const timer = setTimeout(finish, durationMs);
      if (onSample) {
        tickId = setInterval(() => {
          const elapsed = performance.now() - t0;
          if (elapsed > 220 && bytes > 0) {
            const mbps = Math.round(((bytes * 8) / (elapsed / 1000) / 1_000_000) * 10) / 10;
            onSample(mbps, minRttMs, Math.min(1, elapsed / durationMs));
          }
        }, 160);
      }
      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          try {
            const m = JSON.parse(ev.data);
            if (m.TCPInfo) {
              if (m.TCPInfo.MinRTT) minRttMs = Math.round((m.TCPInfo.MinRTT / 1000) * 10) / 10;
              if (m.TCPInfo.RTT) loadedRttMs = Math.round((m.TCPInfo.RTT / 1000) * 10) / 10;
            }
          } catch {}
        } else {
          bytes += ev.data.byteLength || ev.data.size || 0;
        }
      };
      ws.onclose = () => { clearTimeout(timer); finish(); };
      ws.onerror = () => { clearTimeout(timer); finish(); };
    });
  }

  function mlabWsUpload(url, durationMs, onSample) {
    return new Promise((resolve) => {
      let sent = 0, loadedRttMs = null, serverMbps = null;
      const chunk = new Uint8Array(65536);
      chunk.fill(65);
      const t0 = performance.now();
      let settled = false, pumpId = null, tickId = null;
      const ws = new WebSocket(url, 'net.measurementlab.ndt.v7');
      const finish = () => {
        if (settled) return;
        settled = true;
        if (pumpId) clearInterval(pumpId);
        if (tickId) clearInterval(tickId);
        try { ws.close(); } catch {}
        const sec = Math.max(0.2, (performance.now() - t0) / 1000);
        const approx = Math.round(((Math.max(0, sent - (ws.bufferedAmount || 0)) * 8) / sec / 1_000_000) * 100) / 100;
        resolve({ mbps: serverMbps !== null ? serverMbps : approx, loadedRttMs });
      };
      const timer = setTimeout(finish, durationMs);
      if (onSample) {
        tickId = setInterval(() => {
          const elapsed = performance.now() - t0;
          if (elapsed > 250) {
            const approx = Math.round(((Math.max(0, sent - (ws.bufferedAmount || 0)) * 8) / (elapsed / 1000) / 1_000_000) * 10) / 10;
            const liveVal = serverMbps !== null ? Math.round(serverMbps * 10) / 10 : approx;
            onSample(liveVal, Math.min(1, elapsed / durationMs));
          }
        }, 180);
      }
      ws.onopen = () => {
        pumpId = setInterval(() => {
          if (ws.readyState !== 1) return;
          while (ws.bufferedAmount < 1024 * 1024) {
            ws.send(chunk);
            sent += chunk.byteLength;
          }
        }, 15);
      };
      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          try {
            const m = JSON.parse(ev.data);
            if (m.TCPInfo && m.TCPInfo.RTT) loadedRttMs = Math.round((m.TCPInfo.RTT / 1000) * 10) / 10;
            if (m.TCPInfo && m.TCPInfo.BytesReceived && m.TCPInfo.ElapsedTime) {
              serverMbps = Math.round(((m.TCPInfo.BytesReceived * 8) / m.TCPInfo.ElapsedTime) * 100) / 100;
            }
          } catch {}
        }
      };
      ws.onclose = () => { clearTimeout(timer); finish(); };
      ws.onerror = () => { clearTimeout(timer); finish(); };
    });
  }

  async function runMlabSpeedtest(quickMode = false, onProgress = null) {
    const emit = (stage, pct, live = null) => { if (typeof onProgress === 'function') onProgress(stage, pct, live); };
    emit('ping', 44, { phase: 'ping' });
    const locResp = await fetch('https://locate.measurementlab.net/v2/nearest/ndt/ndt7', { cache: 'no-store' });
    if (!locResp.ok) throw new Error('M-Lab locate unavailable');
    const loc = await locResp.json();
    const target = loc.results && loc.results[0];
    if (!target || !target.urls) throw new Error('No M-Lab server found');

    const city = target.location ? `${target.location.city}, ${target.location.country}` : target.machine;
    const dur = quickMode ? 4500 : 7000;
    emit('download', 54, { phase: 'download', downMbps: 0 });
    const dl = await mlabWsDownload(target.urls['wss:///ndt/v7/download'], dur, (mbps, rtt, frac) => {
      emit('download', 54 + Math.round(frac * 21), { phase: 'download', liveMbps: mbps, downMbps: mbps, pingMs: rtt });
    });
    const idlePing = dl.minRttMs || 35;
    emit('upload', 76, { phase: 'upload', downMbps: dl.mbps, upMbps: 0, pingMs: idlePing });
    const ul = await mlabWsUpload(target.urls['wss:///ndt/v7/upload'], Math.round(dur * 0.75), (mbps, frac) => {
      emit('upload', 76 + Math.round(frac * 16), { phase: 'upload', liveMbps: mbps, downMbps: dl.mbps, upMbps: mbps, pingMs: idlePing });
    });
    emit('scoring', 94, { phase: 'scoring', downMbps: dl.mbps, upMbps: ul.mbps, pingMs: idlePing });
    const loadedDown = dl.loadedRttMs || idlePing;
    const loadedUp = ul.loadedRttMs || idlePing;
    const bloatDelta = Math.max(0, loadedDown - idlePing, loadedUp - idlePing);

    return {
      timestamp: new Date().toISOString(),
      provider: 'mlab',
      providerLabel: 'M-Lab NDT7 (Google)',
      downloadMbps: dl.mbps,
      uploadMbps: ul.mbps,
      idlePingMs: idlePing,
      jitterMs: Math.round(Math.abs(loadedDown - idlePing) * 0.25 * 10) / 10,
      loadedDownPingMs: loadedDown,
      loadedUpPingMs: loadedUp,
      bufferbloatDeltaMs: Math.round(bloatDelta),
      bufferbloatGrade: gradeBloat(bloatDelta),
      serverColo: city,
      isp: 'M-Lab NDT7',
    };
  }

  // ---------- PROVIDER 3: FASTLY GLOBAL CDN ----------
  async function runFastlySpeedtest(quickMode = false, onProgress = null) {
    const emit = (stage, pct, live = null) => { if (typeof onProgress === 'function') onProgress(stage, pct, live); };
    emit('ping', 46, { phase: 'ping' });
    // Multi-file parallel fetch from Fastly Anycast Edge (CORS-enabled) + ping
    const urls = [
      'https://fastly.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
      'https://fastly.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/editor/editor.main.js',
      'https://fastly.jsdelivr.net/npm/plotly.js-dist@2.27.1/plotly.min.js',
    ];
    const pingSamples = [];
    for (let i = 0; i < 4; i++) {
      const t = performance.now();
      try {
        await fetch(`https://fastly.jsdelivr.net/npm/lodash@4.17.21/package.json?r=${Math.random()}`, { cache: 'no-store' });
        const ms = Math.round((performance.now() - t) * 10) / 10;
        pingSamples.push(ms);
        const avg = Math.round((pingSamples.reduce((a, b) => a + b, 0) / pingSamples.length) * 10) / 10;
        emit('ping', 46 + (i + 1) * 3, { phase: 'ping', pingMs: avg, sample: ms });
      } catch {}
    }
    const idlePing = pingSamples.length ? Math.round((pingSamples.reduce((a, b) => a + b, 0) / pingSamples.length) * 10) / 10 : null;

    const batch = quickMode ? urls.slice(0, 2) : urls;
    emit('download', 58, { phase: 'download', pingMs: idlePing, downMbps: 0 });
    const t0 = performance.now();
    const loadedPings = [];
    let done = false;
    const pLoop = (async () => {
      while (!done && loadedPings.length < 4) {
        const tp = performance.now();
        try {
          await fetch(`https://fastly.jsdelivr.net/npm/lodash@4.17.21/package.json?r=${Math.random()}`, { cache: 'no-store' });
          if (!done) loadedPings.push(Math.round((performance.now() - tp) * 10) / 10);
        } catch {}
      }
    })();
    let dlBytesLive = 0, lastDlEmit = 0;
    const sizes = await Promise.all(batch.map(async (u) => {
      try {
        const r = await fetch(`${u}?r=${Math.random()}`, { cache: 'no-store' });
        if (r.body && r.body.getReader) {
          const reader = r.body.getReader();
          let tot = 0;
          while (true) {
            const { done: d, value } = await reader.read();
            if (d) break;
            if (value) {
              tot += value.byteLength;
              dlBytesLive += value.byteLength;
              const now = performance.now();
              if (now - lastDlEmit >= 120 && (now - t0) > 150) {
                lastDlEmit = now;
                const mbps = Math.round(((dlBytesLive * 8) / ((now - t0) / 1000) / 1_000_000) * 10) / 10;
                emit('download', Math.min(76, 58 + Math.round((dlBytesLive / 6_500_000) * 18)), { phase: 'download', liveMbps: mbps, downMbps: mbps, pingMs: idlePing });
              }
            }
          }
          return tot;
        }
        return (await r.arrayBuffer()).byteLength;
      } catch { return 0; }
    }));
    const dlSec = Math.max(0.2, (performance.now() - t0) / 1000);
    done = true; await pLoop;
    const downloadMbps = Math.round(((sizes.reduce((a, b) => a + b, 0) * 8) / dlSec / 1_000_000) * 100) / 100;
    const loadedDownPing = loadedPings.length ? Math.round((loadedPings.reduce((a, b) => a + b, 0) / loadedPings.length) * 10) / 10 : idlePing;
    emit('download', 76, { phase: 'download', liveMbps: downloadMbps, downMbps: downloadMbps, pingMs: idlePing });

    // Upload cross-check via Cloudflare __up (Fastly CDN is read-only)
    emit('upload', 78, { phase: 'upload', downMbps: downloadMbps, upMbps: 0, pingMs: idlePing });
    const t1 = performance.now();
    let ulBytesLive = 0, lastUlEmit = 0;
    const onUl = (n) => {
      ulBytesLive += n;
      const now = performance.now();
      if (now - lastUlEmit >= 120 && (now - t1) > 150) {
        lastUlEmit = now;
        const mbps = Math.round(((ulBytesLive * 8) / ((now - t1) / 1000) / 1_000_000) * 10) / 10;
        emit('upload', Math.min(92, 78 + Math.round((ulBytesLive / 2_000_000) * 14)), { phase: 'upload', liveMbps: mbps, downMbps: downloadMbps, upMbps: mbps, pingMs: idlePing });
      }
    };
    const ulArr = await Promise.all([cfUploadStream(1_000_000, onUl), cfUploadStream(1_000_000, onUl)]);
    const ulSec = Math.max(0.2, (performance.now() - t1) / 1000);
    const uploadMbps = Math.round(((ulArr.reduce((a, b) => a + b, 0) * 8) / ulSec / 1_000_000) * 100) / 100;
    const bloatDelta = Math.max(0, (loadedDownPing || 0) - (idlePing || 0));
    emit('scoring', 94, { phase: 'scoring', downMbps: downloadMbps, upMbps: uploadMbps, pingMs: idlePing });

    return {
      timestamp: new Date().toISOString(),
      provider: 'fastly',
      providerLabel: 'Fastly Global CDN',
      downloadMbps, uploadMbps,
      idlePingMs: idlePing, jitterMs: 0,
      loadedDownPingMs: loadedDownPing, loadedUpPingMs: loadedDownPing,
      bufferbloatDeltaMs: Math.round(bloatDelta),
      bufferbloatGrade: gradeBloat(bloatDelta),
      serverColo: 'Fastly Edge',
      isp: 'Fastly CDN',
    };
  }

  // ---------- UNIFIED ENTRYPOINT + MULTI-COMPARE ----------
  async function runBrowserSpeedtest(quickMode = false, provider = 'cloudflare', onProgress = null) {
    if (provider === 'mlab') return runMlabSpeedtest(quickMode, onProgress);
    if (provider === 'fastly') return runFastlySpeedtest(quickMode, onProgress);
    if (provider === 'multi') {
      const cf = await runCloudflareSpeedtest(true, (s, p, live) => onProgress && onProgress(s, Math.round(40 + (p - 40) * 0.45), { ...(live || {}), activeServer: '1/2 · Cloudflare', serverKey: 'cloudflare' }));
      let ml = null;
      try { ml = await runMlabSpeedtest(true, (s, p, live) => onProgress && onProgress(s, Math.round(66 + (p - 40) * 0.5), { ...(live || {}), activeServer: '2/2 · M-Lab (Google)', serverKey: 'mlab' })); } catch {}
      if (!ml) return cf;
      const best = ml.downloadMbps > cf.downloadMbps ? { ...ml } : { ...cf };
      best.provider = 'multi';
      best.providerLabel = 'Compare (Cloudflare + M-Lab)';
      best.comparison = [
        { name: 'Cloudflare', down: cf.downloadMbps, up: cf.uploadMbps, ping: cf.idlePingMs, bloat: cf.bufferbloatGrade, colo: cf.serverColo },
        { name: 'M-Lab (Google)', down: ml.downloadMbps, up: ml.uploadMbps, ping: ml.idlePingMs, bloat: ml.bufferbloatGrade, colo: ml.serverColo },
      ];
      return best;
    }
    return runCloudflareSpeedtest(quickMode, onProgress);
  }

  async function runBrowserDns() {
    const resolvers = [
      { id: 'cf', label: 'Cloudflare DoH (1.1.1.1)', ip: '1.1.1.1', url: (d) => `https://cloudflare-dns.com/dns-query?name=${d}&type=A`, headers: { Accept: 'application/dns-json' } },
      { id: 'cf_sec', label: 'Cloudflare Malware DoH (1.1.1.2)', ip: '1.1.1.2', url: (d) => `https://security.cloudflare-dns.com/dns-query?name=${d}&type=A`, headers: { Accept: 'application/dns-json' } },
      { id: 'google', label: 'Google DoH (8.8.8.8)', ip: '8.8.8.8', url: (d) => `https://dns.google/resolve?name=${d}&type=A`, headers: {} },
    ];
    const domains = ['www.google.com', 'www.cloudflare.com', 'en.wikipedia.org', 'www.amazon.com'];

    const results = await Promise.all(resolvers.map(async (r) => {
      try { await fetch(r.url('example.com'), { headers: r.headers, cache: 'no-store' }); } catch {}
      const times = [];
      for (const d of domains) {
        const t0 = performance.now();
        try {
          const resp = await fetch(r.url(d) + `&t=${Math.random()}`, { headers: r.headers, cache: 'no-store' });
          if (resp.ok) { await resp.json(); times.push(Math.round((performance.now() - t0) * 10) / 10); }
        } catch {}
      }
      const avg = times.length ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10 : null;
      return {
        id: r.id, label: r.label, ip: r.ip,
        pingMin: avg, pingAvg: avg, pingMax: avg, pingLoss: times.length === 0 ? 100 : 0,
        queryAvgMs: avg, okCount: times.length, totalQueries: domains.length, googlePtr: null, cdnPop: null,
      };
    }));

    const sorted = results.filter((x) => x.queryAvgMs !== null).sort((a, b) => a.queryAvgMs - b.queryAvgMs);
    const currentLike = sorted[0] ? { ...sorted[0], id: 'current', label: 'Browser DoH Baseline', ip: sorted[0].ip } : null;

    return {
      timestamp: new Date().toISOString(),
      currentDns: 'Browser/DoH Mode',
      fastestRecommended: sorted[0] || null,
      results: currentLike ? [currentLike, ...results] : results,
      source: 'browser-doh',
    };
  }

  return { detectDeviceInfo, runBrowserSystem, runBrowserSpeedtest, runBrowserDns };
})();
