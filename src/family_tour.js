// Bilingual (ES / EN) Family Guided Tour, Colorbar Legends, and Plain-Language Glossary

export const UI_COPY = {
  es: {
    appTitle: "Fundo Pantanillos — Gemelo Digital 3D",
    appSub: "~1,109 ha · Constitución, Maule · Modelo HD en Tiempo Real",
    controls: "Capas",
    tourBtn: "Guía Familiar",
    glossaryBtn: "¿Qué significa?",
    familyBtn: "Acceso Familia",
    signOut: "Salir",
    sec1: "1. Mapa del Terreno (2048px HD)",
    sec2: "2. Elementos y Animaciones 3D",
    sec3: "3. Sol, Relieve y Contornos",
    sunElev: "Altura del Sol",
    sunAzim: "Dirección del Sol",
    exag: "Relieve Vertical",
    contours: "Curvas de Nivel (10m / 50m)",
    autoOrbit: "Órbita Automática",
    helpNote: "Arrastra para girar · Shift/Clic derecho para mover · Rueda o pellizco para zoom · Toca cualquier pin para volar al lugar. Deslinde ~1,109 ha es estimación operacional (pendiente verificación CBR/SII).",
    tourNext: "Siguiente →",
    tourPrev: "← Anterior",
    tourDone: "¡Listo, explorar!",
    tourSkip: "Saltar",
    stepOf: (i, n) => `Paso ${i} de ${n}`,
    cams: {
      overview: "Vista General",
      north66: "Línea 66 kV",
      z1wind: "Filo Eólico Z1",
      casco: "Casco y Tranque",
      eco01: "Bosque Nativo",
      topdown: "Vista Aérea",
    },
    surfs: {
      satellite: "Satélite HD Real (2048px)",
      cadastre: "Deslindes (~1,109 ha) y Caminos",
      wind: "Viento en Vivo y Franja 66 kV",
      geology: "Geología y Terrazas (Maicillo)",
      erosion: "Erosión y Cárcavas en Laderas",
      hydrology: "Agua, Incendios y Bosque Nativo",
    },
    toggles: {
      boundaries: "Deslindes del Campo (~1,109 ha)",
      turbines: "Aerogeneradores 140 m (Escala Real)",
      windFlow: "Animación de Viento y Estelas",
      grid66: "Torres 2×66 kV y Resguardo 330 m",
      geology: "Fallas Geológicas 3D",
      erosion: "Tranque POND-01, Escorrentía y ERO-03",
      eco: "Casco Histórico y Bosque Maulino",
      pins: "12 Pines Verificados",
    },
    lights: { golden: "Atardecer", morning: "Mañana", midday: "Mediodía" },
    glossaryTitle: "¿Qué significa cada capa y símbolo?",
    inspMaps: "Abrir en Google Maps ↗",
    inspCopy: "Copiar Coord.",
    inspCopied: "¡Copiado!",
    elevUnit: "m s.n.m.",
    familyModalTitle: "Lista de Acceso Familiar",
    familyModalDesc: "Solo las cuentas de Google listadas aquí pueden abrir el modelo 3D y los datos del Fundo Pantanillos.",
    familyAddBtn: "Agregar Familiar",
    familyEmailPh: "familiar@gmail.com",
    familyNamePh: "Nombre / relación (ej. Papá, Hermana)",
  },
  en: {
    appTitle: "Fundo Pantanillos — 3D Digital Twin",
    appSub: "~1,109 ha · Constitución, Maule · Real-Time HD Model",
    controls: "Controls",
    tourBtn: "Family Tour",
    glossaryBtn: "Guide / Glossary",
    familyBtn: "Family Access",
    signOut: "Sign Out",
    sec1: "1. Draped Terrain Map (2048px HD)",
    sec2: "2. 3D Assets & Live Animations",
    sec3: "3. Sun, Relief & Contours",
    sunElev: "Sun Elevation",
    sunAzim: "Sun Azimuth",
    exag: "Vertical Relief",
    contours: "Topographic Contours (10m / 50m)",
    autoOrbit: "Cinematic Auto-Orbit",
    helpNote: "Drag to orbit · Shift/Right-drag to pan · Scroll or pinch to zoom · Tap any pin to fly & inspect. Operational boundary (~1,109 ha) pending official CBR/SII deed overlay.",
    tourNext: "Next →",
    tourPrev: "← Back",
    tourDone: "Start Exploring",
    tourSkip: "Skip",
    stepOf: (i, n) => `Step ${i} of ${n}`,
    cams: {
      overview: "Overview",
      north66: "North 66 kV",
      z1wind: "Z1 Wind Spine",
      casco: "Casco & Pond",
      eco01: "Bosque ECO-01",
      topdown: "Top-Down",
    },
    surfs: {
      satellite: "True-Color Satellite HD",
      cadastre: "Estate Boundaries & Roads",
      wind: "Live Wind Flow & 66 kV",
      geology: "Geology & 3-Tier Terraces",
      erosion: "Erosion & Steep Gullies",
      hydrology: "Water, Wildfire & Native Forest",
    },
    toggles: {
      boundaries: "Estate Boundaries (~1,109 ha)",
      turbines: "140 m Wind Turbines (Real Scale)",
      windFlow: "Live Wind Streamlines & Wakes",
      grid66: "2×66 kV Lattice Pylons & 330m Zone",
      geology: "3D Dipping Fault Planes",
      erosion: "POND-01, Storm Runoff & ERO-03",
      eco: "Historic Casco & Bosque Maulino",
      pins: "12 Verified Landmarks",
    },
    lights: { golden: "Golden Hour", morning: "Morning", midday: "Midday" },
    glossaryTitle: "What Everything Means (Family Guide)",
    inspMaps: "Open Google Maps ↗",
    inspCopy: "Copy Coords",
    inspCopied: "Copied!",
    elevUnit: "m ASL",
    familyModalTitle: "Family Access Allowlist",
    familyModalDesc: "Only Google accounts listed below can view the Fundo Pantanillos 3D model and estate data.",
    familyAddBtn: "Add Family Member",
    familyEmailPh: "family.member@gmail.com",
    familyNamePh: "Optional name / relation (e.g. Dad, Sister)",
  },
};

export const PIN_TRANSLATIONS_ES = {
  "PIN-01": {
    name: "Casco de Fundo Pantanillos (HER-01 / CAD-01 / WET-01) y Cruce Ruta L-30-M",
    summary: "CONFIRMADO DENTRO del Bloque Sur (355 m s.n.m.). Conjunto patronal tradicional intacto de 6 estructuras alrededor del patio central, con camino recto de 250–290 m hacia el cruce de la Ruta L-30-M que une los bloques Sur (~646 ha) y Norte (~463 ha). Se ubica sobre la divisoria de aguas Maule/Purapel junto a la vega perenne occidental (pantanillo).",
  },
  "PIN-02": {
    name: "Torre Metálica 2×66 kV Instalada WIND-TWR-N3 (Bloque Norte)",
    summary: "CONFIRMADA DENTRO del Bloque Norte (~445 m s.n.m.). Nueva torre de alta tensión de 4 patas en celosía de acero sobre plataforma recién despejada de maicillo (~30×20 m), alineada en el eje exacto 140.1° SE de la Nueva Línea 2×66 kV Nueva Nirivilo–Constitución (DE 104–168/2025). Se ubica a 103.8 m al SE del escarpe empinado ERO-02 (39°), requiriendo drenaje pluvial inmediato.",
  },
  "PIN-03": {
    name: "Plataforma y Fundaciones 2×66 kV WIND-TWR-N1 — Restricción en Cerro PK-12",
    summary: "CONFIRMADA DENTRO del Bloque Norte. Nuevo ramal de acceso (~110 m) y plataforma de ~35×25 m con 4 excavaciones simétricas para fundaciones de torre. Queda a solo 255.6 m al SE de la cumbre PK-12 (su eje proyectado pasa a 41.5 m de PK-12, bloqueando la instalación de aerogeneradores en esa cumbre por resguardo de 330 m) y a 341.9 m al NE del bosque nativo ECO-01.",
  },
  "PIN-04": {
    name: "Torre 2×66 kV de Doble Cruceta Instalada WIND-TWR-N4 (Corredor SE Norte)",
    summary: "CONFIRMADA DENTRO del Bloque Norte (~420 m s.n.m.). Plataforma despejada (~30×25 m) con torre de celosía ya montada y doble cruceta proyectando sombra nítida hacia el SO, ubicada a 601 m al SE de TWR-N3, confirmando el avance del tendido eléctrico hacia la Ruta L-30-M y la S/E Nueva Nirivilo.",
  },
  "PIN-05": {
    name: "Corredor Eólico N.º 1 del Campo — Filo Central Cerro Pantanillos (Z1: PK-05 a PK-08)",
    summary: "CONFIRMADO DENTRO del Bloque Sur (PK-05 a 543 m s.n.m., prominencia 41.4 m, aceleración 1.116×, pendiente suave 1.3°; PK-08 a 538 m en vértice SE). Es el filo de mayor densidad energética dentro del predio estimado (~4×6.6 MW = 26.4 MW; est. 6.3–6.8+ m/s a 120–140 m), perpendicular al viento dominante SSE, a 951 m al ESE del centro de El Guanaco y 655 m al sur de ECO-02.",
  },
  "PIN-06": {
    name: "Cumbre Eólica Norte N.º 4 — PK-11 (Libre de Restricción 66 kV)",
    summary: "CONFIRMADA en el borde de cumbre del Bloque Norte (514 m s.n.m., prominencia 34.6 m, aceleración 1.097×). Completamente desacoplada de estelas (>4 km) respecto del Bloque Sur, cumple holgadamente el resguardo de 330 m frente a la línea 2×66 kV (464.5 m al NE del eje TWR-N1..N4) y el resguardo acústico de La Pitra (1,823 m al NE de HER-03).",
  },
  "PIN-07": {
    name: "Centro de Referencia SEIA Parque Eólico El Guanaco / El Maucho (CAD-04)",
    summary: "CONFIRMADO DENTRO del Bloque Sur (427 m s.n.m., a 1,245 m al sur del casco). Centroide publicado de la RCA 20240700182/2024 de Atlas Energía SpA (42×6.6 MW = 277.2 MW + 190 MW BESS). Las imágenes satelitales confirman plantaciones continuas de pino sin obras civiles eólicas construidas a la fecha: prioridad urgente revisar arriendos/servidumbres en CBR.",
  },
  "PIN-08": {
    name: "Tranque Pantanillos — Embalse Perenne de Valle (POND-01)",
    summary: "CONFIRMADO DENTRO del Bloque Norte (a 429 m al norte del casco y 45 m al norte de la Ruta L-30-M asfaltada). Embalse perenne de ~105×30–35 m (volumen estimado 3,000–5,000 m³ [HYP-FIELD]) con camino de acceso para camiones; punto estratégico N.º 1 para carga rápida de helicópteros y carros bomba contra incendios forestales, además de resguardo hídrico DGA PAS 156.",
  },
  "PIN-09": {
    name: "Refugio Intacto de Bosque Maulino Nativo — Quebrada Norte L-30-M (ECO-01)",
    summary: "CONFIRMADO DENTRO del Bloque Norte (más de 400 m × 100–220 m de dosel nativo multiestrato con copas de 8–15 m). Núcleo principal para conservación voluntaria (Zona B / DRC) y máxima prioridad de prospección botánica (hualo, peumo, ruil, queule, pitao). Requiere protección inmediata contra arrastre de sedimentos desde los movimientos de tierra de TWR-N1/N2 (324 m al NE).",
  },
  "PIN-10": {
    name: "Corredor Ribereño Alto del Río Purapel entre Talas Activas (ECO-02)",
    summary: "CONFIRMADO DENTRO del Bloque Sur (810 m al ENE de El Guanaco y 655 m al norte de PK-05). Angosta galería ribereña nativa de 30–60 m rodeada a solo 20–30 m por cosechas recientes de pino; punto sensible bajo Ley 20.283 Art. 17 y DGA PAS 156, y excelente banco de restauración ecológica en terreno (Zona A / PAS 148).",
  },
  "PIN-11": {
    name: "Cárcava Activa en Tala Empinada — Borde Oeste en Revisión (ERO-03 / CAD-05)",
    summary: "CONFIRMADO CON SALVEDAD en el límite oeste (133 m al oeste del polígono visual estimado, 181 m al NE de la discontinuidad de tala CAD-05). Cosecha reciente en ladera de 37.0° (LS=39.8) exponiendo una cárcava activa de ~90 m iniciada por huella de madereo sobre maicillo desnudo. Confirmar deslinde legal CBR antes de ejecutar diques de contención pre-invierno.",
  },
  "PIN-12": {
    name: "Sector Rural La Pitra y Humedal Pitranto en Ruta L-30-M (HER-03)",
    summary: "CONFIRMADO en el margen NO del Bloque Norte junto a la Ruta L-30-M asfaltada. Agrupa 4–5 viviendas y galpones rurales activos junto a un pequeño humedal de borde (~45×25 m). Receptor clave para modelación de ruido (DS 38/11), sombra intermitente y relacionamiento comunitario (1,315 m al SO de PK-12 y 1,823 m al SO de PK-11).",
  },
};

export function getLayerLegendHTML(mode, lang) {
  const es = lang === "es";
  const legends = {
    satellite: es
      ? `<strong>Satélite HD Real (2048px):</strong> Imagen satelital real con sombras solares dinámicas sobre el relieve 3D del campo (147–589 m s.n.m.).`
      : `<strong>True-Color Satellite HD (2048px):</strong> High-resolution orthophoto with real-time solar ridge shadows cast across the 3D terrain (147–589 m ASL).`,
    cadastre: `
      <strong>${es ? "Deslindes y Caminos:" : "Boundaries & Roads:"}</strong>
      <div class="swatch-row">
        <span class="swatch-chip"><i style="background:#22d3ee"></i>${es ? "Bloque Sur 646 ha" : "South 646 ha"}</span>
        <span class="swatch-chip"><i style="background:#fbbf24"></i>${es ? "Bloque Norte 463 ha" : "North 463 ha"}</span>
        <span class="swatch-chip"><i style="background:#34d399"></i>${es ? "U. de Chile 392 ha" : "U. de Chile 392 ha"}</span>
      </div>
      <div>${es ? "Curvas cada 50 m + Ruta L-30-M asfaltada (línea amarilla). Estimación visual pendiente de CBR/SII." : "50 m elevation contours + paved Ruta L-30-M highway. Operational estimate pending official CBR/SII survey."}</div>
    `,
    wind: `
      <strong>${es ? "Velocidad del Viento (140 m altura):" : "Wind Intensity (140 m Hub Height):"}</strong>
      <div class="colorbar-track" style="background:linear-gradient(90deg,#0e7490 0%,#22d3ee 36%,#f59e0b 72%,#fde047 100%)"></div>
      <div class="colorbar-ticks"><span>&lt;4.5 m/s</span><span>5.5</span><span>7.0</span><span>8.5+ m/s</span></div>
      <div>${es ? "Estelas doradas = viento fuerte acelerando en los filos (87% SSE↔N). Zona roja achurada = resguardo 330 m de línea 66 kV (bloquea PK-12, libera PK-11)." : "Glowing gold ribbons = fast ridge winds (87% SSE↔N energy). Red hatched zone = 330 m 66 kV safety buffer (blocks PK-12, keeps PK-11 clear)."}</div>
    `,
    geology: `
      <strong>${es ? "Terrazas Geológicas y Perfil del Suelo:" : "3-Tier Etchplains & Bedrock Profile:"}</strong>
      <div class="colorbar-track" style="background:linear-gradient(90deg,#3b5978 0%,#3b5978 24%,#2d947a 25%,#2d947a 49%,#c99a3b 50%,#c99a3b 74%,#b84d35 75%,#b84d35 100%)"></div>
      <div class="colorbar-ticks"><span>&lt;300m</span><span>300–375</span><span>375–475</span><span>≥475m</span></div>
      <div>${es ? "Suelo vegetal → <em>Maicillo</em> friable (2–25 m) → Granito del Batolito Costero. Planos violetas = fallas geológicas con buzamiento 75°." : "Topsoil → Friable weathered <em>maicillo</em> (2–25 m) → Coastal Batholith granite. Purple planes = 75° dipping structural faults."}</div>
    `,
    erosion: `
      <strong>${es ? "Riesgo de Erosión en Maicillo (Pendiente):" : "Maicillo Erosion Risk (Slope Threshold):"}</strong>
      <div class="colorbar-track" style="background:linear-gradient(90deg,rgba(255,255,255,0.12) 0%,#f59e0b 45%,#f97316 72%,#e11d48 100%)"></div>
      <div class="colorbar-ticks"><span>&lt;15° ${es ? "Seguro" : "Safe"}</span><span>18°</span><span>25°</span><span>&gt;35° ${es ? "Crítico" : "Critical"}</span></div>
      <div>${es ? "Lomas seguras quedan en satélite limpio. Pulsos animados muestran escorrentía en tormentas (118 mm/24h) bajando por ERO-03 y ERO-02." : "Safe gentle ridges stay clear satellite. Animated pulses trace storm runoff (118 mm/24h) cascading down ERO-03 & ERO-02 gullies."}</div>
    `,
    hydrology: `
      <strong>${es ? "Red Hídrica, Incendios y Bosque Nativo:" : "Hydrology, Wildfire & Bosque Maulino:"}</strong>
      <div class="swatch-row">
        <span class="swatch-chip"><i style="background:#38bdf8"></i>${es ? "Flujo Quebradas" : "Stream Flow"}</span>
        <span class="swatch-chip"><i style="background:#34d399"></i>${es ? "Bosque Nativo" : "Native Forest"}</span>
        <span class="swatch-chip"><i style="background:#fbbf24"></i>${es ? "Radio 1.5 km Helo" : "1.5 km Fire Ring"}</span>
      </div>
      <div>${es ? "Pulsos celestes bajan hacia el Río Purapel. El anillo dorado de 1.5 km desde POND-01 marca la cobertura rápida contra incendios." : "Cyan pulses flow downstream toward Río Purapel. The 1.5 km gold ring around POND-01 marks rapid wildfire helicopter/tanker reach."}</div>
    `,
  };
  return legends[mode] || legends.satellite;
}

export const TOUR_STEPS = [
  {
    id: "welcome",
    cam: { yaw: 0.62, pitch: 0.42, dist: 7.5, tx: -0.15, ty: 0.36, tz: 0.10 },
    surface: "satellite",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: true, grid66: true, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Bienvenidos a Fundo Pantanillos",
      en: "Welcome to Fundo Pantanillos",
    },
    body: {
      es: "Este es el gemelo digital 3D en alta definición de nuestro campo en Constitución (~1,109 ha). Pueden girar la vista arrastrando con el mouse o un dedo, acercar con la rueda o dos dedos, y tocar cualquier pin para volar directo al lugar.",
      en: "Welcome to the high-definition 3D digital twin of our family estate in Constitución (~1,109 ha). Drag with your mouse or one finger to orbit, scroll or pinch to zoom, and tap any colored pin to fly straight there.",
    },
  },
  {
    id: "cadastre",
    cam: { yaw: 0.24, pitch: 0.90, dist: 8.2, tx: 0.08, ty: 0.35, tz: 0.02 },
    surface: "cadastre",
    lighting: "morning",
    layers: { boundaries: true, turbines: true, windFlow: false, grid66: true, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Los Deslindes y el Vecino U. de Chile",
      en: "Estate Blocks & U. de Chile Neighbor",
    },
    body: {
      es: "La línea celeste marca el Bloque Sur (~646 ha) y la dorada el Bloque Norte (~463 ha), cruzados por la Ruta L-30-M asfaltada (estimación operacional pendiente de verificación CBR/SII). Al este, achurado en verde, está la Estación Experimental de 392 ha donada por la familia León a la U. de Chile en 1978.",
      en: "Cyan marks our South Block (~646 ha) and gold marks the North Block (~463 ha) straddling paved Ruta L-30-M (operational estimate pending official CBR/SII survey). Immediately east in hatched green is the 392 ha Experimental Station donated by the León family to Universidad de Chile in 1978.",
    },
  },
  {
    id: "wind",
    cam: { yaw: 0.44, pitch: 0.30, dist: 2.35, tx: 0.36, ty: 0.65, tz: 1.85 },
    surface: "wind",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: true, grid66: true, geology: false, erosion: false, eco: true, pins: true },
    title: {
      es: "Energía Eólica y Viento en Vivo",
      en: "Wind Energy & Live Airflow Intensity",
    },
    body: {
      es: "Las estelas animadas muestran la intensidad real del viento sobre cada loma: calmo y azul en las quebradas (<4.5 m/s) y rápido y dorado en los filos altos (7–8.5 m/s), donde el corredor Sur-Sureste ↔ Norte concentra el 87% de la energía. Los aerogeneradores de 140 m aprovechan estos filos despejados.",
      en: "Animated ribbons show live wind intensity across the terrain: calm teal in sheltered valleys (<4.5 m/s) accelerating into glowing gold jets (7–8.5 m/s) over our highest ridges, where the SSE↔N corridor delivers 87% of annual energy. The 140 m turbines sit cleanly on these open spines.",
    },
  },
  {
    id: "grid66",
    cam: { yaw: -0.52, pitch: 0.30, dist: 1.75, tx: 0.62, ty: 0.56, tz: -1.35 },
    surface: "wind",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: true, grid66: true, geology: false, erosion: false, eco: true, pins: true },
    title: {
      es: "Línea Eléctrica 2×66 kV y Resguardo 330 m",
      en: "New 2×66 kV Power Line & 330 m Setback",
    },
    body: {
      es: "En el Bloque Norte ya se levantaron 4 torres metálicas de alta tensión (2×66 kV) con 7 cables cruzando en diagonal. La franja roja de 330 m marca el resguardo obligatorio donde no caben turbinas (bloqueando el cerro PK-12, pero dejando libre la cumbre PK-11 al noreste).",
      en: "Across the North Block, four brand-new 2×66 kV steel lattice towers already cross diagonally. The red 330 m safety corridor prevents turbines right next to the cables—sterilizing western peak PK-12 while leaving eastern peak PK-11 wide open and clear.",
    },
  },
  {
    id: "water_erosion",
    cam: { yaw: 0.42, pitch: 0.44, dist: 3.45, tx: -0.45, ty: 0.42, tz: 0.08 },
    surface: "hydrology",
    lighting: "morning",
    layers: { boundaries: true, turbines: false, windFlow: false, grid66: false, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Agua, Erosión y Defensa contra Incendios",
      en: "Water, Erosion & Wildfire Defense",
    },
    body: {
      es: "Los pulsos celestes bajan por nuestras quebradas hacia el Río Purapel, mientras el anillo rojo en el borde oeste (ERO-03) alerta una cárcava activa en maicillo muy empinado (37°). Al centro, el Tranque Pantanillos (POND-01) proyecta un anillo dorado de 1.5 km: su radio rápido de abastecimiento para helicópteros y carros bomba.",
      en: "Luminous cyan pulses trace rain flowing downstream toward Río Purapel, while the red caliper ring on the west edge (ERO-03) flags an active 37° maicillo gully. At center, Tranque Pantanillos (POND-01) casts a 1.5 km gold circle showing rapid helicopter and fire-truck water reach.",
    },
  },
  {
    id: "heritage_eco",
    cam: { yaw: 0.62, pitch: 0.34, dist: 0.68, tx: -0.49, ty: 0.39, tz: 0.44 },
    surface: "satellite",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: false, grid66: true, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Casco Histórico y Bosque Maulino Nativo",
      en: "Historic Casco de Fundo & Bosque Maulino",
    },
    body: {
      es: "Aquí vemos el antiguo casco de fundo con sus techos de teja, corredor de madera y galpón junto al tranque POND-01, corazón histórico de la familia León. Y en las quebradas sombrías (ECO-01 y ECO-02) sobreviven refugios de Bosque Maulino nativo (hualo y peumo) que debemos resguardar intactos.",
      en: "Up close sits our historic tile-roofed casco de fundo, timber veranda, and barn next to POND-01—the León family heart of the estate. Tucked in the shaded ravines (ECO-01 & ECO-02) survive irreplaceable native Bosque Maulino refuges (hualo & peumo) to keep untouched.",
    },
  },
];

export function renderGlossaryHTML(lang) {
  const es = lang === "es";
  return `
    <div class="glossary-grid">
      <div class="gloss-card">
        <h3>${es ? "1. Colores y Zonas en el Terreno" : "1. Colors & Outlines on the Map"}</h3>
        <ul>
          <li><strong style="color:#22d3ee">${es ? "Celeste" : "Cyan"}:</strong> ${es ? "Bloque Sur del campo (~646 ha, al sur de la Ruta L-30-M)." : "South Block of the estate (~646 ha, south of Ruta L-30-M)."}</li>
          <li><strong style="color:#fbbf24">${es ? "Dorado" : "Gold"}:</strong> ${es ? "Bloque Norte (~463 ha, al norte de la Ruta L-30-M)." : "North Block (~463 ha, north of Ruta L-30-M)."}</li>
          <li><strong style="color:#34d399">${es ? "Verde achurado" : "Hatched Green"}:</strong> ${es ? "Estación Experimental U. de Chile (392 ha, donada en 1978 — fuera del predio actual)." : "U. de Chile Experimental Station (392 ha, donated in 1978 — excluded)."}</li>
          <li><strong style="color:#f43f5e">${es ? "Rojo achurado" : "Red Hatched"}:</strong> ${es ? "Franja de resguardo 330 m alrededor de la nueva línea 2×66 kV." : "Mandatory 330 m safety setback around the new 2×66 kV line."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "2. Animaciones en Vivo" : "2. Live 3D Animations"}</h3>
        <ul>
          <li><strong>${es ? "Estelas de Viento" : "Wind Streamlines"}:</strong> ${es ? "Cintas que se mueven rápido y en dorado donde el viento supera 7–8.5 m/s en cumbres, y lento en azul (<4.5 m/s) en quebradas." : "Flowing ribbons turning bright gold & fast where wind exceeds 7–8.5 m/s on ridges, and slow teal (<4.5 m/s) in sheltered valleys."}</li>
          <li><strong>${es ? "Pulsos de Agua" : "Stream Pulses"}:</strong> ${es ? "Muestran el drenaje natural cuesta abajo hacia el Río Purapel y quebradas." : "Show natural downhill drainage toward Río Purapel and ravines."}</li>
          <li><strong>${es ? "Escorrentía de Tormenta" : "Storm Runoff"}:</strong> ${es ? "Trayectorias rápidas en laderas >20° donde las lluvias de invierno erosionan el maicillo." : "Fast runoff streaks on >20° slopes where winter storms carve gullies."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "3. Términos Locales Clave" : "3. Key Local Terms"}</h3>
        <ul>
          <li><strong>Casco de Fundo (HER-01):</strong> ${es ? "Casa patronal de teja, corredor, patio y galpón forestal histórico." : "Historic tile-roofed farmhouse, veranda, courtyard & forestry barn."}</li>
          <li><strong>Bosque Maulino (ECO-01/02):</strong> ${es ? "Bosque nativo costero (hualo, peumo, copihue), distinto de las plantaciones de pino." : "Rare native coastal forest (hualo, peumo), distinct from pine plantations."}</li>
          <li><strong>Maicillo y Cárcava (ERO-03):</strong> ${es ? "Granito descompuesto arenoso que forma zanjas profundas si se corta el bosque en pendiente." : "Crumbly weathered granite soil that erodes into deep gullies when cleared on steep slopes."}</li>
          <li><strong>Tranque (POND-01):</strong> ${es ? "Embalse perenne de agua junto a L-30-M, clave para combatir incendios forestales." : "Year-round farm reservoir next to L-30-M, critical for wildfire defense."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "4. Etiquetas de Evidencia en los Pines" : "4. Evidence Badges on Pins"}</h3>
        <ul>
          <li><code>[OBS-SAT]</code> ${es ? "Confirmado visualmente en imágenes satelitales de alta resolución." : "Visually verified on high-resolution satellite imagery."}</li>
          <li><code>[CALC-DEM]</code> ${es ? "Medido matemáticamente desde el modelo digital de elevación 3D." : "Measured directly from the 3D elevation model."}</li>
          <li><code>[CALC-ERA5]</code> ${es ? "Calculado con 5 años (2021–2025) de datos meteorológicos horarios." : "Computed from 5 years (2021–2025) of hourly weather reanalysis."}</li>
          <li><code>[LIT-SEIA]</code> / <code>[HYP-FIELD]</code> ${es ? "Respaldado en permisos/estudios públicos o pendiente de visita a terreno (CBR/SII)." : "Backed by public SEIA permits/studies or pending on-site field/CBR check."}</li>
        </ul>
      </div>
    </div>
  `;
}
