/* NetPulse Studio - Bilingual Network Glossary & Feature Dictionary (ES / EN) */
window.NETPULSE_GLOSSARY = [
  {
    id: 'mbps', cat: 'speed',
    term: { es: 'Download / Upload (Mbps vs MB/s)', en: 'Download / Upload (Mbps vs MB/s)' },
    short: { es: 'Velocidad de bajada y subida (divide entre 8 para MB/s)', en: 'Down/up throughput (divide Mbps by 8 for MB/s)' },
    desc: {
      es: 'Los proveedores venden planes en Megabits por segundo (Mbps), mientras las descargas de archivos suelen mostrarse en Megabytes (MB/s). Download afecta streaming 4K y descargas; Upload controla videollamadas, cámaras de seguridad, backups en la nube y partidas online.',
      en: 'ISPs advertise plans in Megabits per second (Mbps), while file downloads display Megabytes (MB/s). Download drives 4K streaming and downloads; Upload drives video calls, cloud cameras, backups, and online gaming.'
    },
    tip: {
      es: 'Referencia: 100 Mbps ≈ 12.5 MB/s. Un stream 4K usa ~25 Mbps; una videollamada HD usa ~4–8 Mbps de subida.',
      en: 'Rule of thumb: 100 Mbps ≈ 12.5 MB/s. One 4K stream uses ~25 Mbps; an HD video call needs ~4–8 Mbps upload.'
    }
  },
  {
    id: 'ping', cat: 'speed',
    term: { es: 'Ping / Latencia (ms)', en: 'Ping / Latency (ms)' },
    short: { es: 'Tiempo de respuesta ida y vuelta al servidor', en: 'Round-trip reaction time to a server' },
    desc: {
      es: 'Mide cuántos milisegundos tarda un paquete pequeño en ir de tu equipo al servidor y regresar. Aunque tengas 1 Gbps de velocidad, si tu ping es alto las páginas se sienten lentas y los juegos o llamadas tienen retraso.',
      en: 'Measures how many milliseconds a small packet takes to reach a server and return. Even on 1 Gbps internet, high ping makes web browsing feel sluggish and causes delay in calls and games.'
    },
    tip: {
      es: 'Fibra: 5–20 ms (excelente) · Cable: 15–35 ms (muy bueno) · 5G Home: 25–60 ms (normal) · >80 ms se nota lento.',
      en: 'Fiber: 5–20 ms (great) · Cable: 15–35 ms (very good) · 5G Home: 25–60 ms (normal) · >80 ms feels laggy.'
    }
  },
  {
    id: 'jitter', cat: 'speed',
    term: { es: 'Jitter (ms)', en: 'Jitter (ms)' },
    short: { es: 'Variación o inestabilidad del ping', en: 'Ping stability / millisecond variation' },
    desc: {
      es: 'Es cuánto salta tu ping entre un paquete y el siguiente. Un ping estable de 35 ms (jitter 2 ms) funciona mucho mejor para Zoom, Teams o juegos que un ping que salta entre 15 ms y 90 ms.',
      en: 'Measures how much ping fluctuates packet to packet. A steady 35 ms ping (2 ms jitter) feels far smoother for Zoom, Teams, or gaming than a ping bouncing between 15 ms and 90 ms.'
    },
    tip: {
      es: 'Ideal: <5 ms · Aceptable: 5–15 ms · >20 ms suele causar voz robótica, congelamientos o rubber-banding.',
      en: 'Ideal: <5 ms · Acceptable: 5–15 ms · >20 ms often causes robotic voice, freezes, or rubber-banding.'
    }
  },
  {
    id: 'bufferbloat', cat: 'speed',
    term: { es: 'Bufferbloat (Latencia bajo carga)', en: 'Bufferbloat (Loaded Latency)' },
    short: { es: 'Aumento de ping cuando alguien sube o baja archivos', en: 'Ping spikes whenever the line is busy' },
    desc: {
      es: 'Ocurre cuando el router o módem acumula demasiados paquetes en cola mientras alguien sube fotos, hace backup o descarga un juego. Aunque haya velocidad de sobra, el ping salta +150 a +500 ms y se congelan las llamadas.',
      en: 'Happens when a router or modem queues too many packets while someone uploads photos, backs up a phone, or downloads a game—spiking ping by +150 to +500 ms and freezing calls.'
    },
    tip: {
      es: 'Grado A+/A (<25 ms extra): excelente. Si sale C/D/F, activa QoS o SQM (CAKE/fq_codel) en el router.',
      en: 'Grade A+/A (<25 ms spike): great. If C/D/F, enable QoS or SQM (CAKE/fq_codel) on your router.'
    }
  },
  {
    id: 'dbm', cat: 'wifi',
    term: { es: 'dBm / RSSI (Fuerza de Señal Wi-Fi)', en: 'dBm / RSSI (Wi-Fi Signal Strength)' },
    short: { es: 'Medida real de señal; más cerca de 0 es más fuerte', en: 'True signal strength; closer to 0 is stronger' },
    desc: {
      es: 'Las "rayitas" de Wi-Fi engañan; los ingenieros usan dBm (números negativos). Cada 3 dBm menos significa la mitad de potencia recibida. Por eso -55 dBm es muchísimo más fuerte que -75 dBm.',
      en: 'Wi-Fi bars are vague; engineers measure dBm (negative numbers). Every 3 dBm drop cuts signal power in half—so -55 dBm is dramatically stronger than -75 dBm.'
    },
    tip: {
      es: '-30 a -60 dBm: excelente · -61 a -67 dBm: bueno (streaming/llamadas) · -68 a -74 dBm: débil · -75 dBm o menos: reubica o agrega nodo Mesh.',
      en: '-30 to -60 dBm: excellent · -61 to -67 dBm: good · -68 to -74 dBm: weak · -75 dBm or worse: move router or add a Mesh node.'
    }
  },
  {
    id: 'bands', cat: 'wifi',
    term: { es: 'Bandas: 2.4 GHz vs 5 GHz vs 6 GHz', en: 'Bands: 2.4 GHz vs 5 GHz vs 6 GHz' },
    short: { es: 'Alcance a través de paredes vs velocidad máxima', en: 'Wall penetration vs maximum speed' },
    desc: {
      es: '2.4 GHz viaja más lejos y atraviesa mejor el hormigón, pero es lenta y muy congestionada (ideal para sensores/electrodomésticos IoT). 5 GHz es el punto dulce para teléfonos, TVs y laptops. 6 GHz (Wi-Fi 6E/7) es ultra limpia y veloz en el mismo cuarto, pero pierde fuerza rápido en paredes de concreto.',
      en: '2.4 GHz reaches farthest through concrete but is slow and crowded (best for smart IoT/appliances). 5 GHz is the speed/reach sweet spot for phones, TVs, and laptops. 6 GHz (Wi-Fi 6E/7) is ultra-fast in the same room but drops quickly through thick walls.'
    },
    tip: {
      es: 'En casas de hormigón, 5 GHz con Wi-Fi 6/7 suele ser la banda estrella para casi todo el hogar.',
      en: 'In concrete homes, 5 GHz on Wi-Fi 6/7 is usually the primary workhorse band.'
    }
  },
  {
    id: 'channel_width', cat: 'wifi',
    term: { es: 'Ancho de Canal (20 / 40 / 80 / 160 MHz)', en: 'Channel Width (20 / 40 / 80 / 160 MHz)' },
    short: { es: 'Carriles de la autopista Wi-Fi (más ancho = más rápido pero más interferencia)', en: 'Wi-Fi highway lanes (wider = faster, more interference)' },
    desc: {
      es: 'Un canal más ancho permite pasar más datos a la vez, pero ocupa más espectro y choca con redes de vecinos o radar. En 2.4 GHz usar 40 MHz suele empeorar la estabilidad.',
      en: 'Wider channels carry more data simultaneously, but consume more spectrum and collide with neighbor Wi-Fi or radar. Using 40 MHz on 2.4 GHz usually hurts stability.'
    },
    tip: {
      es: 'Recomendado: 2.4 GHz fijo en 20 MHz (canales 1, 6 u 11) · 5 GHz en 80 MHz (o 160 MHz solo si tienes pocos vecinos y plan ≥1 Gbps).',
      en: 'Best practice: 2.4 GHz fixed at 20 MHz (ch 1, 6, or 11) · 5 GHz at 80 MHz (or 160 MHz only with low congestion and ≥1 Gbps ISP).'
    }
  },
  {
    id: 'dfs', cat: 'wifi',
    term: { es: 'Canales DFS (52–144 en 5 GHz)', en: 'DFS Channels (52–144 on 5 GHz)' },
    short: { es: 'Canales compartidos con radares meteorológicos/aeropuertos', en: '5 GHz channels shared with weather & airport radar' },
    desc: {
      es: 'Son canales limpios en 5 GHz que el router puede usar, pero por ley si detecta señal de radar debe abandonar el canal inmediatamente, causando cortes de 1 a 10 minutos o sacando equipos viejos.',
      en: 'Clean 5 GHz channels that routers can use, but by law if radar is detected the router must vacate immediately—causing 1–10 minute Wi-Fi drops or kicking older devices.'
    },
    tip: {
      es: 'Si sufres desconexiones aleatorias en 5 GHz, desactiva DFS y fija canales limpios no-DFS (36–48 o 149–161).',
      en: 'If you experience random 5 GHz drops, disable DFS and lock clean non-DFS channels (36–48 or 149–161).'
    }
  },
  {
    id: 'ofdma', cat: 'wifi',
    term: { es: 'OFDMA y MU-MIMO (Wi-Fi 6 / 7)', en: 'OFDMA & MU-MIMO (Wi-Fi 6 / 7)' },
    short: { es: 'Atiende muchos equipos a la vez sin hacer fila', en: 'Serves many devices simultaneously instead of one-by-one' },
    desc: {
      es: 'En Wi-Fi 5 los equipos esperan turno uno por uno. OFDMA divide un canal en sub-canales para entregar paquetes pequeños a varios celulares, TVs y dispositivos IoT en un solo viaje, reduciendo la latencia en casas con 15+ equipos.',
      en: 'On Wi-Fi 5 devices wait in line one by one. OFDMA splits a channel into sub-carriers to deliver small packets to multiple phones, TVs, and smart devices in one trip—slashing latency in busy homes.'
    },
    tip: {
      es: 'Este beneficio funciona igual en 2.4 y 5 GHz (incluso con paredes de hormigón), no solo en 6 GHz.',
      en: 'Works on 2.4 GHz and 5 GHz too (including concrete homes), not only on 6 GHz.'
    }
  },
  {
    id: 'wifi_gens', cat: 'wifi',
    term: { es: 'Wi-Fi 5 vs 6 vs 6E vs 7 (MLO)', en: 'Wi-Fi 5 vs 6 vs 6E vs 7 (MLO)' },
    short: { es: 'Evolución real de velocidad, eficiencia y multi-enlace', en: 'Real differences in speed, efficiency & Multi-Link' },
    desc: {
      es: 'Wi-Fi 5 (ac) es básico para pocos equipos. Wi-Fi 6 (ax) añade OFDMA y gran estabilidad en 2.4/5 GHz. Wi-Fi 6E suma la banda 6 GHz. Wi-Fi 7 (be) añade canales de 320 MHz y MLO (Multi-Link Operation, que combina bandas a la vez).',
      en: 'Wi-Fi 5 (ac) is legacy. Wi-Fi 6 (ax) adds OFDMA and strong 2.4/5 GHz efficiency. Wi-Fi 6E adds the 6 GHz band. Wi-Fi 7 (be) introduces 320 MHz channels and MLO (Multi-Link Operation combining bands simultaneously).'
    },
    tip: {
      es: 'Si tu plan es ≤500 Mbps, Wi-Fi 6 suele dar el mejor valor. Wi-Fi 7 brilla con planes ≥1 Gbps o backhaul cableado.',
      en: 'For ≤500 Mbps plans, Wi-Fi 6 is usually the best value. Wi-Fi 7 shines on ≥1 Gbps plans or wired backhaul.'
    }
  },
  {
    id: 'smart_connect', cat: 'wifi',
    term: { es: 'Smart Connect / Band Steering', en: 'Smart Connect / Band Steering' },
    short: { es: 'Un solo nombre Wi-Fi (SSID) para 2.4 y 5 GHz', en: 'Single Wi-Fi name (SSID) spanning 2.4 & 5 GHz' },
    desc: {
      es: 'Unifica las bandas bajo un mismo nombre para que el router mueva tus equipos automáticamente entre 5 GHz (rápido) y 2.4 GHz (largo alcance). Sin embargo, algunos electrodomésticos/IoT viejos solo entienden 2.4 GHz al configurarse.',
      en: 'Combines bands under one SSID so the router steers clients between 5 GHz (fast) and 2.4 GHz (range). However, some legacy appliances or smart plugs fail pairing unless connected to a dedicated 2.4 GHz IoT network.'
    },
    tip: {
      es: 'Usa Smart Connect para la red principal y crea una red Guest/IoT dedicada solo en 2.4 GHz si un aparato no registra.',
      en: 'Keep Smart Connect for your main network, and enable a dedicated 2.4 GHz-only IoT/Guest SSID if an appliance refuses to pair.'
    }
  },
  {
    id: 'mesh_backhaul', cat: 'mesh',
    term: { es: 'Mesh Wi-Fi y Backhaul (Cable vs Inalámbrico)', en: 'Mesh Wi-Fi & Backhaul (Wired vs Wireless)' },
    short: { es: 'Cómo se comunican los nodos Mesh entre sí', en: 'How Mesh nodes talk back to the main router' },
    desc: {
      es: 'El "backhaul" es el puente que une el nodo secundario con el router principal. En Mesh doble banda (dual-band) comparte aire con tus equipos y pierde ~40–50% de velocidad. En tri-banda usa una banda dedicada, y con cable Ethernet (wired backhaul) mantiene el 100%.',
      en: 'Backhaul is the link between satellite nodes and the main router. Dual-band mesh shares airtime with clients (~40–50% speed loss). Tri-band reserves a dedicated radio, while Ethernet backhaul keeps 100% speed.'
    },
    tip: {
      es: 'Coloca los nodos inalámbricos donde aún reciban señal buena (-65 dBm o mejor), nunca ya dentro de la zona muerta.',
      en: 'Place wireless nodes halfway where signal is still good (-65 dBm or better)—never inside the dead zone itself.'
    }
  },
  {
    id: 'bind', cat: 'mesh',
    term: { es: 'Bind / AP Binding (Fijar equipo a un nodo)', en: 'AP Binding / Node Lock' },
    short: { es: 'Amarrar equipos fijos al nodo Mesh más cercano', en: 'Lock stationary devices to their nearest Mesh node' },
    desc: {
      es: 'Televisores, bocinas Sonos, desktops, consolas o hubs no caminan por la casa, pero a veces se quedan pegados al nodo lejano tras un reinicio ("sticky client"). Hacer "Bind" en la app del router obliga al equipo a usar siempre su nodo cercano.',
      en: 'TVs, Sonos speakers, desktops, consoles, and hubs never move—yet often stick to a distant node after a reboot. Binding them in your Mesh app locks each stationary device to its nearest node.'
    },
    tip: {
      es: 'Haz Bind SOLO a equipos que no se mueven (TVs, PCs de escritorio, IoT). Nunca a celulares, tablets ni laptops.',
      en: 'Bind ONLY stationary devices (TVs, desktops, IoT). Never bind phones, tablets, or laptops.'
    }
  },
  {
    id: 'fast_roaming', cat: 'mesh',
    term: { es: '802.11k / v / r (Fast Roaming)', en: '802.11k / v / r (Fast Roaming)' },
    short: { es: 'Cambio rápido de nodo mientras caminas por la casa', en: 'Seamless handoff between nodes while walking' },
    desc: {
      es: '802.11k y 802.11v ayudan a celulares y laptops a descubrir el nodo con mejor señal sin cortes. 802.11r acelera la re-autenticación, pero puede hacer que algunos dispositivos IoT viejos se desconecten o no entren.',
      en: '802.11k and 802.11v help phones and laptops hand off smoothly to the strongest node. 802.11r speeds up re-auth, though some older IoT devices can reject it or drop off.'
    },
    tip: {
      es: 'Deja 802.11k/v activos (o Roaming Assistant alrededor de -70 dBm); prueba desactivar 802.11r si falla algún IoT.',
      en: 'Keep 802.11k/v enabled (or Roaming Assistant around -70 dBm); disable 802.11r if legacy IoT devices drop.'
    }
  },
  {
    id: 'qos_sqm', cat: 'mesh',
    term: { es: 'QoS / SQM (CAKE / fq_codel)', en: 'QoS / SQM (CAKE / fq_codel)' },
    short: { es: 'Semáforo inteligente que elimina el lag bajo carga', en: 'Smart traffic shaping that eliminates Bufferbloat' },
    desc: {
      es: 'En vez de dejar que una sola descarga acapare todo el ancho de banda, SQM/QoS reserva un pequeño margen (~5–10%) y prioriza paquetes pequeños interactivos (Zoom, juegos, DNS) para que el ping nunca se dispare.',
      en: 'Instead of letting one bulk download saturate the entire pipe, SQM/QoS holds back ~5–10% headroom and prioritizes interactive packets (Zoom, gaming, DNS) so ping stays flat.'
    },
    tip: {
      es: 'Al configurar QoS manual, pon ~90% de tu velocidad real medida (no la del contrato) para mejores resultados.',
      en: 'When configuring manual QoS/SQM, set limits to ~90% of your real measured throughput (not the advertised plan).'
    }
  },
  {
    id: 'airtime_beamforming', cat: 'mesh',
    term: { es: 'Airtime Fairness y Beamforming', en: 'Airtime Fairness & Beamforming' },
    short: { es: 'Reparto justo del tiempo Wi-Fi y enfoque de señal', en: 'Fair Wi-Fi airtime sharing & directional signal focus' },
    desc: {
      es: 'Beamforming enfoca la onda de radio hacia donde está el equipo conectado en vez de irradiar igual a todos lados. Airtime Fairness evita que un equipo viejo/lento acapare el aire de los rápidos (aunque a veces afecta IoT muy antiguo).',
      en: 'Beamforming focuses radio energy toward active clients rather than broadcasting evenly everywhere. Airtime Fairness stops slow legacy devices from hogging airtime from fast ones.'
    },
    tip: {
      es: 'Beamforming casi siempre conviene dejarlo ON. Si un equipo viejo falla al conectar, prueba apagar Airtime Fairness.',
      en: 'Keep Beamforming ON. If a legacy device drops, try toggling Airtime Fairness off.'
    }
  },
  {
    id: 'ap_mode', cat: 'mesh',
    term: { es: 'Modo AP vs Modo Router (Bridge / Passthrough)', en: 'AP Mode vs Router Mode (Bridge / Passthrough)' },
    short: { es: 'Cómo evitar tener dos routers peleando en la misma casa', en: 'How to avoid two routers fighting in one home' },
    desc: {
      es: 'Si conectas tu propio Mesh detrás del módem-router del ISP sin poner uno en Bridge/Passthrough ni tu Mesh en Modo AP (Access Point), creas dos redes internas (Double NAT).',
      en: 'Plugging your own Mesh behind an ISP modem-router without Bridge/Passthrough (or setting Mesh to AP Mode) creates two nested routers (Double NAT).'
    },
    tip: {
      es: 'Lo ideal: Módem ISP en Bridge/Passthrough + tu Mesh en Modo Router. Si el ISP no permite Bridge (ej. 5G Home), puedes usar tu Mesh en Modo Router (apagando Wi-Fi del ISP) o Modo AP.',
      en: 'Ideal: ISP modem in Bridge/Passthrough + your Mesh in Router Mode. If the ISP blocks Bridge (e.g. 5G Home), disable ISP Wi-Fi or use AP Mode.'
    }
  },
  {
    id: 'dns', cat: 'isp',
    term: { es: 'DNS (1.1.1.1 / 8.8.8.8 / 9.9.9.9)', en: 'DNS (1.1.1.1 / 8.8.8.8 / 9.9.9.9)' },
    short: { es: 'La agenda telefónica de Internet (traduce nombres a IP)', en: 'The internet phonebook (translates domains to IPs)' },
    desc: {
      es: 'Cada vez que abres una app o web, tu equipo pregunta al DNS qué dirección IP usar. Un DNS lento del proveedor retrasa cada carga inicial y puede enviarte a servidores CDN más lejanos.',
      en: 'Every time you open a site or app, your device asks DNS for its IP address. A slow ISP DNS delays initial loads and can route you to farther CDN servers.'
    },
    tip: {
      es: 'Cloudflare (1.1.1.1) y Google (8.8.8.8) suelen ser los más rápidos. Quad9 (9.9.9.9) añade bloqueo de malware gratis.',
      en: 'Cloudflare (1.1.1.1) and Google (8.8.8.8) are usually fastest. Quad9 (9.9.9.9) adds free malware blocking.'
    }
  },
  {
    id: 'mtu', cat: 'isp',
    term: { es: 'MTU (1500 vs 1420 / 1492)', en: 'MTU (1500 vs 1420 / 1492)' },
    short: { es: 'Tamaño máximo de cada paquete de datos', en: 'Maximum Transmission Unit (packet size limit)' },
    desc: {
      es: 'Ethernet estándar usa MTU 1500 bytes, pero fibra PPPoE usa 1492 y redes 5G Home (T-Mobile/464XLAT) usan ~1420. Si el router envía paquetes más grandes de lo que el ISP soporta, algunas páginas/apps se quedan cargando eternamente.',
      en: 'Standard Ethernet uses 1500 bytes, PPPoE fiber uses 1492, and 5G Home (T-Mobile/464XLAT) uses ~1420. Mismatched MTU causes fragmented or dropped packets and mysteriously stalled pages/apps.'
    },
    tip: {
      es: 'Si usas 5G Home y notas apps que cargan a medias, prueba ajustar WAN MTU a 1420 en tu router.',
      en: 'On 5G Home, if certain sites or apps stall mid-load, try setting WAN MTU to 1420 on your router.'
    }
  },
  {
    id: 'nat_cgnat', cat: 'isp',
    term: { es: 'Double NAT y CGNAT', en: 'Double NAT & CGNAT' },
    short: { es: 'Múltiples capas de traducción de IP (afecta gaming/VPN)', en: 'Multiple IP translation layers (affects gaming/VPNs)' },
    desc: {
      es: 'Double NAT pasa cuando hay dos routers haciendo NAT en casa. CGNAT (muy común en 5G Home y Starlink) significa que el proveedor comparte una misma IPv4 pública entre varios clientes.',
      en: 'Double NAT happens with two home routers doing NAT. CGNAT (common on 5G Home & Starlink) means the ISP shares one public IPv4 address across many subscribers.'
    },
    tip: {
      es: 'No suele frenar YouTube ni Netflix, pero puede dar "NAT Moderado/Estricto" en consolas o impedir abrir puertos entrantes.',
      en: 'Rarely slows Netflix/web browsing, but causes Moderate/Strict NAT on game consoles and blocks inbound port forwarding.'
    }
  },
  {
    id: 'ipv6', cat: 'isp',
    term: { es: 'IPv6 y 464XLAT', en: 'IPv6 & 464XLAT' },
    short: { es: 'Protocolo moderno de direcciones IP (evita pausas si está bien)', en: 'Modern IP addressing protocol (causes stalls if misconfigured)' },
    desc: {
      es: 'IPv6 reemplaza al agotado IPv4. Cuando IPv6 está bien configurado funciona rápido; pero si el router anuncia IPv6 sin salida real a Internet ("IPv6 roto"), los celulares esperan 5–10 segundos antes de caer a IPv4.',
      en: 'IPv6 replaces exhausted IPv4 addresses. When healthy it is fast, but if a router advertises broken IPv6 without real routing, devices stall 5–10 seconds before falling back to IPv4.'
    },
    tip: {
      es: 'En 5G Home tras un router propio, activa IPv6 Passthrough (o apaga IPv6 si la prueba marca "broken").',
      en: 'Behind a 5G gateway, use IPv6 Passthrough—or disable IPv6 on your router if probes report it broken.'
    }
  },
  {
    id: 'dhcp_static', cat: 'isp',
    term: { es: 'DHCP y Reserva de IP (Static Lease)', en: 'DHCP & Static IP Reservation' },
    short: { es: 'Asignación automática o fija de IP dentro de tu casa', en: 'Automatic vs fixed local IP assignment' },
    desc: {
      es: 'DHCP reparte direcciones locales (como 192.168.50.x) automáticamente. Una reserva DHCP le garantiza a una impresora, NAS, PC o Smart Hub siempre la misma IP local sin tocar ajustes en el dispositivo.',
      en: 'DHCP hands out local IPs (like 192.168.50.x) automatically. A DHCP reservation always gives the same local IP to a printer, NAS, PC, or Smart Hub without manual device setup.'
    },
    tip: {
      es: 'Muy útil para impresoras Wi-Fi que "desaparecen" cuando el router reinicia y les cambia la IP.',
      en: 'Super helpful for Wi-Fi printers that mysteriously go offline whenever a router reboot changes their IP.'
    }
  },
  {
    id: 'vpn', cat: 'isp',
    term: { es: 'VPN (WireGuard / NordLynx / OpenVPN)', en: 'VPN (WireGuard / NordLynx / OpenVPN)' },
    short: { es: 'Túnel cifrado (más privacidad, pero suma ping y oculta la LAN)', en: 'Encrypted tunnel (privacy boost, adds ping & hides LAN)' },
    desc: {
      es: 'Envía todo tu tráfico a través de un servidor remoto cifrado. Esto añade latencia, puede reducir tu velocidad máxima y bloquear acceso a dispositivos locales (AirPlay, Chromecast, Sonos, impresoras o configurar electrodomésticos).',
      en: 'Routes all traffic through an encrypted remote server. This adds ping, lowers peak speed, and often blocks local LAN discovery (AirPlay, Chromecast, Sonos, printers, or smart-device setup).'
    },
    tip: {
      es: 'Pausa la VPN durante pruebas de velocidad o al configurar IoT; activa "Allow LAN access" o Split Tunneling para uso diario.',
      en: 'Pause VPN during speedtests or IoT setup; enable "Allow LAN access" or Split Tunneling for everyday use.'
    }
  },
  {
    id: 'matter_zigbee', cat: 'isp',
    term: { es: 'Zigbee / Thread / Matter (Casa Inteligente)', en: 'Zigbee / Thread / Matter (Smart Home)' },
    short: { es: 'Redes de bajo consumo para bombillos, cerraduras y sensores', en: 'Low-power mesh protocols for bulbs, locks & sensors' },
    desc: {
      es: 'A diferencia de los equipos IoT por Wi-Fi, Zigbee y Thread crean su propia malla de bajísimo consumo mediante un Hub (como SmartThings, Hue Bridge o Apple/Google Hub) sin saturar tu router Wi-Fi. Matter es el estándar universal para que funcionen entre marcas.',
      en: 'Unlike Wi-Fi IoT gadgets, Zigbee and Thread build a low-power mesh via a Hub (SmartThings, Hue Bridge, Apple/Google Hub) without crowding your Wi-Fi router. Matter lets ecosystems interoperate.'
    },
    tip: {
      es: 'Si tienes muchos sensores o bombillos, Zigbee/Thread libera carga de tu Wi-Fi 2.4 GHz y responde más rápido.',
      en: 'For many sensors or bulbs, Zigbee/Thread keeps your 2.4 GHz Wi-Fi uncluttered and responds faster.'
    }
  }
];
