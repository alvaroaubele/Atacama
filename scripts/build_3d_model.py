#!/usr/bin/env python3
"""
Fundo Pantanillos — Master KML, 3D OBJ Terrain Mesh & WebGL2 Data Bundle Builder.

Generates:
  1. data/fundo_pantanillos_master.kml — Multi-folder Google Earth / QGIS KML fusing our
     verified ~1,109 ha operational envelope, U. de Chile 392 ha exclusion, 12 master pins,
     2x66 kV steel lattice line (TWR-N1..N4) + 330m setback corridor, wind ridges, geology
     lineaments, conservation zones, and official SEREMI Maule roads/hydrography.
  2. models/fundo_pantanillos_terrain.obj (+ .mtl + satellite texture) — Metric 3D terrain
     mesh directly importable into Blender, QGIS 3D, or MeshLab.
  3. models/pantanillos_3d_payload.json — Compact 96x96 real AWS Terrarium DEM heightfield
     + real Google Satellite 640x640 JPEG data URI + exact vector overlays for the self-contained
     WebGL2 interactive 3D viewer.
"""

from __future__ import annotations

import base64
import io
import json
import math
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Tuple
from xml.sax.saxutils import escape

import cv2
import numpy as np
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent.parent
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"

# Tightly calibrated 3D Estate Study Box (~7.26 km E-W x ~7.77 km N-S)
BBOX = {
    "lat_min": -35.474,
    "lat_max": -35.404,
    "lon_min": -72.368,
    "lon_max": -72.288,
}


def latlon_to_tile_xy(lat: float, lon: float, z: int) -> Tuple[float, float]:
    lat_rad = math.radians(lat)
    n = 2.0 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n
    return x, y


def fetch_bbox_raster(bbox: Dict[str, float], z: int, mode: str) -> np.ndarray:
    """Fetch AWS Terrarium DEM (float32 meters) or Google Satellite RGB over exact bbox."""
    x0, y0 = latlon_to_tile_xy(bbox["lat_max"], bbox["lon_min"], z)
    x1, y1 = latlon_to_tile_xy(bbox["lat_min"], bbox["lon_max"], z)
    tx0, tx1 = int(math.floor(x0)), int(math.floor(x1))
    ty0, ty1 = int(math.floor(y0)), int(math.floor(y1))
    wt, ht = tx1 - tx0 + 1, ty1 - ty0 + 1

    if mode == "dem":
        canvas = np.zeros((ht * 256, wt * 256), dtype=np.float32)
    else:
        canvas = np.zeros((ht * 256, wt * 256, 3), dtype=np.uint8)

    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            if mode == "dem":
                url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png"
            else:
                url = f"https://mt{(tx + ty) % 4}.google.com/vt/lyrs=s&x={tx}&y={ty}&z={z}"
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=12) as r:
                arr = np.array(Image.open(io.BytesIO(r.read())).convert("RGB"))
            ox, oy = (tx - tx0) * 256, (ty - ty0) * 256
            if mode == "dem":
                f = arr.astype(np.float32)
                canvas[oy : oy + 256, ox : ox + 256] = (f[:, :, 0] * 256.0 + f[:, :, 1] + f[:, :, 2] / 256.0) - 32768.0
            else:
                canvas[oy : oy + 256, ox : ox + 256] = arr

    px0 = max(0, int(round((x0 - tx0) * 256)))
    py0 = max(0, int(round((y0 - ty0) * 256)))
    px1 = min(canvas.shape[1], int(round((x1 - tx0) * 256)))
    py1 = min(canvas.shape[0], int(round((y1 - ty0) * 256)))
    return canvas[py0:py1, px0:px1]


def build_buffer_polygon(p_start: Tuple[float, float], p_end: Tuple[float, float], half_width_m: float = 330.0) -> List[List[float]]:
    """Build an approximate rectangular WGS84 setback buffer polygon around a line segment."""
    lat_m = 111132.0
    lon_m = 111320.0 * math.cos(math.radians((p_start[0] + p_end[0]) / 2.0))
    dx = (p_end[1] - p_start[1]) * lon_m
    dy = (p_end[0] - p_start[0]) * lat_m
    length = math.hypot(dx, dy) + 1e-9
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    # Extend 280m NW to show projected corridor passing PK-12
    s_lat = p_start[0] - (uy * 280.0) / lat_m
    s_lon = p_start[1] - (ux * 280.0) / lon_m
    e_lat = p_end[0] + (uy * 180.0) / lat_m
    e_lon = p_end[1] + (ux * 180.0) / lon_m
    dlat = (ny * half_width_m) / lat_m
    dlon = (nx * half_width_m) / lon_m
    return [
        [round(s_lat + dlat, 6), round(s_lon + dlon, 6)],
        [round(e_lat + dlat, 6), round(e_lon + dlon, 6)],
        [round(e_lat - dlat, 6), round(e_lon - dlon, 6)],
        [round(s_lat - dlat, 6), round(s_lon - dlon, 6)],
        [round(s_lat + dlat, 6), round(s_lon + dlon, 6)],
    ]


def write_master_kml(
    cadastre: Dict[str, Any],
    synthesis: Dict[str, Any],
    seremi: Dict[str, Any],
    towers: List[Dict[str, Any]],
    setback_poly: List[List[float]],
    out_path: Path,
) -> None:
    def coords_str(pts: List[List[float]], alt: float = 0.0) -> str:
        return " ".join(f"{p[1]:.6f},{p[0]:.6f},{alt:.1f}" for p in pts)

    def poly_pm(name: str, desc: str, pts: List[List[float]], style: str) -> str:
        ring = pts if pts[0] == pts[-1] else pts + [pts[0]]
        return f"""      <Placemark>
        <name>{escape(name)}</name>
        <description>{escape(desc)}</description>
        <styleUrl>#{style}</styleUrl>
        <Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>{coords_str(ring)}</coordinates></LinearRing></outerBoundaryIs></Polygon>
      </Placemark>"""

    def line_pm(name: str, desc: str, pts: List[List[float]], style: str) -> str:
        return f"""      <Placemark>
        <name>{escape(name)}</name>
        <description>{escape(desc)}</description>
        <styleUrl>#{style}</styleUrl>
        <LineString><tessellate>1</tessellate><coordinates>{coords_str(pts)}</coordinates></LineString>
      </Placemark>"""

    def point_pm(name: str, desc: str, lat: float, lon: float, style: str) -> str:
        return f"""      <Placemark>
        <name>{escape(name)}</name>
        <description>{escape(desc)}</description>
        <styleUrl>#{style}</styleUrl>
        <Point><coordinates>{lon:.6f},{lat:.6f},0</coordinates></Point>
      </Placemark>"""

    sp = cadastre["estimated_subpolygons_wgs84"]
    f_bounds = [
        poly_pm("Fundo Pantanillos - South Block (~645.7 ha, Est.)", "Operational estimate south of Ruta L-30-M pending CBR Constitucion title survey.", sp["south_block_wgs84"], "polyCyan"),
        poly_pm("Fundo Pantanillos - North Block (~463.2 ha, Est.)", "Operational estimate north of Ruta L-30-M pending CBR Constitucion title survey.", sp["north_block_wgs84"], "polyGold"),
        poly_pm("Estacion Experimental Dr. Justo Pastor Leon (U. de Chile, 392 ha official)", "Excluded 1978 Leon family donation to Universidad de Chile.", sp["excluded_uchile_station_wgs84"], "polyGreen"),
        point_pm("Ruta L-30-M Aligned X-Crossing", "Primary unified North-South estate crossing on paved Ruta L-30-M.", -35.4419, -72.3314, "ptCyan"),
    ]

    f_wind = [
        line_pm("Active 2x66 kV Lattice Line (TWR-N1..N4, 1,384 m @ 140.1 deg SE)", "Brand-new Nueva Linea 2x66 kV Nueva Nirivilo-Constitucion (DE 104-168/2025) caught inside North Block.", [[t["lat"], t["lon"]] for t in towers], "lineOrange"),
        poly_pm("330 m Turbine Fall-Zone Setback Corridor (66 kV Line)", "Mandatory 1.5x tip-height HV fall-zone exclusion buffer; sterilizes PK-12 (41.5 m offset) while PK-11 stays clear (465 m NE).", setback_poly, "polyRed"),
        line_pm("Z1 On-Estate Wind Spine (PK-05 to PK-08, Rank #1)", "538-543 m ASL, TPI 37-41 m, orthogonal to SSE dominant wind (~26.4 MW).", [[-35.458293, -72.324715], [-35.461229, -72.318020]], "lineCyan"),
        line_pm("Z4 North Block Wind Crest (PK-12 to PK-11, Rank #4)", "500-514 m ASL; PK-11 clear of 66 kV setback, PK-12 constrained.", [[-35.424020, -72.324950], [-35.422350, -72.319050]], "lineGold"),
    ]
    for t in towers:
        f_wind.append(point_pm(t["id"], t["desc"], t["lat"], t["lon"], "ptOrange"))

    f_pins = []
    for p in synthesis["master_verified_pins"]:
        st = "ptCyan"
        if "wind" in p["domain"]:
            st = "ptOrange"
        elif "erosion" in p["domain"]:
            st = "ptRed"
        elif "heritage" in p["domain"] or "eco" in p["domain"]:
            st = "ptGreen"
        f_pins.append(point_pm(f"{p['id']} - {p['name']}", f"{p['evidence_tier']} | {p['verified_summary']}", p["lat"], p["lon"], st))

    f_geo = [
        line_pm("Conjugate NE-SW Structural Lineament (La Pitra - Saddle)", "Regional Coastal Batholith structural valley trend.", [[-35.468, -72.346], [-35.4438, -72.3333], [-35.418, -72.315]], "linePurple"),
        line_pm("Conjugate NW-SE Structural Lineament (San Ramon - Purapel)", "NW-SE lineament intersecting the Pantanillos saddle.", [[-35.415, -72.362], [-35.4438, -72.3333], [-35.462, -72.310]], "linePurple"),
    ]

    f_seremi = []
    for feat in seremi.get("layers", {}).get("roads", []):
        geom = feat.get("geometry", {})
        props = feat.get("properties", {})
        rname = str(props.get("ROL") or props.get("NOMBRE") or props.get("NOM_RUTA") or "Ruta Maule")
        gtype = geom.get("type")
        if gtype == "LineString":
            pts = [[c[1], c[0]] for c in geom["coordinates"]]
            f_seremi.append(line_pm(f"SEREMI Road: {rname}", json.dumps(props, ensure_ascii=False), pts, "lineWhite"))
        elif gtype == "MultiLineString":
            for seg in geom["coordinates"]:
                pts = [[c[1], c[0]] for c in seg]
                f_seremi.append(line_pm(f"SEREMI Road: {rname}", json.dumps(props, ensure_ascii=False), pts, "lineWhite"))
    for feat in seremi.get("layers", {}).get("hydro", []):
        geom = feat.get("geometry", {})
        props = feat.get("properties", {})
        hname = str(props.get("NOMBRE") or props.get("NOM_CAUCE") or "Cauce Maule")
        gtype = geom.get("type")
        if gtype == "LineString":
            pts = [[c[1], c[0]] for c in geom["coordinates"]]
            f_seremi.append(line_pm(f"SEREMI Hydro: {hname}", json.dumps(props, ensure_ascii=False), pts, "lineBlue"))
        elif gtype == "MultiLineString":
            for seg in geom["coordinates"]:
                pts = [[c[1], c[0]] for c in seg]
                f_seremi.append(line_pm(f"SEREMI Hydro: {hname}", json.dumps(props, ensure_ascii=False), pts, "lineBlue"))

    kml = f"""<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Fundo Pantanillos (~1,109 ha) - Multi-Disciplinary GIS Master Layer Pack</name>
    <description>Generated by Antigravity SOTA Geospatial Swarm. Operational polygons are satellite/historical estimates pending official CBR Constitucion &amp; SII Roles verification. Official roads/hydrography sourced from SEREMI7_ADMIN Maule.</description>
    <Style id="polyCyan"><LineStyle><color>ffffff00</color><width>2.5</width></LineStyle><PolyStyle><color>33ffff00</color></PolyStyle></Style>
    <Style id="polyGold"><LineStyle><color>ff00c8ff</color><width>2.5</width></LineStyle><PolyStyle><color>3300c8ff</color></PolyStyle></Style>
    <Style id="polyGreen"><LineStyle><color>ff66ff66</color><width>2.2</width></LineStyle><PolyStyle><color>2e66ff66</color></PolyStyle></Style>
    <Style id="polyRed"><LineStyle><color>ff3333ff</color><width>2.2</width></LineStyle><PolyStyle><color>403333ff</color></PolyStyle></Style>
    <Style id="lineOrange"><LineStyle><color>ff0088ff</color><width>3.5</width></LineStyle></Style>
    <Style id="lineCyan"><LineStyle><color>ffffff00</color><width>3.5</width></LineStyle></Style>
    <Style id="lineGold"><LineStyle><color>ff00ddff</color><width>3.5</width></LineStyle></Style>
    <Style id="linePurple"><LineStyle><color>ffff66cc</color><width>2.5</width></LineStyle></Style>
    <Style id="lineWhite"><LineStyle><color>ccffffff</color><width>2.0</width></LineStyle></Style>
    <Style id="lineBlue"><LineStyle><color>ffffaa33</color><width>2.0</width></LineStyle></Style>
    <Style id="ptCyan"><IconStyle><color>ffffff00</color><scale>1.1</scale></IconStyle></Style>
    <Style id="ptOrange"><IconStyle><color>ff0099ff</color><scale>1.1</scale></IconStyle></Style>
    <Style id="ptRed"><IconStyle><color>ff3333ff</color><scale>1.1</scale></IconStyle></Style>
    <Style id="ptGreen"><IconStyle><color>ff55ee77</color><scale>1.1</scale></IconStyle></Style>
    <Folder><name>01_Cadastre_Operational_Boundaries</name>
{chr(10).join(f_bounds)}
    </Folder>
    <Folder><name>02_Wind_Corridors_and_66kV_Transmission</name>
{chr(10).join(f_wind)}
    </Folder>
    <Folder><name>03_Master_12_Verified_Pins</name>
{chr(10).join(f_pins)}
    </Folder>
    <Folder><name>04_Geology_Structural_Lineaments</name>
{chr(10).join(f_geo)}
    </Folder>
    <Folder><name>05_Official_SEREMI_Maule_Roads_and_Hydrography</name>
{chr(10).join(f_seremi)}
    </Folder>
  </Document>
</kml>
"""
    out_path.write_text(kml, encoding="utf-8")


def write_obj_mesh(dem_grid: np.ndarray, sat_img: Image.Image, out_dir: Path) -> None:
    """Export real metric 3D OBJ + MTL + satellite texture for Blender / QGIS / MeshLab."""
    out_dir.mkdir(parents=True, exist_ok=True)
    rows, cols = dem_grid.shape
    lat_mid = (BBOX["lat_min"] + BBOX["lat_max"]) / 2.0
    width_m = (BBOX["lon_max"] - BBOX["lon_min"]) * 111320.0 * math.cos(math.radians(lat_mid))
    depth_m = (BBOX["lat_max"] - BBOX["lat_min"]) * 111132.0

    tex_name = "fundo_pantanillos_satellite.jpg"
    sat_img.save(out_dir / tex_name, quality=88)

    mtl_name = "fundo_pantanillos_terrain.mtl"
    (out_dir / mtl_name).write_text(
        f"newmtl terrain_sat\nKa 0.25 0.25 0.25\nKd 1.0 1.0 1.0\nKs 0.05 0.05 0.05\nmap_Kd {tex_name}\n"
    )

    lines = [
        "# Fundo Pantanillos 3D Metric Terrain Mesh (AWS Terrarium DEM + Google Satellite)",
        f"# Width={width_m:.1f}m (E-W), Depth={depth_m:.1f}m (N-S), Elev={dem_grid.min():.1f}..{dem_grid.max():.1f}m ASL",
        f"mtllib {mtl_name}",
        "usemtl terrain_sat",
    ]
    z_min = float(dem_grid.min())
    for r in range(rows):
        v_coord = r / (rows - 1)
        z_world = (v_coord - 0.5) * depth_m  # North (-depth/2) to South (+depth/2)
        for c in range(cols):
            u_coord = c / (cols - 1)
            x_world = (u_coord - 0.5) * width_m
            y_world = float(dem_grid[r, c]) - z_min
            lines.append(f"v {x_world:.2f} {y_world:.2f} {z_world:.2f}")
    for r in range(rows):
        vt_v = 1.0 - r / (rows - 1)
        for c in range(cols):
            vt_u = c / (cols - 1)
            lines.append(f"vt {vt_u:.5f} {vt_v:.5f}")
    for r in range(rows - 1):
        for c in range(cols - 1):
            i0 = r * cols + c + 1
            i1 = i0 + 1
            i2 = (r + 1) * cols + c + 1
            i3 = i2 + 1
            lines.append(f"f {i0}/{i0} {i2}/{i2} {i1}/{i1}")
            lines.append(f"f {i1}/{i1} {i2}/{i2} {i3}/{i3}")

    (out_dir / "fundo_pantanillos_terrain.obj").write_text("\n".join(lines))


def main() -> None:
    cadastre = json.loads((BASE_DIR / "discoveries" / "cadastre" / "report.json").read_text())
    synthesis = json.loads((BASE_DIR / "discoveries" / "verified_synthesis.json").read_text())
    seremi = json.loads((BASE_DIR / "data" / "seremi_maule_vectors.geojson").read_text())

    towers = [
        {"id": "TWR-N1", "lat": -35.42525, "lon": -72.32275, "desc": "2x66 kV 4-leg concrete footing pad (255.6 m SE of PK-12, INSIDE North Block)"},
        {"id": "TWR-N2", "lat": -35.42705, "lon": -72.32090, "desc": "2x66 kV 4-leg footing pad (357.6 m ENE of ECO-01, INSIDE North Block)"},
        {"id": "TWR-N3", "lat": -35.43065, "lon": -72.31720, "desc": "Erected 4-leg steel lattice HV pylon (103.8 m SE of 39 deg scarp, INSIDE North Block)"},
        {"id": "TWR-N4", "lat": -35.43480, "lon": -72.31295, "desc": "Erected double-cross-arm HV pylon (INSIDE North Block SE flank)"},
    ]
    setback_poly = build_buffer_polygon((towers[0]["lat"], towers[0]["lon"]), (towers[-1]["lat"], towers[-1]["lon"]), 330.0)

    # 1. Master KML
    kml_path = BASE_DIR / "data" / "fundo_pantanillos_master.kml"
    write_master_kml(cadastre, synthesis, seremi, towers, setback_poly, kml_path)
    print(f"Wrote KML: {kml_path} ({kml_path.stat().st_size} bytes)")

    # 2. Fetch live DEM (z13) and Google Satellite (z14) over exact BBOX
    dem_raw = fetch_bbox_raster(BBOX, z=13, mode="dem")
    sat_raw = fetch_bbox_raster(BBOX, z=14, mode="sat")
    dem_smooth = cv2.GaussianBlur(dem_raw, (3, 3), 0.7)

    # 3. Export 128x128 metric 3D OBJ + 1024x1024 satellite texture
    dem_128 = cv2.resize(dem_smooth, (128, 128), interpolation=cv2.INTER_AREA)
    sat_1024 = Image.fromarray(sat_raw).resize((1024, 1024), Image.Resampling.LANCZOS)
    write_obj_mesh(dem_128, sat_1024, BASE_DIR / "models")
    print("Wrote 3D OBJ/MTL/JPG mesh to models/")

    # 4. Build compact WebGL2 payload (96x96 DEM int16 + 640x640 real Google Satellite JPEG base64)
    grid_n = 96
    dem_96 = cv2.resize(dem_smooth, (grid_n, grid_n), interpolation=cv2.INTER_AREA)
    dem_min = float(np.min(dem_96))
    dem_max = float(np.max(dem_96))
    # Quantize heightfield to uint16 (0..65535 -> 0.01 m precision!) encoded as base64 (18 KB!)
    q_u16 = np.clip(np.round((dem_96 - dem_min) / (dem_max - dem_min + 1e-6) * 65535.0), 0, 65535).astype("<u2")
    dem_b64 = base64.b64encode(q_u16.tobytes()).decode("ascii")

    # Real Google Satellite 512x512 crisp JPEG (~42 KB)
    sat_512 = Image.fromarray(sat_raw).resize((512, 512), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    sat_512.save(buf, format="JPEG", quality=74, optimize=True)
    sat_b64 = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

    # Compact SEREMI road & hydro polylines clipped tightly to BBOX
    def extract_lines(feats: List[Dict[str, Any]], stride: int = 8) -> List[List[List[float]]]:
        out_l = []
        pad = 0.008
        def _keep(lat: float, lon: float) -> bool:
            return (BBOX["lat_min"] - pad <= lat <= BBOX["lat_max"] + pad) and (BBOX["lon_min"] - pad <= lon <= BBOX["lon_max"] + pad)
        for f in feats:
            g = f.get("geometry", {})
            segs = [g["coordinates"]] if g.get("type") == "LineString" else (g["coordinates"] if g.get("type") == "MultiLineString" else [])
            for seg in segs:
                clipped = [[round(c[1], 5), round(c[0], 5)] for c in seg if _keep(c[1], c[0])]
                if len(clipped) >= 2:
                    pts = clipped[::stride]
                    if pts[-1] != clipped[-1]:
                        pts.append(clipped[-1])
                    if len(pts) >= 2:
                        out_l.append(pts)
        return out_l

    lat_mid = (BBOX["lat_min"] + BBOX["lat_max"]) / 2.0
    width_m = round((BBOX["lon_max"] - BBOX["lon_min"]) * 111320.0 * math.cos(math.radians(lat_mid)), 1)
    depth_m = round((BBOX["lat_max"] - BBOX["lat_min"]) * 111132.0, 1)

    payload = {
        "bbox": BBOX,
        "width_m": width_m,
        "depth_m": depth_m,
        "grid_n": grid_n,
        "dem_min_m": round(dem_min, 1),
        "dem_max_m": round(dem_max, 1),
        "dem_u16_b64": dem_b64,
        "sat_jpeg_uri": sat_b64,
        "polygons": cadastre["estimated_subpolygons_wgs84"],
        "setback_66kv_poly": setback_poly,
        "towers_66kv": towers,
        "turbines_on_estate": [
            {"id": "WTG-Z1A", "lat": -35.4576, "lon": -72.3270, "zone": "Z1 South-Central", "hub_m": 140},
            {"id": "WTG-Z1B", "lat": -35.4583, "lon": -72.3247, "zone": "Z1 PK-05 (543 m)", "hub_m": 140},
            {"id": "WTG-Z1C", "lat": -35.4598, "lon": -72.3214, "zone": "Z1 Mid-Spine", "hub_m": 140},
            {"id": "WTG-Z1D", "lat": -35.4612, "lon": -72.3180, "zone": "Z1 PK-08 (538 m)", "hub_m": 140},
            {"id": "WTG-Z4A", "lat": -35.4224, "lon": -72.3191, "zone": "Z4 PK-11 (514 m, Clear)", "hub_m": 140},
            {"id": "WTG-Z4B", "lat": -35.4216, "lon": -72.3156, "zone": "Z4 NE Shoulder", "hub_m": 140},
        ],
        "faults": [
            {"name": "NE-SW Conjugate Lineament", "pts": [[-35.468, -72.346], [-35.4438, -72.3333], [-35.418, -72.315]]},
            {"name": "NW-SE Conjugate Lineament", "pts": [[-35.415, -72.362], [-35.4438, -72.3333], [-35.462, -72.310]]},
        ],
        "seremi_roads": extract_lines(seremi.get("layers", {}).get("roads", [])),
        "seremi_hydro": extract_lines(seremi.get("layers", {}).get("hydro", [])),
        "pins": [
            {
                "id": p["id"],
                "domain": p["domain"],
                "name": p["name"],
                "lat": p["lat"],
                "lon": p["lon"],
                "maps_url": p["google_maps_url"],
                "tier": p["evidence_tier"],
                "summary": p["verified_summary"],
            }
            for p in synthesis["master_verified_pins"]
        ],
    }

    p_path = BASE_DIR / "models" / "pantanillos_3d_payload.json"
    p_path.write_text(json.dumps(payload))
    print(f"Wrote WebGL2 payload: {p_path} ({p_path.stat().st_size / 1024:.1f} KB; sat={len(sat_b64)/1024:.1f} KB, dem={len(dem_b64)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
