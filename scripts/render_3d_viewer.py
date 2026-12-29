#!/usr/bin/env python3
"""Inject models/pantanillos_3d_payload.json into viewer/template.html -> viewer/index.html."""

from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
tpl = (BASE / "viewer" / "template.html").read_text(encoding="utf-8")
payload = (BASE / "models" / "pantanillos_3d_payload.json").read_text(encoding="utf-8")
out = tpl.replace("__PAYLOAD_JSON__", payload)
dest = BASE / "viewer" / "index.html"
dest.write_text(out, encoding="utf-8")
print(f"Built standalone 3D viewer: {dest} ({dest.stat().st_size / 1024:.1f} KB)")
