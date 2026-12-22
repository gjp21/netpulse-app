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

    // 1. Speed & ISP Efficiency (0-100)
    let speedScore = 75;
    let speedNote = es ? 'Sin prueba de velocidad aún' : 'Speedtest not run yet';
    if (state.speed) {
      const ratioDown = Math.min(1, (spd.downloadMbps || 0) / Math.max(10, roi.planDown));
      const ratioNeed = Math.min(1, (spd.downloadMbps || 0) / Math.max(25, roi.neededDown));
      const ratioUp = Math.min(1, (spd.uploadMbps || 0) / Math.max(5, roi.neededUp));
      speedScore = clamp(ratioDown * 45 + ratioNeed * 35 + ratioUp * 20, 15, 100);
      speedNote = `${spd.downloadMbps} ↓ / ${spd.uploadMbps} ↑ Mbps (${roi.utilDownPct || 0}% ${es ? 'del plan' : 'of plan'})`;
    }

    // 2. Latency & Bufferbloat (0-100)
    let latScore = 75;
    let latNote = es ? 'Sin medición de latencia aún' : 'Latency not measured yet';
    if (state.speed) {
      const idle = spd.idlePingMs || 40;
      const bloat = spd.bufferbloatDeltaMs || 0;
      const jitter = spd.jitterMs || 0;
      let s = 100;
      if (idle > 80) s -= 25; else if (idle > 50) s -= 12; else if (idle > 30) s -= 5;
      if (bloat > 300) s -= 45; else if (bloat > 180) s -= 32; else if (bloat > 100) s -= 20; else if (bloat > 45) s -= 10;
      if (jitter > 25) s -= 15; else if (jitter > 10) s -= 7;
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
          ? (es ? `DNS públicos responden en ${b} ms (tu DNS del router no es visible desde el navegador)` : `Public DNS answer in ${b} ms (your router DNS is not visible from a browser)`)
          : (es ? 'DNS públicos no respondieron' : 'Public DNS did not respond');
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

    // Wi-Fi band & signal rules
    if (sys.wifi && sys.wifi.connected) {
      if (/2\.4/i.test(sys.wifi.band || '')) {
        dos.push({
          priority: 'high',
          title: es ? 'Cambia esta PC/Laptop de 2.4 GHz a 5 GHz' : 'Move this PC/Laptop from 2.4 GHz to 5 GHz',
          desc: es ? `Actualmente estás conectado en 2.4 GHz (${sys.wifi.rxMbps} Mbps PHY), banda lenta y congestionada ideal solo para IoT.` : `Currently connected on 2.4 GHz (${sys.wifi.rxMbps} Mbps PHY), which is slow and congested.`,
          action: es ? 'En Windows: Administrador de Dispositivos → Adaptador Wi-Fi → Opciones Avanzadas → Preferred Band = Prefer 5GHz.' : 'On Windows: Device Manager → Wi-Fi Adapter → Advanced → Preferred Band = Prefer 5GHz.',
        });
      }
      if ((sys.wifi.signalPct || 100) < 68) {
        dos.push({
          priority: 'high',
          title: es ? 'Mejora la señal Wi-Fi (actualmente débil)' : 'Improve Weak Wi-Fi Signal',
          desc: es ? `Señal medida: ${sys.wifi.signalPct}% (~${sys.wifi.estRssi} dBm). Por debajo de -70 dBm la velocidad cae drásticamente y aumentan retransmisiones.` : `Measured signal: ${sys.wifi.signalPct}% (~${sys.wifi.estRssi} dBm). Below -70 dBm speed drops sharply and retries spike.`,
          action: es ? 'Acerca el nodo Mesh a mitad de camino (no dentro del cuarto muerto) o conecta el nodo por cable Ethernet.' : 'Move the Mesh node halfway between main router and dead zone, or wire it with Ethernet.',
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

    // MTU / IPv6 rules
    if (mtu.ipv6Status === 'broken') {
      dos.push({
        priority: 'high',
        title: es ? 'Corrige o desactiva IPv6 roto (Causa pausas en apps y webs)' : 'Fix or Disable Broken IPv6 (Causes random stalls)',
        desc: es ? 'Tu red asigna direcciones IPv6 pero el tráfico HTTPS por IPv6 falla o expira. Esto hace que navegadores y celulares esperen timeouts antes de caer a IPv4.' : 'Your LAN hands out IPv6 addresses but IPv6 HTTPS fails/times out, forcing browsers and phones to stall before falling back to IPv4.',
        action: es ? 'Desactiva IPv6 en el router (o corrige Prefix Delegation / Passthrough si tu ISP lo soporta nativamente).' : 'Disable IPv6 on the router (or fix Prefix Delegation / Passthrough if your ISP natively supports it).',
      });
    }
    if (mtu.mtuMismatch) {
      dos.push({
        priority: 'med',
        title: es ? `Ajusta el MTU del router WAN a ${mtu.maxPassingMtu}` : `Match Router WAN MTU to ${mtu.maxPassingMtu}`,
        desc: es ? `El MTU máximo sin fragmentar hacia Internet es ${mtu.maxPassingMtu} (menor que 1500, típico en 5G FWA / 464XLAT o PPPoE).` : `Maximum non-fragmented Path MTU is ${mtu.maxPassingMtu} (below 1500, typical of 5G FWA / 464XLAT or PPPoE).`,
        action: es ? `Configura WAN MTU = ${mtu.maxPassingMtu} en tu router para evitar fragmentación silenciosa y problemas en VPN/videollamadas.` : `Set WAN MTU = ${mtu.maxPassingMtu} on your router to eliminate silent fragmentation and VPN/call stalls.`,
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
            ? 'Tu plan está marcado como 5G/Celular: no actives QoS automático (la velocidad 5G cambia y lo confunde). Lo más efectivo: evita subir backups/fotos pesadas durante videollamadas y, si tu router lo permite, limita la velocidad de subida a ~70% de lo medido.'
            : 'Your plan is set to 5G/Cellular: do NOT use automatic QoS (5G speed fluctuates and confuses it). Most effective: avoid heavy uploads/backups during calls and, if your router allows, cap upload at ~70% of measured.')
          : (es
            ? `Paso a paso (Fibra/Cable): en tu router busca "QoS" o "SQM" → actívalo → pon límite de descarga ${Math.round((spd.downloadMbps || 100) * 0.9)} Mbps y subida ${Math.round((spd.uploadMbps || 20) * 0.9)} Mbps (90% de lo medido) → Aplicar y vuelve a correr la prueba. ¿Tienes internet 5G/celular en casa? Cámbialo en Plan → Personalizar → ISP para recibir el consejo correcto.`
            : `Steps (Fiber/Cable): in your router find "QoS" or "SQM" → enable it → set download limit ${Math.round((spd.downloadMbps || 100) * 0.9)} Mbps and upload ${Math.round((spd.uploadMbps || 20) * 0.9)} Mbps (90% of measured) → Apply and re-run the test. On 5G/cellular home internet? Change it in Plan → Customize → ISP to get the right advice.`),
      });
    }

    // Stationary devices rule
    const stationaryCount = dev.devices ? dev.devices.filter((d) => d.stationaryCandidate).length : 0;
    if (stationaryCount >= 3) {
      dos.push({
        priority: 'low',
        title: es ? `Ancla ${stationaryCount} dispositivos fijos detectados al nodo más cercano` : `Bind ${stationaryCount} Stationary Devices to Nearest Mesh Node`,
        desc: es ? 'Detectamos TVs, parlantes, hubs o streaming fijos. En sistemas Mesh pueden saltar al nodo equivocado tras un reinicio.' : 'Detected stationary TVs, speakers, hubs, or streamers. In Mesh networks they can roam to a distant node after reboots.',
        action: es ? 'Usa "Bind to Node" solo en equipos que nunca se mueven (TVs, Sonos, Shield, Hubs). Nunca hagas bind a celulares o laptops.' : 'Use "Bind to Node" only on devices that never move (TVs, Sonos, Shield, Hubs). Never bind phones or laptops.',
      });
    }

    // ROI rule
    if (roi.status === 'overpaying') {
      dos.push({
        priority: 'med',
        title: es ? `Evalúa bajar a un plan de ${roi.idealTier}–500 Mbps (ahorro ~$${roi.estMonthlySavings}/mes)` : `Consider Right-Sizing to ${roi.idealTier}–500 Mbps (save ~$${roi.estMonthlySavings}/mo)`,
        desc: roi.explanation,
        action: es ? 'Verifica primero que el plan menor mantenga buena velocidad de subida (mínimo 25–50 Mbps).' : 'Verify the lower tier keeps sufficient upload speed (at least 25–50 Mbps).',
      });
    }

    // SSH-specific findings
    if (ssh && ssh.ok && ssh.nvram) {
      if ((ssh.radarHits || 0) > 0) {
        dos.push({
          priority: 'high',
          title: es ? 'Cambia el canal 5 GHz fuera de DFS (Radar detectado)' : 'Move 5 GHz off DFS Channels (Radar Hits Detected)',
          desc: es ? `Se detectaron ${ssh.radarHits} eventos de radar/DFS en el log del router, causando caídas momentáneas de 5 GHz.` : `Detected ${ssh.radarHits} radar/DFS events in router syslog causing 5 GHz dropouts.`,
          action: es ? 'Fija 5 GHz-2 en canal UNII-3 no-DFS (149/80) y desactiva Auto DFS.' : 'Pin 5 GHz-2 to non-DFS UNII-3 (149/80) and disable Auto DFS.',
        });
      }
      if (ssh.nvram.misc_http_x === '1') {
        dos.push({
          priority: 'high',
          title: es ? 'Desactiva acceso web remoto (WAN) del router inmediatamente' : 'Disable Router Remote WAN Web Access Immediately',
          desc: es ? 'El panel administrativo está expuesto hacia Internet (misc_http_x=1).' : 'Admin panel is exposed to the public Internet (misc_http_x=1).',
          action: es ? 'Aplica el preset de endurecimiento de seguridad o desactiva "Enable Web Access from WAN".' : 'Apply the Security Harden preset or turn off "Enable Web Access from WAN".',
        });
      }
    }

    if (dos.length === 0) {
      dos.push({
        priority: 'low',
        title: es ? 'Mantén tu configuración actual y guarda un Snapshot base' : 'Keep Current Setup & Save a Baseline Snapshot',
        desc: es ? 'No se detectaron cuellos de botella críticos en este escaneo. Guarda un archivo JSON para comparar en futuras visitas.' : 'No critical bottlenecks found in this scan. Save a JSON snapshot to compare in future checkups.',
        action: es ? 'Haz clic en "Guardar Snapshot JSON" arriba.' : 'Click "Save JSON Snapshot" in the top bar.',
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
