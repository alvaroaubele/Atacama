// Hyper-Real 1:1 Metric Procedural 3D Asset Builders (World units: 1.0 = 1.0 km = 1,000 m)

export class GeomBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.ao = [];
  }
  addTri(a, b, c, na, nb, nc, aoA = 1.0, aoB = 1.0, aoC = 1.0) {
    if (!na) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      na = nb = nc = [nx / l, ny / l, nz / l];
    }
    this.pos.push(...a, ...b, ...c);
    this.norm.push(...na, ...nb, ...nc);
    this.ao.push(aoA, aoB, aoC);
  }
  addQuad(a, b, c, d, na, nb, nc, nd, aoA = 1, aoB = 1, aoC = 1, aoD = 1) {
    this.addTri(a, b, c, na, nb, nc, aoA, aoB, aoC);
    this.addTri(a, c, d, na, nc, nd, aoA, aoC, aoD);
  }
  addBox(cx, cy, cz, sx, sy, sz, aoBot = 0.72, aoTop = 1.0) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy, y1 = cy + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], null, null, null, null, aoBot, aoBot, aoTop, aoTop);
    this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], null, null, null, null, aoBot, aoBot, aoTop, aoTop);
    this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], null, null, null, null, aoBot, aoBot, aoTop, aoTop);
    this.addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], null, null, null, null, aoBot, aoBot, aoTop, aoTop);
    this.addQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], null, null, null, null, aoTop, aoTop, aoTop, aoTop);
    this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], null, null, null, null, aoBot, aoBot, aoBot, aoBot);
  }
  addGableRoof(cx, yBase, cz, sx, sy, sz, ridgeAlongX = true, hipInset = 0.0) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, yTop = yBase + sy;
    if (ridgeAlongX) {
      const rx0 = x0 + hipInset, rx1 = x1 - hipInset;
      const pL0 = [x0, yBase, z1], pR0 = [x1, yBase, z1], pL1 = [x0, yBase, z0], pR1 = [x1, yBase, z0];
      const rL = [rx0, yTop, cz], rR = [rx1, yTop, cz];
      this.addQuad(pL0, pR0, rR, rL, null, null, null, null, 0.85, 0.85, 1.0, 1.0);
      this.addQuad(pR1, pL1, rL, rR, null, null, null, null, 0.85, 0.85, 1.0, 1.0);
      this.addTri(pL1, pL0, rL, null, null, null, 0.82, 0.82, 1.0);
      this.addTri(pR0, pR1, rR, null, null, null, 0.82, 0.82, 1.0);
      // Soffit underside
      this.addQuad(pL0, pL1, pR1, pR0, [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0], 0.45, 0.45, 0.45, 0.45);
    } else {
      const rz0 = z0 + hipInset, rz1 = z1 - hipInset;
      const pF0 = [x0, yBase, z1], pF1 = [x1, yBase, z1], pB0 = [x0, yBase, z0], pB1 = [x1, yBase, z0];
      const rF = [cx, yTop, rz1], rB = [cx, yTop, rz0];
      this.addQuad(pB0, pF0, rF, rB, null, null, null, null, 0.85, 0.85, 1.0, 1.0);
      this.addQuad(pF1, pB1, rB, rF, null, null, null, null, 0.85, 0.85, 1.0, 1.0);
      this.addTri(pF0, pF1, rF, null, null, null, 0.82, 0.82, 1.0);
      this.addTri(pB1, pB0, rB, null, null, null, 0.82, 0.82, 1.0);
      this.addQuad(pB0, pB1, pF1, pF0, [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0], 0.45, 0.45, 0.45, 0.45);
    }
  }
  addCylinder(cx, y0, cz, r0, r1, h, segs = 16, capTop = true, capBot = false, aoBot = 0.78, aoTop = 1.0) {
    const y1 = y0 + h;
    const slope = (r0 - r1) / Math.max(h, 1e-5);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + c0 * r0, y0, cz + s0 * r0], p10 = [cx + c1 * r0, y0, cz + s1 * r0];
      const p01 = [cx + c0 * r1, y1, cz + s0 * r1], p11 = [cx + c1 * r1, y1, cz + s1 * r1];
      const n0 = [c0, slope, s0], n1 = [c1, slope, s1];
      const l0 = Math.hypot(...n0) || 1, l1 = Math.hypot(...n1) || 1;
      const nn0 = [n0[0] / l0, n0[1] / l0, n0[2] / l0], nn1 = [n1[0] / l1, n1[1] / l1, n1[2] / l1];
      this.addQuad(p00, p10, p11, p01, nn0, nn1, nn1, nn0, aoBot, aoBot, aoTop, aoTop);
      if (capTop && r1 > 1e-6) this.addTri([cx, y1, cz], p01, p11, [0, 1, 0], [0, 1, 0], [0, 1, 0], aoTop, aoTop, aoTop);
      if (capBot && r0 > 1e-6) this.addTri([cx, y0, cz], p10, p00, [0, -1, 0], [0, -1, 0], [0, -1, 0], aoBot, aoBot, aoBot);
    }
  }
  addStrut3(a, b, radius = 0.00025) {
    // Ultra-slender 3-sided prism strut for realistic steel lattice towers & catenary wires
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    const dir = [dx / len, dy / len, dz / len];
    const ref = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let ux = dir[1] * ref[2] - dir[2] * ref[1];
    let uy = dir[2] * ref[0] - dir[0] * ref[2];
    let uz = dir[0] * ref[1] - dir[1] * ref[0];
    const l = Math.hypot(ux, uy, uz) || 1;
    ux /= l; uy /= l; uz /= l;
    const vx = dir[1] * uz - dir[2] * uy;
    const vy = dir[2] * ux - dir[0] * uz;
    const vz = dir[0] * uy - dir[1] * ux;
    const rA = [], rB = [];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const ox = (Math.cos(ang) * ux + Math.sin(ang) * vx) * radius;
      const oy = (Math.cos(ang) * uy + Math.sin(ang) * vy) * radius;
      const oz = (Math.cos(ang) * uz + Math.sin(ang) * vz) * radius;
      rA.push([a[0] + ox, a[1] + oy, a[2] + oz]);
      rB.push([b[0] + ox, b[1] + oy, b[2] + oz]);
    }
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      this.addQuad(rA[i], rA[j], rB[j], rB[i]);
    }
  }
  addOrganicLobe(cx, cy, cz, rx, ry, rz, rings = 5, segs = 9, seed = 1.0) {
    const pts = [];
    for (let r = 0; r <= rings; r++) {
      const phi = (r / rings) * Math.PI;
      const row = [];
      for (let s = 0; s <= segs; s++) {
        const th = (s / segs) * Math.PI * 2;
        const bump =
          1.0 +
          0.18 * Math.sin(th * 3.0 + seed) * Math.sin(phi * 2.0) +
          0.11 * Math.cos(th * 5.0 - phi * 3.0 + seed * 1.7);
        const x = Math.sin(phi) * Math.cos(th) * rx * bump;
        const y = Math.cos(phi) * ry * bump;
        const z = Math.sin(phi) * Math.sin(th) * rz * bump;
        // Vertex-baked canopy AO: soft shaded underside (0.56) -> sunlit upper crown (1.0)
        const aoVal = 0.56 + 0.44 * (0.5 + 0.5 * Math.cos(phi));
        row.push([cx + x, cy + y, cz + z, x / rx, y / ry, z / rz, aoVal]);
      }
      pts.push(row);
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const p00 = pts[r][s], p10 = pts[r][s + 1], p01 = pts[r + 1][s], p11 = pts[r + 1][s + 1];
        const n = (p) => {
          const l = Math.hypot(p[3], p[4], p[5]) || 1;
          return [p[3] / l, p[4] / l, p[5] / l];
        };
        this.addQuad(
          [p00[0], p00[1], p00[2]],
          [p10[0], p10[1], p10[2]],
          [p11[0], p11[1], p11[2]],
          [p01[0], p01[1], p01[2]],
          n(p00), n(p10), n(p11), n(p01),
          p00[6], p10[6], p11[6], p01[6]
        );
      }
    }
  }
  build(gl) {
    const bP = gl.createBuffer(), bN = gl.createBuffer(), bA = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bN);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.norm), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bA);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.ao), gl.STATIC_DRAW);
    return { bP, bN, bA, count: this.pos.length / 3 };
  }
}

// =========================================================================
// Constants for True-to-Scale 2x66 kV Eiffel-Waist Lattice Pylons (38.5 m)
// =========================================================================
export const PYLON_YAW = 0.72;
export const PYLON_ARMS = [
  { y: 0.0235, span: 0.0048, halfW: 0.0013 },
  { y: 0.0285, span: 0.0056, halfW: 0.0012 },
  { y: 0.0335, span: 0.0044, halfW: 0.0011 },
];
export const PYLON_INSUL_LEN = 0.0014;
export const PYLON_PEAK_Y = 0.0385;

// Hub height of true 140m 6.6 MW class Wind Turbine (world km)
export const WTG_HUB_Y = 0.140;

export function buildAllHyperRealAssets(gl) {
  // 1. HYPER-REAL 140m 6.6 MW WIND TURBINE ASSEMBLY
  const wtgGravelPad = (() => {
    const g = new GeomBuilder();
    // Compact 36x28m crane hardstand with sloped embankment skirt down to -10m for ridge grounding
    const tw = 0.018, td = 0.014, bw = 0.024, bd = 0.019, yt = 0.0011, yb = -0.010, zc = 0.003;
    const t0 = [-tw, yt, -td + zc], t1 = [tw, yt, -td + zc], t2 = [tw, yt, td + zc], t3 = [-tw, yt, td + zc];
    const b0 = [-bw, yb, -bd + zc], b1 = [bw, yb, -bd + zc], b2 = [bw, yb, bd + zc], b3 = [-bw, yb, bd + zc];
    g.addQuad(t0, t3, t2, t1, [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], 0.96, 0.96, 0.96, 0.96);
    g.addQuad(b0, b1, t1, t0, null, null, null, null, 0.65, 0.65, 0.90, 0.90);
    g.addQuad(b1, b2, t2, t1, null, null, null, null, 0.65, 0.65, 0.90, 0.90);
    g.addQuad(b2, b3, t3, t2, null, null, null, null, 0.65, 0.65, 0.90, 0.90);
    g.addQuad(b3, b0, t0, t3, null, null, null, null, 0.65, 0.65, 0.90, 0.90);
    return g.build(gl);
  })();

  const wtgPlinth = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, -0.001, 0, 0.0105, 0.0085, 0.0024, 8, true, false, 0.72, 0.96);
    return g.build(gl);
  })();

  const wtgBaseDark = (() => {
    const g = new GeomBuilder();
    // Steel transition flange + service door + nacelle cooling louvers + met-mast
    g.addCylinder(0, 0.0012, 0, 0.0033, 0.0030, 0.0020, 16, true, false, 0.65, 0.9);
    g.addBox(0, 0.0020, 0.0026, 0.0014, 0.0024, 0.0008, 0.55, 0.75);
    return g.build(gl);
  })();

  const wtgTower = (() => {
    const g = new GeomBuilder();
    // 3-section realistic tapered matte off-white monopole (5.2m -> 3.0m dia, 140m tall)
    g.addCylinder(0, 0.0028, 0, 0.00265, 0.00225, 0.046, 20, false, false, 0.78, 0.95);
    g.addCylinder(0, 0.0488, 0, 0.00225, 0.00188, 0.046, 20, false, false, 0.94, 0.98);
    g.addCylinder(0, 0.0948, 0, 0.00188, 0.00150, 0.0452, 20, true, false, 0.96, 1.0);
    return g.build(gl);
  })();

  const wtgNacelleBody = (() => {
    const g = new GeomBuilder();
    // Contoured streamlined nacelle housing along +Z (front) to -Z (rear)
    g.addBox(0, -0.0026, -0.0025, 0.0062, 0.0056, 0.0145, 0.80, 1.0);
    // Raised rear radiator cowl
    g.addBox(0, 0.0022, -0.0068, 0.0052, 0.0016, 0.0058, 0.85, 1.0);
    // Parabolic ogive nose spinner (+Z)
    const rings = 5, segs = 16, zStart = 0.0047, zLen = 0.0050, rBase = 0.0023;
    const pts = [];
    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const z = zStart + t * zLen;
      const rad = rBase * Math.sqrt(Math.max(0, 1.0 - t * t));
      const row = [];
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        row.push([Math.cos(a) * rad, Math.sin(a) * rad, z, Math.cos(a), Math.sin(a), 0.45 * t]);
      }
      pts.push(row);
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const p00 = pts[r][s], p10 = pts[r][s + 1], p01 = pts[r + 1][s], p11 = pts[r + 1][s + 1];
        const n = (p) => { const l = Math.hypot(p[3], p[4], p[5]) || 1; return [p[3] / l, p[4] / l, p[5] / l]; };
        g.addQuad([p00[0], p00[1], p00[2]], [p01[0], p01[1], p01[2]], [p11[0], p11[1], p11[2]], [p10[0], p10[1], p10[2]], n(p00), n(p01), n(p11), n(p10));
      }
    }
    return g.build(gl);
  })();

  const wtgNacelleDetail = (() => {
    const g = new GeomBuilder();
    // Dark rear intake louver + top anemometer met-mast
    g.addBox(0, -0.0018, -0.0099, 0.0046, 0.0038, 0.0005, 0.5, 0.65);
    g.addCylinder(0, 0.0036, -0.0080, 0.00018, 0.00012, 0.0028, 6, true, false);
    g.addBox(0, 0.0058, -0.0080, 0.0018, 0.0002, 0.0002, 0.8, 1.0);
    return g.build(gl);
  })();

  const wtgBeacon = (() => {
    const g = new GeomBuilder();
    g.addOrganicLobe(0, 0.0044, -0.0062, 0.00075, 0.00075, 0.00075, 4, 8, 0);
    return g.build(gl);
  })();

  // Twisted 82m NACA airfoil blade split into matte off-white body + red aviation warning tip
  function buildTwistedBlade(yMin, yMax) {
    const g = new GeomBuilder();
    const stations = [
      { y: 0.002, c: 0.0020, t: 0.0018, tw: 0.24, xOff: 0.0 },
      { y: 0.015, c: 0.0045, t: 0.0014, tw: 0.20, xOff: -0.0005 },
      { y: 0.036, c: 0.0034, t: 0.00095, tw: 0.12, xOff: -0.0004 },
      { y: 0.060, c: 0.0021, t: 0.00055, tw: 0.06, xOff: -0.0001 },
      { y: 0.072, c: 0.0014, t: 0.00038, tw: 0.04, xOff: 0.0 },
      { y: 0.082, c: 0.0007, t: 0.00022, tw: 0.02, xOff: 0.0001 },
    ];
    const ringAt = (s) => {
      const ct = Math.cos(s.tw), st = Math.sin(s.tw);
      const local = [
        [-s.c * 0.34, s.t * 0.5],
        [ s.c * 0.66, 0.0],
        [-s.c * 0.34, -s.t * 0.5],
        [-s.c * 0.52, 0.0],
      ];
      // Slight 3 deg upwind pre-cone along +Z
      const zPre = s.y * 0.045;
      return local.map(([lx, lz]) => [
        s.xOff + lx * ct - lz * st,
        s.y,
        zPre + lx * st + lz * ct,
      ]);
    };
    for (let i = 0; i < stations.length - 1; i++) {
      const s0 = stations[i], s1 = stations[i + 1];
      if (s1.y <= yMin || s0.y >= yMax) continue;
      const r0 = ringAt(s0), r1 = ringAt(s1);
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        g.addQuad(r0[k], r0[kn], r1[kn], r1[k]);
      }
    }
    return g.build(gl);
  }
  const wtgBladeWhite = buildTwistedBlade(0.0, 0.0725);
  const wtgBladeTipRed = buildTwistedBlade(0.0715, 0.083);

  const wtgShadowDisc = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, 0.0014, 0, 0.022, 0.022, 0.0004, 18, true, false);
    return g.build(gl);
  })();

  // 2. HYPER-REAL 38.5m 2x66 kV EIFFEL-WAIST LATTICE PYLON
  const pylonPad = (() => {
    const g = new GeomBuilder();
    // Compact 15x14m footing pad skirted down to -9m so 18.8 deg hillside towers never hover
    g.addBox(0, -0.009, 0, 0.015, 0.0102, 0.014, 0.70, 0.96);
    return g.build(gl);
  })();

  const pylonPiers = (() => {
    const g = new GeomBuilder();
    for (const sx of [-0.0034, 0.0034]) {
      for (const sz of [-0.0034, 0.0034]) {
        g.addBox(sx, -0.001, sz, 0.0013, 0.0026, 0.0013, 0.7, 0.95);
      }
    }
    return g.build(gl);
  })();

  const pylonSteel = (() => {
    const g = new GeomBuilder();
    const tiers = [
      { y: -0.001, w: 0.0035 },
      { y:  0.008, w: 0.0025 },
      { y:  0.018, w: 0.0017 },
      { y:  0.0235, w: 0.0013 },
      { y:  0.0285, w: 0.0012 },
      { y:  0.0335, w: 0.0011 },
    ];
    const corners = (t) => [[-t.w, t.y, -t.w], [t.w, t.y, -t.w], [t.w, t.y, t.w], [-t.w, t.y, t.w]];
    for (let i = 0; i < tiers.length - 1; i++) {
      const c0 = corners(tiers[i]), c1 = corners(tiers[i + 1]);
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        g.addStrut3(c0[k], c1[k], 0.00030);
        g.addStrut3(c1[k], c1[kn], 0.00020);
        g.addStrut3(c0[k], c1[kn], 0.00014);
        g.addStrut3(c0[kn], c1[k], 0.00014);
      }
    }
    const topC = corners(tiers[tiers.length - 1]);
    const peak = [0, PYLON_PEAK_Y, 0];
    for (let k = 0; k < 4; k++) g.addStrut3(topC[k], peak, 0.00022);

    // 3-tier double-circuit cantilevered lattice cross-arms
    for (const arm of PYLON_ARMS) {
      const tipL = [-arm.span, arm.y, 0], tipR = [arm.span, arm.y, 0];
      g.addStrut3([-arm.halfW, arm.y, -arm.halfW], tipL, 0.00022);
      g.addStrut3([-arm.halfW, arm.y,  arm.halfW], tipL, 0.00022);
      g.addStrut3([-arm.halfW, arm.y + 0.0024, 0], tipL, 0.00018);
      g.addStrut3([ arm.halfW, arm.y, -arm.halfW], tipR, 0.00022);
      g.addStrut3([ arm.halfW, arm.y,  arm.halfW], tipR, 0.00022);
      g.addStrut3([ arm.halfW, arm.y + 0.0024, 0], tipR, 0.00018);
    }
    return g.build(gl);
  })();

  const pylonInsulators = (() => {
    const g = new GeomBuilder();
    for (const arm of PYLON_ARMS) {
      g.addCylinder(-arm.span, arm.y - PYLON_INSUL_LEN, 0, 0.00024, 0.00024, PYLON_INSUL_LEN, 6, true, true);
      g.addCylinder( arm.span, arm.y - PYLON_INSUL_LEN, 0, 0.00024, 0.00024, PYLON_INSUL_LEN, 6, true, true);
    }
    return g.build(gl);
  })();

  const aviationBall = (() => {
    const g = new GeomBuilder();
    g.addOrganicLobe(0, 0, 0, 0.0007, 0.0007, 0.0007, 4, 8, 0);
    return g.build(gl);
  })();

  // 3. TERRAIN-GROUNDED CHILEAN CASCO DE FUNDO (3 independent sub-assemblies preventing 7.3° slope clipping!)
  const cascoMainPad = (() => {
    const g = new GeomBuilder();
    g.addBox(0.000, -0.0055, -0.009, 0.048, 0.0067, 0.014, 0.72, 0.96);
    g.addBox(-0.017, -0.0055, 0.011, 0.014, 0.0067, 0.036, 0.72, 0.96);
    return g.build(gl);
  })();
  const cascoMainAdobe = (() => {
    const g = new GeomBuilder();
    g.addBox(0.000, 0.0012, -0.009, 0.044, 0.0040, 0.010, 0.76, 1.0);
    g.addBox(-0.017, 0.0012, 0.011, 0.010, 0.0040, 0.033, 0.76, 1.0);
    return g.build(gl);
  })();
  const cascoMainTimber = (() => {
    const g = new GeomBuilder();
    g.addBox(0.001, 0.0012, -0.0034, 0.040, 0.0036, 0.0008, 0.45, 0.55);
    g.addBox(-0.0114, 0.0012, 0.012, 0.0008, 0.0036, 0.028, 0.45, 0.55);
    for (let i = 0; i < 9; i++) {
      g.addBox(-0.018 + i * 0.0046, 0.0012, -0.0016, 0.00038, 0.0037, 0.00038, 0.6, 0.8);
    }
    for (let i = 0; i < 6; i++) {
      g.addBox(-0.0096, 0.0012, 0.002 + i * 0.0048, 0.00038, 0.0037, 0.00038, 0.6, 0.8);
    }
    return g.build(gl);
  })();
  const cascoMainRoof = (() => {
    const g = new GeomBuilder();
    g.addGableRoof(0.000, 0.0050, -0.008, 0.048, 0.0024, 0.0145, true, 0.003);
    g.addGableRoof(-0.016, 0.0050, 0.011, 0.0145, 0.0024, 0.037, false, 0.003);
    return g.build(gl);
  })();

  const cascoCottagePad = (() => {
    const g = new GeomBuilder();
    g.addBox(0, -0.0055, 0, 0.022, 0.0067, 0.013, 0.72, 0.96);
    return g.build(gl);
  })();
  const cascoCottageAdobe = (() => {
    const g = new GeomBuilder();
    g.addBox(0, 0.0012, 0, 0.018, 0.0034, 0.0095, 0.76, 1.0);
    return g.build(gl);
  })();
  const cascoCottageRoof = (() => {
    const g = new GeomBuilder();
    g.addGableRoof(0, 0.0045, 0, 0.021, 0.0020, 0.0125, true, 0.002);
    return g.build(gl);
  })();

  const cascoGalponPad = (() => {
    const g = new GeomBuilder();
    g.addBox(0, -0.0055, 0, 0.018, 0.0067, 0.036, 0.72, 0.96);
    return g.build(gl);
  })();
  const cascoGalponTimber = (() => {
    const g = new GeomBuilder();
    g.addBox(0, 0.0012, 0, 0.014, 0.0056, 0.032, 0.70, 0.95);
    return g.build(gl);
  })();
  const cascoGalponRoof = (() => {
    const g = new GeomBuilder();
    g.addGableRoof(0, 0.0067, 0, 0.0168, 0.0026, 0.035, false, 0.0);
    return g.build(gl);
  })();

  // 4. INSTANCED BOSQUE MAULINO MULTI-LOBE NATIVE CROWN (Vertex-Baked AO)
  const maulinoCrown = (() => {
    const g = new GeomBuilder();
    g.addOrganicLobe( 0.0000, 0.0065,  0.0000, 0.0078, 0.0062, 0.0075, 5, 9, 1.2);
    g.addOrganicLobe( 0.0048, 0.0055, -0.0032, 0.0060, 0.0050, 0.0058, 4, 8, 2.9);
    g.addOrganicLobe(-0.0044, 0.0058,  0.0036, 0.0058, 0.0048, 0.0060, 4, 8, 4.7);
    g.addOrganicLobe( 0.0012, 0.0085,  0.0018, 0.0050, 0.0044, 0.0048, 4, 8, 6.1);
    return g.build(gl);
  })();

  // 5. GROUNDED TRANQUE PANTANILLOS RESERVOIR (105x32 m + Downslope Dam Berm + Deep Shore Collar)
  const pondRadiusAt = (a) => 1.0 + 0.11 * Math.sin(a * 3.0 + 0.4) + 0.06 * Math.cos(a * 2.0 - 0.5);
  const POND_RX = 0.052, POND_RZ = 0.017;

  const pondWater = (() => {
    const pos = [], shore = [];
    const segs = 36;
    const rings = [0.0, 0.48, 0.82, 1.0];
    const shVals = [1.0, 0.85, 0.38, 0.0];
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const m0 = pondRadiusAt(a0), m1 = pondRadiusAt(a1);
        const rIn = rings[r], rOut = rings[r + 1];
        const p00 = [Math.cos(a0) * POND_RX * m0 * rIn,  0, Math.sin(a0) * POND_RZ * m0 * rIn];
        const p10 = [Math.cos(a1) * POND_RX * m1 * rIn,  0, Math.sin(a1) * POND_RZ * m1 * rIn];
        const p01 = [Math.cos(a0) * POND_RX * m0 * rOut, 0, Math.sin(a0) * POND_RZ * m0 * rOut];
        const p11 = [Math.cos(a1) * POND_RX * m1 * rOut, 0, Math.sin(a1) * POND_RZ * m1 * rOut];
        pos.push(...p00, ...p01, ...p11, ...p00, ...p11, ...p10);
        shore.push(shVals[r], shVals[r + 1], shVals[r + 1], shVals[r], shVals[r + 1], shVals[r]);
      }
    }
    const bP = gl.createBuffer(), bS = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bS); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shore), gl.STATIC_DRAW);
    return { bP, bS, count: pos.length / 3 };
  })();

  const pondShoreCollar = (() => {
    const g = new GeomBuilder();
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const m0 = pondRadiusAt(a0), m1 = pondRadiusAt(a1);
      const in0 = [Math.cos(a0) * POND_RX * m0 * 0.96, -0.0005, Math.sin(a0) * POND_RZ * m0 * 0.96];
      const in1 = [Math.cos(a1) * POND_RX * m1 * 0.96, -0.0005, Math.sin(a1) * POND_RZ * m1 * 0.96];
      const rim0 = [Math.cos(a0) * POND_RX * m0 * 1.12, 0.0006, Math.sin(a0) * POND_RZ * m0 * 1.12];
      const rim1 = [Math.cos(a1) * POND_RX * m1 * 1.12, 0.0006, Math.sin(a1) * POND_RZ * m1 * 1.12];
      const toe0 = [Math.cos(a0) * POND_RX * m0 * 1.32, -0.0150, Math.sin(a0) * POND_RZ * m0 * 1.32];
      const toe1 = [Math.cos(a1) * POND_RX * m1 * 1.32, -0.0150, Math.sin(a1) * POND_RZ * m1 * 1.32];
      g.addQuad(in0, rim0, rim1, in1, null, null, null, null, 0.55, 0.85, 0.85, 0.55);
      g.addQuad(rim0, toe0, toe1, rim1, null, null, null, null, 0.85, 0.55, 0.55, 0.85);
    }
    return g.build(gl);
  })();

  const pondDamBerm = (() => {
    // Earthen embankment dam berm along the DOWNSLOPE southern-west outlet arc (+0.05pi..+1.05pi)
    const g = new GeomBuilder();
    const segs = 18;
    for (let i = 0; i < segs; i++) {
      const a0 = Math.PI * 0.05 + (i / segs) * Math.PI * 1.00;
      const a1 = Math.PI * 0.05 + ((i + 1) / segs) * Math.PI * 1.00;
      const m0 = pondRadiusAt(a0), m1 = pondRadiusAt(a1);
      const rIn = 1.03, rCrest = 1.15, rToe = 1.42;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const pI0 = [c0 * POND_RX * m0 * rIn,    0.0005, s0 * POND_RZ * m0 * rIn];
      const pI1 = [c1 * POND_RX * m1 * rIn,    0.0005, s1 * POND_RZ * m1 * rIn];
      const pC0 = [c0 * POND_RX * m0 * rCrest, 0.0026, s0 * POND_RZ * m0 * rCrest];
      const pC1 = [c1 * POND_RX * m1 * rCrest, 0.0026, s1 * POND_RZ * m1 * rCrest];
      const pT0 = [c0 * POND_RX * m0 * rToe,  -0.0160, s0 * POND_RZ * m0 * rToe];
      const pT1 = [c1 * POND_RX * m1 * rToe,  -0.0160, s1 * POND_RZ * m1 * rToe];
      g.addQuad(pI0, pC0, pC1, pI1, null, null, null, null, 0.72, 1.0, 1.0, 0.72);
      g.addQuad(pC0, pT0, pT1, pC1, null, null, null, null, 1.0, 0.65, 0.65, 1.0);
    }
    return g.build(gl);
  })();

  // 6. DOWNWIND HELICAL AERODYNAMIC TURBINE NEAR-WAKE PLUME (550 m NNW expansion cone)
  const wtgWakeCone = (() => {
    const pos = [], norm = [], uv = [];
    const rSegs = 18, aSegs = 10;
    const L = 0.55, R0 = 0.080, R1 = 0.135;
    for (let a = 0; a < aSegs; a++) {
      const s0 = a / aSegs, s1 = (a + 1) / aSegs;
      const z0 = -s0 * L, z1 = -s1 * L;
      const rad0 = R0 + (R1 - R0) * s0, rad1 = R0 + (R1 - R0) * s1;
      for (let i = 0; i < rSegs; i++) {
        const t0 = i / rSegs, t1 = (i + 1) / rSegs;
        const a0 = t0 * Math.PI * 2, a1 = t1 * Math.PI * 2;
        const c0 = Math.cos(a0), sn0 = Math.sin(a0), c1 = Math.cos(a1), sn1 = Math.sin(a1);
        const p00 = [c0 * rad0, sn0 * rad0, z0], p10 = [c1 * rad0, sn1 * rad0, z0];
        const p01 = [c0 * rad1, sn0 * rad1, z1], p11 = [c1 * rad1, sn1 * rad1, z1];
        pos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
        norm.push(c0, sn0, 0, c1, sn1, 0, c1, sn1, 0, c0, sn0, 0, c1, sn1, 0, c0, sn0, 0);
        uv.push(t0, s0, t1, s0, t1, s1, t0, s0, t1, s1, t0, s1);
      }
    }
    const bP = gl.createBuffer(), bN = gl.createBuffer(), bU = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bU); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    return { bP, bN, bU, count: pos.length / 3 };
  })();

  // 7. SLIM CADASTRE CORNER SURVEY POST (9 m x 2 m refined proportion at 1.0x relief)
  const surveyPost = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, -0.002, 0, 0.0010, 0.0008, 0.009, 6, true, false);
    return g.build(gl);
  })();

  return {
    wtgGravelPad,
    wtgPlinth,
    wtgBaseDark,
    wtgTower,
    wtgNacelleBody,
    wtgNacelleDetail,
    wtgBeacon,
    wtgBladeWhite,
    wtgBladeTipRed,
    wtgShadowDisc,
    pylonPad,
    pylonPiers,
    pylonSteel,
    pylonInsulators,
    aviationBall,
    cascoMainPad,
    cascoMainAdobe,
    cascoMainTimber,
    cascoMainRoof,
    cascoCottagePad,
    cascoCottageAdobe,
    cascoCottageRoof,
    cascoGalponPad,
    cascoGalponTimber,
    cascoGalponRoof,
    maulinoCrown,
    pondWater,
    pondShoreCollar,
    pondDamBerm,
    wtgWakeCone,
    surveyPost,
  };
}

// Seed 125 authentic coastal native crowns inside official Qb watershed canyons (matched to dark pine basemap)
export function buildBosqueMaulinoInstances() {
  const palette = [
    [0.13, 0.24, 0.11],
    [0.16, 0.26, 0.12],
    [0.12, 0.22, 0.10],
    [0.19, 0.28, 0.14],
    [0.15, 0.24, 0.11],
  ];
  const out = [];
  function seed(cLat, cLon, count, spreadLat, spreadLon, seedOffset) {
    for (let i = 0; i < count; i++) {
      const h1 = Math.sin((i + seedOffset) * 12.9898) * 43758.5453;
      const h2 = Math.sin((i + seedOffset) * 78.233) * 43758.5453;
      const h3 = Math.sin((i + seedOffset) * 37.719) * 43758.5453;
      const r1 = h1 - Math.floor(h1), r2 = h2 - Math.floor(h2), r3 = h3 - Math.floor(h3);
      const ang = r1 * Math.PI * 2;
      const rad = Math.pow(r2, 0.62);
      const tint = palette[i % palette.length];
      out.push({
        lat: cLat + Math.cos(ang) * rad * spreadLat,
        lon: cLon + Math.sin(ang) * rad * spreadLon,
        scale: 0.58 + r3 * 0.52,
        rotY: ang,
        tint,
      });
    }
  }
  seed(-35.452500, -72.326000, 32, 0.0018, 0.0022, 11);  // Upper Purapel riparian gallery
  seed(-35.455500, -72.317500, 38, 0.0024, 0.0018, 57);  // Central Qb (29.9 ha) native ravine
  seed(-35.462800, -72.326500, 35, 0.0022, 0.0025, 113); // SW Qb (41.3 ha) watershed canyon
  seed(-35.441800, -72.319200, 20, 0.0016, 0.0016, 179); // North Qb (16.2 ha) ravine near L-30-M
  return out;
}
