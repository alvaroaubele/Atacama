// Bilingual (ES / EN) Technical Research Library Drawer for Fundo Pantanillos (ROL SII 443-6)
// Renders compact runtime data from private_assets/research_library.json

export const RESEARCH_TABS = [
  { id: 'summary', es: 'Resumen y Hoja de Ruta', en: 'Summary & Roadmap' },
  { id: 'history', es: 'Historia', en: 'History' },
  { id: 'geography_hydrology', es: 'Geografía y Agua', en: 'Geography & Water' },
  { id: 'mining', es: 'Minería', en: 'Mining' },
  { id: 'wind_grid', es: 'Eólica y Red', en: 'Wind & Grid' },
  { id: 'forestry_eco', es: 'Forestal y Ecología', en: 'Forestry & Ecology' },
  { id: 'legal_infra', es: 'Legal y Logística', en: 'Legal & Logistics' },
];

const SCOPE_LABELS = {
  site: { es: 'Predio', en: 'On-Site', cls: 'scope-site' },
  neighbor: { es: 'Colindante', en: 'Neighbor', cls: 'scope-neighbor' },
  regional: { es: 'Regional', en: 'Regional', cls: 'scope-regional' },
};

const DOMAIN_SHORT = {
  history: { es: 'Historia', en: 'History' },
  geography_hydrology: { es: 'Geografía y Agua', en: 'Geo & Water' },
  mining: { es: 'Minería', en: 'Mining' },
  wind_grid: { es: 'Eólica y Red', en: 'Wind & Grid' },
  forestry_eco: { es: 'Forestal y Eco.', en: 'Forestry & Eco' },
  legal_infra: { es: 'Legal y Logística', en: 'Legal & Logistics' },
};

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeUrl(u) {
  const s = String(u || '').trim();
  return /^https?:\/\//i.test(s) ? esc(s) : '';
}

function renderTierChips(tierStr) {
  const tags = String(tierStr || '').match(/\[[^\]]+\]/g) || [];
  if (!tags.length) return '';
  return tags.map((t) => `<span class="tier-chip">${esc(t)}</span>`).join('');
}

function renderScopeBadge(scope, lang) {
  const m = SCOPE_LABELS[scope] || SCOPE_LABELS.regional;
  return `<span class="res-scope ${m.cls}">${esc(m[lang] || m.es)}</span>`;
}

function renderSourceLinks(srcIds, registry) {
  if (!srcIds || !srcIds.length || !registry) return '';
  const links = [];
  for (const id of srcIds) {
    const entry = registry[id];
    if (!entry) continue;
    const href = safeUrl(entry[0]);
    if (!href) continue;
    const lbl = esc(entry[1] || entry[0]);
    links.push(
      `<a class="res-src-link" href="${href}" target="_blank" rel="noopener noreferrer">${lbl} ↗</a>`
    );
  }
  if (!links.length) return '';
  return `<div class="res-sources">${links.join('')}</div>`;
}

function renderFindingsSection(findings, registry, lang, activeScope) {
  const es = lang === 'es';
  const filtered = activeScope === 'all' ? findings : findings.filter((f) => f.scope === activeScope);
  const counts = {
    all: findings.length,
    site: findings.filter((f) => f.scope === 'site').length,
    neighbor: findings.filter((f) => f.scope === 'neighbor').length,
    regional: findings.filter((f) => f.scope === 'regional').length,
  };
  const filterBar = `
    <div class="res-filter-bar" role="group" aria-label="${es ? 'Filtrar por alcance' : 'Filter by scope'}">
      <button type="button" class="res-filter-btn ${activeScope === 'all' ? 'active' : ''}" data-scope="all">${es ? 'Todos' : 'All'} (${counts.all})</button>
      ${counts.site ? `<button type="button" class="res-filter-btn ${activeScope === 'site' ? 'active' : ''}" data-scope="site">${es ? 'Predio' : 'On-Site'} (${counts.site})</button>` : ''}
      ${counts.neighbor ? `<button type="button" class="res-filter-btn ${activeScope === 'neighbor' ? 'active' : ''}" data-scope="neighbor">${es ? 'Colindante' : 'Neighbor'} (${counts.neighbor})</button>` : ''}
      ${counts.regional ? `<button type="button" class="res-filter-btn ${activeScope === 'regional' ? 'active' : ''}" data-scope="regional">Regional (${counts.regional})</button>` : ''}
    </div>
  `;

  const cards = filtered.map((f) => `
    <article class="res-card">
      <div class="res-card-meta">
        <span class="res-id mono">${esc(f.id)}</span>
        ${renderScopeBadge(f.scope, lang)}
        ${renderTierChips(f.tier)}
      </div>
      <h4>${esc(es ? f.title_es : f.title_en)}</h4>
      <p>${esc(es ? f.body_es : f.body_en)}</p>
      ${renderSourceLinks(f.src, registry)}
    </article>
  `).join('');

  return `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? 'Hallazgos verificados' : 'Verified Findings'}</h3>
        ${filterBar}
      </div>
      <div class="res-cards-grid">${cards || `<div class="res-empty">${es ? 'Sin hallazgos en este alcance.' : 'No findings for this scope.'}</div>`}</div>
    </section>
  `;
}

function renderFieldChecks(checks, lang) {
  if (!checks || !checks.length) return '';
  const es = lang === 'es';
  return `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? 'Verificaciones pendientes en terreno y registros' : 'Open Field & Registry Checks'}</h3>
        <span class="tier-chip">[HYP-FIELD]</span>
      </div>
      <ul class="res-checklist">
        ${checks.map((c) => `
          <li>
            <span class="mono res-chk-id">${esc(c.id)}</span>
            <span>${esc(es ? c.es : c.en)}</span>
          </li>
        `).join('')}
      </ul>
    </section>
  `;
}

function renderSummaryTab(data, lang) {
  const es = lang === 'es';
  const a = data.audit || {};
  const est = data.estate || {};
  const cross = data.cross_domain || [];
  const rm = data.roadmap || {};

  const kpis = `
    <div class="res-kpi-strip">
      <div class="res-kpi"><span>${es ? 'Superficie oficial CMPC' : 'Official CMPC Area'}</span><strong>${es ? '1.008,46 ha' : '1,008.46 ha'}</strong><small>ROL SII ${esc(est.rol || '443-6')}</small></div>
      <div class="res-kpi"><span>${es ? 'Hallazgos verificados' : 'Verified Findings'}</span><strong>${esc(a.findings || 43)}</strong><small>${es ? '6 dominios técnicos' : '6 specialist domains'}</small></div>
      <div class="res-kpi"><span>${es ? 'Fuentes verificadas' : 'Verified Sources'}</span><strong>${esc(a.urls || 292)}</strong><small>${es ? 'URLs públicas únicas' : 'Unique public URLs'}</small></div>
      <div class="res-kpi"><span>${es ? 'Corte legal y mercado' : 'Legal & Market Cutoff'}</span><strong>${esc(a.cutoff || '2026-12-29')}</strong><small>${es ? 'Auditoría cruzada' : 'Cross-domain audit'}</small></div>
    </div>
  `;

  const disclaimer = `
    <div class="res-banner res-banner-muted">
      <strong>${es ? 'Alcance y trazabilidad:' : 'Scope & Provenance:'}</strong>
      ${esc(es ? a.disc_es : a.disc_en)}
    </div>
  `;

  const sevLabel = (sev, type) => {
    const isSyn = String(type || '').includes('synerg') || sev === 'opportunity';
    if (sev === 'critical') return `<span class="res-sev sev-crit">${es ? 'Crítico' : 'Critical'}</span>`;
    if (isSyn) return `<span class="res-sev sev-syn">${es ? 'Sinergia' : 'Synergy'}</span>`;
    return `<span class="res-sev sev-high">${es ? 'Prioritario' : 'High'}</span>`;
  };

  const crossCards = cross.map((x) => `
    <article class="res-card">
      <div class="res-card-meta">
        <span class="res-id mono">${esc(x.id)}</span>
        ${sevLabel(x.sev, x.type)}
        ${(x.domains || []).map((d) => `<span class="res-dom-chip">${esc((DOMAIN_SHORT[d] && DOMAIN_SHORT[d][lang]) || d)}</span>`).join('')}
      </div>
      <h4>${esc(es ? x.title_es : x.title_en)}</h4>
      <p>${esc(es ? x.body_es : x.body_en)}</p>
      <div class="res-resolution"><strong>${es ? 'Ruta de resolución:' : 'Resolution path:'}</strong> ${esc(es ? x.res_es : x.res_en)}</div>
    </article>
  `).join('');

  const buckets = [
    { key: 'immediate_0_30d', es: '0–30 días · Auditoría inmediata', en: '0–30 Days · Immediate Audit', cls: 'rm-now' },
    { key: 'near_term_30_90d', es: '30–90 días · Inventarios y red', en: '30–90 Days · Inventories & Grid', cls: 'rm-near' },
    { key: 'medium_term_3_12m', es: '3–12 meses · Campañas bancables', en: '3–12 Months · Bankable Campaigns', cls: 'rm-med' },
  ];

  const roadmapCols = buckets.map((b) => {
    const items = rm[b.key] || [];
    return `
      <div class="res-rm-col ${b.cls}">
        <div class="res-rm-head">${esc(es ? b.es : b.en)}</div>
        ${items.map((it) => `
          <div class="res-rm-item">
            <div class="res-card-meta">
              <span class="res-id mono">${esc(it.id)}</span>
              ${(it.domains || []).map((d) => `<span class="res-dom-chip">${esc((DOMAIN_SHORT[d] && DOMAIN_SHORT[d][lang]) || d)}</span>`).join('')}
            </div>
            <h5>${esc(es ? it.es : it.en)}</h5>
            <p>${esc(es ? it.det_es : it.det_en)}</p>
          </div>
        `).join('')}
      </div>
    `;
  }).join('');

  return `
    ${kpis}
    ${disclaimer}
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? 'Hoja de ruta priorizada (0–12 meses)' : 'Prioritized Action Roadmap (0–12 Months)'}</h3>
      </div>
      <div class="res-rm-grid">${roadmapCols}</div>
    </section>
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? 'Sinergias y conflictos transversales (7 ejes)' : 'Cross-Domain Synergies & Conflicts (7 Axes)'}</h3>
      </div>
      <div class="res-cards-grid">${crossCards}</div>
    </section>
  `;
}

function renderHistoryTab(data, lang, scope) {
  const es = lang === 'es';
  const th = data.themes.history;
  const tl = data.timeline || [];
  const timelineHtml = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? `Línea de tiempo territorial (${tl.length} hitos)` : `Territorial Timeline (${tl.length} Milestones)`}</h3>
      </div>
      <div class="res-timeline">
        ${tl.map((ev) => `
          <div class="res-tl-row">
            <div class="res-tl-year mono">${esc(ev.year)}</div>
            <div class="res-tl-body">
              <div class="res-tl-text">${esc(es ? ev.es : ev.en)}</div>
              <div class="res-tl-meta">
                ${renderTierChips(ev.tier)}
                ${renderSourceLinks(ev.src, data.sources)}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
  return `
    <div class="res-banner"><strong>${esc(es ? th.title_es : th.title_en)}:</strong> ${esc(es ? th.summary_es : th.summary_en)}</div>
    ${timelineHtml}
    ${renderFindingsSection(th.findings, data.sources, lang, scope)}
    ${renderFieldChecks(th.checks, lang)}
  `;
}

function renderGeoHydroTab(data, lang, scope) {
  const es = lang === 'es';
  const th = data.themes.geography_hydrology;
  const w = th.widgets || {};
  const cl = w.climate || {};
  const ero = w.erosion || {};

  const kpis = `
    <div class="res-kpi-strip">
      <div class="res-kpi"><span>${es ? 'Clima (AGRIMED)' : 'Climate (AGRIMED)'}</span><strong>${esc(cl.precip_mm || 920)} mm/a</strong><small>${es ? `Ene máx ${cl.jan_max_c}°C · Jul mín ${cl.jul_min_c}°C` : `Jan max ${cl.jan_max_c}°C · Jul min ${cl.jul_min_c}°C`}</small></div>
      <div class="res-kpi"><span>${es ? 'Erosión c/ quema (Pino 2008)' : 'Burned Slash Loss (Pino 2008)'}</span><strong>${es ? '46,8 ton/ha' : '46.8 ton/ha'}</strong><small>${es ? 'Ensayo en Pantanillos (912,5 mm)' : 'Pantanillos trial (912.5 mm)'}</small></div>
      <div class="res-kpi"><span>${es ? 'Residuos sin quemar' : 'Scattered Unburned Slash'}</span><strong>${es ? '-9,1 ton/ha' : '-9.1 ton/ha'}</strong><small>${es ? 'Retención neta de sedimento' : 'Net sediment retention'}</small></div>
      <div class="res-kpi"><span>${es ? 'Cuenca Río Purapel' : 'Río Purapel Basin'}</span><strong>${es ? '252–665 km²' : '252–665 km²'}</strong><small>${es ? 'Régimen pluvial costero' : 'Coastal pluvial regime'}</small></div>
    </div>
  `;

  const soilsTable = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? 'Series de suelos CIREN y contexto geológico' : 'Official CIREN Soil Series & Geological Units'}</h3>
        <span class="tier-chip">[LIT-SURVEY]</span>
      </div>
      <div class="res-table-wrap">
        <table class="res-table">
          <thead>
            <tr>
              <th>${es ? 'Serie / Asociación CIREN' : 'CIREN Soil Series'}</th>
              <th>${es ? 'Orden / Material parental' : 'Order / Parent Material'}</th>
              <th>${es ? 'Capacidad de uso' : 'Land Capability'}</th>
              <th>${es ? 'Pendiente y erosión' : 'Slope & Erosion'}</th>
            </tr>
          </thead>
          <tbody>
            ${(w.soils || []).map((s) => `
              <tr>
                <td><strong>${esc(s.name)}</strong></td>
                <td>${esc(s.order)}${s.parent ? ` — ${esc(s.parent)}` : ''}</td>
                <td class="mono">${esc(s.cap)}</td>
                <td>${esc(s.risk)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  return `
    <div class="res-banner"><strong>${esc(es ? th.title_es : th.title_en)}:</strong> ${esc(es ? th.summary_es : th.summary_en)}</div>
    ${kpis}
    ${soilsTable}
    ${renderFindingsSection(th.findings, data.sources, lang, scope)}
    ${renderFieldChecks(th.checks, lang)}
  `;
}

function renderMiningTab(data, lang, scope) {
  const es = lang === 'es';
  const th = data.themes.mining;
  const rows = data.minerals || [];

  const matrixTable = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? `Matriz de commodities y subsuelo (${rows.length} grupos)` : `Mineral Commodities & Subsurface Matrix (${rows.length} Groups)`}</h3>
      </div>
      <div class="res-table-wrap">
        <table class="res-table">
          <thead>
            <tr>
              <th>${es ? 'Recurso / Commodity' : 'Commodity'}</th>
              <th>${es ? 'Marco geológico' : 'Geological Setting'}</th>
              <th>${es ? 'Evidencia regional' : 'Regional Evidence'}</th>
              <th>${es ? 'Estado en ROL 443-6' : 'ROL 443-6 Status'}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((m) => `
              <tr>
                <td><strong>${esc(m.commodity)}</strong><div style="margin-top:4px">${renderTierChips(m.tier)}</div></td>
                <td>${esc(m.setting)}</td>
                <td>${esc(m.regional)}${renderSourceLinks(m.src, data.sources)}</td>
                <td>${esc(m.status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  return `
    <div class="res-banner"><strong>${esc(es ? th.title_es : th.title_en)}:</strong> ${esc(es ? th.summary_es : th.summary_en)}</div>
    ${matrixTable}
    ${renderFindingsSection(th.findings, data.sources, lang, scope)}
    ${renderFieldChecks(th.checks, lang)}
  `;
}

function renderWindGridTab(data, lang, scope) {
  const es = lang === 'es';
  const th = data.themes.wind_grid;
  const seia = data.seia_projects || [];
  const grid = data.grid_assets || [];
  const dis = data.disambig || [];

  const seiaTable = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? `Catastro SEIA energético (${seia.length} proyectos)` : `SEIA Energy Projects Register (${seia.length} Projects)`}</h3>
      </div>
      <div class="res-table-wrap">
        <table class="res-table">
          <thead>
            <tr>
              <th>${es ? 'Proyecto / Titular' : 'Project / Developer'}</th>
              <th>${es ? 'Potencia' : 'Capacity'}</th>
              <th>${es ? 'Estado SEIA' : 'SEIA Status'}</th>
              <th>${es ? 'Interconexión y alcance' : 'Interconnection & Scope'}</th>
            </tr>
          </thead>
          <tbody>
            ${seia.map((p) => `
              <tr>
                <td><strong>${esc(p.name)}</strong><div class="res-sub">${esc(p.dev)} · ${esc(p.communes)}</div>${renderSourceLinks(p.src, data.sources)}</td>
                <td class="mono">${p.mw != null ? `${esc(p.mw)} MW` : '—'}${p.bess_mw ? `<div class="res-sub">+ ${esc(p.bess_mw)} MW BESS</div>` : ''}${p.capex ? `<div class="res-sub">US$${esc(p.capex)}M</div>` : ''}</td>
                <td>${esc(p.status)}</td>
                <td><div>${renderScopeBadge(p.scope, lang)} ${renderTierChips(p.tier)}</div><div class="res-sub" style="margin-top:4px">${esc(p.grid)}</div></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${dis.length ? `
        <div class="res-banner res-banner-muted" style="margin-top:10px">
          <strong>${es ? 'Desambiguación geográfica:' : 'Geographic Disambiguation:'}</strong>
          ${dis.map((d) => `${esc(d.project)} → ${esc(d.loc)}`).join(' · ')}
        </div>
      ` : ''}
    </section>
  `;

  const gridTable = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? `Infraestructura de transmisión y subestaciones (${grid.length} activos)` : `Transmission & Substation Infrastructure (${grid.length} Assets)`}</h3>
      </div>
      <div class="res-table-wrap">
        <table class="res-table">
          <thead>
            <tr>
              <th>${es ? 'Activo / Propietario' : 'Asset / Owner'}</th>
              <th>${es ? 'Tensión / Capacidad' : 'Voltage / Capacity'}</th>
              <th>${es ? 'Dist. predio' : 'Dist. to Site'}</th>
              <th>${es ? 'Estado' : 'Status'}</th>
            </tr>
          </thead>
          <tbody>
            ${grid.map((g) => `
              <tr>
                <td><strong>${esc(g.name)}</strong><div class="res-sub">${esc(g.owner)}</div>${renderSourceLinks(g.src, data.sources)}</td>
                <td><span class="mono">${esc(g.kv)}</span><div class="res-sub">${esc(g.mva)}</div></td>
                <td class="mono">${g.dist_km != null ? esc(String(g.dist_km)) : '—'}</td>
                <td>${esc(g.status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  return `
    <div class="res-banner"><strong>${esc(es ? th.title_es : th.title_en)}:</strong> ${esc(es ? th.summary_es : th.summary_en)}</div>
    ${seiaTable}
    ${gridTable}
    ${renderFindingsSection(th.findings, data.sources, lang, scope)}
    ${renderFieldChecks(th.checks, lang)}
  `;
}

function renderForestryEcoTab(data, lang, scope) {
  const es = lang === 'es';
  const th = data.themes.forestry_eco;
  const w = th.widgets || {};
  const inf = w.infor || {};
  const tx = w.cmpc_jpm || {};
  const cf = w.conservation || {};
  const bio = data.biodiversity || [];

  const fmtClp = (n) => (n ? `CLP $${Number(n).toLocaleString(es ? 'es-CL' : 'en-US')}/m³` : '—');

  const kpis = `
    <div class="res-kpi-strip">
      <div class="res-kpi"><span>${es ? 'Aserrable INFOR (Sept 2026)' : 'INFOR Sawlog (Sept 2026)'}</span><strong>${fmtClp(inf.sawlog)}</strong><small>${es ? `Pulpable ${fmtClp(inf.pulpwood)} (+${inf.pulp_chg_pct}%)` : `Pulpwood ${fmtClp(inf.pulpwood)} (+${inf.pulp_chg_pct}%)`}</small></div>
      <div class="res-kpi"><span>${es ? 'Referencia Maule (Oct 2026)' : 'Maule Benchmark (Oct 2026)'}</span><strong>${es ? '~US$6.092/ha' : '~US$6,092/ha'}</strong><small>${es ? `CMPC→J.P. Morgan (60.000 ha · US$${tx.usd_m}M)` : `CMPC→J.P. Morgan (60,000 ha · US$${tx.usd_m}M)`}</small></div>
      <div class="res-kpi"><span>${es ? 'VPS estructural sin poda' : 'Unpruned Structural LEV'}</span><strong>${es ? 'US$704,9/ha' : 'US$704.9/ha'}</strong><small>${es ? 'vs. US$136,7/ha podado (UDEC 2025)' : 'vs. US$136.7/ha pruned (UDEC 2025)'}</small></div>
      <div class="res-kpi"><span>${es ? 'Fondo Ley 20.283 (124,78 ha)' : 'Ley 20.283 Cap (124.78 ha)'}</span><strong>${es ? `CLP $${cf.ley_20283_clp_m}M` : `US$${cf.ley_20283_usd_k}k`}</strong><small>${es ? 'Más ENCCRV y compensación SEIA' : 'Plus ENCCRV & SEIA offset value'}</small></div>
    </div>
  `;

  const bioTable = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? `Lista de vigilancia de biodiversidad (${bio.length} especies clave)` : `Biodiversity Watchlist (${bio.length} Key Species)`}</h3>
      </div>
      <div class="res-table-wrap">
        <table class="res-table">
          <thead>
            <tr>
              <th>${es ? 'Especie / Taxón' : 'Species / Taxon'}</th>
              <th>${es ? 'MMA RCE / UICN' : 'MMA RCE / IUCN'}</th>
              <th>${es ? 'Decreto / Gatillante SEIA' : 'Decree / SEIA Trigger'}</th>
              <th>${es ? 'Probabilidad predial' : 'Site Likelihood'}</th>
            </tr>
          </thead>
          <tbody>
            ${bio.map((b) => `
              <tr>
                <td><em><strong>${esc(b.sci)}</strong></em><div class="res-sub">${esc(b.es)} · ${esc(b.taxon)}</div></td>
                <td><div>${esc(b.rce)}</div><div class="res-sub">IUCN: ${esc(b.iucn)}</div></td>
                <td><div>${esc(b.pas)}</div>${b.decree && b.decree !== 'None' ? `<div class="res-sub">${esc(b.decree)}</div>` : ''}</td>
                <td>${esc(b.likely)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  return `
    <div class="res-banner"><strong>${esc(es ? th.title_es : th.title_en)}:</strong> ${esc(es ? th.summary_es : th.summary_en)}</div>
    ${kpis}
    ${bioTable}
    ${renderFindingsSection(th.findings, data.sources, lang, scope)}
    ${renderFieldChecks(th.checks, lang)}
  `;
}

function renderLegalInfraTab(data, lang, scope) {
  const es = lang === 'es';
  const th = data.themes.legal_infra;
  const w = th.widgets || {};
  const regs = data.regimes || [];

  const logCard = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? 'Corredor vial y logística de carga sobredimensionada' : 'Road Corridor & Heavy-Haul Logistics'}</h3>
        <span class="tier-chip">[LIT-PUB]</span>
      </div>
      <div class="res-card">
        <p><strong>${es ? 'Eje principal:' : 'Primary corridor:'}</strong> ${esc(w.route)} — ${esc(w.geometry)}</p>
        <p><strong>${es ? 'Estado concesión 2025–2026:' : '2025–2026 upgrade status:'}</strong> ${esc(w.upgrade)}</p>
        <p><strong>${es ? 'Puertos probados para aspas:' : 'Proven wind-blade ports:'}</strong> ${(w.ports || []).map((p) => `${esc(p.port)} (${esc(p.blade_m)} m)`).join(' · ')}</p>
        <div class="res-resolution"><strong>${es ? 'Dictamen de factibilidad:' : 'Feasibility verdict:'}</strong> ${esc(w.verdict)}</div>
      </div>
    </section>
  `;

  const regTable = `
    <section class="res-sec">
      <div class="res-sec-head">
        <h3>${es ? `Matriz y calendario regulatorio (${regs.length} regímenes)` : `Regulatory Matrix & Calendar (${regs.length} Regimes)`}</h3>
      </div>
      <div class="res-table-wrap">
        <table class="res-table">
          <thead>
            <tr>
              <th>${es ? 'Régimen / Norma' : 'Regime / Statute'}</th>
              <th>${es ? 'Autoridad' : 'Authority'}</th>
              <th>${es ? 'Umbral / Hito clave' : 'Threshold / Key Milestone'}</th>
              <th>${es ? 'Aplicación en ROL 443-6' : 'ROL 443-6 Applicability'}</th>
            </tr>
          </thead>
          <tbody>
            ${regs.map((r) => `
              <tr>
                <td><strong>${esc(r.regime)}</strong><div class="res-sub">${esc(r.statute)}</div>${renderSourceLinks(r.src, data.sources)}</td>
                <td>${esc(r.auth)}</td>
                <td>${esc(r.trigger)}</td>
                <td>${esc(r.site)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  return `
    <div class="res-banner"><strong>${esc(es ? th.title_es : th.title_en)}:</strong> ${esc(es ? th.summary_es : th.summary_en)}</div>
    ${logCard}
    ${regTable}
    ${renderFindingsSection(th.findings, data.sources, lang, scope)}
    ${renderFieldChecks(th.checks, lang)}
  `;
}

export function createResearchLibraryController({ modalEl, tabsEl, bodyEl, titleEl, subtitleEl, getLang }) {
  let libraryData = null;
  let activeTab = 'summary';
  let activeScope = 'all';

  function renderTabs() {
    if (!tabsEl) return;
    const lang = getLang();
    tabsEl.innerHTML = RESEARCH_TABS.map((t) => `
      <button type="button" class="res-tab-btn ${t.id === activeTab ? 'active' : ''}" data-res-tab="${t.id}" role="tab" aria-selected="${t.id === activeTab}">
        ${esc(t[lang] || t.es)}
      </button>
    `).join('');
    tabsEl.querySelectorAll('.res-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.resTab;
        activeScope = 'all';
        render();
        if (bodyEl) bodyEl.scrollTop = 0;
      });
    });
  }

  function render() {
    const lang = getLang();
    const es = lang === 'es';
    if (titleEl) {
      titleEl.textContent = es
        ? 'Estudios técnicos y biblioteca de fuentes'
        : 'Technical Studies & Research Library';
    }
    if (subtitleEl) {
      const nFind = (libraryData && libraryData.audit && libraryData.audit.findings) || 43;
      const nUrl = (libraryData && libraryData.audit && libraryData.audit.urls) || 292;
      subtitleEl.textContent = es
        ? `ROL SII 443-6 · ${nFind} hallazgos verificados · ${nUrl} fuentes públicas · Corte dic 2026`
        : `ROL SII 443-6 · ${nFind} verified findings · ${nUrl} public sources · Dec 2026 cutoff`;
    }
    renderTabs();
    if (!bodyEl) return;
    if (!libraryData) {
      bodyEl.innerHTML = `<div class="res-empty">${es ? 'Cargando biblioteca de estudios verificados...' : 'Loading verified research library...'}</div>`;
      return;
    }

    let html = '';
    if (activeTab === 'summary') html = renderSummaryTab(libraryData, lang);
    else if (activeTab === 'history') html = renderHistoryTab(libraryData, lang, activeScope);
    else if (activeTab === 'geography_hydrology') html = renderGeoHydroTab(libraryData, lang, activeScope);
    else if (activeTab === 'mining') html = renderMiningTab(libraryData, lang, activeScope);
    else if (activeTab === 'wind_grid') html = renderWindGridTab(libraryData, lang, activeScope);
    else if (activeTab === 'forestry_eco') html = renderForestryEcoTab(libraryData, lang, activeScope);
    else if (activeTab === 'legal_infra') html = renderLegalInfraTab(libraryData, lang, activeScope);
    else html = renderSummaryTab(libraryData, lang);

    bodyEl.innerHTML = html;
    bodyEl.querySelectorAll('.res-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeScope = btn.dataset.scope || 'all';
        render();
      });
    });
  }

  function open(tabId) {
    if (tabId && RESEARCH_TABS.some((t) => t.id === tabId)) {
      activeTab = tabId;
      activeScope = 'all';
    }
    render();
    if (modalEl) modalEl.classList.remove('hidden');
    if (bodyEl) bodyEl.scrollTop = 0;
  }

  function close() {
    if (modalEl) modalEl.classList.add('hidden');
  }

  function isOpen() {
    return Boolean(modalEl && !modalEl.classList.contains('hidden'));
  }

  function setData(data) {
    libraryData = data;
    if (isOpen()) render();
  }

  return {
    open,
    close,
    isOpen,
    setData,
    render,
    getActiveTab: () => activeTab,
  };
}
