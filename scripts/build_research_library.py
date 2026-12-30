#!/usr/bin/env python3
"""
Build compact, frontend-ready runtime JSON asset `private_assets/research_library.json`
from `discoveries/deep_research/verified_research_dossier.json` (read-only source of truth).

Target size: ~80–160 KB (minified UTF-8 JSON), preserving:
- All 6 themes + domain-specific structured widgets
- All 43 bilingual findings + top verified source URLs (deduplicated registry)
- All 32 chronological timeline events
- All 9 SEIA projects + 2 geographic disambiguations + 8 grid assets
- All 10 biodiversity watchlist species
- All 8 mineral matrix rows
- All 12 regulatory regimes
- All 7 cross-domain synergies & conflicts
- All 8 prioritized roadmap actions (0-30d, 30-90d, 3-12m) in ES & EN
"""

import json
import pathlib
import re
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC_PATH = ROOT / "discoveries" / "deep_research" / "verified_research_dossier.json"
OUT_PATH = ROOT / "private_assets" / "research_library.json"

ROADMAP_DETAILS_EN = {
    "ACT-01": (
        "Confirm inheritance chain to Sucesión Aníbal León E. and legal boundaries vs. CMPC 2023 (1,008.46 ha); "
        "verify active contracts with Atlas Energía SpA, CMPC/Forestal Mininco (Code 9998 after Oct 2026 Maule sale to J.P. Morgan), "
        "or LAT easements (7.48 ha); check whether any of El Guanaco's 42 turbines plot inside ROL 443-6."
    ),
    "ACT-02": (
        "Screen for overlapping third-party REE claims (e.g., NeoRe SpA 'La Marigen' in Constitución/Empedrado) "
        "and evaluate defensive exploration petitions over wind ridges with mining counsel (~60.5 UTM/yr for 1,008 ha)."
    ),
    "ACT-03": (
        "Verify CBR and CPA registrations for Tranque Pantanillos, streams, and wells ahead of the Jan 16, 2028 non-use "
        "extinction cutoff (DGA Circular N° 9/2026) and Ley 21.841 extension (Apr 6, 2032); monitor PRC-C update "
        "(Ley 21.741) near the neighboring Santa Olga urban limit."
    ),
    "ACT-04": (
        "Measure standing volume in mature stands (2004–2008) for 2026 INFOR prices; pivot 2015–2019 stands "
        "to unpruned structural thinning (LEV US$704.9/ha); inventory 124.78 ha Qb native cover, rule out/georeference "
        "Monumentos Naturales (ruil, queule, pitao), and file Art. 35 Ley 20.283 tax relief."
    ),
    "ACT-05": (
        "Compare 220 kV access at S/E Nueva Nirivilo (624.2 MW competing on 500 MVA bus; 5 appeals at 2nd Environmental Court) "
        "vs. 66 kV (new 2×66 kV NITE line, 543–1,041 m N) or hybrid wind + BESS (D.S. 70/2023 / Decree N° 1/2026)."
    ),
    "ACT-06": (
        "Co-finance invasive pine control in Qb ravines and green Quillaja saponaria firebreaks along Ruta L-30-M; "
        "survey Tranque Pantanillos dam wall (<5 m in-stream) and volume, and evaluate 1–2 off-stream ponds exempt from PAS 155 under Ley 21.759."
    ),
    "ACT-07": (
        "Generate a bankable wind series (confirming forest shear α and turbulence), run four-season Buteo ventralis (VU) "
        "and bat baselines in parallel to avoid SEIA delays, and execute pedestrian archaeological survey prior to civil works."
    ),
    "ACT-08": (
        "Map Treguaco vs. Alto Colorado/maicillo contact and slickensides (NCh 1508 / MINVU 2025), assay 15–25 saprolite "
        "samples (ICP-MS total + ammonium-sulfate leachable REE & quartz veins), verify Ruta L-30-M / Purapel Bridge swept paths, "
        "and pre-qualify Maule River aggregate plants with Certificate of Origin (mandatory Feb 25, 2027)."
    ),
}

SENTENCE_SPLIT_RE = re.compile(r"(?<=[.;])\s+(?=[A-ZÁÉÍÓÚÑ0-9(])")


def clean_text(text: str) -> str:
    if not text:
        return ""
    s = re.sub(r"\s+", " ", str(text)).strip()
    # Keep neutral editorial punctuation (no stray exclamation marks in prose)
    s = s.replace("!", ".")
    return s


def condense(text: str, max_chars: int) -> str:
    s = clean_text(text)
    if len(s) <= max_chars:
        return s
    parts = SENTENCE_SPLIT_RE.split(s)
    acc = ""
    for part in parts:
        cand = f"{acc} {part}".strip() if acc else part
        if len(cand) <= max_chars:
            acc = cand
        else:
            break
    if acc and len(acc) >= max_chars * 0.48:
        return acc
    cut = s[: max_chars - 1].rsplit(" ", 1)[0].rstrip(",;:-– ")
    return cut + "…"


class SourceRegistry:
    def __init__(self, master: list[dict[str, Any]]) -> None:
        self.master_by_url: dict[str, dict[str, Any]] = {}
        for s in master:
            u = (s.get("url") or "").strip()
            if u and u not in self.master_by_url:
                self.master_by_url[u] = s
        self.url_to_id: dict[str, int] = {}
        self.entries: list[list[Any]] = []  # [url, short_label]

    def _make_label(self, url: str, title: str, org: str, year: Any) -> str:
        t = clean_text(title)
        o = clean_text(org)
        if t:
            label = t if len(t) <= 68 else t[:67].rsplit(" ", 1)[0].rstrip(",;:-– ") + "…"
        elif o:
            label = o[:60]
        else:
            # Fallback to domain name
            m = re.match(r"https?://(?:www\.)?([^/]+)", url)
            label = m.group(1) if m else url[:50]
        yr = str(year).strip() if year is not None and str(year).strip() else ""
        if yr and yr not in label:
            label = f"{label} ({yr})"
        return label

    def add_url(self, raw: Any) -> int | None:
        if isinstance(raw, str):
            url = raw.strip()
            m = self.master_by_url.get(url, {})
            title, org, year = m.get("title", ""), m.get("author_or_org", ""), m.get("year")
        elif isinstance(raw, dict):
            url = (raw.get("url") or "").strip()
            m = self.master_by_url.get(url, {})
            title = raw.get("title") or m.get("title", "")
            org = raw.get("author_or_org") or raw.get("org") or m.get("author_or_org", "")
            year = raw.get("year") if raw.get("year") is not None else m.get("year")
        else:
            return None
        if not url:
            return None
        if url in self.url_to_id:
            return self.url_to_id[url]
        idx = len(self.entries)
        self.url_to_id[url] = idx
        self.entries.append([url, self._make_label(url, title, org, year)])
        return idx

    def register_list(self, raw_sources: Any, max_n: int = 3) -> list[int]:
        if not raw_sources:
            return []
        ids: list[int] = []
        seen: set[int] = set()
        for s in raw_sources:
            sid = self.add_url(s)
            if sid is not None and sid not in seen:
                seen.add(sid)
                ids.append(sid)
                if len(ids) >= max_n:
                    break
        return ids


def extract_geo_widgets(theme: dict[str, Any]) -> dict[str, Any]:
    sg = theme.get("soil_and_geology_profile", {})
    hc = theme.get("hydrology_and_climate_metrics", {})
    soils = [
        {
            "name": clean_text(s.get("name", "")),
            "order": clean_text(s.get("usda_order", "")),
            "parent": condense(s.get("parent_material", ""), 110),
            "cap": clean_text(s.get("capability_class", "")),
            "risk": condense(s.get("slope_and_erosion", ""), 130),
        }
        for s in sg.get("official_ciren_soil_series", [])
    ]
    units = [
        {
            "code": clean_text(u.get("code", "")),
            "name": clean_text(u.get("name", "")),
            "lith": condense(u.get("lithology", ""), 170),
        }
        for u in sg.get("tectonostratigraphic_setting", {}).get("primary_units", [])
    ]
    gauges = [
        {
            "name": clean_text(g.get("name", "")),
            "area_km2": str(g.get("area_km2", "")),
            "elev_m": str(g.get("elevation_m", "")),
            "precip_mm": str(g.get("mean_precip_mm_yr", "")),
        }
        for g in hc.get("watershed_and_gauges", {}).get("gauging_stations", [])
    ]
    ero = hc.get("erosion_and_sediment_benchmarks", {}).get("pantanillos_erosion_pins_pino_2008", {})
    norm = hc.get("climate_fog_and_megadrought", {}).get("pantanillos_normals_agrimed_2017", {})
    return {
        "units": units,
        "soils": soils,
        "gauges": gauges,
        "erosion": {
            "rain_mm": ero.get("rainfall_4mo_mm"),
            "burned": ero.get("burned_slash_T1_ton_ha"),
            "rows": ero.get("contour_slash_rows_T2_ton_ha"),
            "scattered": ero.get("scattered_unburned_slash_T3_ton_ha"),
        },
        "climate": {
            "koppen": clean_text(hc.get("climate_fog_and_megadrought", {}).get("koppen_class", "")),
            "jan_max_c": norm.get("jan_mean_max_c"),
            "jul_min_c": norm.get("jul_mean_min_c"),
            "precip_mm": norm.get("annual_precip_mm"),
        },
    }


def extract_forestry_widgets(theme: dict[str, Any]) -> dict[str, Any]:
    fm = theme.get("forestry_market_profile", {})
    cf = theme.get("conservation_and_carbon_finance_124_78ha", {})
    inf = fm.get("infor_domestic_prices_clp_m3", {})
    lev = fm.get("udec_delivered_prices_and_costs_usd_2025", {}).get("mns_zone2_lev_vps_usd_ha", {})
    out = fm.get("national_sawlog_supply_outlook", {})
    tx = fm.get("cmpc_jpmorgan_maule_transaction_oct2026", {})
    yld = fm.get("estate_yield_and_stumpage_scenarios_817ha", {})
    l20 = cf.get("ley_20283_fondo_conservacion", {})
    return {
        "infor": {
            "as_of": inf.get("as_of", "Sept 2026"),
            "sawlog": inf.get("sawlog_aserrable_2026"),
            "pulpwood": inf.get("pulpwood_pulpable_2026"),
            "pulp_chg_pct": inf.get("pulpwood_change_2024_2026_pct"),
        },
        "lev_usd_ha": lev,
        "sawlog_2030_pct": out.get("contraction_pct"),
        "cmpc_jpm": {
            "date": tx.get("date"),
            "ha": tx.get("area_ha"),
            "usd_m": tx.get("price_usd_m"),
            "usd_ha": tx.get("implied_usd_per_ha"),
        },
        "buyers": [
            {"buyer": condense(b.get("buyer", ""), 72), "km": b.get("distance_km"), "prod": condense(b.get("product", ""), 60)}
            for b in fm.get("local_buyers_and_logistics", [])
        ],
        "yield": {
            "ima": yld.get("ima_m3_ha_yr"),
            "inc_m3": yld.get("annual_estate_increment_m3_yr"),
            "stump_usd_m": yld.get("full_rotation_stumpage_structural_usd_m"),
        },
        "conservation": {
            "ley_20283_clp_m": l20.get("pantanillos_ceiling_clp_m"),
            "ley_20283_usd_k": l20.get("pantanillos_ceiling_usd_k"),
            "carbon_vcm_usd_yr": cf.get("impuesto_verde_and_vcm", {}).get("gross_revenue_vcm_15usd_yr"),
            "sbap_verdict": condense(cf.get("sbap_ley_21600_and_seia_offsets", {}).get("strategic_verdict", ""), 210),
        },
    }


def extract_legal_widgets(theme: dict[str, Any]) -> dict[str, Any]:
    la = theme.get("logistics_assessment", {})
    pc = la.get("primary_corridor", {})
    return {
        "route": clean_text(pc.get("route", "")),
        "geometry": condense(pc.get("road_class_and_geometry", ""), 180),
        "upgrade": condense(pc.get("upgrade_status_late_2026", ""), 210),
        "ports": [
            {"port": clean_text(p.get("port", "")), "blade_m": p.get("proven_blade_length_m"), "note": condense(p.get("evidence", ""), 120)}
            for p in la.get("port_options_for_wind_blades", [])
        ],
        "verdict": condense(la.get("overall_feasibility_verdict", ""), 220),
    }


def main() -> None:
    with SRC_PATH.open("r", encoding="utf-8") as f:
        dossier = json.load(f)

    reg = SourceRegistry(dossier.get("verified_sources_master", []))
    audit = dossier.get("audit_metadata", {})
    baseline = dossier.get("estate_baseline", {})

    themes_out: dict[str, Any] = {}
    for tk, tv in dossier.get("themes", {}).items():
        findings = []
        for kf in tv.get("key_findings", []):
            findings.append({
                "id": kf["id"],
                "title_es": clean_text(kf["title_es"]),
                "title_en": clean_text(kf["title_en"]),
                "body_es": condense(kf["body_es"], 500),
                "body_en": condense(kf["body_en"], 500),
                "scope": kf.get("scope", "regional"),
                "tier": clean_text(kf.get("tier", "[LIT-PUB]")),
                "src": reg.register_list(kf.get("sources"), max_n=3),
            })
        checks = [
            {
                "id": fc.get("id", ""),
                "p": str(fc.get("priority", "")),
                "es": condense(fc.get("title_es", ""), 140),
                "en": condense(fc.get("title_en", fc.get("title_es", "")), 140),
            }
            for fc in tv.get("open_field_checks", [])
        ]
        entry: dict[str, Any] = {
            "title_es": clean_text(tv["title_es"]),
            "title_en": clean_text(tv["title_en"]),
            "summary_es": condense(tv["summary_es"], 440),
            "summary_en": condense(tv["summary_en"], 440),
            "findings": findings,
            "checks": checks,
        }
        if tk == "geography_hydrology":
            entry["widgets"] = extract_geo_widgets(tv)
        elif tk == "forestry_eco":
            entry["widgets"] = extract_forestry_widgets(tv)
        elif tk == "legal_infra":
            entry["widgets"] = extract_legal_widgets(tv)
        themes_out[tk] = entry

    timeline_out = []
    for ev in dossier.get("timeline", []):
        sid = reg.add_url(ev.get("source_url"))
        timeline_out.append({
            "year": str(ev.get("year", "")),
            "es": condense(ev.get("event_es", ""), 210),
            "en": condense(ev.get("event_en", ""), 210),
            "tier": clean_text(ev.get("tier", "[LIT-HIST]")),
            "src": [sid] if sid is not None else [],
        })

    seia_raw = dossier.get("seia_and_grid_tables", {})
    seia_projects = [
        {
            "name": clean_text(p.get("project_name", "")),
            "dev": condense(p.get("developer", ""), 55),
            "communes": condense(p.get("communes", ""), 55),
            "tech": clean_text(p.get("technology", "")),
            "mw": p.get("capacity_mw"),
            "bess_mw": p.get("bess_mw"),
            "capex": p.get("capex_musd"),
            "status": condense(p.get("status", ""), 115),
            "grid": condense(p.get("interconnection", ""), 95),
            "scope": p.get("scope", "regional"),
            "tier": clean_text(p.get("tier", "[LIT-SEIA]")),
            "src": reg.register_list(p.get("sources"), max_n=2),
        }
        for p in seia_raw.get("seia_projects", [])
    ]

    disambig = [
        {
            "project": clean_text(d.get("project", "")),
            "loc": clean_text(d.get("actual_location", "")),
            "src": [sid] if (sid := reg.add_url(d.get("source_url"))) is not None else [],
        }
        for d in seia_raw.get("geographic_disambiguation", [])
    ]

    grid_assets = [
        {
            "name": clean_text(g.get("asset_name", "")),
            "owner": condense(g.get("owner", ""), 55),
            "kv": clean_text(g.get("voltage_kv", "")),
            "mva": condense(g.get("capacity_mva", ""), 75),
            "status": condense(g.get("status", ""), 95),
            "dist_km": g.get("distance_to_site_km"),
            "tier": clean_text(g.get("tier", "[LIT-PUB]")),
            "src": reg.register_list(g.get("sources"), max_n=2),
        }
        for g in seia_raw.get("grid_assets", [])
    ]

    bio_out = [
        {
            "sci": clean_text(b.get("scientific_name", "")),
            "es": clean_text(b.get("common_name_es", "")),
            "taxon": clean_text(b.get("taxon", "")),
            "rce": clean_text(b.get("mma_rce_status", "")),
            "iucn": clean_text(b.get("iucn_status", "")),
            "decree": clean_text(b.get("special_decree", "")),
            "pas": condense(b.get("seia_pas_trigger", ""), 95),
            "likely": condense(b.get("site_likelihood", ""), 95),
            "tier": clean_text(b.get("tier", "[LIT-SEIA]")),
        }
        for b in dossier.get("biodiversity_watchlist", [])
    ]

    minerals_out = [
        {
            "commodity": clean_text(m.get("commodity", "")),
            "setting": condense(m.get("geological_setting", ""), 140),
            "regional": condense(m.get("regional_evidence", ""), 260),
            "status": condense(m.get("site_status", ""), 165),
            "tier": clean_text(m.get("tier", "[LIT-MIN]")),
            "src": reg.register_list(m.get("sources"), max_n=2),
        }
        for m in dossier.get("mineral_matrix", [])
    ]

    reg_raw = dossier.get("regulatory_checklist", {})
    regimes_out = [
        {
            "regime": clean_text(r.get("regime", "")),
            "statute": condense(r.get("statute", ""), 115),
            "auth": condense(r.get("authority", ""), 65),
            "trigger": condense(r.get("threshold_or_trigger", ""), 170),
            "site": condense(r.get("site_applicability", ""), 195),
            "tier": clean_text(r.get("tier", "[LIT-LAW]")),
            "src": reg.register_list(r.get("sources"), max_n=2),
        }
        for r in reg_raw.get("regimes", [])
    ]

    cross_out = [
        {
            "id": x["id"],
            "type": x.get("type", ""),
            "sev": x.get("severity", "medium"),
            "domains": x.get("domains", []),
            "title_es": clean_text(x["title_es"]),
            "title_en": clean_text(x["title_en"]),
            "body_es": condense(x["analysis_es"], 440),
            "body_en": condense(x["analysis_en"], 440),
            "res_es": condense(x["resolution_path_es"], 220),
            "res_en": condense(x["resolution_path_en"], 220),
        }
        for x in dossier.get("cross_domain_synergies_and_conflicts", [])
    ]

    roadmap_out: dict[str, list[dict[str, Any]]] = {}
    for bucket, items in reg_raw.get("prioritized_action_roadmap", {}).items():
        roadmap_out[bucket] = [
            {
                "id": it["id"],
                "domains": it.get("domains", []),
                "es": clean_text(it["action_es"]),
                "en": clean_text(it["action_en"]),
                "det_es": condense(it.get("details_es", ""), 280),
                "det_en": condense(it.get("details_en") or ROADMAP_DETAILS_EN.get(it["id"], ""), 280),
            }
            for it in items
        ]

    compact = {
        "version": "rol443-v6",
        "audit": {
            "date": audit.get("audit_date_utc"),
            "cutoff": audit.get("legal_and_market_cutoff_utc"),
            "findings": audit.get("total_verified_key_findings", 43),
            "urls": audit.get("total_unique_verified_urls", 292),
            "disc_es": clean_text(audit.get("disclaimer_es", "")),
            "disc_en": clean_text(audit.get("disclaimer_en", "")),
        },
        "estate": {
            "name": baseline.get("name"),
            "rol": baseline.get("rol_sii"),
            "cmpc": baseline.get("codigo_cmpc"),
            "owner": baseline.get("propietario_sii_cmpc"),
            "survey": baseline.get("fecha_plano_cmpc"),
            "elev_m": baseline.get("elevation_range_m_asl"),
            "ha": baseline.get("land_use_official_cmpc_2023_ha"),
        },
        "sources": reg.entries,
        "themes": themes_out,
        "timeline": timeline_out,
        "seia_projects": seia_projects,
        "disambig": disambig,
        "grid_assets": grid_assets,
        "biodiversity": bio_out,
        "minerals": minerals_out,
        "regimes": regimes_out,
        "cross_domain": cross_out,
        "roadmap": roadmap_out,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(compact, ensure_ascii=False, separators=(",", ":"))
    OUT_PATH.write_text(raw, encoding="utf-8")

    kb = len(raw.encode("utf-8")) / 1024.0
    total_findings = sum(len(t["findings"]) for t in themes_out.values())
    print(f"Wrote {OUT_PATH.relative_to(ROOT)}: {kb:.1f} KB (unique sources embedded: {len(reg.entries)})")
    print(
        f"Counts -> themes: {len(themes_out)}, findings: {total_findings}, "
        f"timeline: {len(timeline_out)}, seia: {len(seia_projects)}, "
        f"grid: {len(grid_assets)}, bio: {len(bio_out)}, "
        f"minerals: {len(minerals_out)}, regimes: {len(regimes_out)}, "
        f"cross_domain: {len(cross_out)}, "
        f"roadmap: {sum(len(v) for v in roadmap_out.values())}"
    )


if __name__ == "__main__":
    main()
