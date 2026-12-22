/* NetPulse Studio - Pure Inline SVG Charts & Dynamic Diagnostic Flowcharts (Zero CDN) */
window.NetPulseCharts = (function () {
  function isLight() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }
  function pal() {
    const lt = isLight();
    return {
      text: lt ? '#0f172a' : '#f1f5f9',
      label: lt ? '#334155' : '#cbd5e1',
      muted: lt ? '#64748b' : '#94a3b8',
      track: lt ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.14)',
      grid: lt ? 'rgba(15,23,42,0.14)' : 'rgba(148,163,184,0.18)',
      dotStroke: lt ? '#ffffff' : '#070d19',
      accent: lt ? '#0284c7' : '#38bdf8',
      green: lt ? '#059669' : '#34d399',
      teal: lt ? '#0d9488' : '#2dd4bf',
      amber: lt ? '#d97706' : '#fbbf24',
      orange: lt ? '#ea580c' : '#fb923c',
      red: lt ? '#dc2626' : '#f87171',
    };
  }
  function colorForScore(s) {
    const p = pal();
    if (s >= 86) return p.green;
    if (s >= 70) return p.teal;
    if (s >= 60) return p.amber;
    if (s >= 48) return p.orange;
    return p.red;
  }

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function renderGauge(el, score, grade, subtitle) {
    if (!el) return;
    const r = 74;
    const cx = 100, cy = 98;
    const circ = 2 * Math.PI * r;
    const arcLen = circ * 0.75; // 270 deg
    const fillLen = arcLen * (Math.max(0, Math.min(100, score)) / 100);
    const p = pal();
    const col = colorForScore(score);
    el.innerHTML = `
      <svg viewBox="0 0 200 185" width="100%" style="max-width:230px;display:block;margin:0 auto;">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.track}" stroke-width="14"
          stroke-dasharray="${arcLen} ${circ}" stroke-linecap="round" transform="rotate(135 ${cx} ${cy})" />
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="14"
          stroke-dasharray="${fillLen} ${circ}" stroke-linecap="round" transform="rotate(135 ${cx} ${cy})" />
        <text x="${cx}" y="${cy - 8}" text-anchor="middle" fill="${col}" font-size="38" font-weight="800">${score}</text>
        <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="${p.text}" font-size="16" font-weight="700">Grade ${esc(grade)}</text>
        <text x="${cx}" y="168" text-anchor="middle" fill="${p.muted}" font-size="11">${esc(subtitle)}</text>
      </svg>`;
  }

  function renderRadar(el, categories, labelMap) {
    if (!el || !categories || !categories.length) return;
    const cx = 190, cy = 148, R = 104;
    const n = categories.length;
    const pt = (i, frac) => {
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
      return [cx + Math.cos(ang) * R * frac, cy + Math.sin(ang) * R * frac];
    };
    const p = pal();
    let rings = '';
    for (const f of [0.25, 0.5, 0.75, 1]) {
      const pts = categories.map((_, i) => pt(i, f).map((v) => v.toFixed(1)).join(',')).join(' ');
      rings += `<polygon points="${pts}" fill="none" stroke="${p.grid}" stroke-width="1"/>`;
    }
    let axes = '';
    let labels = '';
    const dataPts = [];
    const lt = isLight();
    categories.forEach((c, i) => {
      const [x1, y1] = pt(i, 1);
      axes += `<line x1="${cx}" y1="${cy}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${p.grid}"/>`;
      const [lx, ly] = pt(i, 1.24);
      const anchor = lx < cx - 12 ? 'end' : (lx > cx + 12 ? 'start' : 'middle');
      const shortLbl = labelMap[c.id] || c.id;
      const col = colorForScore(c.score);
      const pillW = c.score >= 100 ? 32 : 26;
      const pillX = anchor === 'end' ? (lx - pillW) : (anchor === 'start' ? lx : (lx - pillW / 2));
      const pillY = ly + 3;
      const pillBg = lt ? `${col}1c` : `${col}26`;
      labels += `
        <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" fill="${p.label}" font-size="11.5" font-weight="700">${esc(shortLbl)}</text>
        <rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="17" rx="8.5" fill="${pillBg}" stroke="${col}" stroke-opacity="0.65" stroke-width="1.1"/>
        <text x="${(pillX + pillW / 2).toFixed(1)}" y="${(pillY + 12).toFixed(1)}" text-anchor="middle" fill="${col}" font-size="10.5" font-weight="800">${c.score}</text>`;
      dataPts.push(pt(i, Math.max(0.08, c.score / 100)));
    });
    const poly = dataPts.map((ptItem) => ptItem.map((v) => v.toFixed(1)).join(',')).join(' ');
    const dots = dataPts.map((ptItem, i) => `<circle cx="${ptItem[0].toFixed(1)}" cy="${ptItem[1].toFixed(1)}" r="4.8" fill="${colorForScore(categories[i].score)}" stroke="${p.dotStroke}" stroke-width="1.6"/>`).join('');

    el.innerHTML = `
      <svg viewBox="-26 -6 432 318" width="100%" style="max-width:520px;display:block;margin:0 auto;">
        ${rings}${axes}
        <polygon points="${poly}" fill="rgba(56,189,248,0.24)" stroke="${p.accent}" stroke-width="2.5"/>
        ${dots}${labels}
      </svg>`;
  }

  function renderSpeedVsRoi(el, speed, roi, lang) {
    if (!el) return;
    const es = lang === 'es';
    const maxVal = Math.max(roi.planDown, roi.neededDown, speed ? (speed.downloadMbps || 0) : 0, 100);
    const rows = [
      { label: es ? 'Plan Contratado (Bajada)' : 'Paid ISP Plan (Down)', val: roi.planDown, col: '#818cf8' },
      { label: es ? 'Velocidad Real Medida' : 'Measured Download', val: speed ? (speed.downloadMbps || 0) : 0, col: '#38bdf8' },
      { label: es ? 'Demanda Pico del Hogar' : 'Peak Household Need', val: roi.neededDown, col: '#34d399' },
      { label: es ? 'Subida Contratada' : 'Paid Upload Plan', val: roi.planUp, col: '#a78bfa' },
      { label: es ? 'Subida Real Medida' : 'Measured Upload', val: speed ? (speed.uploadMbps || 0) : 0, col: '#2dd4bf' },
    ];
    const p = pal();
    let svgRows = '';
    rows.forEach((r, idx) => {
      const y = 14 + idx * 34;
      const w = Math.max(4, Math.round((r.val / maxVal) * 290));
      svgRows += `
        <text x="6" y="${y + 12}" fill="${p.label}" font-size="11.5" font-weight="600">${esc(r.label)}</text>
        <rect x="180" y="${y}" width="290" height="16" rx="5" fill="${p.track}"/>
        <rect x="180" y="${y}" width="${w}" height="16" rx="5" fill="${r.col}"/>
        <text x="478" y="${y + 12}" fill="${p.text}" font-size="11.5" font-weight="700">${r.val} Mbps</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 560 190" width="100%">${svgRows}</svg>`;
  }

  function renderBufferbloatChart(el, speed, lang) {
    if (!el) return;
    const es = lang === 'es';
    if (!speed) {
      el.innerHTML = `<div class="card-sub">${es ? 'Ejecuta el Speedtest para ver la gráfica de Bufferbloat.' : 'Run Speedtest to view Bufferbloat chart.'}</div>`;
      return;
    }
    const items = [
      { label: es ? 'Ping Reposo' : 'Idle Ping', val: speed.idlePingMs || 0, col: '#34d399' },
      { label: es ? 'Bajo Descarga' : 'Download Load', val: speed.loadedDownPingMs || 0, col: (speed.loadedDownPingMs - speed.idlePingMs) > 120 ? '#f87171' : '#fbbf24' },
      { label: es ? 'Bajo Subida' : 'Upload Load', val: speed.loadedUpPingMs || 0, col: (speed.loadedUpPingMs - speed.idlePingMs) > 120 ? '#f87171' : '#fbbf24' },
    ];
    const p = pal();
    const maxMs = Math.max(100, ...items.map((i) => i.val));
    let bars = '';
    items.forEach((it, i) => {
      const y = 16 + i * 38;
      const w = Math.max(8, Math.round((it.val / maxMs) * 290));
      bars += `
        <text x="6" y="${y + 14}" fill="${p.label}" font-size="12" font-weight="600">${esc(it.label)}</text>
        <rect x="125" y="${y}" width="290" height="20" rx="6" fill="${p.track}"/>
        <rect x="125" y="${y}" width="${w}" height="20" rx="6" fill="${it.col}"/>
        <text x="424" y="${y + 14}" fill="${p.text}" font-size="12" font-weight="700">${it.val} ms</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 500 132" width="100%">${bars}</svg>`;
  }

  function renderDnsChart(el, dnsData, lang) {
    if (!el) return;
    const es = lang === 'es';
    if (!dnsData || !dnsData.results) {
      el.innerHTML = `<div class="card-sub">${es ? 'Corre el benchmark DNS para comparar servidores.' : 'Run DNS benchmark to compare resolvers.'}</div>`;
      return;
    }
    const p = pal();
    const rows = dnsData.results;
    const maxMs = Math.max(60, ...rows.map((r) => r.queryAvgMs || 0));
    let svg = '';
    rows.forEach((r, idx) => {
      const y = 14 + idx * 36;
      const val = r.queryAvgMs !== null ? r.queryAvgMs : 0;
      const w = r.queryAvgMs !== null ? Math.max(6, Math.round((val / maxMs) * 235)) : 0;
      const isBest = dnsData.fastestRecommended && dnsData.fastestRecommended.id === r.id;
      const col = r.queryAvgMs === null ? '#64748b' : (isBest ? p.green : (val > 80 ? p.red : p.accent));
      const pop = r.cdnPop ? ` [${r.cdnPop}]` : '';
      svg += `
        <text x="6" y="${y + 13}" fill="${isBest ? p.green : p.label}" font-size="11.5" font-weight="600">${esc(r.label)}</text>
        <rect x="225" y="${y}" width="235" height="18" rx="5" fill="${p.track}"/>
        <rect x="225" y="${y}" width="${w}" height="18" rx="5" fill="${col}"/>
        <text x="468" y="${y + 13}" fill="${p.text}" font-size="11.5" font-weight="700">${r.queryAvgMs !== null ? val + ' ms' : 'FAIL'}${esc(pop)}</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 590 ${24 + rows.length * 36}" width="100%">${svg}</svg>`;
  }

  function boxStyle(status) {
    if (isLight()) {
      if (status === 'ok') return { fill: '#ecfdf5', stroke: '#059669', text: '#065f46', sub: '#047857' };
      if (status === 'warn') return { fill: '#fffbeb', stroke: '#d97706', text: '#92400e', sub: '#b45309' };
      if (status === 'bad') return { fill: '#fef2f2', stroke: '#dc2626', text: '#991b1b', sub: '#b91c1c' };
      return { fill: '#ffffff', stroke: '#cbd5e1', text: '#0f172a', sub: '#475569' };
    }
    if (status === 'ok') return { fill: 'rgba(16,185,129,0.18)', stroke: '#34d399', text: '#ecfdf5', sub: '#94a3b8' };
    if (status === 'warn') return { fill: 'rgba(245,158,11,0.18)', stroke: '#fbbf24', text: '#fffbeb', sub: '#94a3b8' };
    if (status === 'bad') return { fill: 'rgba(239,68,68,0.2)', stroke: '#f87171', text: '#fef2f2', sub: '#94a3b8' };
    return { fill: 'rgba(30,41,59,0.9)', stroke: '#475569', text: '#cbd5e1', sub: '#94a3b8' };
  }

  function drawNode(x, y, w, h, title, sub, status) {
    const st = boxStyle(status);
    return `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2"/>
      <text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" fill="${st.text}" font-size="12" font-weight="700">${esc(title)}</text>
      <text x="${x + w / 2}" y="${y + 40}" text-anchor="middle" fill="${st.sub}" font-size="10.5">${esc(sub)}</text>`;
  }

  function arrow(x1, y1, x2, y2, label) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const isVert = Math.abs(y2 - y1) > 10;
    const isAct = label && /ACTI|SAVE|AHORRO|LAN|LAG|STALL/i.test(label);
    const strokeCol = isAct ? '#38bdf8' : '#64748b';
    const markerId = isAct ? 'npArrowAct' : 'npArrow';
    const d = isVert
      ? `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`
      : `M ${x1} ${y1} L ${x2} ${y2}`;
    let lblSvg = '';
    if (label) {
      const pw = Math.max(40, label.length * 7.2 + 16);
      const pillBg = isLight() ? (isAct ? '#e0f2fe' : '#f1f5f9') : (isAct ? '#0c2744' : '#0f172a');
      const pillStroke = isAct ? '#38bdf8' : (isLight() ? '#cbd5e1' : '#334155');
      const pillTxt = isAct ? (isLight() ? '#0369a1' : '#7dd3fc') : (isLight() ? '#475569' : '#94a3b8');
      lblSvg = `
        <rect x="${(mx - pw / 2).toFixed(1)}" y="${(my - 10).toFixed(1)}" width="${pw.toFixed(1)}" height="20" rx="10" fill="${pillBg}" stroke="${pillStroke}" stroke-width="1.2"/>
        <text x="${mx.toFixed(1)}" y="${(my + 3.5).toFixed(1)}" text-anchor="middle" fill="${pillTxt}" font-size="9.5" font-weight="750">${esc(label)}</text>`;
    }
    return `
      <path d="${d}" fill="none" stroke="${strokeCol}" stroke-width="${isAct ? 2.2 : 1.7}" marker-end="url(#${markerId})"/>
      ${lblSvg}`;
  }

  function renderFlowchart(el, flowId, state, analysis, lang) {
    if (!el) return;
    const es = lang === 'es';
    const sys = state.system || {};
    const wifi = sys.wifi || {};
    const dns = state.dns || {};
    const mtu = state.mtu || {};
    const spd = state.speed || {};
    const roi = analysis.roi;

    const defs = `<defs>
      <marker id="npArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/></marker>
      <marker id="npArrowAct" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/></marker>
    </defs>`;

    if (flowId === 'slow') {
      const gwAvg = sys.gatewayPing && sys.gatewayPing.avg !== null ? sys.gatewayPing.avg : null;
      const stWifi = !state.system ? 'neutral' : ((wifi.connected && (/2\.4/i.test(wifi.band || '') || (wifi.signalPct || 100) < 65 || (gwAvg || 0) > 12)) ? 'bad' : 'ok');
      const curDns = dns.results ? dns.results.find((r) => r.id === 'current') : null;
      const stDns = !state.dns ? 'neutral' : ((!curDns || (curDns.queryAvgMs || 999) > 65) ? 'warn' : 'ok');
      const stMtu = !state.mtu ? 'neutral' : ((mtu.ipv6Status === 'broken' || mtu.mtuMismatch) ? 'bad' : 'ok');
      const stBloat = !state.speed ? 'neutral' : ((spd.bufferbloatDeltaMs || 0) > 120 ? 'bad' : ((spd.bufferbloatDeltaMs || 0) > 50 ? 'warn' : 'ok'));
      const stVerdict = (stWifi === 'bad' || stMtu === 'bad' || stBloat === 'bad') ? 'warn' : (state.speed ? 'ok' : 'neutral');

      const verdictSub = stWifi === 'bad'
        ? (es ? 'Prioridad 1: Corregir Wi-Fi / Nodo' : 'Priority 1: Fix Wi-Fi / Node')
        : stMtu === 'bad'
          ? (es ? 'Prioridad 1: Corregir MTU / IPv6' : 'Priority 1: Fix MTU / IPv6')
          : stBloat === 'bad'
            ? (es ? 'Prioridad 1: Mitigar Bufferbloat' : 'Priority 1: Mitigate Bufferbloat')
            : (es ? 'Red interna sana — revisar ISP si persiste' : 'Home LAN healthy — check ISP if issue persists');

      el.innerHTML = `<svg viewBox="0 0 880 250" width="100%">${defs}
        ${drawNode(20, 20, 185, 56, es ? '1. Señal Wi-Fi y Router' : '1. Wi-Fi & Router Ping', wifi.connected ? `${wifi.band} | ${wifi.signalPct}% | GW ${gwAvg ?? '?'}ms` : `Wired | GW ${gwAvg ?? '?'}ms`, stWifi)}
        ${arrow(205, 48, 240, 48)}
        ${drawNode(240, 20, 185, 56, es ? '2. DNS y Ruta CDN' : '2. DNS & CDN Routing', curDns && curDns.queryAvgMs !== null ? `${curDns.queryAvgMs} ms${curDns.cdnPop ? ' [' + curDns.cdnPop + ']' : ''}` : (es ? 'Pendiente' : 'Pending'), stDns)}
        ${arrow(425, 48, 460, 48)}
        ${drawNode(460, 20, 185, 56, es ? '3. MTU e IPv6' : '3. Path MTU & IPv6', state.mtu ? `MTU ${mtu.maxPassingMtu} | IPv6 ${mtu.ipv6Status}` : (es ? 'Pendiente' : 'Pending'), stMtu)}
        ${arrow(645, 48, 680, 48)}
        ${drawNode(680, 20, 185, 56, es ? '4. Bufferbloat (Carga)' : '4. Loaded Bufferbloat', state.speed ? `+${spd.bufferbloatDeltaMs} ms (Grade ${spd.bufferbloatGrade})` : (es ? 'Pendiente' : 'Pending'), stBloat)}
        ${arrow(112, 76, 112, 130, stWifi === 'bad' ? (es ? 'Falla LAN' : 'LAN Issue') : 'OK')}
        ${arrow(552, 76, 552, 130, stMtu === 'bad' ? (es ? 'Stalls' : 'Stalls') : 'OK')}
        ${arrow(772, 76, 772, 130, stBloat === 'bad' ? (es ? 'Lag bajo uso' : 'Loaded Lag') : 'OK')}
        ${drawNode(20, 132, 265, 62, es ? 'Ajuste Interno (5 GHz / Mesh)' : 'Fix Home LAN (5 GHz / Mesh)', es ? 'Preferir 5 GHz, cablear nodos, 0 doble Wi-Fi' : 'Prefer 5 GHz, wire nodes, disable ISP Wi-Fi', stWifi === 'bad' ? 'bad' : 'neutral')}
        ${drawNode(310, 132, 265, 62, es ? 'Veredicto Automático Actual' : 'Live Automated Verdict', verdictSub, stVerdict)}
        ${drawNode(600, 132, 265, 62, es ? 'Ajuste WAN (DNS / MTU / QoS)' : 'Tune WAN (DNS / MTU / QoS)', es ? '1.1.1.1/8.8.8.8, MTU real, sin QoS auto en 5G' : '1.1.1.1/8.8.8.8, real MTU, no auto-QoS on 5G', (stMtu === 'bad' || stBloat === 'bad' || stDns === 'warn') ? 'warn' : 'neutral')}
      </svg>`;
    } else if (flowId === 'roi') {
      const stUtil = roi.status === 'wifi_bottleneck' || roi.status === 'isp_underdelivering' ? 'bad' : (roi.status === 'overpaying' ? 'warn' : 'ok');
      el.innerHTML = `<svg viewBox="0 0 880 240" width="100%">${defs}
        ${drawNode(20, 25, 190, 56, es ? 'Plan Contratado' : 'Paid ISP Plan', `${roi.planDown} ↓ / ${roi.planUp} ↑ Mbps ($${roi.cost}/m)`, 'neutral')}
        ${arrow(210, 53, 250, 53)}
        ${drawNode(250, 25, 195, 56, es ? 'Velocidad Real Medida' : 'Measured Real Speed', roi.measuredDown !== null ? `${roi.measuredDown} ↓ Mbps (${roi.utilDownPct}% plan)` : (es ? 'Corre Speedtest' : 'Run Speedtest'), stUtil)}
        ${arrow(445, 53, 485, 53)}
        ${drawNode(485, 25, 190, 56, es ? 'Demanda Real del Hogar' : 'Real Household Peak', `~${roi.neededDown} ↓ / ~${roi.neededUp} ↑ Mbps`, 'ok')}
        ${arrow(675, 53, 705, 53)}
        ${drawNode(705, 25, 160, 56, es ? 'Plan Óptimo' : 'Ideal Tier', `${roi.idealTier}–500 Mbps`, roi.status === 'overpaying' ? 'warn' : 'ok')}
        ${arrow(347, 81, 210, 145, roi.status === 'wifi_bottleneck' ? (es ? 'ACTIVO' : 'ACTIVE') : '')}
        ${arrow(347, 81, 445, 145, roi.status === 'isp_underdelivering' ? (es ? 'ACTIVO' : 'ACTIVE') : '')}
        ${arrow(580, 81, 690, 145, roi.status === 'overpaying' ? (es ? 'AHORRO' : 'SAVE $') : '')}
        ${drawNode(30, 145, 250, 62, es ? 'Cuello de Botella Wi-Fi/Router' : 'Wi-Fi / Router Bottleneck', es ? 'Optimiza Wi-Fi antes de pagar más' : 'Fix Wi-Fi before paying for faster ISP', roi.status === 'wifi_bottleneck' ? 'bad' : 'neutral')}
        ${drawNode(310, 145, 255, 62, es ? 'ISP Entregando Menos' : 'ISP Under-Delivering', es ? 'Prueba cable directo al módem y reclama' : 'Test wired at modem & call ISP', roi.status === 'isp_underdelivering' ? 'bad' : 'neutral')}
        ${drawNode(595, 145, 260, 62, es ? 'Ahorro Potencial (Plan Excesivo)' : 'Potential Savings (Over-Subscribed)', roi.estMonthlySavings ? `~$${roi.estMonthlySavings}/m (~$${roi.estMonthlySavings * 12}/yr)` : (es ? 'Plan bien dimensionado' : 'Right-sized plan'), roi.status === 'overpaying' ? 'warn' : 'ok')}
      </svg>`;
    } else {
      el.innerHTML = `<svg viewBox="0 0 880 230" width="100%">${defs}
        ${drawNode(20, 30, 145, 60, es ? '1. Escaneo Base' : '1. Baseline Scan', es ? 'Solo lectura (0 riesgo)' : 'Read-only (0 risk)', state.system ? 'ok' : 'warn')}
        ${arrow(165, 60, 195, 60)}
        ${drawNode(195, 30, 150, 60, es ? '2. Backup Seguro' : '2. Config Backup', es ? 'Guardar JSON / NVRAM' : 'Save JSON / NVRAM', state.ssh && state.ssh.ok ? 'ok' : 'neutral')}
        ${arrow(345, 60, 375, 60)}
        ${drawNode(375, 30, 155, 60, es ? '3. Capa Física / Wi-Fi' : '3. Physical & Wi-Fi', es ? '5 GHz, nodos, 0 doble Wi-Fi' : '5 GHz, nodes, 0 dual Wi-Fi', 'neutral')}
        ${arrow(530, 60, 560, 60)}
        ${drawNode(560, 30, 145, 60, es ? '4. WAN y Reglas' : '4. WAN & Hygiene', es ? 'DNS, MTU, IPv6, Bind' : 'DNS, MTU, IPv6, Bind', 'neutral')}
        ${arrow(705, 60, 735, 60)}
        ${drawNode(735, 30, 130, 60, es ? '5. Verificar' : '5. Re-Verify', es ? 'Comparar Antes/Después' : 'Compare Before/After', 'ok')}
        ${drawNode(195, 132, 490, 60, es ? 'Asistencia con Cualquier IA (ChatGPT / Gemini / Claude / Antigravity)' : 'Universal AI Review (ChatGPT / Gemini / Claude / Antigravity)', es ? 'Exporta 1 archivo .md desde NetPulse → Súbelo a tu IA → Obtén plan exacto para el modelo de router' : 'Export 1 .md bundle from NetPulse → Upload to any AI → Get exact steps for the client router model', 'ok')}
        ${arrow(800, 90, 685, 162)}
      </svg>`;
    }
  }

  function renderRoomWalkChart(el, rooms, planDown, lang) {
    if (!el) return;
    const es = lang === 'es';
    if (!rooms || !rooms.length) {
      el.innerHTML = `<div class="card-sub">${es ? 'Aún no has medido habitaciones. Escoge un cuarto y toca "Probar esta Habitación Ahora".' : 'No rooms tested yet. Pick a room and tap "Test This Room Now".'}</div>`;
      return;
    }
    const p = pal();
    const maxVal = Math.max(planDown || 100, ...rooms.map((r) => r.downloadMbps || 0), 50);
    let rows = '';
    rooms.forEach((r, idx) => {
      const y = 16 + idx * 40;
      const w = Math.max(6, Math.round(((r.downloadMbps || 0) / maxVal) * 280));
      const pct = planDown ? Math.round(((r.downloadMbps || 0) / planDown) * 100) : 100;
      const col = (r.downloadMbps || 0) < 25 || pct < 20 ? p.red : (pct < 50 ? p.amber : p.green);
      rows += `
        <text x="6" y="${y + 15}" fill="${p.text}" font-size="12" font-weight="700">${esc(r.room)}</text>
        <rect x="165" y="${y}" width="280" height="22" rx="6" fill="${p.track}"/>
        <rect x="165" y="${y}" width="${w}" height="22" rx="6" fill="${col}"/>
        <text x="454" y="${y + 15}" fill="${p.text}" font-size="11.5" font-weight="700">${r.downloadMbps} ↓ / ${r.uploadMbps} ↑ Mbps | Bloat ${esc(r.bufferbloatGrade)}</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 670 ${26 + rooms.length * 40}" width="100%">${rows}</svg>`;
  }

  return { renderGauge, renderRadar, renderSpeedVsRoi, renderBufferbloatChart, renderDnsChart, renderFlowchart, renderRoomWalkChart };
})();
