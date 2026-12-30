// Bilingual (ES / EN) Estate Guide, Semantic Labels, Legends & Technical Glossary
// Grounded on Official CMPC Plano de Uso de Suelo (11/12/2023) — ROL SII 443-6 (1.008,46 ha)

export const UI_COPY = {
  es: {
    appTitle: "Fundo Pantanillos · Mapa 3D",
    appSub: "1.008,46 ha · ROL SII 443-6 · Sucesión Aníbal León E.",
    controls: "Capas",
    tourBtn: "Recorrido",
    researchBtn: "Estudios",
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
    researchTitle: "Estudios técnicos y biblioteca de fuentes",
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
    researchBtn: "Research",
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
    researchTitle: "Technical Studies & Research Library",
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
    summary: "Sector Construcciones y Huertos (SC, 2,10 ha; ~355 m s.n.m.) al interior de ROL 443-6, que agrupa seis edificaciones de la familia León al sur del rodal EUG-199001. El fundo original (~1.500 ha) perteneció a Justo Pastor León Verdugo y fue administrado c. 1915–1921 por su hijo, el ingeniero agrónomo y exministro de Agricultura Aníbal León Bustos (1892–1975). Presenta frente directo a la Ruta L-30-M (calzada simple; estudio doble vía SAFI 380656 en curso, sin obras a fines de 2026), con verificación pendiente en terreno del estado sísmico 27F y huella 2017.",
  },
  "PIN-02": {
    name: "Cumbre Meseta Sureste (585 m)",
    summary: "Mayor cota altitudinal del predio (584,7 m s.n.m., pendiente local 1,1°), a ~401 m al interior del deslinde oriental en PI-201902 y a más de 1,6 km al sur de la faja LAT. El tamizaje ERA5/DEM estima ~6,2–7,1 m/s a 140 m (requiere torre anemométrica o LiDAR), en línea con referencias costeras del Maule (Loncualhue: 27,45% factor de planta neto), ventaja regional de vertimientos (2,2% nacional a inicios de 2026) y reconocimiento BESS 98%–100% bajo D.S. 70/2023. Las fundaciones requieren prospección en el contacto metamórfico–granítico y maicillo (MINVU 2025) y áridos certificados bajo Ley 21.800 desde febrero de 2027.",
  },
  "PIN-03": {
    name: "Hombro Norte Meseta Sureste (570 m)",
    summary: "Ladera alta a 570,2 m s.n.m. (pendiente 8,4°) en el rodal PI-201902, a ~163 m al oeste del deslinde oriental de ROL 443-6. Posición referencial norte del bloque eólico conceptual sureste; su cercanía al deslinde (<1,0× altura de punta) y la pendiente local requieren evaluación en etapa de microemplazamiento.",
  },
  "PIN-04": {
    name: "Filo Eólico Central (537–547 m)",
    summary: "Cordón interior de cumbres entre 537,0 m y 546,8 m s.n.m. en PI-200701, PI-200601 y PI-201301, a 463–806 m de los deslindes (envolvente preliminar ~33–46 MW junto a la Meseta SE). Su bancabilidad requiere campaña anemométrica IEC de 12 meses en paralelo a la línea base SEA 2025 de avifauna (Buteo ventralis VU) y murciélagos. El transporte sobredimensionado se rige por Res. Vialidad 4245/2026 (Estudio de Ruta ≥36 m, Puentes ≥100 t; DP World Lirquén probado con aspas de 90 m), más revisión en Catastro Minero/BOM por pedimentos REE regionales.",
  },
  "PIN-05": {
    name: "Referencia SEIA — Parque Eólico El Guanaco",
    summary: "Centroide referencial SEIA de Parque Eólico El Guanaco / El Maucho (Atlas Energía SpA, Portafolio Alpaca), aprobado el 23 abr 2024 (RCA 20240700182/2024) por 42×6,6 MW = 277,2 MW (US$348M), rastreado comercialmente con 190 MW BESS y LAT 220 kV de 28,3–29 km a S/E Nueva Nirivilo. El punto cae 423,9 m al interior de ROL 443-6 en el rodal PI-201701 (sub-rodal 33,3 ha), con 7 PAS (138/140/142/148/149/156/160) y 26 compromisos voluntarios. La imagen satelital muestra plantación continua sin obras civiles; corresponde verificar KMZ oficial y títulos en el CBR de Constitución.",
  },
  "PIN-06": {
    name: "Faja de Alta Tensión (LAT · 7,48 ha)",
    summary: "Faja eléctrica LAT de 7,48 ha graficada en CMPC 2023 junto a la Ruta L-30-M entre el lóbulo norte (~140 ha) y el cuerpo sur (~868 ha), asociada al eje existente 1×66 kV San Javier–Tap Nirivilo–Constitución (Transelec / CGE Transmisión). La S/E Constitución (60 MVA, 10,1 km NO) registra >35,3 MW de generación distribuida en 23 kV con congestión PMGD documentada por el CEN. Las opciones de evacuación se rigen por RPTD N° 07 / Circular SEC 204702/2023, D.S. 17/2025 MMA (umbral SEIA >23 kV y >2 km desde ene 2026) y Decreto N° 1/2026 (MGPE/BESS ≤9 MW).",
  },
  "PIN-07": {
    name: "Tranque Pantanillos",
    summary: "Embalse perenne (~105 × 32 m; volumen estimado 3.000–5.000 m³ sujeto a batimetría) ubicado 429 m al norte del casco junto a la Ruta L-30-M (no tabulado como Lg en CMPC 2023); su radio de 1,5 km cubre ~33% de ROL 443-6. Se emplaza en el SHAC Purapel (795,5 km², abierto en 2026 sobre basamento cristalino impermeable, mientras SHAC Cauquenes cerró en mar 2026). Conviene verificar derechos CBR/CPA antes del 16 ene 2028 (corte de extinción por no uso, Circular DGA N° 9/2026; prórroga registral Ley 21.841 al 6 abr 2032); bajo Ley 21.759 (mar 2026), estanques fuera de cauce ≤150.000 m³ y ≤7 m quedan exentos de PAS 155.",
  },
  "PIN-08": {
    name: "Rodal de Eucalipto 1990 (3,77 ha)",
    summary: "Rodal EUG-199001 (3,77 ha, plantado en 1990), única superficie de Eucalyptus globulus frente a 817,06 ha de pino radiata en 19 rodales; en Chile central el eucalipto presenta la mayor razón ET/P (0,78 vs. 0,70 en pino y 0,43 en bosque nativo). Los precios INFOR a sept 2026 alcanzan CLP $46.051/m³ aserrable y CLP $25.571/m³ pulpable (+12,3% vs. 2024), con ventaja de flete a San Ramón (<5 km) y Arauco Constitución (15,25 km). La referencia institucional del Maule se sitúa en ~US$6.092/ha (CMPC–J.P. Morgan oct 2026) y estudios UDEC/MNS 2025 favorecen manejo estructural sin poda (VPS US$704,9/ha) en rodales jóvenes.",
  },
  "PIN-09": {
    name: "Red de Protección de Cuencas (Qb · 124,78 ha)",
    summary: "CMPC 2023 delimita 124,78 ha (12,4% de ROL 443-6) como protección de cuencas Qb en fondos de quebrada, regidas por el D.S. 82/2010 (act. 13 mar 2025: franjas de 5–30 m por ribera en cauces permanentes y no permanentes, 60% cobertura mínima en suelos graníticos ≥45% y 5 m en cárcavas). Un censo botánico debe distinguir hualo (RCE NT, PAS 148) de Monumentos Naturales D.S. 13/1995 (ruil, queule, pitao; PAS 129/150 excluyentes; RN Los Ruiles Sector El Fin a 20,20 km SSO). Esta superficie opta a exención tributaria Art. 35 Ley 20.283, fondos CONAF (CLP $43,4–102,4M), ENCCRV/FCPF y compensación interna SEIA/SBAP.",
  },
  "PIN-10": {
    name: "Escarpe de Erosión en Maicillo (41,3°)",
    summary: "Mayor pendiente interna derivada del DEM en ROL 443-6 (41,3° a 451,2 m s.n.m.; segundo escarpe de 36,9° a 751 m SSE), en el contacto entre la Serie Oriental metamórfica (Pz4b, CIREN Asociación Treguaco TG-2/TG-4, Clase VIe1–VIIe1) y el Batolito Costero granítico (CPg 320–300 Ma, Alto Colorado ALT-7 y maicillo con planos espejo, MINVU 2025). Ensayos locales en Pantanillos (Pino Sanhueza 2008) registraron 46,8 ton/ha de pérdida bajo quema de residuos frente a -9,1 ton/ha de retención con residuos esparcidos sin quemar. Ante tormentas intensas (ERA5 2021–2025: 117,8 mm/24 h), se recomienda retención sin quema y zanjas de infiltración calibradas en Purapel.",
  },
  "PIN-11": {
    name: "Línea 2×66 kV en Predios Vecinos (Norte)",
    summary: "Nueva Línea 2×66 kV Nueva Nirivilo–Constitución de Nirivilo Transmisora de Energía S.A. (NITE / Celeo Redes): 36,003 km, 147 estructuras, ≥60 MVA por circuito (120 MVA doble circuito, US$26,6M), con concesiones definitivas DE 104/131/132/133/168 (may–jul 2025). Las torres visibles TWR-N1..N4 se emplazan entre 543,3 m y 1.041,0 m al norte del deslinde graficado de ROL 443-6 en predios vecinos. Conecta con S/E Nueva Nirivilo 220/66 kV (90 MVA; barra 220 kV de 500 MVA; MATE US$324M, RCA definitiva oct 2025, Etapa 1 al 1T 2027 sujeto a 5 reclamaciones ante el 2° Tribunal Ambiental).",
  },
  "PIN-12": {
    name: "Estación Experimental U. de Chile (392 ha)",
    summary: "Estación Experimental Dr. Justo Pastor León (392 ha, 3,55 km al este del casco), parte de la donación dual de 1978 de la Sucesión Dr. Justo Pastor León a la Universidad de Chile junto a 92,5 ha del Predio Las Brisas. Antes de 2017 albergaba 74,4 ha de hualo, 214,8 ha de pino y 40 ha de eucalipto; el 26 ene 2017 el megaincendio Las Máquinas quemó casi la totalidad salvo 2–4 ha defendidas por CONAF Brigada Maqui 9. Posteriormente recibió hidrosiembra (may 2017), más de 80.000 árboles nativos con Fundación Reforestemos y estudios de invasión de pino (64.571–500.000 plántulas/ha) e hidrología del río Purapel.",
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
          <li><strong style="color:#52b88a">${es ? "Estación U. de Chile (392 ha)" : "U. de Chile Station (392 ha)"}:</strong> ${es ? "Predio vecino oriental donado en 1978 por la Sucesión Dr. Justo Pastor León (referencia esquemática)." : "Eastern neighboring estate donated in 1978 by the Dr. Justo Pastor León estate (schematic reference)."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "2. Capas dinámicas y siglas CMPC" : "2. Dynamic Overlays & CMPC Codes"}</h3>
        <ul>
          <li><strong>SC (2,10 ha) / LAT (7,48 ha):</strong> ${es ? "Casco patronal (construcciones y huertos) y faja eléctrica junto a Ruta L-30-M." : "Historic casco (buildings/orchards) and high-voltage power corridor beside Ruta L-30-M."}</li>
          <li><strong>CPF (23,50 ha) / VG (13,03 ha) / Cs (9,20 ha) / Mf (7,54 ha):</strong> ${es ? "Caminos forestales, praderas, cosechas y matorral forestal." : "Internal forestry roads, pastures, harvested areas, and forest shrubland."}</li>
          <li><strong>${es ? "Flujo ERA5 y drenaje" : "ERA5 Flow & Drainage"}:</strong> ${es ? "Trazas horarias 2021–2025 + DEM a 140 m (~6,2–7,1 m/s en cumbres) y escurrimiento natural hacia el Río Purapel." : "2021–2025 hourly reanalysis + DEM at 140 m (~6.2–7.1 m/s on ridges) and natural drainage toward Río Purapel."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "3. Historia y territorio del Maule" : "3. Maule History & Territory"}</h3>
        <ul>
          <li><strong>${es ? "D.L. 701 (1974)" : "Decree Law No. 701 (1974)"}:</strong> ${es ? "Norma de fomento forestal (sustituida por D.L. 2.565/1979) que fijó bonificaciones de hasta 75% para suelos APF." : "Forestry promotion statute (replaced by DL 2565/1979) establishing up to 75% subsidies for APF lands."}</li>
          <li><strong>${es ? "Secano costero y falucho maulino" : "Coastal Drylands & Maule Falucho"}:</strong> ${es ? "Lomas de secano en la Cordillera de la Costa del Maule vinculadas históricamente al puerto fluvial de Constitución y sus astilleros de roble." : "Rain-fed Coastal Cordillera uplands historically linked to Constitución's river port and native-oak boatyards."}</li>
          <li><strong>${es ? "Incendio de sexta generación / Hidrosiembra" : "Sixth-Generation Firestorm / Hydroseeding"}:</strong> ${es ? "Comportamiento extremo (ej. Las Máquinas, ene 2017) y estabilización post-fuego de laderas con pasta hidráulica de semillas." : "Extreme convective wildfire (e.g., Las Máquinas, Jan 2017) and post-fire hydraulic slope stabilization."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "4. Geología, suelos e hidrología" : "4. Geology, Soils & Hydrology"}</h3>
        <ul>
          <li><strong>${es ? "Serie Oriental (Pz4b) y Batolito Costero (CPg)" : "Eastern Series (Pz4b) & Coastal Batholith (CPg)"}:</strong> ${es ? "Contacto entre metapelitas/esquistos paleozoicos y granitoides de 320–300 Ma en el transecto del Maule." : "Contact between Paleozoic metapelites/schists and 320–300 Ma granitoids across the Maule transect."}</li>
          <li><strong>${es ? "Asociación Treguaco / Alto Colorado / Maicillo" : "Treguaco / Alto Colorado Soils & Maicillo"}:</strong> ${es ? "Suelos CIREN (Clases VIe1–VIIe1) sobre esquistos y saprolito granítico friable (maicillo), susceptible a cárcavas y planos espejo." : "CIREN soils (Classes VIe1–VIIe1) over schists and friable granitic saprolite (maicillo), prone to gullies and slickensides."}</li>
          <li><strong>${es ? "SHAC Purapel y Zanjas de Infiltración" : "SHAC Purapel & Infiltration Trenches"}:</strong> ${es ? "Sector hidrogeológico abierto en 2026 (795,5 km²) sobre basamento cristalino impermeable; obras en curva de nivel para control de escorrentía." : "Hydrogeological sector open in 2026 (795.5 km²) over impermeable basement; contour trenches to curb storm runoff."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "5. Minería, eólica y red eléctrica" : "5. Mining, Wind & Grid"}</h3>
        <ul>
          <li><strong>${es ? "Arcillas iónicas (REE) y Art. 13 Código de Minería" : "Ionic-Clay REE & Mining Code Art. 13"}:</strong> ${es ? "Tierras raras adsorbidas en saprolito granítico (sin ensayos en ROL 443-6); arenas, rocas y áridos superficiales son no concesibles (del dueño del suelo)." : "Regolith-hosted rare earths in granitic saprolite (untested on ROL 443-6); surface rock/aggregates belong to the landowner."}</li>
          <li><strong>${es ? "Ley N° 21.800 (Áridos) y Pedimento Minero" : "Ley N° 21.800 (Aggregates) & Exploration Petition"}:</strong> ${es ? "Certificado de Origen obligatorio para áridos desde el 25 feb 2027; el pedimento de exploración otorga preferencia superficial sin autorizar explotación." : "Mandatory Certificate of Origin for aggregates from Feb 25, 2027; exploration petitions establish priority without extraction rights."}</li>
          <li><strong>${es ? "IAC, Potencia de Suficiencia y MGPE/BESS" : "IAC, Firm Capacity & MGPE/BESS"}:</strong> ${es ? "Autorización de conexión CEN, reconocimiento de potencia firme BESS (98%–100%, D.S. 70/2023) y régimen de pequeña escala ≤9 MW (Decreto N° 1/2026)." : "CEN connection approval, 98%–100% BESS firm capacity (D.S. 70/2023), and ≤9 MW small-scale generation/storage rules (Decree N° 1/2026)."}</li>
        </ul>
      </div>
      <div class="gloss-card">
        <h3>${es ? "6. Forestal, normativa y trazabilidad" : "6. Forestry, Regulations & Provenance"}</h3>
        <ul>
          <li><strong>${es ? "D.S. 82/2010 (act. mar 2025) y VPS" : "D.S. 82/2010 (upd. Mar 2025) & LEV"}:</strong> ${es ? "Franjas ribereñas obligatorias (5–30 m), 60% cobertura en granitos ≥45% y Valor Potencial del Suelo forestal." : "Mandatory 5–30 m riparian buffers, 60% canopy floor on ≥45% granitic slopes, and Land Expectation Value."}</li>
          <li><strong>PAS 129/148/150/155/156/160 y SPSI:</strong> ${es ? "Permisos ambientales sectoriales (Monumentos Naturales, bosque nativo, obras hidráulicas, IFC rural) y portal Vialidad de carga sobredimensionada." : "Sectoral environmental permits (Monumentos Naturales, native forest, hydraulic works, rural IFC) and MOP oversize-haul portal."}</li>
          <li><code>[LIT-SURVEY]</code> <code>[LIT-HIST]</code> <code>[LIT-PUB]</code> <code>[LIT-SEIA]</code> <code>[LIT-MIN]</code> <code>[LIT-LAW]</code> <code>[OBS-SAT]</code> <code>[CALC-DEM]</code> <code>[CALC-ERA5]</code> <code>[HYP-FIELD]</code> ${es ? "— niveles de verificación asignados a cada hallazgo en Estudios." : "— verification tiers tagging every finding in the Research Library."}</li>
        </ul>
      </div>
    </div>
  `;
}
