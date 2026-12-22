/* NetPulse Studio - Browser-Native Mobile/PWA Diagnostic Engine (iOS, iPadOS, Android, macOS, Windows) */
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

    const isMobile = isIpad || isIphone || isAndroid;
    return { osLabel, isMobile, isIpad, isIphone, isAndroid };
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
    } catch {
      return null;
    }
  }

  async function runBrowserSystem(manualWifi) {
    const dev = detectDeviceInfo();
    const trace = await fetchCfTrace();
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;

    // Mobile browsers restrict raw SSID/BSSID/RSSI for privacy, so combine navigator.connection + optional manual input
    let wifi = { connected: true, ssid: '(Browser Privacy Restricted)', adapter: dev.osLabel };
    const bandInput = manualWifi && manualWifi.band ? manualWifi.band : null;
    const sigInput = manualWifi && manualWifi.signalPct ? Number(manualWifi.signalPct) : null;
    const genInput = manualWifi && manualWifi.generation ? manualWifi.generation : null;

    if (bandInput || sigInput || genInput) {
      wifi = {
        connected: bandInput !== 'Ethernet',
        ssid: '(Mobile/Browser Input)',
        adapter: dev.osLabel,
        band: bandInput || '5 GHz',
        generation: genInput || 'Wi-Fi 6 (802.11ax)',
        signalPct: sigInput || 80,
        estRssi: sigInput ? Math.round((sigInput / 2) - 100) : -60,
        rxMbps: conn && conn.downlink ? Math.round(conn.downlink * 10) : 400,
        txMbps: conn && conn.downlink ? Math.round(conn.downlink * 10) : 400,
        channel: 0,
      };
    } else if (conn) {
      wifi = {
        connected: conn.type !== 'ethernet',
        ssid: `(Browser API: ${conn.type || conn.effectiveType || 'wifi'})`,
        adapter: dev.osLabel,
        band: '5 GHz (est.)',
        generation: 'Wi-Fi 6 / Mobile',
        signalPct: conn.rtt && conn.rtt > 150 ? 60 : 82,
        estRssi: conn.rtt && conn.rtt > 150 ? -70 : -59,
        rxMbps: conn.downlink ? Math.round(conn.downlink * 20) : 300,
        txMbps: conn.downlink ? Math.round(conn.downlink * 20) : 300,
        channel: 0,
      };
    } else {
      wifi = {
        connected: true,
        ssid: '(Mobile/Browser Mode)',
        adapter: dev.osLabel,
        band: '5 GHz (unverified on iOS)',
        generation: 'Wi-Fi 6 (assumed)',
        signalPct: 80,
        estRssi: -60,
        rxMbps: 400,
        txMbps: 400,
        channel: 0,
      };
    }

    return {
      timestamp: new Date().toISOString(),
      runtime: `browser-pwa (${dev.osLabel})`,
      os: dev.osLabel,
      hostname: dev.isMobile ? (dev.isIpad ? 'iPad' : dev.isIphone ? 'iPhone' : 'Android-Device') : 'Browser-Client',
      gateway: null,
      gatewayPing: null,
      dnsServers: [],
      wifi,
      adapterProps: conn ? {
        'Connection Type': conn.type || conn.effectiveType || 'unknown',
        'Browser Est. RTT': conn.rtt ? `${conn.rtt} ms` : 'N/A',
        'Protocol': trace && trace.http ? trace.http : 'HTTPS',
      } : { 'Protocol': trace && trace.http ? trace.http : 'HTTPS' },
      interfaces: [],
      publicInfo: trace ? {
        ip: trace.ip || null,
        isp: 'Detected via Browser (Cloudflare Edge)',
        asn: null,
        city: null,
        country: trace.loc || null,
        colo: trace.colo || null,
      } : null,
      browserOnly: true,
    };
  }

  async function probeCfLatency() {
    const t0 = performance.now();
    try {
      const r = await fetch(`https://speed.cloudflare.com/__down?bytes=0&r=${Math.random()}`, { cache: 'no-store' });
      await r.arrayBuffer();
      return Math.round((performance.now() - t0) * 10) / 10;
    } catch {
      return null;
    }
  }

  async function downloadStream(bytes) {
    try {
      const r = await fetch(`https://speed.cloudflare.com/__down?bytes=${bytes}&r=${Math.random()}`, { cache: 'no-store' });
      const buf = await r.arrayBuffer();
      return buf.byteLength;
    } catch {
      return 0;
    }
  }

  async function uploadStream(bytes) {
    try {
      const payload = new Uint8Array(bytes);
      payload.fill(97);
      const r = await fetch('https://speed.cloudflare.com/__up', {
        method: 'POST',
        body: payload,
        cache: 'no-store',
      });
      return r.ok ? bytes : 0;
    } catch {
      return 0;
    }
  }

  async function runBrowserSpeedtest(quickMode = false) {
    const trace = await fetchCfTrace();
    await probeCfLatency(); // warm TLS

    const idleSamples = [];
    const probeCount = quickMode ? 4 : 6;
    for (let i = 0; i < probeCount; i++) {
      const ms = await probeCfLatency();
      if (ms !== null) idleSamples.push(ms);
    }
    const idlePing = idleSamples.length
      ? Math.round((idleSamples.reduce((a, b) => a + b, 0) / idleSamples.length) * 10) / 10
      : null;
    let jitter = 0;
    if (idleSamples.length > 1) {
      let diffs = 0;
      for (let i = 1; i < idleSamples.length; i++) diffs += Math.abs(idleSamples[i] - idleSamples[i - 1]);
      jitter = Math.round((diffs / (idleSamples.length - 1)) * 10) / 10;
    }

    // Download streams + concurrent loaded latency probes
    const dlSize = quickMode ? 4_000_000 : 8_000_000;
    const dlStreams = quickMode ? 2 : 3;
    const loadedDown = [];
    let dlDone = false;
    const dlProbeLoop = (async () => {
      while (!dlDone && loadedDown.length < 5) {
        const ms = await probeCfLatency();
        if (ms !== null && !dlDone) loadedDown.push(ms);
      }
    })();
    const t0 = performance.now();
    const dlArr = await Promise.all(Array.from({ length: dlStreams }, () => downloadStream(dlSize)));
    const dlSec = (performance.now() - t0) / 1000;
    dlDone = true;
    await dlProbeLoop;
    const dlBytes = dlArr.reduce((a, b) => a + b, 0);
    const downloadMbps = dlSec > 0 ? Math.round(((dlBytes * 8) / dlSec / 1_000_000) * 100) / 100 : 0;
    const loadedDownPing = loadedDown.length
      ? Math.round((loadedDown.reduce((a, b) => a + b, 0) / loadedDown.length) * 10) / 10
      : idlePing;

    // Upload streams + concurrent loaded latency probes
    const ulSize = 1_000_000;
    const ulStreams = quickMode ? 2 : 3;
    const loadedUp = [];
    let ulDone = false;
    const ulProbeLoop = (async () => {
      while (!ulDone && loadedUp.length < 5) {
        const ms = await probeCfLatency();
        if (ms !== null && !ulDone) loadedUp.push(ms);
      }
    })();
    const t1 = performance.now();
    const ulArr = await Promise.all(Array.from({ length: ulStreams }, () => uploadStream(ulSize)));
    const ulSec = (performance.now() - t1) / 1000;
    ulDone = true;
    await ulProbeLoop;
    const ulBytes = ulArr.reduce((a, b) => a + b, 0);
    const uploadMbps = ulSec > 0 ? Math.round(((ulBytes * 8) / ulSec / 1_000_000) * 100) / 100 : 0;
    const loadedUpPing = loadedUp.length
      ? Math.round((loadedUp.reduce((a, b) => a + b, 0) / loadedUp.length) * 10) / 10
      : idlePing;

    const bloatDelta = Math.max((loadedDownPing || 0) - (idlePing || 0), (loadedUpPing || 0) - (idlePing || 0));
    let bufferbloatGrade = 'A+';
    if (bloatDelta > 300) bufferbloatGrade = 'F';
    else if (bloatDelta > 180) bufferbloatGrade = 'D';
    else if (bloatDelta > 100) bufferbloatGrade = 'C';
    else if (bloatDelta > 45) bufferbloatGrade = 'B';
    else if (bloatDelta > 15) bufferbloatGrade = 'A';

    return {
      timestamp: new Date().toISOString(),
      downloadMbps,
      uploadMbps,
      idlePingMs: idlePing,
      jitterMs: jitter,
      loadedDownPingMs: loadedDownPing,
      loadedUpPingMs: loadedUpPing,
      bufferbloatDeltaMs: Math.round(bloatDelta),
      bufferbloatGrade,
      serverColo: trace ? trace.colo : null,
      isp: 'Cloudflare Browser Test',
      clientIp: trace ? trace.ip : null,
      source: 'browser-native',
    };
  }

  async function runBrowserDns() {
    const resolvers = [
      { id: 'cf', label: 'Cloudflare DoH (1.1.1.1)', ip: '1.1.1.1', url: (d) => `https://cloudflare-dns.com/dns-query?name=${d}&type=A`, headers: { Accept: 'application/dns-json' } },
      { id: 'cf_sec', label: 'Cloudflare Malware DoH (1.1.1.2)', ip: '1.1.1.2', url: (d) => `https://security.cloudflare-dns.com/dns-query?name=${d}&type=A`, headers: { Accept: 'application/dns-json' } },
      { id: 'google', label: 'Google DoH (8.8.8.8)', ip: '8.8.8.8', url: (d) => `https://dns.google/resolve?name=${d}&type=A`, headers: {} },
    ];
    const domains = ['www.google.com', 'www.cloudflare.com', 'en.wikipedia.org', 'www.amazon.com'];

    const results = await Promise.all(resolvers.map(async (r) => {
      // Warm TLS once
      try { await fetch(r.url('example.com'), { headers: r.headers, cache: 'no-store' }); } catch {}
      const times = [];
      for (const d of domains) {
        const t0 = performance.now();
        try {
          const resp = await fetch(r.url(d) + `&t=${Math.random()}`, { headers: r.headers, cache: 'no-store' });
          if (resp.ok) {
            await resp.json();
            times.push(Math.round((performance.now() - t0) * 10) / 10);
          }
        } catch {}
      }
      const avg = times.length ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10 : null;
      return {
        id: r.id, label: r.label, ip: r.ip,
        pingMin: avg, pingAvg: avg, pingMax: avg, pingLoss: times.length === 0 ? 100 : 0,
        queryAvgMs: avg, okCount: times.length, totalQueries: domains.length,
        googlePtr: null, cdnPop: null,
      };
    }));

    const sorted = results.filter((x) => x.queryAvgMs !== null).sort((a, b) => a.queryAvgMs - b.queryAvgMs);
    // Add synthetic current entry equal to median for consistent UI rendering
    const currentLike = sorted[0] ? {
      ...sorted[0],
      id: 'current',
      label: 'Browser DoH Baseline',
      ip: sorted[0].ip,
    } : null;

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
