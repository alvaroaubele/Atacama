// Bilingual (ES / EN) Estate Guide, Semantic Labels, Legends & Technical Glossary
// Grounded on Official CMPC Plano de Uso de Suelo (11/12/2023) — ROL SII 443-6 (1.008,46 ha)

export const UI_COPY = {
  es: {
    appTitle: "Fundo Pantanillos · Mapa 3D",
    appSub: "1.008,46 ha · ROL SII 443-6 · Sucesión Aníbal León E.",
    controls: "Capas",
    tourBtn: "Recorrido",
    glossaryBtn: "Glosario",
    familyBtn: "Acceso",
    signOut: "Salir",
    sec1: "1. Superficie del terreno",
    sec2: "2. Capas 3D",
    sec3: "3. Iluminación y relieve",
    resetVisual: "Restablecer vista",
    sunElev: "Altura solar",
    sunAzim: "Dirección solar",
    exag: "Relieve vertical",
    contours: "Curvas de nivel (10 m / 50 m)",
    autoOrbit: "Rotación automática",
    helpNote: "Arrastra para moverte libremente · Clic derecho o Shift+arrastrar para rotar/inclinar · Rueda acerca hacia el cursor · Doble clic vuela a cualquier punto · WASD o flechas para recorrer. Base cartográfica: Plano CMPC 11/12/2023 (ROL SII 443-6).",
    navPanTip: "Mover libremente (arrastrar)",
    navOrbitTip: "Rotar e inclinar 3D (o clic derecho / Shift)",
    tourNext: "Siguiente →",
    tourPrev: "← Anterior",
    tourDone: "Finalizar",
    tourSkip: "Cerrar",
    welcomeText: "Fundo Pantanillos · ROL SII 443-6 (1.008,46 ha)",
    welcomeStart: "Iniciar recorrido (6 pasos)",
    stepOf: (i, n) => `Paso ${i} de ${n}`,
    cams: {
      overview: "Vista general",
      sewind: "Meseta SE",
      lat66: "Faja LAT",
      casco: "Casco y tranque",
      eco01: "Cuencas Qb",
      topdown: "Planta",
    },
    surfs: {
      satellite: "Satélite",
      rodales: "Plano CMPC / Rodales",
      cadastre: "Deslinde ROL 443-6",
      wind: "Viento modelado (140 m)",
      geology: "Geología y terrazas",
      erosion: "Pendiente y erosión",
      hydrology: "Cuencas Qb y agua",
    },
    toggles: {
      boundaries: "Deslinde ROL 443-6 (1.008,46 ha)",
      turbines: "Posiciones eólicas ref. (7 × 140 m)",
      windFlow: "Flujo de viento (ERA5)",
      grid66: "Faja LAT y línea 2×66 kV vecina",
      geology: "Lineamientos estructurales",
      erosion: "Tranque y escarpes (37°–41°)",
      eco: "Casco (SC) y quebradas Qb",
      pins: "Puntos de referencia (12)",
    },
    lights: { golden: "Atardecer", morning: "Mañana", midday: "Mediodía" },
    glossaryTitle: "Glosario y fuentes de información",
    inspMaps: "Abrir en Google Maps ↗",
    inspCopy: "Copiar coord.",
    inspCopied: "Copiado",
    inspPrev: "← Anterior",
    inspNext: "Siguiente →",
    inspInside: "ROL 443-6",
    inspOutside: "Predio vecino",
    inspSources: "Fuentes",
    kpiElev: "Elevación",
    kpiSlope: "Pendiente",
    kpiWind: "Viento 140 m",
    kpiArea: "Superficie",
    elevUnit: "m s.n.m.",
    probeElev: "Elev",
    probeWind: "Viento 140m",
    probeSlope: "Pend",
    familyModalTitle: "Lista de acceso autorizado",
    familyModalDesc: "Solo las cuentas de Google registradas aquí pueden acceder al mapa 3D y los antecedentes prediales de Fundo Pantanillos (ROL SII 443-6).",
    familyAddBtn: "Agregar cuenta",
    familyEmailPh: "correo@gmail.com",
    familyNamePh: "Nombre o relación (opcional)",
  },
  en: {
    appTitle: "Fundo Pantanillos · 3D Map",
    appSub: "1,008.46 ha · ROL SII 443-6 · Sucesión Aníbal León E.",
    controls: "Layers",
    tourBtn: "Guided Tour",
    glossaryBtn: "Glossary",
    familyBtn: "Access",
    signOut: "Sign Out",
    sec1: "1. Terrain Surface",
    sec2: "2. 3D Overlays",
    sec3: "3. Lighting & Relief",
    resetVisual: "Reset View Settings",
    sunElev: "Sun Elevation",
    sunAzim: "Sun Azimuth",
    exag: "Vertical Relief",
    contours: "Elevation Contours (10 m / 50 m)",
    autoOrbit: "Auto-Orbit",
    helpNote: "Drag to pan freely across the map · Right-drag or Shift+drag to orbit/tilt · Scroll zooms toward cursor · Double-click flies to any spot · WASD/arrows to roam. Cartographic base: CMPC Survey 11/12/2023 (ROL SII 443-6).",
    navPanTip: "Free Pan (left-drag)",
    navOrbitTip: "3D Orbit & Tilt (or right-drag / Shift)",
    tourNext: "Next →",
    tourPrev: "← Back",
    tourDone: "Done",
    tourSkip: "Close",
    welcomeText: "Fundo Pantanillos · ROL SII 443-6 (1,008.46 ha)",
    welcomeStart: "Start Guided Tour (6 steps)",
    stepOf: (i, n) => `Step ${i} of ${n}`,
    cams: {
      overview: "Overview",
      sewind: "SE Plateau",
      lat66: "LAT Corridor",
      casco: "Casco & Pond",
      eco01: "Qb Canyons",
      topdown: "Plan View",
    },
    surfs: {
      satellite: "Satellite",
      rodales: "CMPC Forestry Stands",
      cadastre: "ROL 443-6 Boundary",
      wind: "Modelled Wind (140 m)",
      geology: "Geology & Terraces",
      erosion: "Slope & Erosion",
      hydrology: "Qb Watersheds & Water",
    },
    toggles: {
      boundaries: "ROL 443-6 Boundary (1,008.46 ha)",
      turbines: "Conceptual Wind Positions (7 × 140 m)",
      windFlow: "Wind Flow (ERA5)",
      grid66: "LAT Strip & Neighbor 2×66 kV",
      geology: "Structural Lineaments",
      erosion: "Reservoir & Scarps (37°–41°)",
      eco: "Casco (SC) & Qb Ravines",
      pins: "Reference Landmarks (12)",
    },
    lights: { golden: "Golden Hour", morning: "Morning", midday: "Midday" },
    glossaryTitle: "Glossary & Data Provenance",
    inspMaps: "Open in Google Maps ↗",
    inspCopy: "Copy Coords",
    inspCopied: "Copied",
    inspPrev: "← Prev",
    inspNext: "Next →",
    inspInside: "ROL 443-6",
    inspOutside: "Neighbor Parcel",
    inspSources: "Sources",
    kpiElev: "Elevation",
    kpiSlope: "Slope",
    kpiWind: "140 m Wind",
    kpiArea: "Area",
    elevUnit: "m ASL",
    probeElev: "Elev",
    probeWind: "140m Wind",
    probeSlope: "Slope",
    familyModalTitle: "Authorized Access List",
    familyModalDesc: "Only Google accounts listed below can access the Fundo Pantanillos (ROL SII 443-6) 3D map and estate records.",
    familyAddBtn: "Add Account",
    familyEmailPh: "name@gmail.com",
    familyNamePh: "Name or relation (optional)",
  },
};

export const PIN_SHORT_LABELS = {
  "PIN-01": { es: "Casco", en: "Casco" },
  "PIN-02": { es: "Meseta SE", en: "SE Plateau" },
  "PIN-03": { es: "Meseta SE N", en: "SE North" },
  "PIN-04": { es: "Filo Central", en: "Central Ridge" },
  "PIN-05": { es: "Ref. SEIA", en: "SEIA Ref." },
  "PIN-06": { es: "Faja LAT", en: "LAT Strip" },
  "PIN-07": { es: "Tranque", en: "Reservoir" },
  "PIN-08": { es: "Eucalipto 1990", en: "1990 Eucalypt" },
  "PIN-09": { es: "Cuencas Qb", en: "Qb Canyons" },
  "PIN-10": { es: "Escarpe 41°", en: "41° Scarp" },
  "PIN-11": { es: "Línea 2×66 kV", en: "2×66 kV Line" },
  "PIN-12": { es: "U. de Chile", en: "U. de Chile" },
};

// Domain pill + contextual 3rd KPI metric (avoids showing irrelevant 140m hub wind over Casco/Reservoir)
export const PIN_META_EXTRA = {
  "PIN-01": { cat: { es: "Patrimonio y catastro", en: "Heritage & Cadastre" }, area: { es: "2,10 ha", en: "2.10 ha" } },
  "PIN-02": { cat: { es: "Recurso eólico", en: "Wind Resource" }, showWind: true },
  "PIN-03": { cat: { es: "Recurso eólico", en: "Wind Resource" }, showWind: true },
  "PIN-04": { cat: { es: "Recurso eólico", en: "Wind Resource" }, showWind: true },
  "PIN-05": { cat: { es: "Referencia SEIA", en: "SEIA Reference" }, area: { es: "33,3 ha*", en: "33.3 ha*" } },
  "PIN-06": { cat: { es: "Infraestructura eléctrica", en: "Grid Infrastructure" }, area: { es: "7,48 ha", en: "7.48 ha" } },
  "PIN-07": { cat: { es: "Hidrología e incendios", en: "Hydrology & Fire" }, area: { es: "~0,34 ha", en: "~0.34 ha" } },
  "PIN-08": { cat: { es: "Silvicultura", en: "Forestry" }, area: { es: "3,77 ha", en: "3.77 ha" } },
  "PIN-09": { cat: { es: "Protección de cuencas", en: "Watershed Protection" }, area: { es: "124,78 ha", en: "124.78 ha" } },
  "PIN-10": { cat: { es: "Topografía y erosión", en: "Slope & Erosion" }, area: { es: "41,3° máx.", en: "41.3° max" } },
  "PIN-11": { cat: { es: "Infraestructura vecina", en: "Neighbor Grid" }, area: { es: "~545 m N", en: "~545 m N" } },
  "PIN-12": { cat: { es: "Colindante este", en: "Eastern Neighbor" }, area: { es: "392 ha", en: "392 ha" } },
};

export const PIN_TRANSLATIONS_ES = {
  "PIN-01": {
    name: "Casco de Fundo Pantanillos",
    summary: "Sector Construcciones y Huertos (SC, 2,10 ha; ~355 m s.n.m.) al interior de ROL 443-6. Agrupa las seis edificaciones patronales de la familia León en torno al patio central, inmediatamente al sur del rodal de eucalipto (EUG-199001) y con acceso desde la Ruta L-30-M asfaltada.",
  },
  "PIN-02": {
    name: "Cumbre Meseta Sureste (585 m)",
    summary: "Mayor cota altitudinal del predio (584,7 m s.n.m., pendiente local 1,1°), a ~401 m al interior del deslinde oriental en el rodal PI-201902. El tamizaje preliminar ERA5/DEM estima ~6,2–7,1 m/s a 140 m (requiere medición con torre meteorológica o LiDAR); punto de referencia del bloque eólico conceptual sureste, a más de 1,6 km al sur de la faja LAT.",
  },
  "PIN-03": {
    name: "Hombro Norte Meseta Sureste (570 m)",
    summary: "Ladera alta a 570,2 m s.n.m. (pendiente 8,4°) en el rodal PI-201902, a ~163 m al oeste del deslinde oriental de ROL 443-6. Posición referencial norte del bloque eólico conceptual sureste; su cercanía al deslinde (<1,0× altura de punta) y la pendiente local requieren evaluación en etapa de microemplazamiento.",
  },
  "PIN-04": {
    name: "Filo Eólico Central (537–547 m)",
    summary: "Cordón interior de cumbres entre 537,0 m y 546,8 m s.n.m. en los rodales PI-200701, PI-200601 y PI-201301, entre 463 m y 806 m al interior de los deslindes. Junto con la Meseta Sureste, las siete posiciones conceptuales de 140 m conforman un envolvente preliminar (~33–46 MW) sujeto a espaciamiento por estelas, medición en terreno y evaluación SEIA.",
  },
  "PIN-05": {
    name: "Referencia SEIA — Parque Eólico El Guanaco",
    summary: "Centroide referencial administrativo publicado en el SEIA para Parque Eólico El Guanaco (Atlas Energía SpA, RCA 20240700182/2024) a 427,5 m s.n.m. en el rodal PI-201701 (sub-rodal 33,3 ha / 46,82 ha totales). La imagen satelital muestra plantación continua de pino sin obras civiles construidas; corresponde cotejar trazado oficial KMZ y títulos en el CBR de Constitución.",
  },
  "PIN-06": {
    name: "Faja de Alta Tensión (LAT · 7,48 ha)",
    summary: "Faja eléctrica LAT de 7,48 ha graficada en el plano CMPC 2023, paralela a la Ruta L-30-M asfaltada entre el lóbulo norte (~140 ha) y el cuerpo principal sur (~868 ha). Las siete posiciones eólicas conceptuales quedan a más de 1,5 km al sur; tensión nominal, titularidad, ancho de servidumbre (DFL 4/2006) y factibilidad CEN requieren verificación técnica y legal.",
  },
  "PIN-07": {
    name: "Tranque Pantanillos",
    summary: "Embalse perenne (~105 × 32 m; volumen estimado 3.000–5.000 m³ sujeto a batimetría) ubicado 429 m al norte del casco, en el margen noroeste del lóbulo norte junto a la Ruta L-30-M (no tabulado como Lg en CMPC 2023; verificar deslinde exacto y derechos DGA). Su radio referencial de 1,5 km para helicópteros cubre ~33% de ROL 443-6 (lóbulo norte y casco).",
  },
  "PIN-08": {
    name: "Rodal de Eucalipto 1990 (3,77 ha)",
    summary: "Rodal EUG-199001 (3,77 ha, plantado en 1990), única superficie de Eucalyptus globulus del predio frente a 817,06 ha de pino radiata distribuidas en 19 rodales. Colinda al sur con el casco (SC, 2,10 ha) y al oeste con la pradera VG de 9,8 ha (13,03 ha totales de pradera en el predio).",
  },
  "PIN-09": {
    name: "Red de Protección de Cuencas (Qb · 124,78 ha)",
    summary: "El plano CMPC 2023 delimita 124,78 ha (12,4% de ROL 443-6) como protección de cuencas y cursos de agua Qb (incluyendo quebradas de 41,3 ha SO, 29,9 ha centro, 16,2 ha norte y 14,2 ha este). En fondos de quebrada se observa vegetación ribereña latifoliada (composición sujeta a catastro CONAF), en línea con la Ley 20.283 Art. 17 / D.S. 82/2010 y DGA PAS 156.",
  },
  "PIN-10": {
    name: "Escarpe de Erosión en Maicillo (41,3°)",
    summary: "Mayor pendiente topográfica interna derivada del DEM dentro de ROL 443-6 (41,3° a 451,2 m s.n.m.; segundo escarpe de 36,9° a 751 m al SSE), en el borde de la quebrada Qb suroeste. Presenta alta susceptibilidad potencial a erosión en maicillo granítico ante lluvias intensas (máxima ERA5 2021–2025: 117,8 mm/24 h) si se altera la cobertura vegetal; requiere inspección en terreno.",
  },
  "PIN-11": {
    name: "Línea 2×66 kV en Predios Vecinos (Norte)",
    summary: "Torres metálicas reticuladas (consistentes con la línea 2×66 kV Nueva Nirivilo–Constitución, DE 104–168/2025) situadas entre ~545 m y 1.045 m al norte del perímetro graficado de ROL 443-6 en predios vecinos (torres visibles a ~545 m N y ~588 m NE), fuera de un resguardo referencial de ~330 m respecto del deslinde norte.",
  },
  "PIN-12": {
    name: "Estación Experimental U. de Chile (392 ha)",
    summary: "Estación Experimental Dr. Justo Pastor León (392 ha), predio vecino oriental donado por la familia León a la Universidad de Chile en 1978. Deslinda con ROL 443-6 a lo largo del estero este y los rodales PI-201801, PI-201802 y PI-201902 (el polígono verde achurado es una referencia esquemática).",
  },
};

export function getLayerLegendHTML(mode, lang) {
  const es = lang === "es";
  const legends = {
    satellite: es
      ? `<strong>Imagen satelital:</strong> Ortofoto sobre relieve real 1:1 de Fundo Pantanillos (ROL SII 443-6 · 271–587 m s.n.m.) con sombras solares dinámicas.`
      : `<strong>Satellite Imagery:</strong> Orthophoto draped over true 1:1 terrain of Fundo Pantanillos (ROL SII 443-6 · 271–587 m ASL) with dynamic solar shadows.`,
    rodales: `
      <strong>${es ? "Plano CMPC (11/12/2023 · 1.008,46 ha):" : "CMPC Land-Use Survey (11/12/2023 · 1,008.46 ha):"}</strong>
      <div class="swatch-row">
        <span class="swatch-chip"><i style="background:#86efac"></i>${es ? "Pino (19) 817,06 ha" : "Pine (19) 817.06 ha"}</span>
        <span class="swatch-chip"><i style="background:#0284c7"></i>${es ? "Eucalipto 3,77 ha" : "Eucalypt 3.77 ha"}</span>
        <span class="swatch-chip"><i style="background:#5eead4"></i>${es ? "Cuencas Qb 124,78 ha" : "Qb Canyons 124.78 ha"}</span>
        <span class="swatch-chip"><i style="background:#fdba74"></i>${es ? "Pradera / Casco" : "Pasture / Casco"}</span>
      </div>
      <div>${es ? "20 rodales totales (19 pino radiata + 1 eucalipto) y 187,63 ha de otros usos proyectados sobre relieve 3D." : "20 forestry stands total (19 Pinus radiata + 1 Eucalyptus) and 187.63 ha of other uses draped in 3D."}</div>
    `,
    cadastre: `
      <strong>${es ? "Deslinde predial (ROL SII 443-6):" : "Estate Perimeter (ROL SII 443-6):"}</strong>
      <div class="swatch-row">
        <span class="swatch-chip"><i style="background:#edc75c"></i>${es ? "ROL 443-6 (1.008,46 ha)" : "ROL 443-6 (1,008.46 ha)"}</span>
        <span class="swatch-chip"><i style="background:#52b88a"></i>${es ? "U. de Chile (ref.)" : "U. de Chile (ref.)"}</span>
      </div>
      <div>${es ? "Perímetro cartográfico CMPC 11/12/2023 (Código 9998 · Sucesión Aníbal León E.), curvas cada 50 m y Ruta L-30-M. Deslinde legal definitivo según CBR." : "CMPC 11/12/2023 cartographic perimeter (Code 9998 · Sucesión Aníbal León E.), 50 m contours, and Ruta L-30-M. Legal title rests on CBR deeds."}</div>
    `,
    wind: `
      <strong>${es ? "Viento modelado a 140 m (ERA5 2021–2025):" : "Modelled 140 m Wind (ERA5 2021–2025):"}</strong>
      <div class="colorbar-track" style="background:linear-gradient(90deg,#1c6b87 0%,#38bdf8 36%,#eab308 72%,#fef08a 100%)"></div>
      <div class="colorbar-ticks"><span>&lt;4,5 m/s</span><span>5,5</span><span>6,3</span><span>7,2+ m/s</span></div>
      <div>${es ? "Estimación preliminar ERA5 + DEM sobre la Meseta Sureste (585 m) y Filo Central (537–547 m). Requiere medición con torre meteorológica o LiDAR." : "Preliminary ERA5 + DEM screening across the SE Plateau (585 m) and Central Ridge (537–547 m). Requires on-site met-mast or LiDAR measurement."}</div>
    `,
    geology: `
      <strong>${es ? "Terrazas geomorfológicas y perfil:" : "Geomorphic Terraces & Regolith Profile:"}</strong>
      <div class="colorbar-track" style="background:linear-gradient(90deg,#3b5978 0%,#3b5978 24%,#2d947a 25%,#2d947a 49%,#c99a3b 50%,#c99a3b 74%,#b84d35 75%,#b84d35 100%)"></div>
      <div class="colorbar-ticks"><span>&lt;300 m</span><span>300–375</span><span>375–475</span><span>≥475 m</span></div>
      <div>${es ? "Modelo regional del Batolito Costero: cubierta vegetal → maicillo friable (2–25 m est.) → granito. Planos violetas: lineamientos estructurales DEM." : "Regional Coastal Batholith model: topsoil → friable maicillo (est. 2–25 m) → granite. Purple planes: DEM structural lineaments."}</div>
    `,
    erosion: `
      <strong>${es ? "Susceptibilidad topográfica en maicillo (pendiente DEM):" : "Topographic Erosion Susceptibility (DEM Slope):"}</strong>
      <div class="colorbar-track" style="background:linear-gradient(90deg,rgba(255,255,255,0.12) 0%,#f59e0b 45%,#f97316 72%,#e11d48 100%)"></div>
      <div class="colorbar-ticks"><span>&lt;15° ${es ? "Suave" : "Low"}</span><span>18°</span><span>25°</span><span>&gt;35° ${es ? "Alta" : "High"}</span></div>
      <div>${es ? "Lomas suaves permanecen en satélite limpio. Los anillos rojos marcan las laderas internas más pronunciadas (41,3° y 36,9°), sujetas a verificación de cobertura en terreno." : "Gentle ridges stay clean satellite. Red rings mark the steepest internal DEM slopes (41.3° & 36.9°), subject to field ground-cover verification."}</div>
    `,
    hydrology: `
      <strong>${es ? "Cuencas Qb (124,78 ha), drenaje e incendios:" : "Qb Watersheds (124.78 ha), Drainage & Fire:"}</strong>
      <div class="swatch-row">
        <span class="swatch-chip"><i style="background:#38bdf8"></i>${es ? "Red de drenaje" : "Drainage Network"}</span>
        <span class="swatch-chip"><i style="background:#34d399"></i>${es ? "Cuencas Qb" : "Qb Ravines"}</span>
        <span class="swatch-chip"><i style="background:#fbbf24"></i>${es ? "Radio 1,5 km (helicóptero)" : "1.5 km Helicopter Radius"}</span>
      </div>
      <div>${es ? "Drenaje natural por quebradas Qb hacia el Río Purapel (Ley 20.283 / DGA PAS 156). El anillo de 1,5 km desde el Tranque Pantanillos cubre ~33% del predio (lóbulo norte y casco)." : "Natural drainage through Qb ravines toward Río Purapel (Law 20.283 / DGA PAS 156). The 1.5 km ring from Tranque Pantanillos covers ~33% of ROL 443-6 (northern lobe & casco)."}</div>
    `,
  };
  return legends[mode] || legends.satellite;
}

export const TOUR_STEPS = [
  {
    id: "welcome",
    camPreset: "overview",
    cam: { yaw: 0.44, pitch: 0.40, dist: 5.65, tx: -0.32, ty: 0.14, tz: 0.12 },
    surface: "satellite",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: false, grid66: true, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Fundo Pantanillos · ROL SII 443-6",
      en: "Fundo Pantanillos · ROL SII 443-6",
    },
    body: {
      es: "Modelo tridimensional a escala real (1:1) del predio de la Sucesión Aníbal León E. (1.008,46 ha según plano CMPC del 11/12/2023). Arrastra para rotar, acerca con la rueda o dos dedos y selecciona cualquier punto de referencia para consultar sus datos.",
      en: "True-scale (1:1) three-dimensional terrain model of Sucesión Aníbal León E.'s estate (1,008.46 ha per the 11/12/2023 CMPC survey). Drag to orbit, scroll or pinch to zoom, and select any reference landmark to inspect its technical record.",
    },
  },
  {
    id: "rodales",
    camPreset: "topdown",
    cam: { yaw: 0.14, pitch: 0.88, dist: 6.10, tx: -0.34, ty: 0.14, tz: 0.10 },
    surface: "rodales",
    lighting: "morning",
    layers: { boundaries: true, turbines: true, windFlow: false, grid66: true, geology: false, erosion: false, eco: true, pins: true },
    title: {
      es: "Uso de suelo y rodales forestales (CMPC 2023)",
      en: "Land Use & Forestry Stands (CMPC 2023)",
    },
    body: {
      es: "Plano de uso de suelo proyectado sobre el relieve: 817,06 ha de pino radiata en 19 rodales (verde), 3,77 ha de eucalipto plantado en 1990 (azul), 124,78 ha de protección de cuencas Qb (calipso) y 2,10 ha del casco SC (naranjo), sumando 1.008,46 ha.",
      en: "The 2023 land-use survey draped over 3D terrain: 817.06 ha of Pinus radiata across 19 stands (green), 3.77 ha of 1990 Eucalyptus (blue), 124.78 ha of Qb watershed protection (teal), and 2.10 ha for the SC casco (orange), totaling 1,008.46 ha.",
    },
  },
  {
    id: "sewind",
    camPreset: "sewind",
    cam: { yaw: 0.52, pitch: 0.26, dist: 1.85, tx: 0.98, ty: 0.36, tz: 1.24 },
    surface: "wind",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: true, grid66: true, geology: false, erosion: false, eco: true, pins: true },
    title: {
      es: "Recurso eólico: Meseta Sureste (585 m) y Filo Central",
      en: "Wind Resource: SE Plateau (585 m) & Central Ridge",
    },
    body: {
      es: "La meseta sureste alcanza 584,7 m s.n.m. con pendiente suave (1,1°) dentro de ROL 443-6. Las trazas representan velocidades modeladas a 140 m (ERA5 2021–2025, ~6,2–7,1 m/s en cumbres) sobre siete posiciones conceptuales sujetas a microemplazamiento y medición en terreno.",
      en: "The southeast plateau reaches 584.7 m ASL with a gentle 1.1° slope inside ROL 443-6. Streamlines represent 5-year modelled 140 m wind speeds (ERA5 2021–2025, ~6.2–7.1 m/s on ridges) across seven conceptual positions subject to micro-siting and met-mast verification.",
    },
  },
  {
    id: "lat66",
    camPreset: "lat66",
    cam: { yaw: -0.32, pitch: 0.30, dist: 1.85, tx: -0.35, ty: 0.08, tz: -1.10 },
    surface: "cadastre",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: false, grid66: true, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Faja eléctrica LAT y línea 2×66 kV vecina",
      en: "LAT Corridor & Neighboring 2×66 kV Line",
    },
    body: {
      es: "Junto a la Ruta L-30-M corre la faja LAT de 7,48 ha, entre el lóbulo norte (~140 ha) y el cuerpo principal sur (~868 ha). Las torres 2×66 kV visibles hacia el norte (DE 104–168/2025) se emplazan entre ~545 m y 588 m fuera del perímetro graficado de ROL 443-6.",
      en: "Alongside paved Ruta L-30-M runs the 7.48 ha LAT corridor dividing the northern lobe (~140 ha) from the main southern body (~868 ha). The 2×66 kV pylons visible to the north (DE 104–168/2025) sit ~545–588 m outside the surveyed ROL 443-6 perimeter.",
    },
  },
  {
    id: "water_erosion",
    camPreset: "eco01",
    cam: { yaw: 0.25, pitch: 0.36, dist: 2.10, tx: -0.45, ty: 0.24, tz: 0.55 },
    surface: "hydrology",
    lighting: "morning",
    layers: { boundaries: true, turbines: false, windFlow: false, grid66: false, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Cuencas Qb (124,78 ha), pendientes y defensa contra incendios",
      en: "Qb Watersheds (124.78 ha), Slopes & Fire Defense",
    },
    body: {
      es: "Las líneas celestes siguen el drenaje de las 124,78 ha de quebradas Qb hacia el Río Purapel, mientras los anillos rojos marcan las pendientes internas más pronunciadas (41,3° y 36,9°) en maicillo. El anillo de 1,5 km desde el Tranque Pantanillos cubre ~33% del predio (lóbulo norte y casco).",
      en: "Cyan flow lines trace drainage through 124.78 ha of Qb ravines toward Río Purapel, while red rings mark the steepest internal maicillo slopes (41.3° and 36.9°). The 1.5 km ring from Tranque Pantanillos covers ~33% of ROL 443-6 (northern lobe and casco).",
    },
  },
  {
    id: "heritage_eco",
    camPreset: "casco",
    cam: { yaw: 0.52, pitch: 0.32, dist: 0.48, tx: -1.38, ty: 0.09, tz: -1.04 },
    surface: "satellite",
    lighting: "golden",
    layers: { boundaries: true, turbines: true, windFlow: false, grid66: true, geology: false, erosion: true, eco: true, pins: true },
    title: {
      es: "Casco histórico, eucalipto 1990 y tranque",
      en: "Historic Casco, 1990 Eucalyptus & Reservoir",
    },
    body: {
      es: "En el sector noroeste se concentra la infraestructura histórica de la familia León: el casco patronal (SC, 2,10 ha), el rodal único de eucalipto plantado en 1990 (3,77 ha) y, a 429 m al norte cruzando la Ruta L-30-M, el Tranque Pantanillos.",
      en: "The northwest sector concentrates the León family's historic infrastructure: the tile-roofed casco (SC, 2.10 ha), the sole 1990 eucalyptus stand (3.77 ha), and Tranque Pantanillos 429 m to the north across Ruta L-30-M.",
    },
  },
];

export function renderGlossaryHTML(lang) {
  const es = lang === "es";
  return `
    <div class="glossary-grid">
      <div class="gloss-card">
        <h3>${es ? "1. Deslinde y superficies (CMPC 2023)" : "1. Perimeter & Land Areas (CMPC 2023)"}</h3>
        <ul>
          <li><strong style="color:#edc75c">${es ? "ROL SII 443-6 (1.008,46 ha)" : "ROL SII 443-6 (1,008.46 ha)"}:</strong> ${es ? "Perímetro cartográfico CMPC 11/12/2023 (Código 9998 · Sucesión Aníbal León E.)." : "CMPC 11/12/2023 cartographic perimeter (Code 9998 · Sucesión Aníbal León E.)."}</li>
          <li><strong style="color:#86efac">${es ? "Plantaciones (820,83 ha)" : "Plantations (820.83 ha)"}:</strong> ${es ? "19 rodales de pino radiata (817,06 ha) + 1 rodal de eucalipto EUG-199001 (3,77 ha) = 20 rodales totales." : "19 Pinus radiata stands (817.06 ha) + 1 Eucalyptus stand EUG-199001 (3.77 ha) = 20 stands total."}</li>
          <li><strong style="color:#5eead4">${es ? "Cuencas Qb (124,78 ha)" : "Qb Canyons (124.78 ha)"}:</strong> ${es ? "Protección de cuencas y cursos de agua (12,4% del predio), en línea con Ley 20.283 Art. 17." : "Watershed and watercourse protection (12.4% of estate), aligned with Law 20.283 Art. 17."}</li>
          <li><strong style="color:#52b88a">${es ? "Estación U. de Chile (392 ha)" : "U. de Chile Station (392 ha)"}:</strong> ${es ? "Predio vecino oriental donado en 1978 (referencia esquemática en verde achurado)." : "Eastern neighboring estate donated in 1978 (schematic hatched green reference)."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "2. Capas dinámicas" : "2. Dynamic Overlays"}</h3>
        <ul>
          <li><strong>${es ? "Flujo de viento (ERA5)" : "Wind Flow (ERA5)"}:</strong> ${es ? "Trazas basadas en reanálisis horario 2021–2025 + DEM a 140 m (~6,2–7,1 m/s estimados en cumbres; <4,5 m/s en quebradas)." : "Streamlines from 2021–2025 hourly reanalysis + DEM at 140 m (~6.2–7.1 m/s estimated on ridges; <4.5 m/s in valleys)."}</li>
          <li><strong>${es ? "Red de drenaje" : "Drainage Network"}:</strong> ${es ? "Pulsos celestes siguiendo el escurrimiento natural por las quebradas Qb hacia el Río Purapel." : "Cyan pulses tracing natural downhill drainage through Qb ravines toward Río Purapel."}</li>
          <li><strong>${es ? "Escorrentía en pendiente" : "Steep-Slope Runoff"}:</strong> ${es ? "Trayectorias en laderas internas de 37°–41° donde el maicillo es más susceptible ante tormentas invernales." : "Paths along internal 37°–41° slopes where granitic maicillo is most susceptible during winter storms."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "3. Siglas del cuadro CMPC" : "3. Official CMPC Map Codes"}</h3>
        <ul>
          <li><strong>SC (2,10 ha):</strong> ${es ? "Sector Construcciones y Huertos — casco patronal, patio y galpón." : "Buildings and orchards — historic casco, courtyard, and forestry barn."}</li>
          <li><strong>LAT (7,48 ha):</strong> ${es ? "Faja de Línea Eléctrica de Alta Tensión junto a Ruta L-30-M." : "High-Voltage Power Line corridor alongside paved Ruta L-30-M."}</li>
          <li><strong>CPF (23,50 ha) / VG (13,03 ha):</strong> ${es ? "Caminos interiores forestales y praderas." : "Internal forestry roads and open pastures."}</li>
          <li><strong>Cs (9,20 ha) / Mf (7,54 ha):</strong> ${es ? "Sectores cosechados y matorral forestal." : "Harvested areas and forest shrubland."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "4. Fuentes de información" : "4. Data Provenance"}</h3>
        <ul>
          <li><code>[LIT-SURVEY]</code> ${es ? "Plano de Uso de Suelo CMPC (ROL 443-6 · 11/12/2023)." : "Official CMPC Land-Use Survey (ROL 443-6 · 11/12/2023)."}</li>
          <li><code>[OBS-SAT]</code> ${es ? "Observación directa en ortofoto satelital de alta resolución." : "Direct observation on high-resolution satellite orthophotography."}</li>
          <li><code>[CALC-DEM]</code> / <code>[CALC-ERA5]</code> ${es ? "Cálculos desde modelo digital de elevación y reanálisis horario ERA5 2021–2025 (no medición directa)." : "Computed from 3D elevation grid and 2021–2025 ERA5 hourly reanalysis (not on-site measurement)."}</li>
          <li><code>[LIT-SEIA]</code> / <code>[HYP-FIELD]</code> ${es ? "Antecedentes públicos SEIA o parámetros sujetos a validación en terreno y CBR." : "Public SEIA filings or parameters pending field and CBR verification."}</li>
        </ul>
      </div>
    </div>
  `;
}
