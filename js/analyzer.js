/* NetPulse Studio - Scoring Engine, ISP ROI Calculator, Wi-Fi Advisor & Do/Don't Rules */
window.NetPulseAnalyzer = (function () {
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v))); }

  function letterGrade(score) {
    if (score >= 93) return 'A+';
    if (score >= 86) return 'A';
    if (score >= 78) return 'B+';
    if (score >= 70) return 'B';
    if (score >= 60) return 'C';
    if (score >= 48) return 'D';
    return 'F';
  }

  function computeIspRoi(state, profile, lang) {
    const es = lang === 'es';
    const planDown = Math.max(10, Number(profile.planDown) || 300);
    const planUp = Math.max(5, Number(profile.planUp) || 50);
    const cost = Math.max(0, Number(profile.monthlyCost) || 65);
    const people = Math.max(1, Number(profile.people) || 2);
    const streams4k = Math.max(0, Number(profile.streams4k) || 1);
    const calls = Math.max(0, Number(profile.videoCalls) || 1);
    const gamers = Math.max(0, Number(profile.gamers) || 0);
    const smartDevs = Math.max(0, Number(profile.smartDevices) || 10);
    const ispType = profile.ispType || 'fiber';
    const walls = profile.walls || 'concrete';

    // Peak realistic household bandwidth requirement
    const neededDown = Math.round(
      streams4k * 25 + calls * 8 + gamers * 20 + people * 15 + Math.min(smartDevs, 60) * 0.6 + 25
    );
    const neededUp = Math.round(
      calls * 6 + gamers * 5 + people * 5 + Math.min(smartDevs, 40) * 0.4 + 10
    );

    const measuredDown = state.speed ? (state.speed.downloadMbps || 0) : null;
    const measuredUp = state.speed ? (state.speed.uploadMbps || 0) : null;
    const wifiLink = state.system && state.system.wifi && state.system.wifi.connected
      ? (state.system.wifi.rxMbps || 0) : null;
    const wifiBand = state.system && state.system.wifi && state.system.wifi.connected
      ? (state.system.wifi.band || '') : '';

    const utilDownPct = measuredDown !== null ? Math.min(130, Math.round((measuredDown / planDown) * 100)) : null;
    const utilUpPct = measuredUp !== null ? Math.min(130, Math.round((measuredUp / planUp) * 100)) : null;
    const needRatio = Math.round((neededDown / planDown) * 100);

    // Recommended right-sized ISP tier
    let idealTier = 100;
    if (neededDown > 500) idealTier = 1000;
    else if (neededDown > 260) idealTier = 500;
    else if (neededDown > 140) idealTier = 300;
    else if (neededDown > 75) idealTier = 200;

    let status = 'balanced';
    let headline = '';
    let explanation = '';
    let estMonthlySavings = 0;

    if (measuredDown !== null && utilDownPct < 55 && planDown >= 300) {
      // Getting much less than paid — check if Wi-Fi/Router or ISP is the bottleneck
      const wifiLikelyLimit = wifiLink !== null && (wifiLink < planDown * 1.15 || /2\.4/i.test(wifiBand) || (state.system.wifi.signalPct || 100) < 65);
      if (wifiLikelyLimit) {
        status = 'wifi_bottleneck';
        headline = es
          ? `Cuello de botella interno (Wi-Fi/Router): recibes solo ${utilDownPct}% de tu plan de ${planDown} Mbps`
          : `Internal Wi-Fi/Router Bottleneck: receiving only ${utilDownPct}% of your ${planDown} Mbps plan`;
        explanation = es
          ? `Pagas por ${planDown} Mbps pero este equipo solo recibe ${measuredDown} Mbps (enlace Wi-Fi ${wifiLink} Mbps en ${wifiBand}). Antes de culpar al proveedor, corrige banda 5 GHz, ubicación de nodos o usa Ethernet.`
          : `You pay for ${planDown} Mbps but this device measures ${measuredDown} Mbps (Wi-Fi PHY ${wifiLink} Mbps on ${wifiBand}). Fix 5 GHz band, node placement, or test via Ethernet before blaming your ISP.`;
      } else {
        status = 'isp_underdelivering';
        headline = es
          ? `Tu proveedor entrega solo ${utilDownPct}% de lo contratado (${measuredDown} / ${planDown} Mbps)`
          : `ISP delivering only ${utilDownPct}% of paid plan (${measuredDown} / ${planDown} Mbps)`;
        explanation = es
          ? `Tu enlace local luce capaz, pero la velocidad real hacia Internet es baja para un plan de ${planDown} Mbps. Revisa cable WAN, QoS del router, congestión horaria del ISP o exige soporte técnico.`
          : `Your local link looks healthy, yet real WAN throughput is far below your ${planDown} Mbps plan. Check WAN Ethernet cable, router QoS, ISP peak congestion, or request an ISP line check.`;
      }
    } else if (planDown >= 900 && neededDown <= 320) {
      status = 'overpaying';
      estMonthlySavings = cost >= 85 ? Math.round(cost * 0.3) : 25;
      headline = es
        ? `Plan sobredimensionado: pagas ${planDown} Mbps pero tu hogar necesita ~${neededDown} Mbps pico`
        : `Over-Subscribed Plan: paying for ${planDown} Mbps while peak household need is ~${neededDown} Mbps`;
      explanation = es
        ? `Con ${people} personas, ${streams4k} TVs 4K y ${calls} videollamadas simultáneas, un plan estable de ${idealTier}–500 Mbps con baja latencia se siente IDÉNTICO en el día a día. Podrías ahorrar ~$${estMonthlySavings}/mes (~$${estMonthlySavings * 12}/año) si bajar de plan no penaliza tu subida.`
        : `With ${people} people, ${streams4k} 4K TVs and ${calls} video calls, a clean ${idealTier}–500 Mbps tier with low latency feels IDENTICAL day-to-day. You could save ~$${estMonthlySavings}/mo (~$${estMonthlySavings * 12}/yr) if upload stays adequate.`;
    } else if (measuredUp !== null && measuredUp < neededUp) {
      status = 'upload_tight';
      headline = es
        ? `Subida ajustada (${measuredUp} Mbps vs ${neededUp} Mbps recomendados)`
        : `Tight Upload Headroom (${measuredUp} Mbps vs ${neededUp} Mbps needed)`;
      explanation = es
        ? `Tu descarga puede estar bien, pero si varios hacen videollamadas o backups a la nube al mismo tiempo, la subida se saturará y disparará el lag.`
        : `Download may be fine, but simultaneous video calls or cloud photo backups will saturate upload and spike latency.`;
    } else {
      status = 'balanced';
      headline = es
        ? `Buen equilibrio entre plan contratado (${planDown} Mbps) y uso real (~${neededDown} Mbps pico)`
        : `Well-balanced ISP plan (${planDown} Mbps) vs peak household demand (~${neededDown} Mbps)`;
      explanation = es
        ? `Tu plan cubre cómodamente el pico del hogar sin desperdicio extremo. Enfócate en mantener latencia baja, DNS rápido y buena cobertura Wi-Fi.`
        : `Your plan comfortably covers peak household demand without major waste. Focus on low latency, fast DNS, and solid Wi-Fi coverage.`;
    }

    return {
      planDown, planUp, cost, ispType, walls,
      neededDown, neededUp, idealTier,
      measuredDown, measuredUp, utilDownPct, utilUpPct, needRatio,
      status, headline, explanation, estMonthlySavings,
    };
  }

  function analyzeWifiUpgrade(state, roi, lang) {
    const es = lang === 'es';
    const wifi = state.system && state.system.wifi ? state.system.wifi : {};
    const currentGen = wifi.connected ? (wifi.generation || 'Wi-Fi 5 (802.11ac)') : 'Ethernet / Unknown';
    const concrete = roi.walls === 'concrete';
    const multiGig = roi.planDown >= 900;

    let verdictTitle = '';
    let verdictBody = '';
    let recommendedGen = 'wifi6';

    if (/Wi-Fi 7/i.test(currentGen)) {
      recommendedGen = 'wifi7';
      verdictTitle = es ? 'Ya cuentas con Wi-Fi 7 — Aprovecha MLO y buena ubicación de nodos' : 'You already run Wi-Fi 7 — Maximize MLO & node placement';
      verdictBody = es
        ? 'Tienes hardware de última generación (2.4, 5 y 6 GHz + MLO). En casas de hormigón, la banda de 5 GHz de Wi-Fi 7 te da excelente alcance y el backhaul cableado permite explotar 6 GHz en cada cuarto.'
        : 'You have top-tier hardware (2.4, 5 & 6 GHz + MLO). In concrete homes, Wi-Fi 7 still excels on 5 GHz, and wired backhaul unlocks full 6 GHz speeds room to room.';
    } else if (/Wi-Fi 6/i.test(currentGen) && !multiGig) {
      recommendedGen = 'wifi6';
      verdictTitle = es
        ? 'Wi-Fi 6 es excelente para tu hogar (OFDMA, mejor estabilidad y gran alcance)'
        : 'Wi-Fi 6 is a great fit for your home (OFDMA, stability & strong reach)';
      verdictBody = es
        ? `Wi-Fi 6 te da mejoras reales en 2.4 y 5 GHz (OFDMA para decenas de equipos, menor latencia y ahorro de batería), incluso con paredes de hormigón. Con un plan de ${roi.planDown} Mbps no necesitas saltar a Wi-Fi 7 aún, salvo que planees fibra ≥1 Gbps.${concrete ? ' Nota: en hormigón, lo que tiene menos alcance es solo la banda de 6 GHz (Wi-Fi 6E/7), no Wi-Fi 6.' : ''}`
        : `Wi-Fi 6 delivers real gains on 2.4 & 5 GHz (OFDMA for many devices, lower jitter, battery savings)—even in concrete homes. On a ${roi.planDown} Mbps plan, Wi-Fi 7 is optional unless moving to ≥1 Gbps fiber.${concrete ? ' Note: only the 6 GHz band (6E/7) attenuates faster through concrete, not Wi-Fi 6.' : ''}`;
    } else if (/Wi-Fi 6/i.test(currentGen) && multiGig) {
      recommendedGen = 'wifi7';
      verdictTitle = concrete
        ? (es ? 'Wi-Fi 6 funciona muy bien en hormigón; Wi-Fi 7 brilla más si cableas nodos' : 'Wi-Fi 6 performs great in concrete; Wi-Fi 7 shines with wired nodes')
        : (es ? 'Wi-Fi 7 (MLO + 6 GHz) aprovecha muy bien planes ≥1 Gbps' : 'Wi-Fi 7 (MLO + 6 GHz) pairs well with ≥1 Gbps fiber');
      verdictBody = es
        ? 'Wi-Fi 6 ya te da gran estabilidad y eficiencia en 5 GHz. Si actualizas a Wi-Fi 7 para exprimir ≥1 Gbps, recuerda que solo la banda de 6 GHz pierde señal más rápido al cruzar hormigón — con nodos bien ubicados o backhaul Ethernet aprovechas todo su potencial.'
        : 'Wi-Fi 6 already delivers great 5 GHz efficiency. If upgrading to Wi-Fi 7 for ≥1 Gbps, note that only the 6 GHz band attenuates faster through concrete—good node placement or Ethernet backhaul unlocks full speed.';
    } else {
      recommendedGen = multiGig ? 'wifi7' : 'wifi6';
      verdictTitle = es
        ? 'Recomendado actualizar a Wi-Fi 6 (o Wi-Fi 7 si tienes fibra ≥1 Gbps)'
        : 'Upgrading to Wi-Fi 6 (or Wi-Fi 7 for ≥1 Gbps fiber) brings real benefits';
      verdictBody = es
        ? 'Pasar a Wi-Fi 6 mejora notablemente la eficiencia en 2.4 y 5 GHz (OFDMA, MU-MIMO, BSS Coloring y menor congestión con múltiples equipos), funcionando excelente tanto en hormigón como en drywall.'
        : 'Moving to Wi-Fi 6 significantly boosts 2.4 & 5 GHz efficiency (OFDMA, MU-MIMO, BSS Coloring, cleaner multi-device airtime) in both concrete and drywall homes.';
    }

    return { currentGen, recommendedGen, verdictTitle, verdictBody, concrete };
  }

  function evaluate(state, profile, lang) {
    const es = lang === 'es';
    const sys = state.system || {};
    const dns = state.dns || {};
    const mtu = state.mtu || {};
    const spd = state.speed || {};
    const dev = state.devices || {};
    const ssh = state.ssh || null;
    const roi = computeIspRoi(state, profile, lang);

    // 1. Speed & ISP Efficiency (0-100) — prioritize real household capability so good 100+ Mbps connections aren't over-penalized by default 500 Mbps plan
    let speedScore = 75;
    let speedNote = es ? 'Sin prueba de velocidad aún' : 'Speedtest not run yet';
    if (state.speed) {
      const ratioDown = Math.min(1, (spd.downloadMbps || 0) / Math.max(10, roi.planDown));
      const ratioNeed = Math.min(1, (spd.downloadMbps || 0) / Math.max(25, roi.neededDown));
      const ratioUp = Math.min(1, (spd.uploadMbps || 0) / Math.max(5, roi.neededUp));
      speedScore = clamp(ratioNeed * 50 + ratioDown * 30 + ratioUp * 20, 15, 100);
      speedNote = `${spd.downloadMbps} ↓ / ${spd.uploadMbps} ↑ Mbps (${roi.utilDownPct || 0}% ${es ? 'del plan' : 'of plan'})`;
    }

    // 2. Latency & Bufferbloat (0-100) — wireless 5G/Starlink get realistic RF thresholds
    let latScore = 75;
    let latNote = es ? 'Sin medición de latencia aún' : 'Latency not measured yet';
    if (state.speed) {
      const idle = spd.idlePingMs || 40;
      const bloat = spd.bufferbloatDeltaMs || 0;
      const jitter = spd.jitterMs || 0;
      const wirelessIsp = roi.ispType === '5g' || roi.ispType === 'starlink';
      let s = 100;
      if (wirelessIsp) {
        if (idle > 120) s -= 22; else if (idle > 80) s -= 12; else if (idle > 50) s -= 5;
        if (bloat > 360) s -= 38; else if (bloat > 240) s -= 24; else if (bloat > 140) s -= 14; else if (bloat > 70) s -= 6;
        if (jitter > 40) s -= 12; else if (jitter > 18) s -= 5;
      } else {
        if (idle > 80) s -= 25; else if (idle > 50) s -= 12; else if (idle > 30) s -= 5;
        if (bloat > 300) s -= 45; else if (bloat > 180) s -= 32; else if (bloat > 100) s -= 20; else if (bloat > 45) s -= 10;
        if (jitter > 25) s -= 15; else if (jitter > 10) s -= 7;
      }
      latScore = clamp(s, 10, 100);
      latNote = `${idle} ms ${es ? 'reposo' : 'idle'} | +${bloat} ms bloat (${spd.bufferbloatGrade || '?'})`;
    }

    // 3. DNS & CDN Routing (0-100)
    let dnsScore = 75;
    let dnsNote = es ? 'Benchmark DNS pendiente' : 'DNS benchmark pending';
    if (state.dns && Array.isArray(dns.results)) {
      const cur = dns.results.find((r) => r.id === 'current');
      const best = dns.fastestRecommended;
      let s = 100;
      if (dns.source === 'browser-doh') {
        // Browser cannot see the router's real DNS: judge ONLY the public resolvers' reachability (never compare against itself)
        const b = best && best.queryAvgMs !== null ? best.queryAvgMs : null;
        if (b === null) s = 55;
        else if (b > 160) s -= 25;
        else if (b > 90) s -= 10;
        dnsScore = clamp(s, 20, 100);
        dnsNote = b !== null
          ? (es ? `DNS públicos: ${b} ms (DoH navegador)` : `Public DNS: ${b} ms (browser DoH)`)
          : (es ? 'DNS públicos no respondieron' : 'Public DNS failed');
      } else {
        if (!cur || cur.queryAvgMs === null) {
          s = 50;
        } else {
          if (cur.queryAvgMs > 120) s -= 35;
          else if (cur.queryAvgMs > 70) s -= 20;
          else if (cur.queryAvgMs > 40) s -= 8;
          if (best && cur.queryAvgMs - best.queryAvgMs > 25) s -= 15;
          if (cur.pingLoss > 0) s -= 15;
        }
        dnsScore = clamp(s, 20, 100);
        dnsNote = cur && cur.queryAvgMs !== null
          ? `${cur.queryAvgMs} ms${cur.cdnPop ? ' (CDN: ' + cur.cdnPop + ')' : ''}${best ? ' | Best: ' + best.ip : ''}`
          : (es ? 'DNS actual no respondió' : 'Current DNS failed');
      }
    }

    // 4. Wi-Fi & Signal Quality (0-100)
    let wifiScore = 80;
    let wifiNote = es ? 'Sin datos de Wi-Fi aún' : 'No Wi-Fi telemetry yet';
    if (state.system) {
      const w = sys.wifi || {};
      const gwAvg = sys.gatewayPing && sys.gatewayPing.avg !== null ? sys.gatewayPing.avg : 2;
      if (!w.connected) {
        wifiScore = gwAvg <= 3 ? 98 : (gwAvg <= 8 ? 88 : 70);
        wifiNote = `Ethernet / Wired (Router ping ${gwAvg} ms)`;
      } else {
        let s = 100;
        if (/2\.4/i.test(w.band || '')) s -= 28;
        if ((w.signalPct || 0) < 55) s -= 28;
        else if ((w.signalPct || 0) < 72) s -= 14;
        if ((w.rxMbps || 0) < 150) s -= 20;
        else if ((w.rxMbps || 0) < 400) s -= 8;
        if (gwAvg > 15) s -= 18;
        else if (gwAvg > 7) s -= 8;
        wifiScore = clamp(s, 15, 100);
        wifiNote = `${w.band} Ch ${w.channel || '?'} | ${w.signalPct}% | ${w.rxMbps} Mbps`;
      }
    }

    // 5. MTU, IPv6 & Network Hygiene (0-100)
    let hygScore = 80;
    let hygNote = es ? 'Prueba MTU/IPv6 pendiente' : 'MTU/IPv6 test pending';
    if (state.mtu) {
      let s = 100;
      if (mtu.ipv6Status === 'broken') s -= 35;
      if (mtu.mtuMismatch) s -= 15;
      if (mtu.doubleNat && !mtu.has464xlat) s -= 12;
      if (ssh && ssh.ok && ssh.nvram) {
        if (ssh.nvram.misc_http_x === '1') s -= 15;
        if (ssh.nvram.upnp_enable === '1') s -= 6;
        if (ssh.nvram.qos_enable === '1' && roi.ispType === '5g') s -= 10;
        if ((ssh.radarHits || 0) > 0) s -= 12;
      }
      hygScore = clamp(s, 20, 100);
      hygNote = `MTU ${mtu.maxPassingMtu} | IPv6: ${mtu.ipv6Status}${mtu.doubleNat ? ' | Double NAT' : ''}`;
    }

    // 6. Hardware & Future Readiness (0-100)
    let futScore = 82;
    let futNote = es ? 'Evaluación hardware pendiente' : 'Hardware check pending';
    if (state.system) {
      const w = sys.wifi || {};
      if (!w.connected) {
        futScore = 95;
        futNote = es ? 'Conexión cableada (óptima estabilidad)' : 'Wired Ethernet (optimal stability)';
      } else {
        const g = w.generation || '';
        if (/Wi-Fi 7/i.test(g)) futScore = 100;
        else if (/Wi-Fi 6E/i.test(g)) futScore = 95;
        else if (/Wi-Fi 6/i.test(g)) futScore = 88;
        else if (/Wi-Fi 5/i.test(g)) futScore = 66;
        else futScore = 40;
        futNote = g;
      }
    }

    const overall = clamp(
      speedScore * 0.24 + latScore * 0.24 + dnsScore * 0.14 + wifiScore * 0.18 + hygScore * 0.12 + futScore * 0.08,
      0, 100
    );

    const categories = [
      { id: 'speed', score: speedScore, note: speedNote },
      { id: 'latency', score: latScore, note: latNote },
      { id: 'dns', score: dnsScore, note: dnsNote },
      { id: 'wifi', score: wifiScore, note: wifiNote },
      { id: 'hygiene', score: hygScore, note: hygNote },
      { id: 'future', score: futScore, note: futNote },
    ];

    // Generate concrete Do's & Don'ts
    const dos = [];
    const donts = [];

    // Wi-Fi band & signal rules (plain-language + exact steps)
    if (sys.wifi && sys.wifi.connected) {
      if (/2\.4/i.test(sys.wifi.band || '')) {
        dos.push({
          priority: 'high',
          title: es ? 'Estás en el Wi-Fi lento (2.4 GHz): pásate a 5 GHz' : 'You are on the slow Wi-Fi band (2.4 GHz): switch to 5 GHz',
          desc: es
            ? `Tu equipo está usando la banda 2.4 GHz (${sys.wifi.rxMbps} Mbps), que es la más lenta y congestionada (mejor dejarla solo para bombillos, cámaras y electrodomésticos). La banda 5 GHz es mucho más rápida y estable.`
            : `Your device is using 2.4 GHz (${sys.wifi.rxMbps} Mbps), the slowest and most crowded band (best left for smart bulbs and appliances). 5 GHz is much faster and smoother.`,
          action: es
            ? 'Paso a paso: si ves una red Wi-Fi con "5G" al final, conéctate a esa. Si usas 1 solo nombre Wi-Fi en Windows: clic derecho en Inicio → Administrador de Dispositivos → Adaptadores de red → tu Wi-Fi → Propiedades → Opciones avanzadas → Preferred Band = Prefer 5GHz.'
            : 'Steps: if you see a Wi-Fi name ending in "5G", connect to it. If you use one unified SSID on Windows: right-click Start → Device Manager → Network Adapters → Wi-Fi → Properties → Advanced → Preferred Band = Prefer 5GHz.',
        });
      }
      if ((sys.wifi.signalPct || 100) < 68) {
        dos.push({
          priority: 'high',
          title: es ? 'La señal Wi-Fi llega débil aquí' : 'Wi-Fi signal is weak in this spot',
          desc: es
            ? `La señal aquí es ${sys.wifi.signalPct}% (~${sys.wifi.estRssi} dBm). Cuando baja de 65%, las paredes frenan la velocidad y el internet se siente inestable aunque tu plan sea rápido.`
            : `Signal here is ${sys.wifi.signalPct}% (~${sys.wifi.estRssi} dBm). Below 65%, walls cut your speed and make video calls stutter even on a fast plan.`,
          action: es
            ? 'Paso a paso: 1) Saca el router de gabinetes o detrás del TV y colócalo alto y a la vista. 2) Si tienes Mesh, pon el nodo secundario a mitad de camino entre el router principal y este cuarto (no dentro del cuarto sin señal), o conéctalo por cable Ethernet.'
            : 'Steps: 1) Move the router out of cabinets or behind TVs to an open, elevated spot. 2) If you have Mesh, place the satellite node halfway between the main router and this room (not inside the dead zone), or wire it with Ethernet.',
        });
      }
    }

    // DNS rule (ONLY when a REAL router/ISP DNS was measured by the local PC/Mac server — never from browser-only baseline!)
    if (dns.results && dns.fastestRecommended && dns.source !== 'browser-doh') {
      const cur = dns.results.find((r) => r.id === 'current');
      if (cur && cur.queryAvgMs !== null && (cur.queryAvgMs - dns.fastestRecommended.queryAvgMs) > 20) {
        dos.push({
          priority: 'med',
          title: es ? 'Tu DNS es lento: cámbialo a uno más rápido' : 'Your DNS is slow: switch to a faster one',
          desc: es
            ? `El DNS es la "guía telefónica" de Internet: traduce nombres (youtube.com) a direcciones. El tuyo tarda ${cur.queryAvgMs} ms y ${dns.fastestRecommended.label} tarda ${dns.fastestRecommended.queryAvgMs} ms. Cada página nueva espera ese tiempo.`
            : `DNS is the internet "phonebook": it turns names (youtube.com) into addresses. Yours takes ${cur.queryAvgMs} ms vs ${dns.fastestRecommended.queryAvgMs} ms on ${dns.fastestRecommended.label}. Every new page waits for it.`,
          action: es
            ? `Paso a paso: entra al panel de tu router → WAN / Internet → DNS → pon Primario ${dns.fastestRecommended.ip} y Secundario 8.8.8.8 → Aplicar. Mejora: páginas y apps abren más rápido (no cambia tu velocidad de descarga).`
            : `Steps: open your router admin → WAN / Internet → DNS → set Primary ${dns.fastestRecommended.ip} and Secondary 8.8.8.8 → Apply. Benefit: pages and apps open faster (does not change download speed).`,
        });
      }
    }

    // MTU / IPv6 rules (plain-language + exact steps)
    if (mtu.ipv6Status === 'broken') {
      dos.push({
        priority: 'high',
        title: es ? 'IPv6 mal configurado: causa pausas de 5–10 seg al abrir apps' : 'Broken IPv6: causes 5–10s pauses when opening apps',
        desc: es
          ? 'Tu router intenta usar direcciones IPv6 modernas pero no tiene salida real a Internet por esa vía. Por eso tu celular o navegador se queda "pensando" varios segundos antes de cargar una página.'
          : 'Your router hands out modern IPv6 addresses that cannot reach the internet, making phones and browsers pause for several seconds before loading pages.',
        action: es
          ? 'Paso a paso: entra al panel de tu router → busca "IPv6" → cámbialo a "Passthrough" (si usas 5G Home) o apágalo ("Disabled") → Guardar. Las páginas abrirán al instante.'
          : 'Steps: open router settings → find "IPv6" → switch to "Passthrough" (on 5G Home) or turn it "Disabled" → Save. Pages will load right away.',
      });
    }
    if (mtu.mtuMismatch) {
      dos.push({
        priority: 'med',
        title: es ? `Ajusta el tamaño de paquetes (MTU) a ${mtu.maxPassingMtu}` : `Set packet size (MTU) to ${mtu.maxPassingMtu}`,
        desc: es
          ? `Tu proveedor acepta paquetes de hasta ${mtu.maxPassingMtu} bytes (menor al estándar 1500, muy común en 5G Home y algunas fibras). Si el router manda paquetes más grandes, algunas apps, VPNs o páginas cargan a medias.`
          : `Your ISP supports packets up to ${mtu.maxPassingMtu} bytes (below the default 1500, common on 5G Home and PPPoE). Larger packets get split or dropped, stalling some apps and VPNs.`,
        action: es
          ? `Paso a paso: entra al panel de tu router → WAN / Internet → busca "MTU" → escribe ${mtu.maxPassingMtu} → Aplicar.`
          : `Steps: open router settings → WAN / Internet → find "MTU" → enter ${mtu.maxPassingMtu} → Apply.`,
      });
    }

    // Bufferbloat rule (plain-language: what it is, why it matters, exact steps per connection type)
    if (state.speed && (spd.bufferbloatDeltaMs || 0) > 100) {
      const loadedMs = Math.max(spd.loadedDownPingMs || 0, spd.loadedUpPingMs || 0);
      dos.push({
        priority: 'high',
        title: es ? 'Tu internet se "traba" cuando alguien descarga o sube algo' : 'Your internet "lags" whenever someone downloads or uploads',
        desc: es
          ? `Con la red en reposo tu ping es ${spd.idlePingMs} ms, pero al usarla sube a ${loadedMs} ms (+${spd.bufferbloatDeltaMs} ms). A esto se le llama Bufferbloat: el router acumula datos en cola y todo lo demás espera. Se nota en videollamadas que se congelan, juegos con lag y páginas que tardan cuando hay una descarga corriendo.`
          : `Idle ping is ${spd.idlePingMs} ms, but under use it jumps to ${loadedMs} ms (+${spd.bufferbloatDeltaMs} ms). This is called Bufferbloat: the router queues data and everything else waits. You feel it as freezing video calls, game lag, and slow pages while a download runs.`,
        action: roi.ispType === '5g'
          ? (es
            ? '1) No actives QoS automático (la velocidad 5G varía y lo confunde). 2) Evita subir backups o fotos pesadas (OneDrive/iCloud) durante videollamadas o ponles límite de subida. 3) Si tu router lo permite, limita la subida manual a ~70% de lo medido.'
            : '1) Do NOT enable automatic QoS (5G speed fluctuates and confuses it). 2) Pause or cap heavy cloud uploads (OneDrive/iCloud) during calls. 3) If your router allows, cap manual upload at ~70% of measured speed.')
          : (es
            ? `1) Abre el panel de tu router y busca "QoS" o "SQM". 2) Actívalo y fija límites en ${Math.round((spd.downloadMbps || 100) * 0.9)} Mbps bajada / ${Math.round((spd.uploadMbps || 20) * 0.9)} Mbps subida (90% de lo medido). 3) Aplica los cambios y vuelve a correr el test. 4) ¿Usas internet 5G/celular? Cámbialo en Plan → Personalizar → ISP para ver el ajuste específico de 5G.`
            : `1) Open your router admin and find "QoS" or "SQM". 2) Enable it and cap speed at ${Math.round((spd.downloadMbps || 100) * 0.9)} Mbps down / ${Math.round((spd.uploadMbps || 20) * 0.9)} Mbps up (90% of measured). 3) Apply and re-run the test. 4) On 5G/cellular home internet? Switch it under Plan → Customize → ISP for 5G-specific advice.`),
      });
    }

    // Bluetooth & 2.4 GHz Peripherals Coexistence rules (Local PC telemetry)
    const bt = sys.bluetoothAudit;
    if (bt) {
      if (bt.usbSuspend || (bt.btPowerSaveCount || 0) > 0) {
        dos.push({
          priority: 'med',
          title: es ? 'Windows está suspendiendo tu Bluetooth (causa lag y teclas pegadas)' : 'Windows is suspending your Bluetooth (causes lag & stuck keys)',
          desc: es
            ? `Detectamos ahorro de energía activo en tu radio Bluetooth / HID${bt.usbSuspend ? ' y USB Selective Suspend encendido' : ''}. Cuando Windows suspende el bus USB interno del Bluetooth por milisegundos, los teclados y mouses inalámbricos sufren micro-cortes o repiten teclas.`
            : `Detected active power saving on your Bluetooth radio / HID devices${bt.usbSuspend ? ' plus USB Selective Suspend enabled' : ''}. Micro-suspends drop key-up packets, causing lag or repeating/stuck keys on Bluetooth keyboards.`,
          action: es
            ? '1) Abre Administrador de Dispositivos (Device Manager) → Bluetooth → Intel/Wireless Bluetooth → Propiedades → Administración de energía → desmarca "Permitir que el equipo apague este dispositivo". 2) Repite en Dispositivos de interfaz humana (HID) para tu teclado Bluetooth. 3) En Opciones de energía → Configuración USB → desactiva "Suspensión selectiva de USB".'
            : '1) Open Device Manager → Bluetooth → Wireless Bluetooth adapter → Properties → Power Management → uncheck "Allow the computer to turn off this device". 2) Repeat under Human Interface Devices for your Bluetooth keyboard. 3) In Windows Power Options → USB settings → disable "USB selective suspend".',
        });
      }
      if (bt.driverDriftDays && bt.driverDriftDays > 180 && bt.wifiDriver && bt.btDriver) {
        dos.push({
          priority: 'med',
          title: es ? `Driver Bluetooth desfasado vs Wi-Fi (${Math.round(bt.driverDriftDays / 30)} meses de diferencia)` : `Bluetooth driver out of sync with Wi-Fi (${Math.round(bt.driverDriftDays / 30)} months apart)`,
          desc: es
            ? `Tu chip combo tiene Wi-Fi (${bt.wifiDriver.version}, ${bt.wifiDriver.date}) y Bluetooth (${bt.btDriver.version}, ${bt.btDriver.date}). Ambos comparten el mismo chip y antenas (PTA); un desfase grande provoca cortes en teclados y audio Bluetooth.`
            : `Your combo card runs Wi-Fi (${bt.wifiDriver.version}, ${bt.wifiDriver.date}) alongside Bluetooth (${bt.btDriver.version}, ${bt.btDriver.date}). Both share the same silicon and antennas (PTA); a large version gap causes Bluetooth HID drops and stutter.`,
          action: es
            ? '1) Descarga el driver más reciente de "Intel Wireless Bluetooth" desde intel.com (o ejecuta Intel Driver & Support Assistant). 2) Instala y reinicia la PC para alinear ambos drivers.'
            : '1) Download the latest "Intel Wireless Bluetooth" driver from intel.com (or run Intel Driver & Support Assistant). 2) Install and reboot to align both combo drivers.',
        });
      }
      if ((bt.rfDongles && bt.rfDongles.length) || (bt.duplicateBt && bt.duplicateBt.length)) {
        const partsEs = [];
        const partsEn = [];
        if (bt.rfDongles && bt.rfDongles.length) {
          partsEs.push(`receptor 2.4 GHz (${bt.rfDongles.join(', ')})`);
          partsEn.push(`2.4 GHz dongle (${bt.rfDongles.join(', ')})`);
        }
        if (bt.duplicateBt && bt.duplicateBt.length) {
          const dupStr = bt.duplicateBt.map((d) => `${d.count}x ${d.name}`).join(', ');
          partsEs.push(`perfiles Bluetooth duplicados (${dupStr})`);
          partsEn.push(`duplicate Bluetooth pairings (${dupStr})`);
        }
        dos.push({
          priority: 'low',
          title: es ? 'Optimiza interferencia 2.4 GHz y perfiles Bluetooth duplicados' : 'Clean up 2.4 GHz dongle interference & duplicate Bluetooth profiles',
          desc: es
            ? `Detectamos ${partsEs.join(' y ')}. Los receptores 2.4 GHz (como LIGHTSPEED/Unifying) conectados en puertos USB 3.0 junto a las antenas traseras generan ruido directo sobre Bluetooth, y los perfiles duplicados compiten por el mismo controlador.`
            : `Detected ${partsEn.join(' and ')}. 2.4 GHz dongles (LIGHTSPEED/Unifying) plugged into USB 3.0 ports near rear Wi-Fi/BT antennas cause direct 2.4 GHz interference, and duplicate pairings add unnecessary BLE polling.`,
          action: es
            ? '1) Mueve el receptor USB 2.4 GHz a un puerto USB 2.0 (negro) o al frente del gabinete/extensor lejos de las antenas traseras. 2) En Configuración de Windows → Bluetooth → elimina las copias desconectadas del mismo mouse/teclado.'
            : '1) Move any 2.4 GHz USB receiver to a black USB 2.0 port or front/extension cable away from rear antennas. 2) In Windows Settings → Bluetooth → remove disconnected duplicate copies of the same mouse/keyboard.',
        });
      }
      if (bt.vpnFilters && bt.vpnFilters.length) {
        dos.push({
          priority: 'low',
          title: es ? `VPN / Filtro de red activo en segundo plano (${bt.vpnFilters.slice(0, 2).join(', ')})` : `Background VPN / traffic filter active (${bt.vpnFilters.slice(0, 2).join(', ')})`,
          desc: es
            ? `Detectamos procesos de VPN o Threat Protection (${bt.vpnFilters.join(', ')}). Incluso cuando el VPN está desconectado, los filtros de inspección de tráfico/DNS en segundo plano pueden añadir latencia y bajar la velocidad en las pruebas.`
            : `Detected active VPN or Threat Protection background services (${bt.vpnFilters.join(', ')}). Even when disconnected, background DNS/HTTP inspection filters can add latency and reduce speed test accuracy.`,
          action: es
            ? '1) Si no usas Threat Protection activamente, desactívalo dentro de tu app de VPN (o ciérrala temporalmente al correr pruebas). 2) Vuelve a correr el test para medir la velocidad real sin filtros.'
            : '1) If you are not actively using Threat Protection, disable it inside your VPN app (or quit the app briefly during tests). 2) Re-run the test to measure true unfiltered speed.',
        });
      }
      if (bt.cloudSync && bt.cloudSync.length && state.speed && ((spd.bufferbloatDeltaMs || 0) > 80 || (spd.downloadMbps || 999) < 80)) {
        dos.push({
          priority: 'med',
          title: es ? `Sincronización en la nube activa (${bt.cloudSync.join(', ')})` : `Cloud sync running in background (${bt.cloudSync.join(', ')})`,
          desc: es
            ? `Detectamos ${bt.cloudSync.join(', ')} corriendo mientras tu prueba mostró latencia bajo carga o velocidad reducida. Las ráfagas de subida/bajada en la nube saturan la subida y disparan el ping (Bufferbloat).`
            : `Detected ${bt.cloudSync.join(', ')} active while your test showed elevated bufferbloat or lower speed. Background cloud sync bursts saturate upload bandwidth and spike ping.`,
          action: es
            ? '1) Pausa la sincronización temporalmente (o limita su velocidad de subida en configuración) antes de videollamadas o pruebas de velocidad. 2) Vuelve a correr NetPulse para confirmar la mejora.'
            : '1) Pause cloud sync temporarily (or cap its upload rate in settings) during video calls or speed tests. 2) Re-run NetPulse to confirm the improvement.',
        });
      }
    }

    // 30s Stability Test findings (Web + Local)
    if (state.stability) {
      const st = state.stability;
      if (st.lossPct > 0 || st.jitterMs > 20 || st.maxMs > 180) {
        dos.push({
          priority: st.lossPct >= 2 || st.jitterMs > 30 ? 'high' : 'med',
          title: es
            ? `Inestabilidad en prueba de 30s (Jitter ±${st.jitterMs} ms · Pérdida ${st.lossPct}%)`
            : `Instability in 30s test (Jitter ±${st.jitterMs} ms · Loss ${st.lossPct}%)`,
          desc: es
            ? `Tu ping promedio fue ${st.avgMs} ms pero tuvo picos hasta ${st.maxMs} ms${st.lossPct > 0 ? ` y ${st.lossPct}% de cortes` : ''}. Esto causa congelamientos en videollamadas y lag en juegos aunque la descarga parezca buena.`
            : `Average ping was ${st.avgMs} ms with spikes up to ${st.maxMs} ms${st.lossPct > 0 ? ` and ${st.lossPct}% packet loss` : ''}. This causes video call freezes and gaming stutter even when download speed looks fine.`,
          action: es
            ? '1) Pausa subidas en la nube (OneDrive, iCloud, Dropbox) o apps de VPN/Threat Protection en segundo plano. 2) Si usas Wi-Fi, confirma que estás en 5 GHz (no 2.4 GHz). 3) En 5G Home Internet, prueba mover el módem cerca de una ventana mirando hacia la torre.'
            : '1) Pause background cloud uploads (OneDrive, iCloud, Dropbox) or VPN/Threat Protection filters. 2) Confirm you are on 5 GHz Wi-Fi (not 2.4 GHz). 3) On 5G Home Internet, place the gateway near a window facing the cell tower.',
        });
      }
    }

    // Room Walk Test coverage gap findings (Web + Local)
    if (state.roomTests && state.roomTests.length >= 2) {
      const sortedR = [...state.roomTests].sort((a, b) => (b.downloadMbps || 0) - (a.downloadMbps || 0));
      const bestR = sortedR[0];
      const worstR = sortedR[sortedR.length - 1];
      const dropPct = bestR.downloadMbps > 0 ? Math.round(((bestR.downloadMbps - worstR.downloadMbps) / bestR.downloadMbps) * 100) : 0;
      if (dropPct >= 40) {
        dos.push({
          priority: dropPct >= 60 ? 'high' : 'med',
          title: es
            ? `Zona débil detectada en ${worstR.room} (-${dropPct}% vs ${bestR.room})`
            : `Weak Wi-Fi zone detected in ${worstR.room} (-${dropPct}% vs ${bestR.room})`,
          desc: es
            ? `En ${bestR.room} mediste ${bestR.downloadMbps} Mbps, pero en ${worstR.room} bajó a ${worstR.downloadMbps} Mbps. Esto confirma pérdida de señal por distancia o paredes.`
            : `${bestR.room} reached ${bestR.downloadMbps} Mbps, while ${worstR.room} dropped to ${worstR.downloadMbps} Mbps due to distance or walls.`,
          action: es
            ? `1) Coloca un nodo Mesh a mitad de camino entre tu router principal y ${worstR.room} (no dentro de la zona muerta). 2) Fija (Bind) los equipos estacionarios de ${worstR.room} a ese nodo más cercano. 3) Nunca uses repetidores baratos sin backhaul dedicado.`
            : `1) Place a Mesh node halfway between your main router and ${worstR.room} (not inside the dead zone). 2) Bind stationary devices in ${worstR.room} to that nearest node. 3) Avoid cheap single-band repeaters without dedicated backhaul.`,
        });
      }
    }

    // 5G Home Internet (T-Mobile / Verizon) real-world playbook (Web + Local)
    if (roi.ispType === '5g') {
      dos.push({
        priority: 'med',
        title: es ? 'Optimización clave para 5G Home Internet (MTU 1420, sin Wi-Fi doble ni QoS)' : 'Essential 5G Home Internet tuning (MTU 1420, no double Wi-Fi, no auto-QoS)',
        desc: es
          ? 'En 5G Home Internet (como T-Mobile G4SE o Verizon), dejar el Wi-Fi del módem encendido choca con tu Mesh, el MTU 1500 fragmenta paquetes (464XLAT usa 1420) y las horas pico (5–10 PM) bajan prioridad (QCI 9).'
          : 'On 5G Home Internet (T-Mobile G4SE / Verizon), leaving the gateway Wi-Fi on interferes with your Mesh, MTU 1500 fragments 464XLAT packets (1420 is optimal), and evening peak hours (5–10 PM) deprioritize traffic (QCI 9).',
        action: es
          ? '1) Apaga el Wi-Fi del módem ISP (en T-Mobile usa la app HINT Control) para que solo transmita tu Mesh. 2) En tu router fija WAN MTU = 1420, DNS = 1.1.1.1 / 8.8.8.8 y deja QoS automático apagado. 3) Si notas pausas de 5–10s al abrir apps, desactiva IPv6 Passthrough.'
          : '1) Turn OFF the ISP gateway Wi-Fi (use HINT Control app on T-Mobile) so only your Mesh broadcasts. 2) Set router WAN MTU = 1420, DNS = 1.1.1.1 / 8.8.8.8, and keep auto-QoS OFF. 3) If apps pause 5–10s on load, disable IPv6 Passthrough.',
      });
    }

    // Smart Home / IoT & Philips Hue Zigbee Coexistence (Web + Local when >= 12 smart devices)
    if ((Number(profile.smartDevices) || 0) >= 12) {
      dos.push({
        priority: 'low',
        title: es ? 'Optimiza 2.4 GHz para Smart Home, Philips Hue, A/Cs y abanicos Wi-Fi' : 'Optimize 2.4 GHz for Smart Home, Philips Hue, A/Cs & smart fans',
        desc: es
          ? 'Los equipos IoT (switches Philips Hue Zigbee, abanicos Hunter, aires Midea/AirMax, cerraduras Yale y cámaras) sufren cortes cuando 2.4 GHz usa 40 MHz, canal 11 solapado con Zigbee o Airtime Fairness.'
          : 'IoT gear (Philips Hue Zigbee switches, smart ceiling fans, A/Cs, Yale locks, and cameras) drop commands when 2.4 GHz uses 40 MHz, overlaps Zigbee on Ch 11, or runs Airtime Fairness.',
        action: es
          ? '1) En tu router 2.4 GHz: fija Canal 1, ancho 20 MHz, WPA2-AES, Airtime Fairness OFF, Roaming Assistant 2.4G OFF y DTIM = 3 (protege baterías de cámaras y smart locks). 2) En Philips Hue cambia el canal Zigbee a 20 (mayor potencia y cero choque con Wi-Fi Canal 1). 3) Fija (Bind) equipos fijos (TVs, abanicos, A/Cs, horno) y deja libres los móviles (celulares, Roombas, Switch).'
          : '1) On router 2.4 GHz: lock Channel 1, 20 MHz width, WPA2-AES, Airtime Fairness OFF, 2.4G Roaming Assistant OFF, and DTIM = 3 (protects battery locks/cameras). 2) Set Philips Hue Zigbee channel to 20 (stronger TX power & zero overlap with Wi-Fi Ch 1). 3) Bind stationary gear (TVs, fans, A/Cs) and leave movable gear (phones, Roombas, Switch) unbound.',
      });
    }

    // Concrete / Mesh Backhaul DFS Radar guidance (Web + Local)
    if (roi.walls === 'concrete') {
      dos.push({
        priority: 'low',
        title: es ? 'Paredes de hormigón + Mesh: fija el Backhaul en UNII-3 (Canal 149/80 sin DFS)' : 'Concrete walls + Mesh: pin Backhaul to non-DFS UNII-3 (Channel 149/80)',
        desc: es
          ? 'Los canales DFS (52–144) sufren desconexiones por radar y bajan potencia. Fijar el enlace Mesh (5 GHz-2) en Canal 149 a 80 MHz da máxima potencia legal y atraviesa mucho mejor el concreto.'
          : 'DFS channels (52–144) drop when radar is detected and run lower TX power. Pinning Mesh backhaul (5 GHz-2) to Channel 149 at 80 MHz delivers maximum legal power through concrete.',
        action: es
          ? '1) En tu router Mesh → Wireless → 5 GHz-2 (Backhaul) → desactiva Auto DFS y fija Canal 149 a 80 MHz. 2) En concreto, Wi-Fi 6 (5 GHz) rinde mejor que 6 GHz a través de paredes.'
          : '1) In your Mesh router → Wireless → 5 GHz-2 (Backhaul) → disable Auto DFS and set Channel 149 at 80 MHz. 2) Through concrete, Wi-Fi 6 (5 GHz) holds stronger range than 6 GHz.',
      });
    }

    // High idle ping or low speed in Web mode -> practical background upload / VPN check
    if (state.speed && !state.online && ((spd.idlePingMs || 0) > 65 || (spd.downloadMbps || 999) < 55)) {
      dos.push({
        priority: 'med',
        title: es ? 'Revisa subidas en segundo plano (OneDrive / iCloud) y filtros VPN' : 'Check background uploads (OneDrive / iCloud) & VPN traffic filters',
        desc: es
          ? `Mediste ${spd.downloadMbps} Mbps y ${spd.idlePingMs} ms de ping. Una subida silenciosa de fotos/backups o un filtro VPN (como Threat Protection activo aunque el VPN esté desconectado) satura la subida y dispara la latencia.`
          : `Measured ${spd.downloadMbps} Mbps and ${spd.idlePingMs} ms ping. A silent cloud backup upload or VPN filter (like Threat Protection running while disconnected) saturates upload and spikes latency.`,
        action: es
          ? '1) Pausa OneDrive / iCloud / Google Drive por 1 minuto y vuelve a medir. 2) Desactiva Threat Protection o cierra tu app de VPN temporalmente. 3) Corre NetPulse Studio Local en PC/Mac para detectar automáticamente qué app está frenando tu red.'
          : '1) Pause OneDrive / iCloud / Google Drive for 1 minute and re-test. 2) Disable Threat Protection or quit your VPN app briefly. 3) Run NetPulse Studio Local on PC/Mac to auto-detect background apps and Wi-Fi/Bluetooth conflicts.',
      });
    }

    // Stationary devices rule
    const stationaryCount = dev.devices ? dev.devices.filter((d) => d.stationaryCandidate).length : 0;
    if (stationaryCount >= 3) {
      dos.push({
        priority: 'low',
        title: es ? `Fija ${stationaryCount} equipos que no se mueven a su nodo más cercano` : `Lock ${stationaryCount} stationary devices to their nearest node`,
        desc: es
          ? 'Detectamos TVs, parlantes o dispositivos fijos. Cuando hay un corte de luz o reinicio, a veces se conectan al router lejano y se vuelven lentos.'
          : 'Detected stationary TVs, speakers, or hubs. After a reboot they can accidentally connect to a faraway node and become slow.',
        action: es
          ? 'Paso a paso: abre la app de tu Mesh (ASUS, Deco, Eero, etc.) → toca cada TV/parlante/PC fija → activa "Bind / Fijar al nodo más cercano". Nunca lo actives en celulares ni laptops.'
          : 'Steps: open your Mesh app (ASUS, Deco, Eero, etc.) → tap each TV/speaker/desktop → enable "Bind / Lock to nearest node". Never do this on phones or laptops.',
      });
    }

    // ROI rule
    if (roi.status === 'overpaying') {
      dos.push({
        priority: 'med',
        title: es ? `Podrías ahorrar ~$${roi.estMonthlySavings}/mes bajando a un plan de ${roi.idealTier}–500 Mbps` : `You could save ~$${roi.estMonthlySavings}/mo on a ${roi.idealTier}–500 Mbps plan`,
        desc: roi.explanation,
        action: es
          ? 'Paso a paso: antes de cambiar de plan, confirma con tu proveedor que el plan más económico conserve al menos 25–50 Mbps de subida (para videollamadas y cámaras).'
          : 'Steps: before downgrading, confirm with your ISP that the cheaper plan still includes at least 25–50 Mbps upload (for video calls and cameras).',
      });
    }

    // SSH-specific findings
    if (ssh && ssh.ok && ssh.nvram) {
      if ((ssh.radarHits || 0) > 0) {
        dos.push({
          priority: 'high',
          title: es ? 'Tu Wi-Fi 5 GHz sufre cortes por radar (canales DFS)' : 'Your 5 GHz Wi-Fi is dropping due to radar (DFS channels)',
          desc: es
            ? `El router registró ${ssh.radarHits} alertas de radar. Cuando pasa esto, el router apaga 5 GHz temporalmente y desconecta tus equipos.`
            : `Your router logged ${ssh.radarHits} radar alerts, forcing it to temporarily drop 5 GHz devices.`,
          action: es
            ? 'Paso a paso: en tu router → Wireless → 5 GHz → desactiva "Auto DFS" y elige un canal fijo limpio (36, 44 o 149) → Aplicar.'
            : 'Steps: in router → Wireless → 5 GHz → turn off "Auto DFS" and pick a fixed clean channel (36, 44, or 149) → Apply.',
        });
      }
      if (ssh.nvram.misc_http_x === '1') {
        dos.push({
          priority: 'high',
          title: es ? 'Seguridad: desactiva el acceso remoto al router desde Internet' : 'Security: turn off remote Internet access to your router',
          desc: es
            ? 'La página de administración de tu router está abierta al público desde Internet, lo cual es un riesgo de seguridad.'
            : 'Your router admin page is reachable from the public Internet, which is a security risk.',
          action: es
            ? 'Paso a paso: en tu router → Administración → Sistema → apaga "Enable Web Access from WAN" → Aplicar.'
            : 'Steps: in router → Administration → System → turn OFF "Enable Web Access from WAN" → Apply.',
        });
      }
    }

    if (dos.length === 0) {
      dos.push({
        priority: 'low',
        title: es ? 'Tu red se ve muy bien — guarda esta prueba como referencia' : 'Your network looks healthy — save this test as a baseline',
        desc: es
          ? 'No detectamos problemas críticos en este escaneo. Guardar una copia te permite comparar si algún día cambia algo.'
          : 'No critical bottlenecks found in this scan. Saving a snapshot lets you compare Before vs After anytime.',
        action: es
          ? 'Paso a paso: ve a Avanzado → Imprimir PDF y Comparar → Guardar JSON.'
          : 'Steps: go to Advanced → Print PDF & Compare → Save JSON.',
      });
    }

    // Universal + Contextual "What NOT TO DO" Warnings
    donts.push(
      {
        title: es ? 'NO dejes encendido el Wi-Fi del módem del ISP junto a tu Mesh' : 'DO NOT leave ISP modem Wi-Fi ON alongside your Mesh',
        desc: es ? 'Dos redes Wi-Fi emitiendo en la misma casa causan interferencia co-canal y hacen que tus equipos se queden pegados al módem viejo.' : 'Two Wi-Fi networks broadcasting side-by-side cause co-channel interference and sticky clients.',
      },
      {
        title: es ? 'NO uses canal de 40 MHz en 2.4 GHz ni WPA3-Only en redes con IoT' : 'DO NOT force 40 MHz on 2.4 GHz or WPA3-Only with IoT',
        desc: es ? '40 MHz en 2.4 GHz duplica interferencia vecinal y WPA3-Only rompe lavadoras, aires, bombillas y hubs inteligentes. Usa 20 MHz y WPA2/WPA3-Personal.' : '40 MHz on 2.4 GHz doubles neighbor interference and WPA3-Only breaks appliances/smart plugs. Use 20 MHz and WPA2/WPA3-Personal.',
      },
      {
        title: es ? 'NO hagas "Bind to Node" en celulares, tablets o laptops' : 'DO NOT Bind phones, tablets, or laptops to a Mesh node',
        desc: es ? 'Los equipos móviles deben moverse libremente entre nodos. Fijarlos causará señal pésima cuando camines a otro cuarto.' : 'Mobile devices must roam freely between nodes. Pinning them causes terrible signal when walking rooms.',
      },
      {
        title: es ? 'NO actives Adaptive QoS automático en conexiones 5G/LTE o satelitales' : 'DO NOT enable automatic Adaptive QoS on 5G/LTE/Starlink',
        desc: es ? 'Como la velocidad inalámbrica fluctúa cada hora, el QoS automático estrangula erróneamente tu banda ancha y consume CPU del router.' : 'Variable wireless speeds fool automatic QoS into throttling your real throughput and wasting router CPU.',
      },
      {
        title: es ? 'NO compres un plan más caro sin ubicar primero el cuello de botella' : 'DO NOT upgrade your ISP plan before finding the real bottleneck',
        desc: es ? 'Si el problema es mala ubicación de nodos, DNS lento o interferencia, pagar por más Mbps por sí solo no arregla cortes ni lag. (Nota: Wi-Fi 6 sí ayuda mucho en hormigón; solo la banda de 6 GHz de 6E/7 tiene menor alcance a través de paredes gruesas).' : 'If the issue is poor node placement, slow DNS, or interference, paying for more Mbps alone will not fix drops or lag. (Note: Wi-Fi 6 works great in concrete; only the 6 GHz band on 6E/7 has shorter range through thick walls).',
      },
      {
        title: es ? 'NO pegues el Philips Hue Bridge (u otro Hub Zigbee) encima del router Wi-Fi' : 'DO NOT stack Philips Hue Bridge (or Zigbee Hubs) on top of your Wi-Fi router',
        desc: es ? 'Los switches de batería (Hue Dimmer/Wall Switch) usan Zigbee en 2.4 GHz. Si el Hub toca el router o comparte el mismo canal 2.4 GHz, el Wi-Fi "ensordece" al Hub y los botones físicos fallan aunque Google Home/Alexa sí funcionen.' : 'Battery switches (Hue Dimmer/Wall Switch) use 2.4 GHz Zigbee. Stacking the Hub on the router or overlapping Wi-Fi 2.4 GHz channels deafens the Hub so physical buttons miss presses even when voice control works.',
      },
      {
        title: es ? 'NO dejes UPnP ni acceso administrativo WAN encendidos' : 'DO NOT leave UPnP or WAN Remote Admin enabled',
        desc: es ? 'Permiten que dispositivos IoT comprometidos abran puertos hacia Internet sin tu permiso.' : 'They allow compromised IoT gear to punch holes in your firewall without permission.',
      }
    );

    const wifiAdvisor = analyzeWifiUpgrade(state, roi, lang);

    // Pro Engineering Playbook (collapsed tap-to-drill modules covering every real optimization lever)
    const routerModel = (profile.routerModel || '').trim();
    const ispModem = (profile.ispModem || '').trim();
    const is5g = roi.ispType === '5g' || /t-mobile|g4se|nokia|arcadyan|verizon/i.test(ispModem);

    const proPlaybook = [
      {
        id: 'dbm',
        tag: 'dBm',
        title: es ? 'Escala de Decibeles (dBm) y Ubicación de Nodos Mesh' : 'Signal Strength (dBm) Scale & Mesh Node Placement',
        body: es
          ? '• -30 a -55 dBm: Excelente (máxima velocidad Wi-Fi 6/7).\n• -56 a -65 dBm: Muy buena — rango ideal para el enlace (backhaul) entre nodos Mesh.\n• -66 a -72 dBm: Aceptable — límite recomendado para Roaming Assistant en 5 GHz (-70 dBm).\n• Menos de -75 dBm: Señal débil — sube retransmisiones, cae velocidad y da lag.\n\nRegla de oro: nunca pongas un nodo Mesh dentro del cuarto sin señal; colócalo a mitad de camino donde reciba al menos -62 dBm del router principal (o conéctalo por cable Ethernet).'
          : '• -30 to -55 dBm: Excellent (peak Wi-Fi 6/7 modulation).\n• -56 to -65 dBm: Very good — sweet spot for Mesh wireless backhaul.\n• -66 to -72 dBm: Fair — recommended 5 GHz Roaming Assistant threshold (-70 dBm).\n• Below -75 dBm: Weak — high retries, speed collapse, and jitter.\n\nGolden rule: place Mesh nodes halfway between the main router and dead zone where backhaul stays better than -62 dBm (or wire Ethernet).',
      },
      {
        id: 'bands',
        tag: 'RF',
        title: es ? 'Bandas, Frecuencias, Canales, DFS y Congestión' : 'Bands, Frequencies, Channel Width, DFS & Congestion',
        body: es
          ? '• 2.4 GHz (IoT y electrodomésticos): fija ancho en 20 MHz, canal limpio 1, 6 u 11, DTIM = 3, Airtime Fairness = OFF y Roaming Assistant = OFF.\n• 5 GHz-1 (celulares/laptops/TVs): 80 MHz (evita 160 MHz si hay vecinos o radar), Roaming Assistant = -70 dBm.\n• 5 GHz-2 (Backhaul Mesh Tri-Band): fija canal UNII-3 sin DFS (ej. 149/80 MHz) y desactiva Auto-DFS para evitar cortes de 60 seg por radar.\n• Conflictos físicos: apaga el Wi-Fi interno del módem del ISP para evitar doble red co-canal, y cambia puertos USB del router a USB 2.0 si interfieren con 2.4 GHz.'
          : '• 2.4 GHz (IoT & appliances): pin 20 MHz width, non-overlapping channel 1/6/11, DTIM = 3, Airtime Fairness = OFF, Roaming Assistant = OFF.\n• 5 GHz-1 (phones/laptops/TVs): 80 MHz (avoid 160 MHz in crowded RF/radar areas), Roaming Assistant = -70 dBm.\n• 5 GHz-2 (Tri-Band Mesh Backhaul): pin non-DFS UNII-3 (e.g. 149/80 MHz) & disable Auto-DFS to stop 60-second radar drops.\n• RF conflicts: disable ISP gateway Wi-Fi to avoid co-channel overlap, and set router USB mode to USB 2.0 if 2.4 GHz suffers interference.',
      },
      {
        id: 'iot24',
        tag: '2.4 GHz / Hue',
        title: es ? 'Optimización 2.4 GHz IoT y Convivencia con Philips Hue / Zigbee' : '2.4 GHz IoT Tuning & Philips Hue / Zigbee Coexistence',
        body: es
          ? '• Por qué fallan los switches Hue mientras la voz (Google/Alexa) sí funciona: los switches de batería usan Zigbee (2.4 GHz, señal muy baja), NO Wi-Fi. La voz entra por cable/LAN al Hue Bridge y sale con corriente fuerte, pero el switch pequeño se ahoga si tu Wi-Fi 2.4 GHz pisa su canal.\n• Separación limpia de canales (sin choque):\n  - Wi-Fi 2.4 GHz Canal 1 (2412 MHz) ↔ Philips Hue Zigbee Canal 25 (2475 MHz) → 63 MHz libres (ideal).\n  - Wi-Fi 2.4 GHz Canal 11 (2462 MHz) pisa Zigbee 20–24 (evitar juntos).\n• Distancia física: evita apoyar el Hue Bridge o SmartThings Hub directamente encima/tocando el router (deja al menos 20–30 cm, ideal 1–2 m).\n• Ajustes óptimos en 2.4 GHz para IoT: ancho fijo 20 MHz, WPA2-AES, Roaming Assistant OFF, Airtime Fairness OFF, DTIM = 3, y si hay micro-cortes en ESP/IoT apagar Implicit/Universal Beamforming y WMM APSD en 2.4 GHz.'
          : '• Why Hue battery switches lag/fail while voice (Google/Alexa) works: battery switches speak low-power 2.4 GHz Zigbee, NOT Wi-Fi. Voice enters via Ethernet and transmits at mains power, while a battery switch gets drowned out if Wi-Fi 2.4 GHz overlaps its Zigbee channel.\n• Clean RF channel separation:\n  - Wi-Fi 2.4 GHz Ch 1 (2412 MHz) ↔ Philips Hue Zigbee Ch 25 (2475 MHz) → 63 MHz clear gap (ideal).\n  - Wi-Fi 2.4 GHz Ch 11 overlaps Zigbee Ch 20–24 (avoid pairing them).\n• Physical spacing: never stack Hue Bridge or Zigbee/Thread hubs on top of the Wi-Fi router (leave at least 8–12 in / 20–30 cm, ideally 3–6 ft).\n• Best 2.4 GHz IoT settings: fixed 20 MHz width, WPA2-AES, Roaming Assistant OFF, Airtime Fairness OFF, DTIM = 3, and optionally disable Implicit Beamforming & WMM APSD on 2.4 GHz if ESP/IoT gear stutters.',
      },
      {
        id: 'clients',
        tag: 'Bind / PC',
        title: es ? 'Bind de Equipos Fijos y Forzar 5 GHz / Wi-Fi 6 en PCs' : 'Stationary Device Binding & Forcing 5 GHz / Wi-Fi 6 on PCs',
        body: es
          ? '• SÍ hacer Bind al nodo más cercano: TVs (Samsung/LG), Sonos (Soundbar/Sub/Ikea), Philips Hue Bridge/Sync, NVIDIA Shield, Apple TV, Google Nest Hub, consolas y desktops.\n• NUNCA hacer Bind a: celulares, tablets ni laptops (deben hacer roaming libre).\n• Windows (Intel AX200/AX210/BE200): Administrador de Dispositivos → Adaptador Wi-Fi → Propiedades → Opciones Avanzadas → Preferred Band = Prefer 5GHz, Wireless Mode = 802.11ax (Wi-Fi 6), y en desktops fijos Roaming Aggressiveness = 2. Medium-Low.\n• Cuidado en ASUS con Smart Connect: nunca apagues Wi-Fi 6 (wl0_11ax) en 2.4 GHz si Smart Connect está activo o apagará Wi-Fi 6 en 5 GHz también.'
          : '• DO Bind stationary gear to nearest node: Smart TVs, Sonos, Philips Hue Bridge/Sync, NVIDIA Shield, Apple TV, Nest Hubs, consoles, desktops.\n• NEVER Bind mobile gear: phones, tablets, or laptops.\n• Windows (Intel AX200/AX210/BE200): Device Manager → Wi-Fi Adapter → Advanced → Preferred Band = Prefer 5GHz, Wireless Mode = 802.11ax (Wi-Fi 6), and Roaming Aggressiveness = 2. Medium-Low on desktops.\n• ASUS Smart Connect warning: never disable 802.11ax on 2.4 GHz while Smart Connect is ON, or it silently disables Wi-Fi 6 on 5 GHz too.',
      },
      {
        id: 'isp_apps',
        tag: 'ISP / Router',
        title: es
          ? `Apps de Proveedores y Ajustes de Módem${routerModel || ispModem ? ` (${[routerModel, ispModem].filter(Boolean).join(' + ')})` : ''}`
          : `ISP & Router Companion Apps${routerModel || ispModem ? ` (${[routerModel, ispModem].filter(Boolean).join(' + ')})` : ''}`,
        body: es
          ? `${is5g ? '• T-Mobile 5G (TMO-G4SE / Nokia): usa la app HINT Control (iOS/Android) para ver métricas de torre (banda n41 100 MHz, RSRP > -90 dBm, SINR > 15 dB), apagar el Wi-Fi del gateway, y en tu router fijar MTU 1420 + IPv6 OFF (si no hay DHCPv6-PD) + Adaptive QoS OFF.\n' : '• Fibra / Cable (Claro, Liberty, AT&T, Xfinity, Spectrum): abre la app o panel del módem para activar Bridge / IP Passthrough, apagar su Wi-Fi interno y probar cable directo al módem.\n'}• Apps de Routers recomendadas: ASUS Router (AiMesh Bind / QoS / canales), TP-Link Deco, Eero, UniFi Network, Netgear Orbi.\n• Regla de oro para VPN: una VPN en celular/PC cifra el tráfico y suma latencia; desactívala durante pruebas de velocidad para medir tu red real.`
          : `${is5g ? '• T-Mobile 5G (TMO-G4SE / Nokia): use HINT Control app (iOS/Android) to inspect tower metrics (n41 100 MHz, RSRP > -90 dBm, SINR > 15 dB), disable gateway Wi-Fi, and set router WAN MTU 1420 + IPv6 OFF (unless DHCPv6-PD works) + Adaptive QoS OFF.\n' : '• Fiber / Cable (AT&T, Xfinity, Spectrum, etc.): use ISP app/portal to enable Bridge / IP Passthrough, turn off ISP Wi-Fi, and test wired directly at the modem.\n'}• Router Apps: ASUS Router (AiMesh Bind / channels), TP-Link Deco, Eero, UniFi Network, Orbi.\n• VPN tip: disable device VPNs during speedtests to measure true baseline throughput and latency.`,
      },
      {
        id: 'measure',
        tag: 'Antes / Después',
        title: es ? 'Cómo Aplicar y Medir Cambios (Manual vs IA / SSH / MCP)' : 'How to Apply & Measure Changes (Manual vs AI / SSH / MCP)',
        body: es
          ? '1. Medición Base (ANTES): corre INICIAR + mide 2–3 cuartos en Cuartos, y guarda el archivo base en Avanzado → Guardar JSON.\n2. Respaldo: haz backup de tu router antes de tocar ajustes (o backup NVRAM automático por SSH).\n3. Aplicar cambios (2 caminos):\n   • Manual: aplica 1 grupo de cambios a la vez desde la app/web de tu router (DNS → MTU/IPv6 → Canales → Bind).\n   • Con IA / SSH / MCP: ve a Avanzado → Exportar para IA (.md) (incluye tu modelo de router y todas las métricas) y súbelo a Antigravity (que puede auditar/aplicar vía SSH o MCP con confirmación), ChatGPT, Gemini o Claude para recibir comandos exactos de tu modelo.\n4. Verificar impacto (DESPUÉS): vuelve a correr INICIAR + Cuartos y carga el archivo inicial en Avanzado → Comparar JSON para confirmar la mejora real en Mbps, Ping, Bufferbloat y Puntaje.'
          : '1. Baseline (BEFORE): run START + test 2–3 key rooms in Rooms, then save your baseline in Advanced → Save JSON.\n2. Backup: back up router settings first (or automatic NVRAM backup via SSH).\n3. Apply changes (2 paths):\n   • Manual: apply one change group at a time in your router web/app UI (DNS → MTU/IPv6 → Channels → Bind).\n   • AI / SSH / MCP Assisted: open Advanced → Export for AI (.md) (includes your router model + telemetry) and feed it to Antigravity (SSH/MCP with confirmation), ChatGPT, Gemini, or Claude for exact model-specific steps.\n4. Verify gains (AFTER): re-run START + Rooms and load your baseline in Advanced → Compare JSON to prove real gains in Mbps, Ping, Bufferbloat, and Score.',
      },
    ];

    return {
      overall,
      grade: letterGrade(overall),
      categories,
      roi,
      wifiAdvisor,
      dos,
      donts,
      proPlaybook,
    };
  }

  return { evaluate, computeIspRoi, letterGrade };
})();
