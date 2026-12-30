import {
  buildAllHyperRealAssets,
  buildBosqueMaulinoInstances,
  PYLON_ARMS,
  PYLON_INSUL_LEN,
  PYLON_PEAK_Y,
  PYLON_YAW,
  WTG_HUB_Y,
  GeomBuilder,
} from './pbr_assets.js';
import {
  getLayerLegendHTML,
  PIN_META_EXTRA,
  PIN_SHORT_LABELS,
  PIN_TRANSLATIONS_ES,
  renderGlossaryHTML,
  TOUR_STEPS,
  UI_COPY,
} from './family_tour.js';
import { createResearchLibraryController } from './research_library.js';

export function startPbrViewer(PAYLOAD, satUrl, demAoUrl, rodalesUrl = null, researchDataOrUrl = null) {
  const N = PAYLOAD.grid_n; // 256
  const W_KM = PAYLOAD.width_m / 1000.0;
  const D_KM = PAYLOAD.depth_m / 1000.0;
  const DEM_MIN = PAYLOAD.dem_min_m;
  const DEM_MAX = PAYLOAD.dem_max_m;
  const BBOX = PAYLOAD.bbox;

  const DEM = new Float32Array(N * N);
  const AO = new Float32Array(N * N);
  const SLOPE_DEG = new Float32Array(N * N);
  const CONCAVITY = new Float32Array(N * N);
  const TPI_450 = new Float32Array(N * N);
  const WIND_SPD = new Float32Array(N * N);
  const WIND_VX = new Float32Array(N * N);
  const WIND_VZ = new Float32Array(N * N);

  function latLonToUV(lat, lon) {
    return [
      (lon - BBOX.lon_min) / (BBOX.lon_max - BBOX.lon_min),
      (BBOX.lat_max - lat) / (BBOX.lat_max - BBOX.lat_min),
    ];
  }
  function sampleGrid(arr, u, v) {
    const fc = Math.max(0, Math.min(N - 1.001, u * (N - 1)));
    const fr = Math.max(0, Math.min(N - 1.001, v * (N - 1)));
    const c0 = Math.floor(fc), r0 = Math.floor(fr);
    const tx = fc - c0, ty = fr - r0;
    const h00 = arr[r0 * N + c0], h10 = arr[r0 * N + c0 + 1];
    const h01 = arr[(r0 + 1) * N + c0], h11 = arr[(r0 + 1) * N + c0 + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
  }
  const sampleElevM = (u, v) => sampleGrid(DEM, u, v);
  const elevToWorldY = (elevM, ex) => ((elevM - DEM_MIN) / 1000.0) * ex;
  function latLonToWorld(lat, lon, ex, yOffsetKm = 0) {
    const [u, v] = latLonToUV(lat, lon);
    return [(u - 0.5) * W_KM, elevToWorldY(sampleElevM(u, v), ex) + yOffsetKm, (v - 0.5) * D_KM];
  }
  function buildGeoCirclePts(lat, lon, radiusM, segs = 64) {
    const dLat = radiusM / 110946.0;
    const dLon = radiusM / (111320.0 * Math.cos((lat * Math.PI) / 180.0));
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([lat + Math.sin(a) * dLat, lon + Math.cos(a) * dLon]);
    }
    return pts;
  }
  function buildCapsule330m(towers, radiusM = 120) {
    if (!towers || towers.length < 2) return [];
    const a = towers[0], b = towers[towers.length - 1];
    const midLat = (a.lat + b.lat) * 0.5;
    const mPerLat = 110946.0;
    const mPerLon = 111320.0 * Math.cos((midLat * Math.PI) / 180.0);
    const dx = (b.lon - a.lon) * mPerLon;
    const dy = (b.lat - a.lat) * mPerLat;
    const baseAng = Math.atan2(dy, dx);
    const pts = [];
    const arcSegs = 14;
    for (let i = 0; i <= arcSegs; i++) {
      const ang = baseAng + Math.PI * 0.5 + (i / arcSegs) * Math.PI;
      pts.push([a.lat + (Math.sin(ang) * radiusM) / mPerLat, a.lon + (Math.cos(ang) * radiusM) / mPerLon]);
    }
    for (let i = 0; i <= arcSegs; i++) {
      const ang = baseAng - Math.PI * 0.5 + (i / arcSegs) * Math.PI;
      pts.push([b.lat + (Math.sin(ang) * radiusM) / mPerLat, b.lon + (Math.cos(ang) * radiusM) / mPerLon]);
    }
    return pts;
  }
  function corridorYaw(towers) {
    if (!towers || towers.length < 2) return PYLON_YAW;
    const a = towers[0], b = towers[towers.length - 1];
    const [ua, va] = latLonToUV(a.lat, a.lon);
    const [ub, vb] = latLonToUV(b.lat, b.lon);
    const dx = (ub - ua) * W_KM, dz = (vb - va) * D_KM;
    return Math.atan2(dx, dz);
  }
  const OFFICIAL_RING = PAYLOAD.polygons.official_rol443_6_wgs84 || PAYLOAD.polygons.south_block_wgs84;
  const LAT_YAW = corridorYaw(PAYLOAD.towers_66kv);
  const EXT_TOWERS = PAYLOAD.towers_ext_66kv || [];
  const EXT_YAW = corridorYaw(EXT_TOWERS);
  const CAPSULE_LAT = buildCapsule330m(PAYLOAD.towers_66kv, 120);
  const CAPSULE_EXT = EXT_TOWERS.length >= 2 ? buildCapsule330m(EXT_TOWERS, 330) : [];

  // =========================================================================
  // 1. Matrix Math
  // =========================================================================
  const M4 = {
    identity: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    mul(a, b) {
      const o = new Float32Array(16);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
        }
      }
      return o;
    },
    perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    },
    lookAt(eye, ctr, up) {
      let zx = eye[0] - ctr[0], zy = eye[1] - ctr[1], zz = eye[2] - ctr[2];
      let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      let yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
        1,
      ]);
    },
    invert(m) {
      const o = new Float32Array(16);
      const a00=m[0],a01=m[1],a02=m[2],a03=m[3], a10=m[4],a11=m[5],a12=m[6],a13=m[7];
      const a20=m[8],a21=m[9],a22=m[10],a23=m[11], a30=m[12],a31=m[13],a32=m[14],a33=m[15];
      const b00=a00*a11-a01*a10, b01=a00*a12-a02*a10, b02=a00*a13-a03*a10;
      const b03=a01*a12-a02*a11, b04=a01*a13-a03*a11, b05=a02*a13-a03*a12;
      const b06=a20*a31-a21*a30, b07=a20*a32-a22*a30, b08=a20*a33-a23*a30;
      const b09=a21*a32-a22*a31, b10=a21*a33-a23*a31, b11=a22*a33-a23*a32;
      let det = b00*b11 - b01*b10 + b02*b09 + b03*b08 - b04*b07 + b05*b06;
      if (!det) return M4.identity();
      det = 1.0 / det;
      o[0]=(a11*b11-a12*b10+a13*b09)*det; o[1]=(a02*b10-a01*b11-a03*b09)*det;
      o[2]=(a31*b05-a32*b04+a33*b03)*det; o[3]=(a22*b04-a21*b05-a23*b03)*det;
      o[4]=(a12*b08-a10*b11-a13*b07)*det; o[5]=(a00*b11-a02*b08+a03*b07)*det;
      o[6]=(a32*b02-a30*b05-a33*b01)*det; o[7]=(a20*b05-a22*b02+a23*b01)*det;
      o[8]=(a10*b10-a11*b08+a13*b06)*det; o[9]=(a01*b08-a00*b10-a03*b06)*det;
      o[10]=(a30*b04-a31*b02+a33*b00)*det; o[11]=(a21*b02-a20*b04-a23*b00)*det;
      o[12]=(a11*b07-a10*b09-a12*b06)*det; o[13]=(a00*b09-a01*b07+a02*b06)*det;
      o[14]=(a31*b01-a30*b03-a32*b00)*det; o[15]=(a20*b03-a21*b01+a22*b00)*det;
      return o;
    },
    trs(tx, ty, tz, rotY, rotZ, sx, sy, sz) {
      const cy = Math.cos(rotY), syr = Math.sin(rotY);
      const cz = Math.cos(rotZ), szr = Math.sin(rotZ);
      return new Float32Array([
        cy * cz * sx, szr * sx, -syr * cz * sx, 0,
        -cy * szr * sy, cz * sy, syr * szr * sy, 0,
        syr * sz, 0, cy * sz, 0,
        tx, ty, tz, 1,
      ]);
    },
  };

  // =========================================================================
  // 2. WebGL2 Context & Hyper-Real Shader Suite
  // =========================================================================
  const canvas = document.getElementById('glCanvas');
  const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) {
    document.getElementById('loadingBadge').innerHTML =
      '<div class="loading-box"><strong style="color:#fda4af">WebGL2 is required for the 3D Digital Twin.</strong></div>';
    throw new Error('WebGL2 unavailable');
  }
  const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
  const maxAniso = anisoExt ? Math.min(16, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(src);
      throw new Error('Shader compile error: ' + gl.getShaderInfoLog(s));
    }
    return s;
  }
  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
    return p;
  }

  const GLSL_ATMO_COMMON = `
    vec3 acesFilm(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }
    vec3 toSRGB(vec3 lin) {
      return pow(max(lin, 0.0), vec3(1.0 / 2.2));
    }
    vec3 evalSkyColor(vec3 dir, vec3 sunDir, float sunElev01) {
      vec3 d = normalize(dir);
      float y = max(d.y, 0.0);
      vec3 zenithGold = vec3(0.05, 0.14, 0.36);
      vec3 zenithDay  = vec3(0.08, 0.28, 0.66);
      vec3 midGold    = vec3(0.20, 0.34, 0.56);
      vec3 midDay     = vec3(0.26, 0.52, 0.84);
      vec3 horizGold  = vec3(0.92, 0.56, 0.34);
      vec3 horizDay   = vec3(0.66, 0.81, 0.95);
      float dayT = smoothstep(0.08, 0.55, sunElev01);
      vec3 zenithCol = mix(zenithGold, zenithDay, dayT);
      vec3 midCol    = mix(midGold, midDay, dayT);
      vec3 horizCol  = mix(horizGold, horizDay, dayT);
      vec3 sky = mix(midCol, zenithCol, smoothstep(0.06, 0.42, y));
      sky = mix(sky, horizCol, pow(1.0 - y, 6.2));
      float band = exp(-abs(d.y) * 20.0);
      vec3 bandTint = mix(vec3(1.18, 0.58, 0.26), vec3(0.76, 0.88, 0.98), dayT);
      sky = mix(sky, bandTint, band * 0.45);
      float mu = max(dot(d, normalize(sunDir)), 0.0);
      float mieHalo = pow(mu, 11.0) * mix(0.82, 0.25, dayT);
      float mieCore = pow(mu, 110.0) * 1.35;
      vec3 sunTint = mix(vec3(1.55, 0.78, 0.36), vec3(1.25, 1.18, 1.05), dayT);
      sky += sunTint * (mieHalo + mieCore);
      if (d.y > 0.03) {
        vec2 cUV = d.xz / (d.y + 0.14) * 1.45;
        float w1 = sin(cUV.x * 2.2 + cUV.y * 1.4) * cos(cUV.y * 2.8 - cUV.x * 1.1);
        float w2 = sin(cUV.x * 5.4 - cUV.y * 3.9) * 0.45;
        float cloud = smoothstep(0.28, 0.86, 0.5 + 0.36 * w1 + 0.24 * w2) * smoothstep(0.03, 0.18, d.y) * (1.0 - smoothstep(0.45, 0.88, d.y));
        vec3 cloudCol = mix(vec3(1.10, 0.70, 0.48), vec3(0.96, 0.98, 1.0), dayT);
        sky = mix(sky, cloudCol, cloud * 0.28);
      }
      if (d.y < 0.0) {
        vec3 floorCol = mix(vec3(0.09, 0.12, 0.18), vec3(0.14, 0.20, 0.28), dayT);
        sky = mix(horizCol * 0.62, floorCol, smoothstep(0.0, -0.18, d.y));
      }
      return sky;
    }
  `;

  // 2A. Physical Sky Dome
  const progSky = createProgram(`#version 300 es
    out vec2 vNDC;
    void main() {
      vec2 p[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
      vNDC = p[gl_VertexID];
      gl_Position = vec4(vNDC, 0.9999, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    in vec2 vNDC;
    uniform mat4 uInvVP;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform float uSunElev01;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}
    void main() {
      vec4 wFar = uInvVP * vec4(vNDC, 1.0, 1.0);
      vec3 rayDir = normalize(wFar.xyz / wFar.w - uCamPos);
      vec3 sky = evalSkyColor(rayDir, uSunDir, uSunElev01);
      float mu = dot(rayDir, normalize(uSunDir));
      float disc = smoothstep(0.99935, 0.99975, mu) * smoothstep(-0.02, 0.04, rayDir.y);
      sky += vec3(3.5, 2.8, 2.1) * disc;
      fragColor = vec4(toSRGB(acesFilm(sky)), 1.0);
    }
  `);

  // 2B. Hyper-Real Terrain PBR + 16-Step Heightfield Raymarched Cast Shadows + Slope Micro-Detail + Contours
  const progTerrain = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec2 aUV;
    layout(location = 3) in float aAO;
    layout(location = 4) in float aElev01;
    uniform mat4 uMVP;
    out vec2 vUV;
    out vec3 vNorm;
    out vec3 vPos;
    out float vAO;
    out float vElev01;
    void main() {
      vUV = aUV; vNorm = aNorm; vPos = aPos; vAO = aAO; vElev01 = aElev01;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform sampler2D uTex;
    uniform sampler2D uDemTex;
    uniform vec2 uTerrainSizeKm;
    uniform float uElevSpanKm;
    uniform float uDemMinM;
    uniform float uDemMaxM;
    uniform float uShowContours;
    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform float uSunElev01;
    uniform float uIsPhotoMode;
    in vec2 vUV;
    in vec3 vNorm;
    in vec3 vPos;
    in float vAO;
    in float vElev01;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                 mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float ign(vec2 fc) {
      return fract(52.9829189 * fract(dot(fc, vec2(0.06711056, 0.00583715))));
    }
    float fetchDemH01(ivec2 ij) {
      ij = clamp(ij, ivec2(0), ivec2(255));
      vec2 rg = texelFetch(uDemTex, ij, 0).rg;
      return (rg.r * 65280.0 + rg.g * 255.0) / 65535.0;
    }
    float sampleDemBilinear01(vec2 uv) {
      vec2 p = clamp(uv, 0.0, 1.0) * 255.0;
      ivec2 i0 = ivec2(floor(p));
      vec2 f = fract(p);
      return mix(
        mix(fetchDemH01(i0), fetchDemH01(i0 + ivec2(1, 0)), f.x),
        mix(fetchDemH01(i0 + ivec2(0, 1)), fetchDemH01(i0 + ivec2(1, 1)), f.x),
        f.y
      );
    }
    float raymarchTerrainShadow(vec2 uv, float h01, vec3 L, float NdotL) {
      if (NdotL <= 0.005 || L.y <= 0.025) return 0.0;
      vec3 stepDir = vec3(L.x / uTerrainSizeKm.x, L.z / uTerrainSizeKm.y, L.y / max(uElevSpanKm, 0.05));
      float jitter = ign(gl_FragCoord.xy);
      float tMax = min(1.65, 1.08 / max(stepDir.z, 0.15));
      float shadow = 1.0;
      for (int i = 0; i < 16; i++) {
        float f = (float(i) + jitter) / 16.0;
        float t = mix(0.016, tMax, f * f);
        vec2 sUV = uv + stepDir.xy * t;
        if (sUV.x < 0.0 || sUV.x > 1.0 || sUV.y < 0.0 || sUV.y > 1.0) break;
        float rayH = h01 + stepDir.z * t;
        if (rayH > 1.05) break;
        float terrH = (i < 6) ? sampleDemBilinear01(sUV) : fetchDemH01(ivec2(clamp(sUV * 255.0 + 0.5, 0.0, 255.0)));
        float penumbra = clamp(14.0 * (rayH - terrH) / max(t, 0.045), 0.0, 1.0);
        shadow = min(shadow, penumbra);
        if (shadow < 0.02) return 0.0;
      }
      return smoothstep(0.0, 1.0, shadow);
    }

    void main() {
      vec3 srgbTex = texture(uTex, vUV).rgb;
      vec3 albedo = pow(max(srgbTex, 0.001), vec3(2.2));
      vec3 N0 = normalize(vNorm);
      vec3 V = normalize(uCamPos - vPos);
      vec3 L = normalize(uSunDir);
      float camDist = length(uCamPos - vPos);

      // Slope-aware granite / maicillo & forest canopy micro-relief (keeps flat roads crisp)
      float detailFade = 1.0 - smoothstep(1.8, 9.5, camDist);
      float slope01 = clamp((1.0 - N0.y) * 3.8, 0.0, 1.0);
      float bareMaicillo = smoothstep(0.11, 0.34, albedo.r) * (1.0 - smoothstep(0.01, 0.09, albedo.g - albedo.r));
      float rockMask = clamp(slope01 * 0.72 + bareMaicillo * 0.62, 0.0, 1.0) * detailFade * uIsPhotoMode;
      float forestMask = smoothstep(0.008, 0.065, albedo.g - albedo.r) * (1.0 - slope01 * 0.45) * detailFade * uIsPhotoMode;

      vec2 wp = vPos.xz;
      float n1 = vnoise(wp * 65.0);
      float n2 = vnoise(wp * 210.0);
      float nx = (vnoise(wp * 65.0 + vec2(0.14, 0.0)) - n1) * 0.6 + (vnoise(wp * 210.0 + vec2(0.09, 0.0)) - n2) * 0.4;
      float nz = (vnoise(wp * 65.0 + vec2(0.0, 0.14)) - n1) * 0.6 + (vnoise(wp * 210.0 + vec2(0.0, 0.09)) - n2) * 0.4;
      float microAmp = 0.42 * rockMask + 0.22 * forestMask;
      vec3 N = normalize(N0 + vec3(nx * microAmp, 0.0, nz * microAmp));

      // Subtle micro-albedo grain on steep slopes & canopy
      albedo *= (1.0 + (n2 - 0.5) * (0.12 * rockMask + 0.08 * forestMask));

      vec3 sunCol = mix(vec3(2.08, 1.48, 0.96), vec3(1.88, 1.80, 1.68), smoothstep(0.08, 0.58, uSunElev01));
      vec3 skyAmb = mix(vec3(0.26, 0.35, 0.52), vec3(0.36, 0.50, 0.70), smoothstep(0.08, 0.58, uSunElev01));
      vec3 gndBounce = mix(vec3(0.18, 0.14, 0.10), vec3(0.16, 0.18, 0.14), smoothstep(0.08, 0.58, uSunElev01));

      float NdotL = max(dot(N, L), 0.0);
      float castShadow = raymarchTerrainShadow(vUV, vElev01, L, max(dot(N0, L), 0.0));
      float shadowVis = mix(0.20, 1.0, castShadow);

      float shadowOcc = mix(vAO, pow(vAO, 1.4), 1.0 - NdotL * shadowVis);
      vec3 direct = sunCol * NdotL * shadowVis * mix(0.48, 1.0, vAO);
      vec3 ambient = mix(gndBounce, skyAmb, 0.5 + 0.5 * N.y) * shadowOcc * 0.96;

      vec3 H = normalize(L + V);
      float NdotH = max(dot(N, H), 0.0);
      float specStr = (0.03 + 0.10 * bareMaicillo + 0.05 * slope01) * uIsPhotoMode;
      vec3 specular = sunCol * pow(NdotH, 32.0) * specStr * NdotL * shadowVis * vAO;

      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
      vec3 rim = skyAmb * fresnel * 0.20 * vAO;

      vec3 col = albedo * (ambient + direct) + specular + rim;

      // Optional crisp screen-space anti-aliased 10m / 50m topographic contours
      if (uShowContours > 0.5) {
        float elevM = mix(uDemMinM, uDemMaxM, vElev01);
        float w10 = max(fwidth(elevM * 0.1), 1e-4);
        float w50 = max(fwidth(elevM * 0.02), 1e-4);
        float d10 = abs(fract(elevM * 0.1 - 0.5) - 0.5) / w10;
        float d50 = abs(fract(elevM * 0.02 - 0.5) - 0.5) / w50;
        float c10 = (1.0 - smoothstep(0.0, 1.25, d10)) * 0.16;
        float c50 = (1.0 - smoothstep(0.0, 1.55, d50)) * 0.38;
        float cFade = 1.0 - smoothstep(4.5, 11.5, camDist);
        vec3 cInk = mix(vec3(0.95, 0.92, 0.84), vec3(0.05, 0.07, 0.09), smoothstep(0.14, 0.40, dot(albedo, vec3(0.3, 0.6, 0.1))));
        col = mix(col, cInk, clamp(c10 + c50, 0.0, 0.42) * cFade);
      }

      // Height-aware coastal aerial perspective & valley mist
      vec3 viewDir = normalize(vPos - uCamPos);
      vec3 fogCol = evalSkyColor(vec3(viewDir.x, max(viewDir.y, 0.015), viewDir.z), uSunDir, uSunElev01);
      float distFog = 1.0 - exp(-max(camDist - 4.0, 0.0) * 0.038);
      float valleyMist = smoothstep(0.26, 0.0, vElev01) * (1.0 - exp(-camDist * 0.085)) * mix(0.28, 0.12, smoothstep(0.1, 0.6, uSunElev01));
      col = mix(col, fogCol, clamp(distFog * 0.64 + valleyMist, 0.0, 0.70));

      fragColor = vec4(toSRGB(acesFilm(col)), 1.0);
    }
  `);

  // 2C. Geological Pedestal Skirt Shader (Batolito Costero + Spheroidal Maicillo Corestones)
  const progSkirt = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in float aDepth;
    uniform mat4 uMVP;
    out vec3 vPos; out vec3 vNorm; out float vDepth;
    void main() {
      vPos = aPos; vNorm = aNorm; vDepth = aDepth;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform vec3 uSunDir; uniform vec3 uCamPos; uniform float uSunElev01;
    in vec3 vPos; in vec3 vNorm; in float vDepth;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}
    void main() {
      float wave = 0.03 * sin(vPos.x * 2.4 + vPos.z * 1.9) + 0.015 * sin(vPos.x * 7.1 - vPos.z * 5.3);
      float d = clamp(vDepth + wave, 0.0, 1.0);
      vec3 topSoil  = vec3(0.09, 0.07, 0.045);
      vec3 maicillo = vec3(0.30, 0.20, 0.11);
      vec3 granite  = vec3(0.11, 0.125, 0.15);
      vec3 deepBed  = vec3(0.055, 0.065, 0.085);
      vec3 rock = mix(topSoil, maicillo, smoothstep(0.0, 0.08, d));
      rock = mix(rock, granite, smoothstep(0.14, 0.36, d));
      rock = mix(rock, deepBed, smoothstep(0.58, 1.0, d));
      // Subtle Ollier Zone 4 granite corestones embedded inside the maicillo band
      float coreBand = smoothstep(0.08, 0.16, d) * (1.0 - smoothstep(0.24, 0.34, d));
      float corestone = smoothstep(0.74, 0.90, sin(vPos.x * 11.0 + vPos.z * 9.0) * cos(vPos.y * 28.0));
      rock = mix(rock, granite * 0.85, coreBand * corestone * 0.65);
      rock *= (0.93 + 0.07 * sin(vPos.y * 55.0 + vPos.x * 3.0));

      vec3 N = normalize(vNorm); vec3 L = normalize(uSunDir);
      vec3 sunCol = mix(vec3(1.6, 1.0, 0.65), vec3(1.4, 1.35, 1.28), smoothstep(0.08, 0.58, uSunElev01));
      vec3 col = rock * (vec3(0.28, 0.34, 0.44) * (1.0 - 0.45 * vDepth) + sunCol * max(dot(N, L), 0.0) * 0.72);
      fragColor = vec4(toSRGB(acesFilm(col)), 1.0);
    }
  `);

  // 2D. PBR 3D Asset Shader (supports per-vertex AO)
  const progPBR = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in float aAO;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    out vec3 vNorm; out vec3 vWorldPos; out float vAO;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(mat3(uModel) * aNorm);
      vAO = aAO;
      gl_Position = uMVP * wp;
    }
  `, `#version 300 es
    precision highp float;
    uniform vec4 uColor;
    uniform vec3 uSunDir; uniform vec3 uCamPos; uniform float uSunElev01;
    uniform float uRoughness; uniform float uMetallic; uniform float uEmissive;
    in vec3 vNorm; in vec3 vWorldPos; in float vAO;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}
    void main() {
      vec3 base = pow(max(uColor.rgb, 0.001), vec3(2.2));
      vec3 N = normalize(vNorm);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      vec3 H = normalize(L + V);
      vec3 sunCol = mix(vec3(2.05, 1.28, 0.76), vec3(1.85, 1.80, 1.70), smoothstep(0.08, 0.58, uSunElev01));
      vec3 skyAmb = mix(vec3(0.30, 0.38, 0.54), vec3(0.40, 0.54, 0.72), smoothstep(0.08, 0.58, uSunElev01));
      vec3 gndBounce = vec3(0.16, 0.14, 0.11);
      float NdotL = max(dot(N, L), 0.0);
      float NdotH = max(dot(N, H), 0.0);
      float NdotV = max(dot(N, V), 0.0);
      float shininess = mix(96.0, 8.0, uRoughness);
      vec3 F0 = mix(vec3(0.04), base, uMetallic);
      vec3 F = F0 + (1.0 - F0) * pow(1.0 - NdotV, 4.0);
      vec3 diff = base * (1.0 - uMetallic * 0.72) * (mix(gndBounce, skyAmb, 0.5 + 0.5 * N.y) * vAO + sunCol * NdotL * mix(0.55, 1.0, vAO));
      vec3 spec = sunCol * pow(NdotH, shininess) * F * (0.45 + 1.4 * (1.0 - uRoughness)) * (0.25 + 0.75 * NdotL) * vAO;
      vec3 envRefl = evalSkyColor(reflect(-V, N), uSunDir, uSunElev01) * F * (1.0 - uRoughness) * 0.55 * vAO;
      vec3 col = mix(diff + spec + envRefl, base * 2.1, uEmissive);
      float camDist = length(uCamPos - vWorldPos);
      vec3 viewDir = normalize(vWorldPos - uCamPos);
      vec3 fogCol = evalSkyColor(vec3(viewDir.x, max(viewDir.y, 0.015), viewDir.z), uSunDir, uSunElev01);
      float distFog = (1.0 - exp(-max(camDist - 4.2, 0.0) * 0.036)) * 0.52;
      col = mix(col, fogCol, distFog * (1.0 - uEmissive * 0.6));
      fragColor = vec4(toSRGB(acesFilm(col)), uColor.a);
    }
  `);

  // 2E. Instanced Bosque Maulino Foliage Shader (115 native trees in 1 single draw call!)
  const progInstForest = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in float aAO;
    layout(location = 3) in vec4 aInstPosScale; // xyz = world pos, w = uniform scale
    layout(location = 4) in vec4 aInstColorRot; // rgb = sRGB tint, w = rotY
    uniform mat4 uMVP;
    out vec3 vNorm; out vec3 vWorldPos; out float vAO; out vec3 vTint;
    void main() {
      float cy = cos(aInstColorRot.w), sy = sin(aInstColorRot.w);
      vec3 rp = vec3(cy * aPos.x + sy * aPos.z, aPos.y, -sy * aPos.x + cy * aPos.z);
      vec3 rn = vec3(cy * aNorm.x + sy * aNorm.z, aNorm.y, -sy * aNorm.x + cy * aNorm.z);
      vec3 wp = aInstPosScale.xyz + rp * aInstPosScale.w;
      vWorldPos = wp;
      vNorm = normalize(rn);
      vAO = aAO;
      vTint = aInstColorRot.rgb;
      gl_Position = uMVP * vec4(wp, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform vec3 uSunDir; uniform vec3 uCamPos; uniform float uSunElev01; uniform float uEcoGlow;
    in vec3 vNorm; in vec3 vWorldPos; in float vAO; in vec3 vTint;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}
    void main() {
      vec3 base = pow(max(vTint, 0.001), vec3(2.2));
      vec3 N = normalize(vNorm);
      vec3 L = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 sunCol = mix(vec3(2.0, 1.25, 0.72), vec3(1.80, 1.75, 1.65), smoothstep(0.08, 0.58, uSunElev01));
      vec3 skyAmb = mix(vec3(0.24, 0.34, 0.48), vec3(0.32, 0.46, 0.64), smoothstep(0.08, 0.58, uSunElev01));
      float NdotL = max(dot(N, L), 0.0);
      // Soft subsurface foliage translucency when backlit
      float backLight = pow(max(dot(-L, V), 0.0), 3.0) * 0.25 * vAO;
      vec3 col = base * (skyAmb * (0.45 + 0.55 * N.y) * vAO + sunCol * (NdotL + backLight) * vAO);
      col += vec3(0.03, 0.22, 0.12) * uEcoGlow * vAO;
      float camDist = length(uCamPos - vWorldPos);
      vec3 viewDir = normalize(vWorldPos - uCamPos);
      vec3 fogCol = evalSkyColor(vec3(viewDir.x, max(viewDir.y, 0.015), viewDir.z), uSunDir, uSunElev01);
      col = mix(col, fogCol, (1.0 - exp(-max(camDist - 4.2, 0.0) * 0.036)) * 0.52);
      fragColor = vec4(toSRGB(acesFilm(col)), 1.0);
    }
  `);

  // 2F. Natural Farm Reservoir Water Shader (Schlick F0=0.02 + Capillary Wind Ripples + Shore Alpha)
  const progWater = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in float aShore01;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    out vec3 vWorldPos; out float vShore01;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vShore01 = aShore01;
      gl_Position = uMVP * wp;
    }
  `, `#version 300 es
    precision highp float;
    uniform vec3 uSunDir; uniform vec3 uCamPos; uniform float uSunElev01; uniform float uTime;
    in vec3 vWorldPos; in float vShore01;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}
    void main() {
      vec2 p1 = vWorldPos.xz * 440.0;
      vec2 p2 = vWorldPos.xz * 980.0;
      float wx = cos(p1.x * 1.3 + p1.y * 0.7 + uTime * 2.3) * 0.012 + cos(p2.y * 1.9 - uTime * 3.1) * 0.007;
      float wz = sin(p1.y * 1.5 - p1.x * 0.6 + uTime * 2.0) * 0.012 + sin((p2.x + p2.y) * 1.7 + uTime * 2.7) * 0.007;
      vec3 N = normalize(vec3(wx, 1.0, wz));
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      vec3 R = reflect(-V, N);
      vec3 H = normalize(L + V);
      float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 deepWater   = vec3(0.010, 0.024, 0.028);
      vec3 shallowEdge = vec3(0.038, 0.042, 0.026);
      vec3 waterBase   = mix(shallowEdge, deepWater, smoothstep(0.0, 0.48, vShore01));
      vec3 skyRefl     = evalSkyColor(R, uSunDir, uSunElev01);
      vec3 sunCol      = mix(vec3(2.8, 1.6, 0.85), vec3(2.4, 2.3, 2.1), smoothstep(0.08, 0.58, uSunElev01));
      vec3 glint       = sunCol * pow(max(dot(N, H), 0.0), 340.0) * 3.0;
      vec3 col         = mix(waterBase, skyRefl, fresnel) + glint;
      float alpha      = mix(0.68, 0.96, smoothstep(0.0, 0.28, vShore01));
      fragColor = vec4(toSRGB(acesFilm(col)), alpha);
    }
  `);

  // 2G. Fresnel Ribbon & Dipping Structural Fault Shader
  const progRibbon = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec2 aUV; // x = alongKm, y = vH (0 bottom -> 1 top)
    uniform mat4 uMVP;
    out vec2 vUV; out vec3 vWorldPos;
    void main() {
      vUV = aUV; vWorldPos = aPos;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform vec4 uColor;
    uniform float uTime;
    uniform float uMode; // 0 = clean laser curtain, 1 = striped 66kV fence, 2 = dipping fault w/ chevrons
    in vec2 vUV; in vec3 vWorldPos;
    out vec4 fragColor;
    void main() {
      float vH = vUV.y;
      if (uMode > 1.5) {
        // Dipping structural fault plane: glowing ground trace (vH~0.52) + subtle strike-slip chevrons
        float trace = exp(-abs(vH - 0.52) * 24.0);
        float bodyFade = smoothstep(0.0, 0.35, vH) * smoothstep(1.0, 0.72, vH);
        float chev = smoothstep(0.70, 0.94, sin((vUV.x * 18.0 - abs(vH - 0.52) * 14.0) - uTime * 1.4));
        float alpha = clamp(uColor.a * (bodyFade * 0.42 + trace * 0.95 + chev * bodyFade * 0.30), 0.0, 0.92);
        vec3 rgb = uColor.rgb * (0.95 + trace * 0.75 + chev * 0.35);
        fragColor = vec4(rgb, alpha);
        return;
      }
      float baseGlow = smoothstep(0.18, 0.0, vH) * 0.45;
      float topRim = smoothstep(0.92, 1.0, vH) * 0.18;
      float body = pow(1.0 - vH, 1.8) * 0.72;
      float scan = 1.0;
      if (uMode > 0.5) {
        scan = 0.84 + 0.16 * sin((vWorldPos.x + vWorldPos.z) * 24.0 - uTime * 1.4);
      }
      float alpha = clamp(uColor.a * (body + baseGlow + topRim) * scan, 0.0, 0.78);
      vec3 rgb = clamp(uColor.rgb * (0.95 + baseGlow * 0.25 + topRim * 0.20), 0.0, 1.0);
      fragColor = vec4(rgb, alpha);
    }
  `);

  // 2H. Modeled 3D Terrain-Hugging Wind Streamlines Shader (180 Sleek Ribbons!)
  const progWindStream = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec4 aMeta; // x=trail01 (0..1), y=side (-1..1), z=speedMs, w=life01
    uniform mat4 uMVP;
    out vec4 vMeta;
    void main() {
      vMeta = aMeta;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform float uWindAlpha;
    in vec4 vMeta;
    out vec4 fragColor;
    vec3 windColorRamp(float ms) {
      vec3 cCalm = vec3(0.14, 0.44, 0.58);
      vec3 cMid  = vec3(0.26, 0.74, 0.86);
      vec3 cHigh = vec3(0.94, 0.64, 0.24);
      vec3 cPeak = vec3(0.98, 0.88, 0.52);
      vec3 col = mix(cCalm, cMid, smoothstep(4.2, 5.5, ms));
      col = mix(col, cHigh, smoothstep(5.5, 6.3, ms));
      return mix(col, cPeak, smoothstep(6.3, 7.2, ms));
    }
    void main() {
      float t01 = vMeta.x;
      float side = vMeta.y;
      float ms = vMeta.z;
      float life = sin(3.14159265 * clamp(vMeta.w, 0.0, 1.0));
      float tail = pow(t01, 1.65) * (1.0 - smoothstep(0.92, 1.0, t01));
      float core = exp(-side * side * 3.8);
      vec3 col = windColorRamp(ms) + vec3(0.16, 0.16, 0.14) * smoothstep(0.84, 0.96, t01);
      float alpha = clamp(tail * core * life * uWindAlpha, 0.0, 0.85);
      if (alpha < 0.015) discard;
      fragColor = vec4(col, alpha);
    }
  `);

  // 2I. Helical Downwind Aerodynamic Turbine Wake Shader
  const progWake = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec2 aUV;
    uniform mat4 uMVP; uniform mat4 uModel;
    out vec3 vNorm; out vec3 vWorldPos; out vec2 vUV;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz; vNorm = normalize(mat3(uModel) * aNorm); vUV = aUV;
      gl_Position = uMVP * wp;
    }
  `, `#version 300 es
    precision highp float;
    uniform vec3 uCamPos; uniform float uTime; uniform float uPhase;
    in vec3 vNorm; in vec3 vWorldPos; in vec2 vUV;
    out vec4 fragColor;
    void main() {
      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      float s = vUV.y;
      float axial = (1.0 - s) * (1.0 - s) * smoothstep(0.0, 0.09, s);
      float edge = pow(1.0 - abs(dot(N, V)), 0.72);
      float helix = 0.55 + 0.45 * sin(vUV.x * 18.8495 - s * 18.0 + uTime * 2.5 + uPhase);
      float alpha = axial * edge * helix * 0.13;
      if (alpha < 0.008) discard;
      fragColor = vec4(0.58, 0.88, 1.0, alpha);
    }
  `);

  // 2J. Animated Downstream Luminous Hydro & Storm-Runoff Flow Shader
  const progFlowPulse = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec2 aFlow; // x=arcKm, y=edge01 (0 center -> 1 edge)
    uniform mat4 uMVP;
    out vec2 vFlow;
    void main() {
      vFlow = aFlow;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform float uTime;
    uniform vec3 uBaseCol;
    uniform vec3 uPulseCol;
    uniform float uFreq;
    uniform float uSpeed;
    uniform float uBaseAlpha;
    in vec2 vFlow;
    out vec4 fragColor;
    void main() {
      float edgeMask = 1.0 - smoothstep(0.25, 1.0, abs(vFlow.y));
      float p = fract(vFlow.x * uFreq - uTime * uSpeed);
      float packet = smoothstep(0.58, 0.96, p) * smoothstep(1.0, 0.95, p);
      vec3 col = mix(uBaseCol, uPulseCol, packet);
      float alpha = clamp((uBaseAlpha + packet * 0.68) * edgeMask, 0.0, 0.92);
      if (alpha < 0.02) discard;
      fragColor = vec4(col, alpha);
    }
  `);

  // =========================================================================
  // 3. Build Hyper-Real Procedural Assets & Instanced Bosque Maulino Buffer
  // =========================================================================
  const ASSETS = buildAllHyperRealAssets(gl);
  const FOREST_INSTANCES = buildBosqueMaulinoInstances();
  const vaoForest = gl.createVertexArray();
  const bufForestPosScale = gl.createBuffer();
  const bufForestColorRot = gl.createBuffer();

  gl.bindVertexArray(vaoForest);
  gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.maulinoCrown.bP);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.maulinoCrown.bN);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.maulinoCrown.bA);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
  const forestColorData = new Float32Array(FOREST_INSTANCES.length * 4);
  for (let i = 0; i < FOREST_INSTANCES.length; i++) {
    const f = FOREST_INSTANCES[i];
    forestColorData[i * 4] = f.tint[0];
    forestColorData[i * 4 + 1] = f.tint[1];
    forestColorData[i * 4 + 2] = f.tint[2];
    forestColorData[i * 4 + 3] = f.rotY;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, bufForestColorRot);
  gl.bufferData(gl.ARRAY_BUFFER, forestColorData, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(4, 1);
  gl.bindVertexArray(null);

  function rebuildForestInstancePositions() {
    const arr = new Float32Array(FOREST_INSTANCES.length * 4);
    for (let i = 0; i < FOREST_INSTANCES.length; i++) {
      const f = FOREST_INSTANCES[i];
      const [x, y, z] = latLonToWorld(f.lat, f.lon, exag, -0.0045);
      arr[i * 4] = x; arr[i * 4 + 1] = y; arr[i * 4 + 2] = z; arr[i * 4 + 3] = f.scale;
    }
    gl.bindVertexArray(vaoForest);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufForestPosScale);
    gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(3, 1);
    gl.bindVertexArray(null);
  }

  // =========================================================================
  // 4. 256x256 Terrain Mesh + Geological Pedestal Skirt + GPU uDemTex
  // =========================================================================
  const terrainPos = new Float32Array(N * N * 3);
  const terrainNorm = new Float32Array(N * N * 3);
  const terrainUV = new Float32Array(N * N * 2);
  const terrainAO = new Float32Array(N * N);
  const terrainElev01 = new Float32Array(N * N);
  const terrainIdx = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const idx = r * N + c;
      terrainUV[idx * 2] = c / (N - 1);
      terrainUV[idx * 2 + 1] = r / (N - 1);
    }
  }
  let ptr = 0;
  for (let r = 0; r < N - 1; r++) {
    for (let c = 0; c < N - 1; c++) {
      const i0 = r * N + c, i1 = i0 + 1, i2 = i0 + N, i3 = i2 + 1;
      terrainIdx[ptr++] = i0; terrainIdx[ptr++] = i2; terrainIdx[ptr++] = i1;
      terrainIdx[ptr++] = i1; terrainIdx[ptr++] = i2; terrainIdx[ptr++] = i3;
    }
  }

  const vaoTerrain = gl.createVertexArray();
  const bufTPos = gl.createBuffer(), bufTNorm = gl.createBuffer(), bufTUV = gl.createBuffer();
  const bufTAO = gl.createBuffer(), bufTElev = gl.createBuffer(), bufTIdx = gl.createBuffer();
  gl.bindVertexArray(vaoTerrain);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufTUV); gl.bufferData(gl.ARRAY_BUFFER, terrainUV, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufTIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, terrainIdx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  const SKIRT_BASE_Y = -0.12;
  const vaoSkirt = gl.createVertexArray();
  const bufSPos = gl.createBuffer(), bufSNorm = gl.createBuffer(), bufSDepth = gl.createBuffer();
  let skirtCount = 0;

  const demTex = gl.createTexture();
  function uploadDemTexture(img) {
    gl.bindTexture(gl.TEXTURE_2D, demTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // CRITICAL: NEAREST avoids 16-bit R+G byte-carry interpolation corruption!
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }

  let exag = 1.0;
  function rebuildTerrainAndSkirt() {
    const span = Math.max(1e-3, DEM_MAX - DEM_MIN);
    for (let r = 0; r < N; r++) {
      const z = (r / (N - 1) - 0.5) * D_KM;
      for (let c = 0; c < N; c++) {
        const idx = r * N + c;
        terrainPos[idx * 3] = (c / (N - 1) - 0.5) * W_KM;
        terrainPos[idx * 3 + 1] = elevToWorldY(DEM[idx], exag);
        terrainPos[idx * 3 + 2] = z;
        terrainAO[idx] = AO[idx];
        terrainElev01[idx] = (DEM[idx] - DEM_MIN) / span;
      }
    }
    const dx = W_KM / (N - 1), dz = D_KM / (N - 1);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const c0 = Math.max(0, c - 1), c1 = Math.min(N - 1, c + 1);
        const r0 = Math.max(0, r - 1), r1 = Math.min(N - 1, r + 1);
        const nx = -(terrainPos[(r * N + c1) * 3 + 1] - terrainPos[(r * N + c0) * 3 + 1]) / ((c1 - c0) * dx);
        const nz = -(terrainPos[(r1 * N + c) * 3 + 1] - terrainPos[(r0 * N + c) * 3 + 1]) / ((r1 - r0) * dz);
        const len = Math.hypot(nx, 1.0, nz) || 1;
        const idx = (r * N + c) * 3;
        terrainNorm[idx] = nx / len; terrainNorm[idx + 1] = 1.0 / len; terrainNorm[idx + 2] = nz / len;
      }
    }
    gl.bindVertexArray(vaoTerrain);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufTPos); gl.bufferData(gl.ARRAY_BUFFER, terrainPos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufTNorm); gl.bufferData(gl.ARRAY_BUFFER, terrainNorm, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufTAO); gl.bufferData(gl.ARRAY_BUFFER, terrainAO, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufTElev); gl.bufferData(gl.ARRAY_BUFFER, terrainElev01, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const sPos = [], sNorm = [], sDepth = [];
    function pushEdge(getRC, outN) {
      for (let i = 0; i < N - 1; i++) {
        const [r0, c0] = getRC(i), [r1, c1] = getRC(i + 1);
        const i0 = (r0 * N + c0) * 3, i1 = (r1 * N + c1) * 3;
        const t0 = [terrainPos[i0], terrainPos[i0 + 1], terrainPos[i0 + 2]];
        const t1 = [terrainPos[i1], terrainPos[i1 + 1], terrainPos[i1 + 2]];
        sPos.push(...t0, t0[0], SKIRT_BASE_Y, t0[2], t1[0], SKIRT_BASE_Y, t1[2], ...t0, t1[0], SKIRT_BASE_Y, t1[2], ...t1);
        for (let k = 0; k < 6; k++) sNorm.push(...outN);
        sDepth.push(0, 1, 1, 0, 1, 0);
      }
    }
    pushEdge((i) => [0, i], [0, 0, -1]);
    pushEdge((i) => [N - 1, N - 1 - i], [0, 0, 1]);
    pushEdge((i) => [i, N - 1], [1, 0, 0]);
    pushEdge((i) => [N - 1 - i, 0], [-1, 0, 0]);
    const hx = W_KM * 0.5, hz = D_KM * 0.5;
    sPos.push(-hx, SKIRT_BASE_Y, -hz, hx, SKIRT_BASE_Y, -hz, hx, SKIRT_BASE_Y, hz, -hx, SKIRT_BASE_Y, -hz, hx, SKIRT_BASE_Y, hz, -hx, SKIRT_BASE_Y, hz);
    for (let k = 0; k < 6; k++) { sNorm.push(0, -1, 0); sDepth.push(1); }
    skirtCount = sPos.length / 3;
    gl.bindVertexArray(vaoSkirt);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSPos); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sPos), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSNorm); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sNorm), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSDepth); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sDepth), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  // =========================================================================
  // 5. Dynamic Terrain-Conformed Overlays (Ribbons, Faults, 7 Wires, Hydro, Runoff)
  // =========================================================================
  function buildRibbonMesh(pts, heightKm, closed = false, yOffsetKm = -0.001) {
    const dense = [];
    const total = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < total; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const steps = closed && pts.length > 30 ? 2 : 8;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    if (!closed) dense.push(pts[pts.length - 1]);
    else dense.push(dense[0]);

    const pos = [], uv = [];
    let arc = 0;
    for (let i = 0; i < dense.length - 1; i++) {
      const p0 = latLonToWorld(dense[i][0], dense[i][1], exag, yOffsetKm);
      const p1 = latLonToWorld(dense[i + 1][0], dense[i + 1][1], exag, yOffsetKm);
      const segLen = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      const t0 = [p0[0], p0[1] + heightKm, p0[2]];
      const t1 = [p1[0], p1[1] + heightKm, p1[2]];
      pos.push(...p0, ...p1, ...t1, ...p0, ...t1, ...t0);
      uv.push(arc, 0, arc + segLen, 0, arc + segLen, 1, arc, 0, arc + segLen, 1, arc, 1);
      arc += segLen;
    }
    const bP = gl.createBuffer(), bUV = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bUV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    return { bP, bUV, count: pos.length / 3 };
  }

  function buildDippingFaultMesh(pts, belowKm = 0.060, aboveKm = 0.052, dipDeg = 75, dipSign = 1) {
    const dense = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      for (let s = 0; s < 10; s++) {
        const t = s / 10;
        dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    dense.push(pts[pts.length - 1]);
    const invTan = (1.0 / Math.tan((dipDeg * Math.PI) / 180)) * dipSign;
    const pos = [], uv = [];
    let arc = 0;
    for (let i = 0; i < dense.length - 1; i++) {
      const p0 = latLonToWorld(dense[i][0], dense[i][1], exag, 0);
      const p1 = latLonToWorld(dense[i + 1][0], dense[i + 1][1], exag, 0);
      const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len;
      const bot0 = [p0[0] - nx * belowKm * invTan, p0[1] - belowKm, p0[2] - nz * belowKm * invTan];
      const bot1 = [p1[0] - nx * belowKm * invTan, p1[1] - belowKm, p1[2] - nz * belowKm * invTan];
      const top0 = [p0[0] + nx * aboveKm * invTan, p0[1] + aboveKm, p0[2] + nz * aboveKm * invTan];
      const top1 = [p1[0] + nx * aboveKm * invTan, p1[1] + aboveKm, p1[2] + nz * aboveKm * invTan];
      pos.push(...bot0, ...bot1, ...top1, ...bot0, ...top1, ...top0);
      uv.push(arc, 0, arc + len, 0, arc + len, 1, arc, 0, arc + len, 1, arc, 1);
      arc += len;
    }
    const bP = gl.createBuffer(), bUV = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bUV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    return { bP, bUV, count: pos.length / 3 };
  }

  // 7 ultra-fine weathered ACSR metallic catenary cables (6 phase + 1 top OPGW shield wire)
  let aviationBallPositions = [];
  function buildMultiCatenary66kV(towers, yaw = PYLON_YAW, addBalls = true) {
    if (!towers || towers.length < 2) return null;
    const g = new GeomBuilder();
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const offsets = [];
    for (const arm of PYLON_ARMS) {
      offsets.push([-arm.span, arm.y - PYLON_INSUL_LEN, false]);
      offsets.push([ arm.span, arm.y - PYLON_INSUL_LEN, false]);
    }
    offsets.push([0.0, PYLON_PEAK_Y, true]); // Top OPGW ground wire

    for (let i = 0; i < towers.length - 1; i++) {
      const baseA = latLonToWorld(towers[i].lat, towers[i].lon, exag, 0);
      const baseB = latLonToWorld(towers[i + 1].lat, towers[i + 1].lon, exag, 0);
      for (const [ox, oy, isTop] of offsets) {
        const ax = baseA[0] + cosY * ox, ay = baseA[1] + oy, az = baseA[2] - sinY * ox;
        const bx = baseB[0] + cosY * ox, by = baseB[1] + oy, bz = baseB[2] - sinY * ox;
        const segs = 16;
        const maxSag = isTop ? -0.0068 : -0.0095;
        let prev = [ax, ay, az];
        for (let s = 1; s <= segs; s++) {
          const t = s / segs;
          const sag = maxSag * 4.0 * t * (1.0 - t);
          const cur = [ax + (bx - ax) * t, ay + (by - ay) * t + sag, az + (bz - az) * t];
          g.addStrut3(prev, cur, isTop ? 0.00014 : 0.00019);
          if (addBalls && isTop && (s === 5 || s === 11)) aviationBallPositions.push(cur);
          prev = cur;
        }
      }
    }
    return g.build(gl);
  }

  function buildFlowStripMesh(polylines, halfWKm = 0.0055, yOffsetKm = 0.0020) {
    const pos = [], flow = [];
    for (const line of polylines) {
      if (line.length < 2) continue;
      // Ensure downhill flow orientation using DEM
      const [u0, v0] = latLonToUV(line[0][0], line[0][1]);
      const [uL, vL] = latLonToUV(line[line.length - 1][0], line[line.length - 1][1]);
      const pts = sampleElevM(uL, vL) > sampleElevM(u0, v0) ? [...line].reverse() : line;
      const worldPts = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const steps = 10;
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          worldPts.push(latLonToWorld(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, exag, yOffsetKm));
        }
      }
      worldPts.push(latLonToWorld(pts[pts.length - 1][0], pts[pts.length - 1][1], exag, yOffsetKm));

      let arc = 0;
      for (let i = 0; i < worldPts.length - 1; i++) {
        const p0 = worldPts[i], p1 = worldPts[i + 1];
        const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
        const len = Math.hypot(dx, dz) || 1e-5;
        const rx = (-dz / len) * halfWKm, rz = (dx / len) * halfWKm;
        const a0 = [p0[0] - rx, p0[1], p0[2] - rz], b0 = [p0[0] + rx, p0[1], p0[2] + rz];
        const a1 = [p1[0] - rx, p1[1], p1[2] - rz], b1 = [p1[0] + rx, p1[1], p1[2] + rz];
        pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
        flow.push(arc, -1, arc, 1, arc + len, 1, arc, -1, arc + len, 1, arc + len, -1);
        arc += len;
      }
    }
    const bP = gl.createBuffer(), bF = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bF); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(flow), gl.STATIC_DRAW);
    return { bP, bF, count: pos.length / 3 };
  }

  // Trace steepest-descent storm runoff paths around internal 41.3° & 36.9° maicillo scarps inside ROL 443-6
  function buildStormRunoffMesh() {
    const seeds = [
      [-35.46560, -72.32080], [-35.46510, -72.32020], [-35.46620, -72.32120],
      [-35.47110, -72.31600], [-35.47060, -72.31540],
      [-35.45586, -72.30400], [-35.45904, -72.31920], [-35.45649, -72.31120],
    ];
    for (let r = 12; r < N - 12; r += 14) {
      for (let c = 12; c < N - 12; c += 14) {
        const idx = r * N + c;
        if (SLOPE_DEG[idx] > 23.0 && CONCAVITY[idx] > 1.2) {
          const lat = BBOX.lat_max - (r / (N - 1)) * (BBOX.lat_max - BBOX.lat_min);
          const lon = BBOX.lon_min + (c / (N - 1)) * (BBOX.lon_max - BBOX.lon_min);
          seeds.push([lat, lon]);
        }
      }
    }
    const lines = [];
    for (const [sLat, sLon] of seeds.slice(0, 22)) {
      let [u, v] = latLonToUV(sLat, sLon);
      const path = [[sLat, sLon]];
      for (let st = 0; st < 22; st++) {
        const eps = 1.0 / (N - 1);
        if (u <= eps * 2 || u >= 1 - eps * 2 || v <= eps * 2 || v >= 1 - eps * 2) break;
        const gx = sampleElevM(u + eps, v) - sampleElevM(u - eps, v);
        const gz = sampleElevM(u, v + eps) - sampleElevM(u, v - eps);
        const gm = Math.hypot(gx, gz);
        if (gm < 0.8) break;
        u -= (gx / gm) * 0.0045;
        v -= (gz / gm) * 0.0045;
        path.push([BBOX.lat_max - v * (BBOX.lat_max - BBOX.lat_min), BBOX.lon_min + u * (BBOX.lon_max - BBOX.lon_min)]);
      }
      if (path.length >= 4) lines.push(path);
    }
    return buildFlowStripMesh(lines, 0.0045, 0.0018);
  }

  let ribbons = {};
  let wire66Mesh = null;
  let wireExt66Mesh = null;
  let hydroFlowMesh = null;
  let stormRunoffMesh = null;

  function deleteMesh(m) {
    if (!m) return;
    if (m.bP) gl.deleteBuffer(m.bP);
    if (m.bUV) gl.deleteBuffer(m.bUV);
    if (m.bN) gl.deleteBuffer(m.bN);
    if (m.bA) gl.deleteBuffer(m.bA);
    if (m.bF) gl.deleteBuffer(m.bF);
  }

  function rebuildOverlayRibbons() {
    Object.values(ribbons).forEach(deleteMesh);
    deleteMesh(wire66Mesh);
    deleteMesh(wireExt66Mesh);
    deleteMesh(hydroFlowMesh);
    deleteMesh(stormRunoffMesh);

    ribbons = {
      // Restrained 10 m ground-tucked perimeter ribbon for true 1.0x relief scale
      officialRol: buildRibbonMesh(OFFICIAL_RING, 0.010, true),
      uchile: buildRibbonMesh(PAYLOAD.polygons.excluded_uchile_station_wgs84, 0.007, true),
      setbackLat: CAPSULE_LAT.length ? buildRibbonMesh(CAPSULE_LAT, 0.014, true) : null,
      setbackExt: CAPSULE_EXT.length ? buildRibbonMesh(CAPSULE_EXT, 0.018, true) : null,
      fault0: buildDippingFaultMesh(PAYLOAD.faults[0].pts, 0.052, 0.036, 75, 1),
      fault1: buildDippingFaultMesh(PAYLOAD.faults[1].pts, 0.052, 0.036, 75, -1),
      // Terrain-conformed caliper rings on steepest internal slopes (41.3° & 36.9°)
      ero41Inner: buildRibbonMesh(buildGeoCirclePts(-35.465600, -72.320800, 48, 36), 0.008, true),
      ero41Outer: buildRibbonMesh(buildGeoCirclePts(-35.465600, -72.320800, 95, 42), 0.006, true),
      ero37Ring: buildRibbonMesh(buildGeoCirclePts(-35.471106, -72.316000, 55, 32), 0.007, true),
      // Qb watershed protection rings & 1.5 km Tranque Pantanillos helicopter radius
      ecoAuraQb1: buildRibbonMesh(buildGeoCirclePts(-35.455500, -72.317500, 210, 48), 0.012, true),
      ecoAuraQb2: buildRibbonMesh(buildGeoCirclePts(-35.462800, -72.326500, 240, 48), 0.012, true),
      fireRadius1500: buildRibbonMesh(buildGeoCirclePts(-35.4400, -72.3328, 1500, 72), 0.014, true),
    };
    aviationBallPositions = [];
    wire66Mesh = buildMultiCatenary66kV(PAYLOAD.towers_66kv, LAT_YAW, true);
    wireExt66Mesh = buildMultiCatenary66kV(EXT_TOWERS, EXT_YAW, true);
    hydroFlowMesh = buildFlowStripMesh(PAYLOAD.seremi_hydro, 0.0065, 0.0020);
    stormRunoffMesh = buildStormRunoffMesh();
    rebuildForestInstancePositions();
  }

  // =========================================================================
  // 6. Modeled 3D Wind Streamline Particle System (180 Sleek Hub-Height Ribbons)
  // =========================================================================
  const NUM_WIND = 180;
  const TRAIL_LEN = 22;
  const WIND_VERTS = NUM_WIND * (TRAIL_LEN - 1) * 6;
  const windPosArr = new Float32Array(WIND_VERTS * 3);
  const windMetaArr = new Float32Array(WIND_VERTS * 4);
  const bufWindPos = gl.createBuffer();
  const bufWindMeta = gl.createBuffer();
  const vaoWind = gl.createVertexArray();
  gl.bindVertexArray(vaoWind);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufWindPos);
  gl.bufferData(gl.ARRAY_BUFFER, windPosArr.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufWindMeta);
  gl.bufferData(gl.ARRAY_BUFFER, windMetaArr.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const windParticles = [];
  function respawnWindParticle(p, idx, randomizeAge = false) {
    let u, v;
    if (idx % 3 === 0) {
      u = 0.24 + Math.random() * 0.60;
      v = 0.14 + Math.random() * 0.78;
    } else {
      u = 0.04 + Math.random() * 0.92;
      v = 0.05 + Math.random() * 0.90;
    }
    p.u = u;
    p.v = v;
    p.aglKm = 0.055 + Math.random() * 0.090;
    p.maxAge = 3.6 + Math.random() * 3.0;
    p.age = randomizeAge ? Math.random() * p.maxAge : 0;
    p.stepAcc = 0;
    p.spd = sampleGrid(WIND_SPD, u, v);
    const wx = (u - 0.5) * W_KM;
    const wy = elevToWorldY(sampleElevM(u, v), exag) + p.aglKm;
    const wz = (v - 0.5) * D_KM;
    for (let k = 0; k < TRAIL_LEN; k++) {
      p.trail[k * 3] = wx;
      p.trail[k * 3 + 1] = wy;
      p.trail[k * 3 + 2] = wz;
    }
  }

  function initWindParticles() {
    windParticles.length = 0;
    for (let i = 0; i < NUM_WIND; i++) {
      const p = { u: 0.5, v: 0.5, aglKm: 0.08, age: 0, maxAge: 4, stepAcc: 0, spd: 6, trail: new Float32Array(TRAIL_LEN * 3) };
      respawnWindParticle(p, i, true);
      for (let w = 0; w < TRAIL_LEN; w++) {
        const vx = sampleGrid(WIND_VX, p.u, p.v);
        const vz = sampleGrid(WIND_VZ, p.u, p.v);
        p.u += (vx * 0.145 * 0.038) / W_KM;
        p.v += (vz * 0.145 * 0.038) / D_KM;
        if (p.u < 0.02 || p.u > 0.98 || p.v < 0.02 || p.v > 0.98) {
          respawnWindParticle(p, i, false);
          break;
        }
        for (let k = 0; k < TRAIL_LEN - 1; k++) {
          p.trail[k * 3] = p.trail[(k + 1) * 3];
          p.trail[k * 3 + 1] = p.trail[(k + 1) * 3 + 1];
          p.trail[k * 3 + 2] = p.trail[(k + 1) * 3 + 2];
        }
        const tLast = (TRAIL_LEN - 1) * 3;
        p.trail[tLast] = (p.u - 0.5) * W_KM;
        p.trail[tLast + 1] = elevToWorldY(sampleElevM(p.u, p.v), exag) + p.aglKm;
        p.trail[tLast + 2] = (p.v - 0.5) * D_KM;
        p.spd = sampleGrid(WIND_SPD, p.u, p.v);
      }
      windParticles.push(p);
    }
  }

  function updateAndUploadWindParticles(dt) {
    const clampedDt = Math.min(0.05, Math.max(0.004, dt));
    let vPtr = 0, mPtr = 0;
    for (let i = 0; i < NUM_WIND; i++) {
      const p = windParticles[i];
      p.age += clampedDt;
      const vx = sampleGrid(WIND_VX, p.u, p.v);
      const vz = sampleGrid(WIND_VZ, p.u, p.v);
      p.spd = sampleGrid(WIND_SPD, p.u, p.v);
      p.u += (vx * 0.145 * clampedDt) / W_KM;
      p.v += (vz * 0.145 * clampedDt) / D_KM;

      if (p.age >= p.maxAge || p.u < 0.02 || p.u > 0.98 || p.v < 0.02 || p.v > 0.98) {
        respawnWindParticle(p, i, false);
      } else {
        p.stepAcc += clampedDt;
        const wx = (p.u - 0.5) * W_KM;
        const wy = elevToWorldY(sampleElevM(p.u, p.v), exag) + p.aglKm;
        const wz = (p.v - 0.5) * D_KM;
        if (p.stepAcc >= 0.036) {
          p.stepAcc = 0;
          for (let k = 0; k < TRAIL_LEN - 1; k++) {
            p.trail[k * 3] = p.trail[(k + 1) * 3];
            p.trail[k * 3 + 1] = p.trail[(k + 1) * 3 + 1];
            p.trail[k * 3 + 2] = p.trail[(k + 1) * 3 + 2];
          }
        }
        const last = (TRAIL_LEN - 1) * 3;
        p.trail[last] = wx; p.trail[last + 1] = wy; p.trail[last + 2] = wz;
      }

      const life01 = p.age / p.maxAge;
      const spdBoost = 0.85 + 0.35 * Math.max(0, Math.min(1, (p.spd - 4.2) / 3.2));
      for (let k = 0; k < TRAIL_LEN - 1; k++) {
        const i0 = k * 3, i1 = (k + 1) * 3;
        const x0 = p.trail[i0], y0 = p.trail[i0 + 1], z0 = p.trail[i0 + 2];
        const x1 = p.trail[i1], y1 = p.trail[i1 + 1], z1 = p.trail[i1 + 2];
        const dx = x1 - x0, dz = z1 - z0;
        const len = Math.hypot(dx, dz) || 1e-5;
        const t0 = k / (TRAIL_LEN - 1), t1 = (k + 1) / (TRAIL_LEN - 1);
        const w0 = (0.0022 + 0.0075 * Math.pow(t0, 0.8)) * spdBoost;
        const w1 = (0.0022 + 0.0075 * Math.pow(t1, 0.8)) * spdBoost;
        const nx = -dz / len, nz = dx / len;

        windPosArr[vPtr++] = x0 - nx * w0; windPosArr[vPtr++] = y0; windPosArr[vPtr++] = z0 - nz * w0;
        windPosArr[vPtr++] = x0 + nx * w0; windPosArr[vPtr++] = y0; windPosArr[vPtr++] = z0 + nz * w0;
        windPosArr[vPtr++] = x1 + nx * w1; windPosArr[vPtr++] = y1; windPosArr[vPtr++] = z1 + nz * w1;
        windPosArr[vPtr++] = x0 - nx * w0; windPosArr[vPtr++] = y0; windPosArr[vPtr++] = z0 - nz * w0;
        windPosArr[vPtr++] = x1 + nx * w1; windPosArr[vPtr++] = y1; windPosArr[vPtr++] = z1 + nz * w1;
        windPosArr[vPtr++] = x1 - nx * w1; windPosArr[vPtr++] = y1; windPosArr[vPtr++] = z1 - nz * w1;

        windMetaArr[mPtr++] = t0; windMetaArr[mPtr++] = -1; windMetaArr[mPtr++] = p.spd; windMetaArr[mPtr++] = life01;
        windMetaArr[mPtr++] = t0; windMetaArr[mPtr++] =  1; windMetaArr[mPtr++] = p.spd; windMetaArr[mPtr++] = life01;
        windMetaArr[mPtr++] = t1; windMetaArr[mPtr++] =  1; windMetaArr[mPtr++] = p.spd; windMetaArr[mPtr++] = life01;
        windMetaArr[mPtr++] = t0; windMetaArr[mPtr++] = -1; windMetaArr[mPtr++] = p.spd; windMetaArr[mPtr++] = life01;
        windMetaArr[mPtr++] = t1; windMetaArr[mPtr++] =  1; windMetaArr[mPtr++] = p.spd; windMetaArr[mPtr++] = life01;
        windMetaArr[mPtr++] = t1; windMetaArr[mPtr++] = -1; windMetaArr[mPtr++] = p.spd; windMetaArr[mPtr++] = life01;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufWindPos);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, windPosArr);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufWindMeta);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, windMetaArr);
  }

  // =========================================================================
  // 7. 2048x2048 Draped HD Texture Compositor (Contours, Highway, Hatching, Etchplains)
  // =========================================================================
  const TEX_SZ = 2048;
  const texCanvas = document.createElement('canvas');
  texCanvas.width = TEX_SZ; texCanvas.height = TEX_SZ;
  const tctx = texCanvas.getContext('2d');

  const terrainTex = gl.createTexture();
  function uploadTerrainTexture() {
    gl.bindTexture(gl.TEXTURE_2D, terrainTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (anisoExt) gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  function makeHatchPattern(color, spacing = 24, lineW = 3) {
    const p = document.createElement('canvas');
    p.width = spacing; p.height = spacing;
    const c = p.getContext('2d');
    c.strokeStyle = color;
    c.lineWidth = lineW;
    c.beginPath();
    c.moveTo(-4, spacing + 4); c.lineTo(spacing + 4, -4);
    c.moveTo(-4, 4); c.lineTo(4, -4);
    c.moveTo(spacing - 4, spacing + 4); c.lineTo(spacing + 4, spacing - 4);
    c.stroke();
    return tctx.createPattern(p, 'repeat');
  }

  function drawPolyOnTex(pts, fill, stroke, lineW = 5, dashed = false, casingColor = null) {
    tctx.save();
    tctx.beginPath();
    pts.forEach(([lat, lon], i) => {
      const [u, v] = latLonToUV(lat, lon);
      if (i === 0) tctx.moveTo(u * TEX_SZ, v * TEX_SZ);
      else tctx.lineTo(u * TEX_SZ, v * TEX_SZ);
    });
    tctx.closePath();
    if (fill) { tctx.fillStyle = fill; tctx.fill(); }
    if (casingColor && stroke) {
      tctx.strokeStyle = casingColor;
      tctx.lineWidth = lineW * 2.0;
      tctx.lineJoin = 'round';
      tctx.stroke();
    }
    if (stroke) {
      tctx.strokeStyle = stroke;
      tctx.lineWidth = lineW;
      tctx.lineJoin = 'round';
      if (dashed) tctx.setLineDash([18, 10]);
      tctx.stroke();
    }
    tctx.restore();
  }

  function drawLinesOnTex(lines, stroke, lineW = 4.5, dashed = false) {
    tctx.save();
    tctx.strokeStyle = stroke; tctx.lineWidth = lineW; tctx.lineCap = 'round'; tctx.lineJoin = 'round';
    if (dashed) tctx.setLineDash([20, 12]);
    for (const seg of lines) {
      tctx.beginPath();
      seg.forEach(([lat, lon], i) => {
        const [u, v] = latLonToUV(lat, lon);
        if (i === 0) tctx.moveTo(u * TEX_SZ, v * TEX_SZ);
        else tctx.lineTo(u * TEX_SZ, v * TEX_SZ);
      });
      tctx.stroke();
    }
    tctx.restore();
  }

  function drawPavedHighway(lines) {
    drawLinesOnTex(lines, 'rgba(15,23,42,0.88)', 13, false);
    drawLinesOnTex(lines, '#334155', 7.5, false);
    drawLinesOnTex(lines, '#fde047', 2.0, true);
  }

  // Fast marching-squares topographic contours on 256x256 DEM -> 2048px texture
  function drawDemContours(intervalM, majorEveryM, opts) {
    const scale = TEX_SZ / (N - 1);
    const levels = [];
    for (let h = Math.ceil(DEM_MIN / intervalM) * intervalM; h < DEM_MAX; h += intervalM) levels.push(h);
    tctx.save();
    tctx.lineCap = 'round';
    for (const h of levels) {
      const isSpecial = opts.special && opts.special.includes(h);
      const isMajor = h % majorEveryM === 0;
      tctx.strokeStyle = isSpecial ? opts.specialColor : isMajor ? opts.major : opts.minor;
      tctx.lineWidth = isSpecial ? opts.wSpecial : isMajor ? opts.wMajor : opts.wMinor;
      tctx.beginPath();
      for (let r = 0; r < N - 1; r += 2) {
        for (let c = 0; c < N - 1; c += 2) {
          const r2 = Math.min(N - 1, r + 2), c2 = Math.min(N - 1, c + 2);
          const a = DEM[r * N + c], b = DEM[r * N + c2], d = DEM[r2 * N + c2], e = DEM[r2 * N + c];
          const mask = (a >= h ? 1 : 0) | (b >= h ? 2 : 0) | (d >= h ? 4 : 0) | (e >= h ? 8 : 0);
          if (mask === 0 || mask === 15) continue;
          const pts = [];
          const interp = (v1, v2, x1, y1, x2, y2) => {
            const t = (h - v1) / (v2 - v1 || 1e-6);
            pts.push([(x1 + (x2 - x1) * t) * scale, (y1 + (y2 - y1) * t) * scale]);
          };
          if ((a >= h) !== (b >= h)) interp(a, b, c, r, c2, r);
          if ((b >= h) !== (d >= h)) interp(b, d, c2, r, c2, r2);
          if ((d >= h) !== (e >= h)) interp(d, e, c2, r2, c, r2);
          if ((e >= h) !== (a >= h)) interp(e, a, c, r2, c, r);
          if (pts.length >= 2) {
            tctx.moveTo(pts[0][0], pts[0][1]);
            tctx.lineTo(pts[1][0], pts[1][1]);
          }
        }
      }
      tctx.stroke();
    }
    tctx.restore();
  }

  function rasterizeGridToTex(colorFn, compositeOp = 'source-over', alpha = 1.0) {
    const tmp = document.createElement('canvas');
    tmp.width = N; tmp.height = N;
    const c2 = tmp.getContext('2d');
    const im = c2.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const [r, g, b, a] = colorFn(i);
      im.data[i * 4] = r; im.data[i * 4 + 1] = g; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = a;
    }
    c2.putImageData(im, 0, 0);
    tctx.save();
    tctx.globalCompositeOperation = compositeOp;
    tctx.globalAlpha = alpha;
    tctx.imageSmoothingEnabled = true;
    tctx.drawImage(tmp, 0, 0, TEX_SZ, TEX_SZ);
    tctx.restore();
  }

  function windLutColor(ms) {
    const stops = [
      [4.2, 20, 108, 138],
      [5.5, 42, 189, 224],
      [6.3, 234, 179, 8],
      [7.2, 254, 240, 138],
    ];
    if (ms <= stops[0][0]) return [stops[0][1], stops[0][2], stops[0][3], 255];
    for (let k = 0; k < stops.length - 1; k++) {
      if (ms <= stops[k + 1][0]) {
        const t = (ms - stops[k][0]) / (stops[k + 1][0] - stops[k][0]);
        return [
          Math.round(stops[k][1] + (stops[k + 1][1] - stops[k][1]) * t),
          Math.round(stops[k][2] + (stops[k + 1][2] - stops[k][2]) * t),
          Math.round(stops[k][3] + (stops[k + 1][3] - stops[k][3]) * t),
          255,
        ];
      }
    }
    return [254, 240, 138, 255];
  }

  const satImg = new Image();
  const rodalesImg = new Image();
  let satReady = false;
  let rodalesReady = !rodalesUrl;
  let currentSurface = 'satellite';
  let currentLang = 'es';

  function buildSurfaceTexture(mode) {
    currentSurface = mode;
    tctx.clearRect(0, 0, TEX_SZ, TEX_SZ);
    if (satReady) tctx.drawImage(satImg, 0, 0, TEX_SZ, TEX_SZ);
    else { tctx.fillStyle = '#18241c'; tctx.fillRect(0, 0, TEX_SZ, TEX_SZ); }

    if (mode === 'satellite') {
      drawLinesOnTex(PAYLOAD.seremi_roads, 'rgba(255,255,255,0.22)', 2.5);
    } else if (mode === 'rodales') {
      // Darken bright pastel CMPC map & multiply subtle satellite canopy grain so ACES never clips labels!
      if (rodalesReady && rodalesUrl) {
        tctx.save();
        tctx.filter = 'brightness(0.74) contrast(1.10) saturate(0.92)';
        tctx.globalAlpha = 0.88;
        tctx.drawImage(rodalesImg, 0, 0, TEX_SZ, TEX_SZ);
        tctx.filter = 'none';
        tctx.restore();
        if (satReady) {
          tctx.save();
          tctx.globalCompositeOperation = 'multiply';
          tctx.globalAlpha = 0.24;
          tctx.drawImage(satImg, 0, 0, TEX_SZ, TEX_SZ);
          tctx.restore();
        }
      }
      drawPolyOnTex(OFFICIAL_RING, null, '#edc75c', 5.5, false, 'rgba(15,23,42,0.82)');
      drawPolyOnTex(PAYLOAD.polygons.excluded_uchile_station_wgs84, makeHatchPattern('rgba(82,184,138,0.22)', 28, 3.0), '#52b88a', 4.0, true);
      drawPavedHighway(PAYLOAD.seremi_roads);
    } else if (mode === 'cadastre') {
      if (rodalesReady && rodalesUrl) {
        tctx.save();
        tctx.filter = 'brightness(0.78)';
        tctx.globalAlpha = 0.16;
        tctx.drawImage(rodalesImg, 0, 0, TEX_SZ, TEX_SZ);
        tctx.filter = 'none';
        tctx.restore();
      }
      drawDemContours(50, 100, { minor: 'rgba(255,255,255,0.20)', major: 'rgba(255,255,255,0.40)', wMinor: 1.4, wMajor: 2.3 });
      drawPolyOnTex(OFFICIAL_RING, 'rgba(237,199,92,0.04)', '#edc75c', 5.5, false, 'rgba(15,23,42,0.78)');
      drawPolyOnTex(PAYLOAD.polygons.excluded_uchile_station_wgs84, makeHatchPattern('rgba(82,184,138,0.24)', 28, 3.2), '#52b88a', 4.5, true);
      drawPavedHighway(PAYLOAD.seremi_roads);
    } else if (mode === 'wind') {
      rasterizeGridToTex((i) => windLutColor(WIND_SPD[i]), 'source-over', 0.46);
      drawDemContours(50, 100, { minor: 'rgba(255,255,255,0.16)', major: 'rgba(255,255,255,0.32)', wMinor: 1.2, wMajor: 2.0 });
      drawPolyOnTex(OFFICIAL_RING, null, 'rgba(255,255,255,0.86)', 4.5, false, 'rgba(15,23,42,0.55)');
      if (CAPSULE_LAT.length) {
        drawPolyOnTex(CAPSULE_LAT, makeHatchPattern('rgba(244,63,94,0.18)', 26, 2.0), '#f43f5e', 3.5, true);
      }
      if (CAPSULE_EXT.length) {
        drawPolyOnTex(CAPSULE_EXT, makeHatchPattern('rgba(244,63,94,0.12)', 30, 1.8), 'rgba(244,63,94,0.58)', 3.0, true);
      }
    } else if (mode === 'geology') {
      rasterizeGridToTex((i) => {
        const e = DEM[i];
        const mix3 = (a, b, t) => [Math.round(a[0]+(b[0]-a[0])*t), Math.round(a[1]+(b[1]-a[1])*t), Math.round(a[2]+(b[2]-a[2])*t), 255];
        const cG = [59, 89, 120], cC = [45, 148, 122], cM = [201, 154, 59], cA = [184, 77, 53];
        if (e < 292) return [...cG, 255];
        if (e < 308) return mix3(cG, cC, (e - 292) / 16);
        if (e < 367) return [...cC, 255];
        if (e < 383) return mix3(cC, cM, (e - 367) / 16);
        if (e < 467) return [...cM, 255];
        if (e < 483) return mix3(cM, cA, (e - 467) / 16);
        return [...cA, 255];
      }, 'color', 0.56);
      drawDemContours(25, 50, {
        minor: 'rgba(255,255,255,0.14)',
        major: 'rgba(255,255,255,0.38)',
        special: [300, 375, 475],
        specialColor: 'rgba(254,240,138,0.85)',
        wMinor: 1.1, wMajor: 2.1, wSpecial: 3.4,
      });
      drawLinesOnTex(PAYLOAD.faults.map((f) => f.pts), '#f0abfc', 6.0, true);
      drawPolyOnTex(OFFICIAL_RING, null, 'rgba(255,255,255,0.78)', 4.2);
    } else if (mode === 'erosion') {
      rasterizeGridToTex((i) => {
        const s = SLOPE_DEG[i];
        if (s < 15.0) return [0, 0, 0, 0];
        if (s < 18.0) return [245, 158, 11, Math.round(((s - 15) / 3) * 48)];
        if (s < 25.0) {
          const t = (s - 18) / 7;
          return [Math.round(245 + 4 * t), Math.round(158 - 43 * t), Math.round(11 + 11 * t), Math.round(95 + 65 * t)];
        }
        const boost = CONCAVITY[i] > 1.2 ? 32 : 0;
        const t = Math.min(1, (s - 25) / 12);
        return [Math.round(249 - 24 * t), Math.round(115 - 86 * t), Math.round(22 + 50 * t), Math.min(220, Math.round(165 + 40 * t + boost))];
      }, 'source-over', 1.0);
      drawLinesOnTex(PAYLOAD.seremi_hydro, 'rgba(56,189,248,0.58)', 3.2);
      drawPavedHighway(PAYLOAD.seremi_roads);
      drawPolyOnTex(OFFICIAL_RING, null, '#edc75c', 4.8);
    } else if (mode === 'hydrology') {
      rasterizeGridToTex((i) => {
        const c = CONCAVITY[i];
        if (c < 0.8) return [0, 0, 0, 0];
        const t = Math.min(1, (c - 0.8) / 10.5);
        return [18, Math.round(130 + 90 * t), Math.round(190 + 60 * t), Math.round(45 + 145 * t)];
      }, 'source-over', 0.82);
      drawLinesOnTex(PAYLOAD.seremi_hydro, 'rgba(56,189,248,0.82)', 4.5);
      drawLinesOnTex(PAYLOAD.seremi_roads, 'rgba(255,255,255,0.42)', 3.2);
      drawPolyOnTex(OFFICIAL_RING, null, 'rgba(237,199,92,0.78)', 4.2);
      [[-35.4555, -72.3175, 92], [-35.4628, -72.3265, 104]].forEach(([lat, lon, rad]) => {
        const [u, v] = latLonToUV(lat, lon);
        const cx = u * TEX_SZ, cy = v * TEX_SZ;
        const grad = tctx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
        grad.addColorStop(0, 'rgba(16,185,129,0.42)');
        grad.addColorStop(0.7, 'rgba(16,185,129,0.16)');
        grad.addColorStop(1, 'rgba(16,185,129,0.0)');
        tctx.fillStyle = grad;
        tctx.beginPath(); tctx.arc(cx, cy, rad, 0, Math.PI * 2); tctx.fill();
        tctx.save(); tctx.strokeStyle = '#34d399'; tctx.lineWidth = 3.5; tctx.setLineDash([14, 10]);
        tctx.beginPath(); tctx.arc(cx, cy, rad * 0.78, 0, Math.PI * 2); tctx.stroke(); tctx.restore();
      });
      drawPolyOnTex(buildGeoCirclePts(-35.4400, -72.3328, 1500, 72), 'rgba(251,191,36,0.04)', '#fbbf24', 4.5, true);
    }

    uploadTerrainTexture();
    syncLegendAndHud();
  }

  function syncLegendAndHud() {
    const html = getLayerLegendHTML(currentSurface, currentLang);
    const legEl = document.getElementById('layerLegend');
    if (legEl) legEl.innerHTML = html;
    const flEl = document.getElementById('floatingLegend');
    if (flEl) {
      flEl.innerHTML = html;
      flEl.classList.toggle('hidden', sideOpen || currentSurface === 'satellite' || tourActive);
    }
    const label = UI_COPY[currentLang].surfs[currentSurface] || currentSurface;
    document.getElementById('hudMode').textContent = label.split('(')[0].trim();
  }

  // =========================================================================
  // 8. Camera Presets (DEM-Verified 1.0x Scale on Official ROL 443-6!)
  // =========================================================================
  const CAM_PRESETS = {
    overview: { yaw: 0.44, pitch: 0.40, dist: 5.65, tx: -0.32, ty: 0.14, tz: 0.12 },
    sewind:   { yaw: 0.52, pitch: 0.26, dist: 1.85, tx:  0.98, ty: 0.36, tz: 1.24 },
    lat66:    { yaw: -0.32, pitch: 0.30, dist: 1.85, tx: -0.35, ty: 0.08, tz: -1.10 },
    casco:    { yaw: 0.52, pitch: 0.32, dist: 0.48, tx: -1.38, ty: 0.09, tz: -1.04 },
    eco01:    { yaw: 0.25, pitch: 0.36, dist: 2.10, tx: -0.45, ty: 0.24, tz: 0.55 },
    topdown:  { yaw: 0.00, pitch: 1.48, dist: 6.80, tx: -0.36, ty: 0.14, tz: 0.10 },
  };
  const LIGHT_PRESETS = {
    golden:  { elev: 16, azim: 302 },
    morning: { elev: 28, azim: 72 },
    midday:  { elev: 56, azim: 14 },
  };

  let cam = { ...CAM_PRESETS.overview };
  let camTarget = null;
  let sunElevDeg = LIGHT_PRESETS.golden.elev;
  let sunAzimDeg = LIGHT_PRESETS.golden.azim;
  let showContours = false;
  const layers = {
    boundaries: true,
    turbines: true,
    windFlow: false,
    grid66: true,
    geology: false,
    erosion: true,
    eco: true,
    pins: true,
  };

  function getSunVector() {
    const el = (sunElevDeg * Math.PI) / 180;
    const az = (sunAzimDeg * Math.PI) / 180;
    return [Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)];
  }

  let lastInvVP = M4.identity();
  let lastEye = [0, 2, 5];
  let dragMode = 'pan'; // 'pan' (default free map drag) or 'orbit'
  let dragging = false, activeDragIsPan = true, lastX = 0, lastY = 0;
  let panPlaneY = 0.14;
  const keysDown = new Set();

  const welcomeToast = document.getElementById('welcomeToast');
  function dismissWelcomeToast(persist = false) {
    if (welcomeToast) welcomeToast.classList.add('hidden');
    if (persist) {
      try { localStorage.setItem('pantanillos_tour_seen', '1'); } catch (_e) {}
    }
  }
  function clearActiveCamBtn() {
    document.querySelectorAll('.cam-btn.active').forEach((b) => b.classList.remove('active'));
  }

  function clampTargetXZ() {
    const maxX = W_KM * 0.56, maxZ = D_KM * 0.56;
    cam.tx = Math.max(-maxX, Math.min(maxX, cam.tx));
    cam.tz = Math.max(-maxZ, Math.min(maxZ, cam.tz));
  }

  function getGroundYAtWorld(wx, wz) {
    const u = Math.max(0, Math.min(1, wx / W_KM + 0.5));
    const v = Math.max(0, Math.min(1, wz / D_KM + 0.5));
    return elevToWorldY(sampleElevM(u, v), exag);
  }

  function screenRay(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
    const fx = lastInvVP[0]*nx + lastInvVP[4]*ny + lastInvVP[8] + lastInvVP[12];
    const fy = lastInvVP[1]*nx + lastInvVP[5]*ny + lastInvVP[9] + lastInvVP[13];
    const fz = lastInvVP[2]*nx + lastInvVP[6]*ny + lastInvVP[10] + lastInvVP[14];
    const fw = lastInvVP[3]*nx + lastInvVP[7]*ny + lastInvVP[11] + lastInvVP[15];
    if (Math.abs(fw) < 1e-5) return null;
    let rdx = fx / fw - lastEye[0], rdy = fy / fw - lastEye[1], rdz = fz / fw - lastEye[2];
    const rl = Math.hypot(rdx, rdy, rdz) || 1;
    return { ro: lastEye, rd: [rdx / rl, rdy / rl, rdz / rl] };
  }

  function intersectPlaneY(clientX, clientY, planeY) {
    const ray = screenRay(clientX, clientY);
    if (!ray || ray.rd[1] > -0.04) return null;
    const t = (planeY - ray.ro[1]) / ray.rd[1];
    if (t <= 0.02 || t > 35.0) return null;
    return [ray.ro[0] + ray.rd[0] * t, planeY, ray.ro[2] + ray.rd[2] * t];
  }

  function raycastTerrain(clientX, clientY) {
    if (!dataReady) return null;
    const ray = screenRay(clientX, clientY);
    if (!ray) return null;
    const { ro, rd } = ray;
    let prevT = 0.05;
    for (let t = 0.08; t < 22.0; t += 0.05 + t * 0.016) {
      const px = ro[0] + rd[0] * t, py = ro[1] + rd[1] * t, pz = ro[2] + rd[2] * t;
      const u = px / W_KM + 0.5, v = pz / D_KM + 0.5;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
        const ty = elevToWorldY(sampleElevM(u, v), exag);
        if (py <= ty) {
          // 6-step binary search for pinpoint ground intersection
          let lo = prevT, hi = t;
          for (let k = 0; k < 6; k++) {
            const mid = 0.5 * (lo + hi);
            const mx = ro[0] + rd[0] * mid, my = ro[1] + rd[1] * mid, mz = ro[2] + rd[2] * mid;
            const mu = Math.max(0, Math.min(1, mx / W_KM + 0.5));
            const mv = Math.max(0, Math.min(1, mz / D_KM + 0.5));
            if (my <= elevToWorldY(sampleElevM(mu, mv), exag)) hi = mid;
            else lo = mid;
          }
          const fx = ro[0] + rd[0] * hi, fz = ro[2] + rd[2] * hi;
          const fu = Math.max(0, Math.min(1, fx / W_KM + 0.5));
          const fv = Math.max(0, Math.min(1, fz / D_KM + 0.5));
          return { x: fx, y: elevToWorldY(sampleElevM(fu, fv), exag), z: fz, u: fu, v: fv, onDem: true };
        }
      }
      prevT = t;
    }
    const p = intersectPlaneY(clientX, clientY, cam.ty);
    if (!p) return null;
    const fu = Math.max(0, Math.min(1, p[0] / W_KM + 0.5));
    const fv = Math.max(0, Math.min(1, p[2] / D_KM + 0.5));
    return { x: p[0], y: p[1], z: p[2], u: fu, v: fv, onDem: false };
  }

  function panByScreenDelta(x0, y0, x1, y1) {
    const p0 = intersectPlaneY(x0, y0, panPlaneY);
    const p1 = intersectPlaneY(x1, y1, panPlaneY);
    if (p0 && p1 && Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) < cam.dist * 1.35) {
      cam.tx -= (p1[0] - p0[0]);
      cam.tz -= (p1[2] - p0[2]);
    } else {
      const dx = x1 - x0, dy = y1 - y0;
      const s = cam.dist * 0.0018;
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
      cam.tx -= (cy * dx + sy * dy) * s;
      cam.tz -= (-sy * dx + cy * dy) * s;
    }
    clampTargetXZ();
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    const altGesture = e.button === 2 || e.button === 1 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey;
    activeDragIsPan = dragMode === 'pan' ? !altGesture : altGesture;
    lastX = e.clientX; lastY = e.clientY; camTarget = null;
    const hit = raycastTerrain(e.clientX, e.clientY);
    panPlaneY = hit ? hit.y : cam.ty;
    clearActiveCamBtn();
    dismissWelcomeToast(false);
    canvas.classList.add('dragging');
    try { canvas.setPointerCapture(e.pointerId); } catch (_e) {}
    if (window.innerWidth < 900 && sideOpen) { sideOpen = false; syncSidebar(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      const x1 = e.clientX, y1 = e.clientY;
      const dx = x1 - lastX, dy = y1 - lastY;
      if (activeDragIsPan) {
        panByScreenDelta(lastX, lastY, x1, y1);
      } else {
        cam.yaw -= dx * 0.006;
        cam.pitch = Math.max(0.10, Math.min(1.52, cam.pitch + dy * 0.006));
      }
      lastX = x1; lastY = y1;
      return;
    }
    // Live cursor terrain & wind speed probe
    if (!dataReady) return;
    const probeEl = document.getElementById('hudProbe');
    const hit = raycastTerrain(e.clientX, e.clientY);
    if (hit && hit.onDem && probeEl) {
      const c = UI_COPY[currentLang];
      const elv = sampleElevM(hit.u, hit.v);
      const wsp = sampleGrid(WIND_SPD, hit.u, hit.v);
      const slp = sampleGrid(SLOPE_DEG, hit.u, hit.v);
      const fmtNum = (val, dec) => currentLang === 'es' ? val.toFixed(dec).replace('.', ',') : val.toFixed(dec);
      probeEl.textContent = `${c.probeElev} ${elv.toFixed(0)} m · ${c.probeWind} ${fmtNum(wsp, 1)} m/s · ${c.probeSlope} ${slp.toFixed(0)}°`;
    }
  });
  canvas.addEventListener('pointerleave', () => {
    const probeEl = document.getElementById('hudProbe');
    if (probeEl) probeEl.textContent = `271–587 ${UI_COPY[currentLang].elevUnit}`;
  });
  const endDrag = () => { dragging = false; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Double-click anywhere on the map to fly smoothly to that exact terrain point
  canvas.addEventListener('dblclick', (e) => {
    const hit = raycastTerrain(e.clientX, e.clientY);
    if (!hit) return;
    clearActiveCamBtn();
    dismissWelcomeToast(false);
    const maxX = W_KM * 0.56, maxZ = D_KM * 0.56;
    const tx = Math.max(-maxX, Math.min(maxX, hit.x));
    const tz = Math.max(-maxZ, Math.min(maxZ, hit.z));
    camTarget = {
      yaw: cam.yaw,
      pitch: Math.max(0.28, Math.min(cam.pitch, 0.72)),
      dist: Math.max(0.32, Math.min(cam.dist * 0.55, 1.45)),
      tx,
      ty: getGroundYAtWorld(tx, tz),
      tz,
    };
  });

  // Two-finger mobile pinch-to-zoom + simultaneous free pan
  const activePointers = new Map();
  let lastPinchDist = null;
  let lastPinchMid = null;
  canvas.addEventListener('pointerdown', (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      dragging = false;
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      lastPinchMid = { x: 0.5 * (pts[0].x + pts[1].x), y: 0.5 * (pts[0].y + pts[1].y) };
      panPlaneY = cam.ty;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: 0.5 * (pts[0].x + pts[1].x), y: 0.5 * (pts[0].y + pts[1].y) };
      if (lastPinchMid) panByScreenDelta(lastPinchMid.x, lastPinchMid.y, mid.x, mid.y);
      if (lastPinchDist && d > 0) {
        cam.dist = Math.max(0.22, Math.min(15.5, cam.dist * (lastPinchDist / d)));
        camTarget = null;
        clearActiveCamBtn();
      }
      lastPinchDist = d;
      lastPinchMid = mid;
    }
  });
  const clearPtr = (e) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) { lastPinchDist = null; lastPinchMid = null; }
  };
  canvas.addEventListener('pointerup', clearPtr);
  canvas.addEventListener('pointercancel', clearPtr);

  // Scroll-wheel zoom smoothly toward the exact terrain point under the cursor
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault(); camTarget = null;
    clearActiveCamBtn();
    dismissWelcomeToast(false);
    const oldDist = cam.dist;
    const scale = Math.exp(Math.max(-180, Math.min(180, e.deltaY)) * 0.0012);
    const newDist = Math.max(0.22, Math.min(15.5, oldDist * scale));
    if (newDist < oldDist) {
      const hit = raycastTerrain(e.clientX, e.clientY);
      if (hit) {
        const ratio = 1 - newDist / oldDist;
        cam.tx += (hit.x - cam.tx) * ratio;
        cam.tz += (hit.z - cam.tz) * ratio;
        cam.ty += (hit.y - cam.ty) * ratio;
        clampTargetXZ();
      }
    }
    cam.dist = newDist;
  }, { passive: false });

  // =========================================================================
  // 9. 12 Interactive Reference Landmarks (Semantic Labels + KPI Inspector)
  // =========================================================================
  const pinsLayer = document.getElementById('pinsLayer');
  const pinColor = (p) => {
    const d = p.domain || '';
    if (p.id === 'PIN-07' || d.includes('grid')) return '#38bdf8';
    if (p.id === 'PIN-09' || d.includes('heritage') || d.includes('eco') || d.includes('forestry')) return '#10b981';
    if (d.includes('erosion')) return '#f43f5e';
    if (d.includes('wind')) return '#f97316';
    return '#38bdf8';
  };
  let activePinId = null;

  function getPinShortLabel(p) {
    const entry = PIN_SHORT_LABELS[p.id];
    return entry ? entry[currentLang] : p.id;
  }

  function focusPin(p) {
    openInspector(p);
    clearActiveCamBtn();
    const [wx, wy, wz] = latLonToWorld(p.lat, p.lon, exag, 0.03);
    camTarget = { yaw: cam.yaw, pitch: 0.38, dist: 1.45, tx: wx, ty: wy, tz: wz };
  }

  const pinEls = PAYLOAD.pins.map((p) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pin-dot';
    el.innerHTML = `<span class="pin-dot-circle" style="background:${pinColor(p)}"></span><span class="pin-label">${getPinShortLabel(p)}</span><span class="pin-code">${p.id}</span><span class="pin-stem"></span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissWelcomeToast(false);
      focusPin(p);
    });
    pinsLayer.appendChild(el);
    return { p, el };
  });

  function openInspector(p) {
    activePinId = p.id;
    const c = UI_COPY[currentLang];
    const esPin = currentLang === 'es' ? PIN_TRANSLATIONS_ES[p.id] : null;
    const meta = PIN_META_EXTRA[p.id] || {};
    const [u, v] = latLonToUV(p.lat, p.lon);
    const elvVal = sampleElevM(u, v);
    const slpVal = sampleGrid(SLOPE_DEG, u, v);
    const wspVal = sampleGrid(WIND_SPD, u, v);
    const fmt = (val, dec) => currentLang === 'es' ? val.toFixed(dec).replace('.', ',') : val.toFixed(dec);

    const catEl = document.getElementById('inspCat');
    if (catEl) catEl.textContent = meta.cat ? meta.cat[currentLang] : p.id;

    const statusEl = document.getElementById('inspStatus');
    if (statusEl) {
      const isInside = p.inside !== false;
      statusEl.textContent = isInside ? c.inspInside : c.inspOutside;
      statusEl.className = `insp-status ${isInside ? 'inside' : 'outside'}`;
    }

    document.getElementById('inspName').textContent = esPin ? esPin.name : p.name;

    const kpisEl = document.getElementById('inspKpis');
    if (kpisEl) {
      const thirdLabel = meta.showWind ? c.kpiWind : c.kpiArea;
      const thirdVal = meta.showWind
        ? `~${fmt(wspVal, 1)} m/s`
        : (meta.area ? meta.area[currentLang] : '—');
      kpisEl.innerHTML = `
        <div class="insp-kpi"><span>${c.kpiElev}</span><strong>${elvVal.toFixed(0)} m</strong></div>
        <div class="insp-kpi"><span>${c.kpiSlope}</span><strong>${fmt(slpVal, 1)}°</strong></div>
        <div class="insp-kpi"><span>${thirdLabel}</span><strong>${thirdVal}</strong></div>
      `;
    }

    document.getElementById('inspMeta').textContent = `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} · ${p.id}`;
    document.getElementById('inspSummary').textContent = esPin ? esPin.summary : p.summary;

    const tiersEl = document.getElementById('inspTiers');
    if (tiersEl) {
      const tags = (p.tier || '').split('+').map((s) => s.trim()).filter(Boolean);
      tiersEl.innerHTML = `<span>${c.inspSources}:</span>` + tags.map((t) => `<span class="tier-chip">${t}</span>`).join('');
    }

    const mapsEl = document.getElementById('inspMaps');
    mapsEl.href = p.maps_url;
    mapsEl.textContent = c.inspMaps;
    const copyEl = document.getElementById('inspCopy');
    copyEl.textContent = c.inspCopy;
    copyEl.onclick = function () {
      navigator.clipboard.writeText(`${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`);
      this.textContent = UI_COPY[currentLang].inspCopied;
      setTimeout(() => (this.textContent = UI_COPY[currentLang].inspCopy), 1200);
    };

    const idx = PAYLOAD.pins.findIndex((x) => x.id === p.id);
    const prevBtn = document.getElementById('inspPrev');
    const nextBtn = document.getElementById('inspNext');
    const counterEl = document.getElementById('inspCounter');
    if (prevBtn) prevBtn.textContent = c.inspPrev;
    if (nextBtn) nextBtn.textContent = c.inspNext;
    if (counterEl) counterEl.textContent = `${idx + 1} / ${PAYLOAD.pins.length}`;

    document.getElementById('inspector').classList.remove('hidden');
    const st = document.getElementById('stageEl');
    if (st) st.classList.add('inspector-open');
  }

  function closeInspector() {
    activePinId = null;
    document.getElementById('inspector').classList.add('hidden');
    const st = document.getElementById('stageEl');
    if (st) st.classList.remove('inspector-open');
  }
  document.getElementById('closeInspector').addEventListener('click', closeInspector);

  const inspPrevBtn = document.getElementById('inspPrev');
  const inspNextBtn = document.getElementById('inspNext');
  if (inspPrevBtn) {
    inspPrevBtn.addEventListener('click', () => {
      const idx = PAYLOAD.pins.findIndex((x) => x.id === activePinId);
      const nextIdx = (idx <= 0 ? PAYLOAD.pins.length - 1 : idx - 1);
      focusPin(PAYLOAD.pins[nextIdx]);
    });
  }
  if (inspNextBtn) {
    inspNextBtn.addEventListener('click', () => {
      const idx = PAYLOAD.pins.findIndex((x) => x.id === activePinId);
      const nextIdx = (idx < 0 || idx >= PAYLOAD.pins.length - 1) ? 0 : idx + 1;
      focusPin(PAYLOAD.pins[nextIdx]);
    });
  }

  function projectToScreen(wx, wy, wz, mvp, w, h) {
    const cx = mvp[0]*wx + mvp[4]*wy + mvp[8]*wz + mvp[12];
    const cy = mvp[1]*wx + mvp[5]*wy + mvp[9]*wz + mvp[13];
    const cz = mvp[2]*wx + mvp[6]*wy + mvp[10]*wz + mvp[14];
    const cw = mvp[3]*wx + mvp[7]*wy + mvp[11]*wz + mvp[15];
    if (cw <= 0.05) return null;
    const ndcX = cx / cw, ndcY = cy / cw, ndcZ = cz / cw;
    if (ndcX < -1.04 || ndcX > 1.04 || ndcY < -1.04 || ndcY > 1.04 || ndcZ > 1.0) return null;
    return [(ndcX * 0.5 + 0.5) * w, (1.0 - (ndcY * 0.5 + 0.5)) * h, ndcZ];
  }

  // =========================================================================
  // 10. Draw Helpers & 60-FPS Render Loop
  // =========================================================================
  const uLocPBR = {
    uMVP: gl.getUniformLocation(progPBR, 'uMVP'),
    uModel: gl.getUniformLocation(progPBR, 'uModel'),
    uColor: gl.getUniformLocation(progPBR, 'uColor'),
    uSunDir: gl.getUniformLocation(progPBR, 'uSunDir'),
    uCamPos: gl.getUniformLocation(progPBR, 'uCamPos'),
    uSunElev01: gl.getUniformLocation(progPBR, 'uSunElev01'),
    uRoughness: gl.getUniformLocation(progPBR, 'uRoughness'),
    uMetallic: gl.getUniformLocation(progPBR, 'uMetallic'),
    uEmissive: gl.getUniformLocation(progPBR, 'uEmissive'),
  };

  function drawPBR(mesh, mvp, model, color, sunDir, eye, sunElev01, roughness = 0.55, metallic = 0.0, emissive = 0.0) {
    gl.useProgram(progPBR);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bP);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bN);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bA);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(uLocPBR.uMVP, false, mvp);
    gl.uniformMatrix4fv(uLocPBR.uModel, false, model);
    gl.uniform4fv(uLocPBR.uColor, color);
    gl.uniform3fv(uLocPBR.uSunDir, sunDir);
    gl.uniform3fv(uLocPBR.uCamPos, eye);
    gl.uniform1f(uLocPBR.uSunElev01, sunElev01);
    gl.uniform1f(uLocPBR.uRoughness, roughness);
    gl.uniform1f(uLocPBR.uMetallic, metallic);
    gl.uniform1f(uLocPBR.uEmissive, emissive);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  function drawRibbon(mesh, mvp, color, animTime, mode = 0.0) {
    if (!mesh || !mesh.count) return;
    gl.useProgram(progRibbon);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bP);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bUV);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(gl.getUniformLocation(progRibbon, 'uMVP'), false, mvp);
    gl.uniform4fv(gl.getUniformLocation(progRibbon, 'uColor'), color);
    gl.uniform1f(gl.getUniformLocation(progRibbon, 'uTime'), animTime);
    gl.uniform1f(gl.getUniformLocation(progRibbon, 'uMode'), mode);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  function drawFlowPulses(mesh, mvp, animTime, baseCol, pulseCol, freq, speed, baseAlpha) {
    if (!mesh || !mesh.count) return;
    gl.useProgram(progFlowPulse);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bP);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bF);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(gl.getUniformLocation(progFlowPulse, 'uMVP'), false, mvp);
    gl.uniform1f(gl.getUniformLocation(progFlowPulse, 'uTime'), animTime);
    gl.uniform3fv(gl.getUniformLocation(progFlowPulse, 'uBaseCol'), baseCol);
    gl.uniform3fv(gl.getUniformLocation(progFlowPulse, 'uPulseCol'), pulseCol);
    gl.uniform1f(gl.getUniformLocation(progFlowPulse, 'uFreq'), freq);
    gl.uniform1f(gl.getUniformLocation(progFlowPulse, 'uSpeed'), speed);
    gl.uniform1f(gl.getUniformLocation(progFlowPulse, 'uBaseAlpha'), baseAlpha);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  let dataReady = false;
  let animTime = 0;
  let lastTs = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
  }

  function renderOnce(ts) {
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) * 0.001 : 0.016);
    lastTs = ts;
    animTime = ts * 0.001;
    resizeCanvas();
    if (!dataReady) return;

    // Continuous free-roam keyboard flight (WASD / Arrow keys / Q-E / +/-)
    if (keysDown.size > 0) {
      let fwd = 0, right = 0, yawDelta = 0, zoomDelta = 0;
      if (keysDown.has('w') || keysDown.has('arrowup')) fwd += 1;
      if (keysDown.has('s') || keysDown.has('arrowdown')) fwd -= 1;
      if (!tourActive) {
        if (keysDown.has('a') || keysDown.has('arrowleft')) right -= 1;
        if (keysDown.has('d') || keysDown.has('arrowright')) right += 1;
      } else {
        if (keysDown.has('a')) right -= 1;
        if (keysDown.has('d')) right += 1;
      }
      if (keysDown.has('q')) yawDelta -= 1;
      if (keysDown.has('e')) yawDelta += 1;
      if (keysDown.has('=') || keysDown.has('+')) zoomDelta -= 1;
      if (keysDown.has('-') || keysDown.has('_')) zoomDelta += 1;

      if (fwd !== 0 || right !== 0 || yawDelta !== 0 || zoomDelta !== 0) {
        camTarget = null;
        clearActiveCamBtn();
        dismissWelcomeToast(false);
        const speed = Math.max(0.28, cam.dist * 0.72) * dt;
        const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
        cam.tx += (-sy * fwd + cy * right) * speed;
        cam.tz += (-cy * fwd - sy * right) * speed;
        cam.yaw += yawDelta * 1.15 * dt;
        if (zoomDelta !== 0) {
          cam.dist = Math.max(0.22, Math.min(15.5, cam.dist * Math.exp(zoomDelta * 1.2 * dt)));
        }
        clampTargetXZ();
      }
    }

    if (camTarget) {
      let done = true;
      for (const k of ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz']) {
        const diff = camTarget[k] - cam[k];
        if (Math.abs(diff) > 0.003) { cam[k] += diff * 0.10; done = false; }
        else cam[k] = camTarget[k];
      }
      if (done) camTarget = null;
    } else {
      // Gently follow terrain elevation beneath the free camera target so hills never clip
      const gY = getGroundYAtWorld(cam.tx, cam.tz);
      cam.ty += (gY - cam.ty) * Math.min(1, dt * 7.5);
      if (document.getElementById('autoOrbitChk').checked && !dragging) {
        cam.yaw += 0.0016;
      }
    }

    const eye = [
      cam.tx + cam.dist * Math.cos(cam.pitch) * Math.sin(cam.yaw),
      cam.ty + cam.dist * Math.sin(cam.pitch),
      cam.tz + cam.dist * Math.cos(cam.pitch) * Math.cos(cam.yaw),
    ];
    lastEye = eye;
    const compassNeedle = document.getElementById('compassNeedle');
    if (compassNeedle) {
      compassNeedle.style.transform = `rotate(${((cam.yaw * 180) / Math.PI).toFixed(1)}deg)`;
    }
    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = M4.perspective((40 * Math.PI) / 180, aspect, 0.025, 80.0);
    const view = M4.lookAt(eye, [cam.tx, cam.ty, cam.tz], [0, 1, 0]);
    const mvp = M4.mul(proj, view);
    const invVP = M4.invert(mvp);
    lastInvVP = invVP;
    const sunDir = getSunVector();
    const sunElev01 = (sunElevDeg - 5.0) / 70.0;
    const elevSpanKm = ((DEM_MAX - DEM_MIN) / 1000.0) * exag;

    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);

    // PASS 1: Physical Sky Dome
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.useProgram(progSky);
    gl.bindVertexArray(null);
    gl.uniformMatrix4fv(gl.getUniformLocation(progSky, 'uInvVP'), false, invVP);
    gl.uniform3fv(gl.getUniformLocation(progSky, 'uCamPos'), eye);
    gl.uniform3fv(gl.getUniformLocation(progSky, 'uSunDir'), sunDir);
    gl.uniform1f(gl.getUniformLocation(progSky, 'uSunElev01'), sunElev01);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);

    // PASS 2: Hyper-Real 256x256 Terrain with 16-Step Raymarched Cast Shadows
    gl.useProgram(progTerrain);
    gl.bindVertexArray(vaoTerrain);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, terrainTex);
    gl.uniform1i(gl.getUniformLocation(progTerrain, 'uTex'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, demTex);
    gl.uniform1i(gl.getUniformLocation(progTerrain, 'uDemTex'), 1);
    gl.uniformMatrix4fv(gl.getUniformLocation(progTerrain, 'uMVP'), false, mvp);
    gl.uniform2fv(gl.getUniformLocation(progTerrain, 'uTerrainSizeKm'), [W_KM, D_KM]);
    gl.uniform1f(gl.getUniformLocation(progTerrain, 'uElevSpanKm'), elevSpanKm);
    gl.uniform1f(gl.getUniformLocation(progTerrain, 'uDemMinM'), DEM_MIN);
    gl.uniform1f(gl.getUniformLocation(progTerrain, 'uDemMaxM'), DEM_MAX);
    gl.uniform1f(gl.getUniformLocation(progTerrain, 'uShowContours'), showContours ? 1.0 : 0.0);
    gl.uniform3fv(gl.getUniformLocation(progTerrain, 'uSunDir'), sunDir);
    gl.uniform3fv(gl.getUniformLocation(progTerrain, 'uCamPos'), eye);
    gl.uniform1f(gl.getUniformLocation(progTerrain, 'uSunElev01'), sunElev01);
    const photoWeight = currentSurface === 'satellite' ? 1.0 : currentSurface === 'rodales' ? 0.14 : currentSurface === 'cadastre' ? 0.85 : currentSurface === 'geology' ? 0.80 : 0.72;
    gl.uniform1f(gl.getUniformLocation(progTerrain, 'uIsPhotoMode'), photoWeight);
    gl.drawElements(gl.TRIANGLES, terrainIdx.length, gl.UNSIGNED_INT, 0);

    // PASS 3: Geological Cross-Section Pedestal Skirt (with Maicillo Corestones)
    gl.useProgram(progSkirt);
    gl.bindVertexArray(vaoSkirt);
    gl.uniformMatrix4fv(gl.getUniformLocation(progSkirt, 'uMVP'), false, mvp);
    gl.uniform3fv(gl.getUniformLocation(progSkirt, 'uSunDir'), sunDir);
    gl.uniform3fv(gl.getUniformLocation(progSkirt, 'uCamPos'), eye);
    gl.uniform1f(gl.getUniformLocation(progSkirt, 'uSunElev01'), sunElev01);
    gl.drawArrays(gl.TRIANGLES, 0, skirtCount);
    gl.bindVertexArray(null);

    // PASS 4: Opaque 1:1 Metric 3D Assets
    const idMat = M4.identity();
    const wtgYaw = 0.384; // Aligned into dominant SSE wind (158° -> 338° NNW)

    if (layers.turbines) {
      const hubFwdX = Math.sin(wtgYaw) * 0.0068, hubFwdZ = Math.cos(wtgYaw) * 0.0068;
      const strobe = Math.sin(animTime * 3.8) > 0.45 ? 1.0 : 0.15;
      for (let i = 0; i < PAYLOAD.turbines_on_estate.length; i++) {
        const wtg = PAYLOAD.turbines_on_estate[i];
        const [x, y, z] = latLonToWorld(wtg.lat, wtg.lon, exag, 0);
        const mBase = M4.trs(x, y, z, wtgYaw, 0, 1, 1, 1);
        drawPBR(ASSETS.wtgGravelPad, mvp, mBase, [0.48, 0.44, 0.39, 1.0], sunDir, eye, sunElev01, 0.94, 0.0, 0.0);
        drawPBR(ASSETS.wtgPlinth, mvp, mBase, [0.60, 0.59, 0.56, 1.0], sunDir, eye, sunElev01, 0.88, 0.0, 0.0);
        drawPBR(ASSETS.wtgBaseDark, mvp, mBase, [0.32, 0.34, 0.36, 1.0], sunDir, eye, sunElev01, 0.48, 0.60, 0.0);
        drawPBR(ASSETS.wtgTower, mvp, mBase, [0.87, 0.88, 0.87, 1.0], sunDir, eye, sunElev01, 0.42, 0.16, 0.0);
        const mHub = M4.trs(x, y + WTG_HUB_Y, z, wtgYaw, 0, 1, 1, 1);
        drawPBR(ASSETS.wtgNacelleBody, mvp, mHub, [0.86, 0.87, 0.86, 1.0], sunDir, eye, sunElev01, 0.36, 0.20, 0.0);
        drawPBR(ASSETS.wtgNacelleDetail, mvp, mHub, [0.20, 0.22, 0.24, 1.0], sunDir, eye, sunElev01, 0.55, 0.50, 0.0);
        drawPBR(ASSETS.wtgBeacon, mvp, mHub, [0.98, 0.12, 0.10, 1.0], sunDir, eye, sunElev01, 0.2, 0.0, strobe);
        // Realistic ~8 RPM (0.82 rad/s) twisted NACA blades with red aviation warning tip bands
        const rpm = 0.80 + 0.07 * Math.sin(i * 2.1);
        for (let b = 0; b < 3; b++) {
          const ang = animTime * rpm + i * 0.9 + b * ((Math.PI * 2) / 3);
          const mBl = M4.trs(x + hubFwdX, y + WTG_HUB_Y, z + hubFwdZ, wtgYaw, ang, 1, 1, 1);
          drawPBR(ASSETS.wtgBladeWhite, mvp, mBl, [0.90, 0.91, 0.90, 1.0], sunDir, eye, sunElev01, 0.30, 0.06, 0.0);
          drawPBR(ASSETS.wtgBladeTipRed, mvp, mBl, [0.82, 0.13, 0.10, 1.0], sunDir, eye, sunElev01, 0.32, 0.05, 0.0);
        }
      }
    }

    if (layers.grid66) {
      const drawPylonList = (list, yaw) => {
        for (const tw of list) {
          const [x, y, z] = latLonToWorld(tw.lat, tw.lon, exag, 0);
          const mTw = M4.trs(x, y, z, yaw, 0, 1, 1, 1);
          drawPBR(ASSETS.pylonPad, mvp, mTw, [0.50, 0.43, 0.34, 1.0], sunDir, eye, sunElev01, 0.95, 0.0, 0.0);
          drawPBR(ASSETS.pylonPiers, mvp, mTw, [0.58, 0.57, 0.54, 1.0], sunDir, eye, sunElev01, 0.88, 0.0, 0.0);
          drawPBR(ASSETS.pylonSteel, mvp, mTw, [0.44, 0.47, 0.50, 1.0], sunDir, eye, sunElev01, 0.40, 0.75, 0.0);
          drawPBR(ASSETS.pylonInsulators, mvp, mTw, [0.16, 0.12, 0.10, 1.0], sunDir, eye, sunElev01, 0.22, 0.12, 0.0);
        }
      };
      drawPylonList(PAYLOAD.towers_66kv, LAT_YAW);
      drawPylonList(EXT_TOWERS, EXT_YAW);
      if (wire66Mesh) {
        drawPBR(wire66Mesh, mvp, idMat, [0.58, 0.60, 0.62, 1.0], sunDir, eye, sunElev01, 0.26, 0.88, 0.0);
      }
      if (wireExt66Mesh) {
        drawPBR(wireExt66Mesh, mvp, idMat, [0.58, 0.60, 0.62, 1.0], sunDir, eye, sunElev01, 0.26, 0.88, 0.0);
      }
      for (const pt of aviationBallPositions) {
        drawPBR(ASSETS.aviationBall, mvp, M4.trs(pt[0], pt[1], pt[2], 0, 0, 1, 1, 1), [0.92, 0.32, 0.08, 1.0], sunDir, eye, sunElev01, 0.4, 0.0, 0.12);
      }
    }

    if (layers.eco) {
      // Casco de Fundo (SC 2.10 ha): 3 independent terrain-grounded structures to eliminate slope clipping
      const [mx, my, mz] = latLonToWorld(-35.443841, -72.333293, exag, 0);
      const mMain = M4.trs(mx, my, mz, 0.24, 0, 1, 1, 1);
      drawPBR(ASSETS.cascoMainPad, mvp, mMain, [0.42, 0.36, 0.28, 1.0], sunDir, eye, sunElev01, 0.94, 0.0, 0.0);
      drawPBR(ASSETS.cascoMainAdobe, mvp, mMain, [0.80, 0.75, 0.66, 1.0], sunDir, eye, sunElev01, 0.90, 0.0, 0.0);
      drawPBR(ASSETS.cascoMainTimber, mvp, mMain, [0.28, 0.22, 0.17, 1.0], sunDir, eye, sunElev01, 0.90, 0.0, 0.0);
      drawPBR(ASSETS.cascoMainRoof, mvp, mMain, [0.52, 0.25, 0.16, 1.0], sunDir, eye, sunElev01, 0.78, 0.0, 0.0);

      const [cx, cy, cz] = latLonToWorld(-35.44406, -72.33344, exag, 0);
      const mCot = M4.trs(cx, cy, cz, 0.24, 0, 1, 1, 1);
      drawPBR(ASSETS.cascoCottagePad, mvp, mCot, [0.42, 0.36, 0.28, 1.0], sunDir, eye, sunElev01, 0.94, 0.0, 0.0);
      drawPBR(ASSETS.cascoCottageAdobe, mvp, mCot, [0.78, 0.73, 0.64, 1.0], sunDir, eye, sunElev01, 0.90, 0.0, 0.0);
      drawPBR(ASSETS.cascoCottageRoof, mvp, mCot, [0.50, 0.24, 0.15, 1.0], sunDir, eye, sunElev01, 0.78, 0.0, 0.0);

      const [gx, gy, gz] = latLonToWorld(-35.44387, -72.33297, exag, 0);
      const mGal = M4.trs(gx, gy, gz, 0.24, 0, 1, 1, 1);
      drawPBR(ASSETS.cascoGalponPad, mvp, mGal, [0.44, 0.38, 0.30, 1.0], sunDir, eye, sunElev01, 0.94, 0.0, 0.0);
      drawPBR(ASSETS.cascoGalponTimber, mvp, mGal, [0.30, 0.24, 0.18, 1.0], sunDir, eye, sunElev01, 0.90, 0.0, 0.0);
      drawPBR(ASSETS.cascoGalponRoof, mvp, mGal, [0.44, 0.47, 0.50, 1.0], sunDir, eye, sunElev01, 0.52, 0.48, 0.0);

      // 125 Instanced Bosque Maulino Native Crowns across Official Qb Watershed Canyons
      gl.useProgram(progInstForest);
      gl.bindVertexArray(vaoForest);
      gl.uniformMatrix4fv(gl.getUniformLocation(progInstForest, 'uMVP'), false, mvp);
      gl.uniform3fv(gl.getUniformLocation(progInstForest, 'uSunDir'), sunDir);
      gl.uniform3fv(gl.getUniformLocation(progInstForest, 'uCamPos'), eye);
      gl.uniform1f(gl.getUniformLocation(progInstForest, 'uSunElev01'), sunElev01);
      gl.uniform1f(gl.getUniformLocation(progInstForest, 'uEcoGlow'), currentSurface === 'hydrology' ? 0.22 : 0.0);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, ASSETS.maulinoCrown.count, FOREST_INSTANCES.length);
      gl.bindVertexArray(null);
    }

    if (layers.erosion) {
      // Tranque Pantanillos (raised water plane + deep clay collar + downslope earthen berm)
      const [px, py, pz] = latLonToWorld(-35.4400, -72.3328, exag, 0.0022);
      const mPond = M4.trs(px, py, pz, 0.45, 0, 1, 1, 1);
      drawPBR(ASSETS.pondDamBerm, mvp, mPond, [0.38, 0.31, 0.22, 1.0], sunDir, eye, sunElev01, 0.94, 0.0, 0.0);
      drawPBR(ASSETS.pondShoreCollar, mvp, mPond, [0.14, 0.12, 0.09, 1.0], sunDir, eye, sunElev01, 0.32, 0.0, 0.0);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(progWater);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.pondWater.bP);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.pondWater.bS);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(gl.getUniformLocation(progWater, 'uMVP'), false, mvp);
      gl.uniformMatrix4fv(gl.getUniformLocation(progWater, 'uModel'), false, mPond);
      gl.uniform3fv(gl.getUniformLocation(progWater, 'uSunDir'), sunDir);
      gl.uniform3fv(gl.getUniformLocation(progWater, 'uCamPos'), eye);
      gl.uniform1f(gl.getUniformLocation(progWater, 'uSunElev01'), sunElev01);
      gl.uniform1f(gl.getUniformLocation(progWater, 'uTime'), animTime);
      gl.drawArrays(gl.TRIANGLES, 0, ASSETS.pondWater.count);
      gl.disable(gl.BLEND);
    }

    if (layers.boundaries && (currentSurface === 'cadastre' || currentSurface === 'rodales')) {
      // Subtle perimeter survey beacons along official ROL 443-6 vertices
      const step = Math.max(1, Math.floor(OFFICIAL_RING.length / 26));
      for (let i = 0; i < OFFICIAL_RING.length; i += step) {
        const [bx, by, bz] = latLonToWorld(OFFICIAL_RING[i][0], OFFICIAL_RING[i][1], exag, 0);
        drawPBR(ASSETS.surveyPost, mvp, M4.trs(bx, by, bz, 0, 0, 1, 1, 1), [0.95, 0.78, 0.28, 1.0], sunDir, eye, sunElev01, 0.5, 0.0, 0.20);
      }
    }

    // PASS 5: Soft Shadows, Modelled Wind Streamlines, Wakes, Hydro/Runoff Pulses & Ribbons
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    if (layers.turbines) {
      for (const wtg of PAYLOAD.turbines_on_estate) {
        const [x, y, z] = latLonToWorld(wtg.lat, wtg.lon, exag, 0);
        drawPBR(ASSETS.wtgShadowDisc, mvp, M4.trs(x, y, z, 0, 0, 1, 1, 1), [0.02, 0.03, 0.04, 0.18], sunDir, eye, sunElev01, 1.0, 0.0, 1.0);
      }
      // Helical downwind aerodynamic wake plumes when Wind layer or Wind Streamlines enabled
      if (layers.windFlow || currentSurface === 'wind') {
        gl.useProgram(progWake);
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.wtgWakeCone.bP);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.wtgWakeCone.bN);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, ASSETS.wtgWakeCone.bU);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(progWake, 'uMVP'), false, mvp);
        gl.uniform3fv(gl.getUniformLocation(progWake, 'uCamPos'), eye);
        gl.uniform1f(gl.getUniformLocation(progWake, 'uTime'), animTime);
        for (let i = 0; i < PAYLOAD.turbines_on_estate.length; i++) {
          const wtg = PAYLOAD.turbines_on_estate[i];
          const [x, y, z] = latLonToWorld(wtg.lat, wtg.lon, exag, WTG_HUB_Y);
          gl.uniformMatrix4fv(gl.getUniformLocation(progWake, 'uModel'), false, M4.trs(x, y, z, wtgYaw, 0, 1, 1, 1));
          gl.uniform1f(gl.getUniformLocation(progWake, 'uPhase'), i * 1.4);
          gl.drawArrays(gl.TRIANGLES, 0, ASSETS.wtgWakeCone.count);
        }
      }
    }

    // 180 Animated Hub-Height Wind Streamlines
    if (layers.windFlow || currentSurface === 'wind') {
      updateAndUploadWindParticles(dt);
      gl.useProgram(progWindStream);
      gl.bindVertexArray(vaoWind);
      gl.uniformMatrix4fv(gl.getUniformLocation(progWindStream, 'uMVP'), false, mvp);
      gl.uniform1f(gl.getUniformLocation(progWindStream, 'uWindAlpha'), currentSurface === 'wind' ? 0.56 : 0.36);
      gl.drawArrays(gl.TRIANGLES, 0, WIND_VERTS);
      gl.bindVertexArray(null);
    }

    // Animated Downstream Hydro Pulses & Erosion Scarps (gated to thematic surfaces for clean default satellite diorama)
    if (currentSurface === 'hydrology') {
      drawFlowPulses(hydroFlowMesh, mvp, animTime, [0.14, 0.58, 0.88], [0.75, 0.96, 1.0], 4.2, 0.85, 0.34);
    }
    if (currentSurface === 'erosion' || (currentSurface === 'hydrology' && layers.erosion)) {
      drawFlowPulses(stormRunoffMesh, mvp, animTime, [0.92, 0.32, 0.18], [1.0, 0.84, 0.35], 9.0, 1.35, currentSurface === 'erosion' ? 0.32 : 0.16);
      const pulseA = 0.42 + 0.18 * Math.sin(animTime * 3.0);
      drawRibbon(ribbons.ero41Inner, mvp, [0.96, 0.22, 0.34, 0.68], animTime, 0.0);
      drawRibbon(ribbons.ero41Outer, mvp, [0.96, 0.22, 0.34, pulseA], animTime, 1.0);
      drawRibbon(ribbons.ero37Ring, mvp, [0.98, 0.56, 0.16, 0.52], animTime, 0.0);
    }

    if (layers.boundaries) {
      const rolA = (currentSurface === 'cadastre' || currentSurface === 'rodales') ? 0.56 : 0.44;
      const uchA = (currentSurface === 'cadastre' || currentSurface === 'rodales' || currentSurface === 'hydrology') ? 0.26 : 0.14;
      drawRibbon(ribbons.officialRol, mvp, [0.93, 0.78, 0.36, rolA], animTime, 0.0);
      drawRibbon(ribbons.uchile, mvp, [0.32, 0.72, 0.54, uchA], animTime, 0.0);
    }
    if (layers.grid66 && (currentSurface === 'wind' || currentSurface === 'cadastre')) {
      if (ribbons.setbackLat) drawRibbon(ribbons.setbackLat, mvp, [0.94, 0.28, 0.30, 0.26], animTime, 1.0);
      if (ribbons.setbackExt) drawRibbon(ribbons.setbackExt, mvp, [0.94, 0.38, 0.38, 0.18], animTime, 1.0);
    }
    if (layers.geology || currentSurface === 'geology') {
      drawRibbon(ribbons.fault0, mvp, [0.86, 0.50, 0.96, 0.62], animTime, 2.0);
      drawRibbon(ribbons.fault1, mvp, [0.86, 0.50, 0.96, 0.62], animTime, 2.0);
    }
    if (currentSurface === 'hydrology') {
      const breathe = 0.34 + 0.08 * Math.sin(animTime * 1.4);
      drawRibbon(ribbons.ecoAuraQb1, mvp, [0.16, 0.82, 0.56, breathe], animTime, 0.0);
      drawRibbon(ribbons.ecoAuraQb2, mvp, [0.16, 0.82, 0.56, breathe], animTime, 0.0);
      drawRibbon(ribbons.fireRadius1500, mvp, [0.96, 0.75, 0.24, 0.42], animTime, 1.0);
    }

    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // PASS 6: Depth-Sorted Pin Projection with Automatic Screen-Space Decluttering
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const projected = [];
    for (const item of pinEls) {
      if (!layers.pins) { item.el.style.display = 'none'; continue; }
      const [wx, wy, wz] = latLonToWorld(item.p.lat, item.p.lon, exag, 0.055);
      const scr = projectToScreen(wx, wy, wz, mvp, cw, ch);
      if (!scr) { item.el.style.display = 'none'; continue; }
      projected.push({ item, x: scr[0], y: scr[1], z: scr[2] });
    }
    projected.sort((a, b) => a.z - b.z);
    const placed = [];
    for (const pr of projected) {
      const { item, x, y, z } = pr;
      const isFocused = item.p.id === activePinId;
      let overlaps = false;
      if (!isFocused) {
        for (const q of placed) {
          if (Math.abs(x - q.x) < 92 && Math.abs(y - q.y) < 28) { overlaps = true; break; }
        }
      }
      if (!overlaps) placed.push({ x, y });
      item.el.style.display = 'flex';
      item.el.style.left = x.toFixed(1) + 'px';
      item.el.style.top = y.toFixed(1) + 'px';
      item.el.style.zIndex = String(isFocused ? 45 : Math.round((1 - z) * 20));
      item.el.classList.toggle('pin-dimmed', overlaps);
      item.el.classList.toggle('pin-active', isFocused);
    }
  }

  function loop(ts) {
    renderOnce(ts);
    requestAnimationFrame(loop);
  }

  // =========================================================================
  // 11. Wire Controls, Bilingual ES/EN Sync, 6-Step Guided Tour & Glossary
  // =========================================================================
  const stageEl = document.getElementById('stageEl');
  const sidebar = document.getElementById('sidebar');
  const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
  const tourCard = document.getElementById('tourCard');
  let tourActive = false;
  let tourIdx = 0;

  const surfBtns = document.querySelectorAll('.surf-btn');
  function selectSurface(mode) {
    surfBtns.forEach((b) => b.classList.toggle('active', b.dataset.surf === mode));
    buildSurfaceTexture(mode);
  }
  surfBtns.forEach((b) => b.addEventListener('click', () => {
    dismissWelcomeToast(false);
    selectSurface(b.dataset.surf);
  }));

  document.querySelectorAll('.layer-chk').forEach((chk) => {
    chk.addEventListener('change', () => { layers[chk.dataset.layer] = chk.checked; });
  });

  const lightBtns = document.querySelectorAll('.light-btn');
  function selectLighting(preset) {
    const cfg = LIGHT_PRESETS[preset];
    if (!cfg) return;
    sunElevDeg = cfg.elev; sunAzimDeg = cfg.azim;
    document.getElementById('sunElevSlider').value = sunElevDeg;
    document.getElementById('sunAzimSlider').value = sunAzimDeg;
    document.getElementById('sunElevReadout').textContent = sunElevDeg + '°';
    document.getElementById('sunAzimReadout').textContent = sunAzimDeg + '°';
    lightBtns.forEach((b) => b.classList.toggle('active', b.dataset.light === preset));
  }
  lightBtns.forEach((b) => b.addEventListener('click', () => selectLighting(b.dataset.light)));

  document.getElementById('sunElevSlider').addEventListener('input', (e) => {
    sunElevDeg = parseFloat(e.target.value);
    document.getElementById('sunElevReadout').textContent = sunElevDeg + '°';
    lightBtns.forEach((b) => b.classList.remove('active'));
  });
  document.getElementById('sunAzimSlider').addEventListener('input', (e) => {
    sunAzimDeg = parseFloat(e.target.value);
    document.getElementById('sunAzimReadout').textContent = sunAzimDeg + '°';
    lightBtns.forEach((b) => b.classList.remove('active'));
  });
  document.getElementById('exagSlider').addEventListener('input', (e) => {
    exag = parseFloat(e.target.value);
    document.getElementById('exagReadout').textContent = exag.toFixed(1) + '×';
    if (dataReady) { rebuildTerrainAndSkirt(); rebuildOverlayRibbons(); }
  });
  const contourChk = document.getElementById('contoursChk');
  if (contourChk) {
    contourChk.addEventListener('change', () => { showContours = contourChk.checked; });
  }
  const resetVisualBtn = document.getElementById('resetVisualBtn');
  if (resetVisualBtn) {
    resetVisualBtn.addEventListener('click', () => {
      selectLighting('golden');
      exag = 1.0;
      document.getElementById('exagSlider').value = '1.0';
      document.getElementById('exagReadout').textContent = '1.0×';
      showContours = false;
      if (contourChk) contourChk.checked = false;
      const orbitChk = document.getElementById('autoOrbitChk');
      if (orbitChk) orbitChk.checked = false;
      if (dataReady) { rebuildTerrainAndSkirt(); rebuildOverlayRibbons(); }
    });
  }

  const camBtns = document.querySelectorAll('.cam-btn');
  function selectCamera(name, instant = false) {
    if (!CAM_PRESETS[name]) return;
    camBtns.forEach((x) => x.classList.toggle('active', x.dataset.cam === name));
    if (instant) { cam = { ...CAM_PRESETS[name] }; camTarget = null; }
    else { camTarget = { ...CAM_PRESETS[name] }; }
  }
  camBtns.forEach((b) => b.addEventListener('click', () => {
    dismissWelcomeToast(false);
    selectCamera(b.dataset.cam);
  }));

  // Bottom-Right Navigation Mini-Rail (Pan/Orbit Mode, Compass, Zoom +/-, Home)
  const navPanBtn = document.getElementById('navPanBtn');
  const navOrbitBtn = document.getElementById('navOrbitBtn');
  function setDragMode(mode) {
    dragMode = mode === 'orbit' ? 'orbit' : 'pan';
    if (navPanBtn) {
      navPanBtn.classList.toggle('active', dragMode === 'pan');
      navPanBtn.setAttribute('aria-pressed', String(dragMode === 'pan'));
    }
    if (navOrbitBtn) {
      navOrbitBtn.classList.toggle('active', dragMode === 'orbit');
      navOrbitBtn.setAttribute('aria-pressed', String(dragMode === 'orbit'));
    }
  }
  if (navPanBtn) navPanBtn.addEventListener('click', () => setDragMode('pan'));
  if (navOrbitBtn) navOrbitBtn.addEventListener('click', () => setDragMode('orbit'));
  setDragMode('pan');

  const compassBtn = document.getElementById('compassBtn');
  if (compassBtn) {
    compassBtn.addEventListener('click', () => {
      clearActiveCamBtn();
      camTarget = { ...cam, yaw: 0 };
    });
  }
  const zoomInBtn = document.getElementById('zoomInBtn');
  if (zoomInBtn) {
    zoomInBtn.addEventListener('click', () => {
      clearActiveCamBtn();
      const base = camTarget || cam;
      camTarget = { ...base, dist: Math.max(0.22, base.dist * 0.72) };
    });
  }
  const zoomOutBtn = document.getElementById('zoomOutBtn');
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener('click', () => {
      clearActiveCamBtn();
      const base = camTarget || cam;
      camTarget = { ...base, dist: Math.min(15.5, base.dist * 1.38) };
    });
  }
  const resetViewBtn = document.getElementById('resetViewBtn');
  if (resetViewBtn) {
    resetViewBtn.addEventListener('click', () => selectCamera('overview'));
  }

  let sideOpen = window.innerWidth >= 960;
  function syncSidebar() {
    sidebar.style.transform = sideOpen ? 'translateX(0)' : 'translateX(-115%)';
    if (stageEl) stageEl.classList.toggle('sidebar-open', sideOpen);
    if (toggleSidebarBtn) {
      toggleSidebarBtn.classList.toggle('btn-active', sideOpen);
      toggleSidebarBtn.setAttribute('aria-expanded', String(sideOpen));
    }
    syncLegendAndHud();
  }
  syncSidebar();
  toggleSidebarBtn.addEventListener('click', () => { sideOpen = !sideOpen; syncSidebar(); });
  const closeSideBtn = document.getElementById('closeSidebarBtn');
  if (closeSideBtn) closeSideBtn.addEventListener('click', () => { sideOpen = false; syncSidebar(); });

  let researchLib = null;

  // Bilingual ES / EN Localization Sync
  function applyLanguage(lang) {
    currentLang = lang === 'es' ? 'es' : 'en';
    const c = UI_COPY[currentLang];
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('appTitle', c.appTitle);
    setTxt('appSub', c.appSub);
    setTxt('toggleSidebarBtn', c.controls);
    setTxt('tourOpenBtnLabel', c.tourBtn);
    setTxt('researchOpenBtnLabel', c.researchBtn);
    setTxt('glossaryOpenBtnLabel', c.glossaryBtn);
    setTxt('familyModalBtn', c.familyBtn);
    setTxt('signOutBtn', c.signOut);
    setTxt('sec1Title', c.sec1);
    setTxt('sec2Title', c.sec2);
    setTxt('sec3Title', c.sec3);
    setTxt('resetVisualBtn', c.resetVisual);
    setTxt('lblSunElev', c.sunElev);
    setTxt('lblSunAzim', c.sunAzim);
    setTxt('lblExag', c.exag);
    setTxt('lblContours', c.contours);
    setTxt('lblAutoOrbit', c.autoOrbit);
    setTxt('helpNote', c.helpNote);
    if (navPanBtn && c.navPanTip) navPanBtn.title = c.navPanTip;
    if (navOrbitBtn && c.navOrbitTip) navOrbitBtn.title = c.navOrbitTip;
    setTxt('welcomeToastText', c.welcomeText);
    setTxt('welcomeStartBtn', c.welcomeStart);
    setTxt('glossaryTitle', c.glossaryTitle);
    setTxt('familyModalTitle', c.familyModalTitle);
    setTxt('familyModalDesc', c.familyModalDesc);
    setTxt('addMemberBtn', c.familyAddBtn);
    setTxt('hudProbe', `271–587 ${c.elevUnit}`);
    const fEmail = document.getElementById('newMemberEmail');
    if (fEmail) fEmail.placeholder = c.familyEmailPh;
    const fName = document.getElementById('newMemberName');
    if (fName) fName.placeholder = c.familyNamePh;
    camBtns.forEach((b) => { if (c.cams[b.dataset.cam]) b.textContent = c.cams[b.dataset.cam]; });
    surfBtns.forEach((b) => { const sp = b.querySelector('span'); if (sp && c.surfs[b.dataset.surf]) sp.textContent = c.surfs[b.dataset.surf]; });
    document.querySelectorAll('[data-i18n-toggle]').forEach((el) => {
      const k = el.dataset.i18nToggle;
      if (c.toggles[k]) el.textContent = c.toggles[k];
    });
    lightBtns.forEach((b) => { if (c.lights[b.dataset.light]) b.textContent = c.lights[b.dataset.light]; });
    document.querySelectorAll('.lang-btn').forEach((b) => b.classList.toggle('active', b.dataset.lang === currentLang));
    for (const item of pinEls) {
      const lbl = item.el.querySelector('.pin-label');
      if (lbl) lbl.textContent = getPinShortLabel(item.p);
    }
    const glossBody = document.getElementById('glossaryBody');
    if (glossBody) glossBody.innerHTML = renderGlossaryHTML(currentLang);
    syncLegendAndHud();
    if (activePinId) {
      const activePin = PAYLOAD.pins.find((x) => x.id === activePinId);
      if (activePin) openInspector(activePin);
    }
    if (tourActive) renderTourCard();
    if (researchLib && researchLib.isOpen()) researchLib.render();
  }
  document.querySelectorAll('.lang-btn').forEach((b) => b.addEventListener('click', () => applyLanguage(b.dataset.lang)));

  // 6-Step Guided Estate Tour Controller (clickable progress dots + clean stage sync)
  function renderTourCard() {
    const step = TOUR_STEPS[tourIdx];
    const c = UI_COPY[currentLang];
    document.getElementById('tourBadge').textContent = c.stepOf(tourIdx + 1, TOUR_STEPS.length);
    document.getElementById('tourTitle').textContent = step.title[currentLang];
    document.getElementById('tourBody').textContent = step.body[currentLang];
    document.getElementById('tourPrevBtn').textContent = c.tourPrev;
    document.getElementById('tourPrevBtn').disabled = tourIdx === 0;
    document.getElementById('tourNextBtn').textContent = tourIdx === TOUR_STEPS.length - 1 ? c.tourDone : c.tourNext;
    document.getElementById('tourSkipBtn').textContent = c.tourSkip;
    const dots = document.getElementById('tourDots');
    dots.innerHTML = TOUR_STEPS.map((s, i) =>
      `<button type="button" class="tour-dot ${i === tourIdx ? 'active' : ''}" data-step="${i}" aria-label="${s.title[currentLang]}"></button>`
    ).join('');
    dots.querySelectorAll('.tour-dot').forEach((dot) => {
      dot.addEventListener('click', () => applyTourStep(parseInt(dot.dataset.step, 10), false));
    });
  }

  function applyTourStep(idx, instant = false) {
    tourIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, idx));
    const step = TOUR_STEPS[tourIdx];
    document.getElementById('autoOrbitChk').checked = false;
    selectLighting(step.lighting);
    for (const [k, v] of Object.entries(step.layers)) {
      layers[k] = v;
      const chk = document.querySelector(`.layer-chk[data-layer="${k}"]`);
      if (chk) chk.checked = v;
    }
    selectSurface(step.surface);
    if (step.camPreset) {
      camBtns.forEach((x) => x.classList.toggle('active', x.dataset.cam === step.camPreset));
    } else {
      clearActiveCamBtn();
    }
    if (instant) { cam = { ...step.cam }; camTarget = null; }
    else { camTarget = { ...step.cam }; }
    renderTourCard();
  }

  function startTour(idx = 0) {
    dismissWelcomeToast(false);
    closeInspector();
    if (window.innerWidth < 1080 && sideOpen) { sideOpen = false; syncSidebar(); }
    tourActive = true;
    tourCard.classList.remove('hidden');
    if (stageEl) stageEl.classList.add('tour-open');
    applyTourStep(idx, false);
    syncLegendAndHud();
  }
  function closeTour() {
    tourActive = false;
    tourCard.classList.add('hidden');
    if (stageEl) stageEl.classList.remove('tour-open');
    try { localStorage.setItem('pantanillos_tour_seen', '1'); } catch (_e) {}
    syncLegendAndHud();
  }

  document.getElementById('tourOpenBtn').addEventListener('click', () => startTour(0));
  document.getElementById('tourPrevBtn').addEventListener('click', () => applyTourStep(tourIdx - 1));
  document.getElementById('tourNextBtn').addEventListener('click', () => {
    if (tourIdx >= TOUR_STEPS.length - 1) closeTour();
    else applyTourStep(tourIdx + 1);
  });
  document.getElementById('tourSkipBtn').addEventListener('click', closeTour);

  const welcomeStartBtn = document.getElementById('welcomeStartBtn');
  if (welcomeStartBtn) welcomeStartBtn.addEventListener('click', () => startTour(0));
  const welcomeDismissBtn = document.getElementById('welcomeDismissBtn');
  if (welcomeDismissBtn) welcomeDismissBtn.addEventListener('click', () => dismissWelcomeToast(true));

  // Plain-Language Glossary Modal
  const glossaryModal = document.getElementById('glossaryModal');
  document.getElementById('glossaryOpenBtn').addEventListener('click', () => glossaryModal.classList.remove('hidden'));
  document.getElementById('closeGlossaryBtn').addEventListener('click', () => glossaryModal.classList.add('hidden'));
  glossaryModal.addEventListener('click', (e) => { if (e.target === glossaryModal) glossaryModal.classList.add('hidden'); });

  // Technical Studies & Research Library Modal Drawer
  const researchModal = document.getElementById('researchModal');
  researchLib = createResearchLibraryController({
    modalEl: researchModal,
    tabsEl: document.getElementById('researchTabs'),
    bodyEl: document.getElementById('researchBody'),
    titleEl: document.getElementById('researchTitle'),
    subtitleEl: document.getElementById('researchSubtitle'),
    getLang: () => currentLang,
  });

  if (researchDataOrUrl && typeof researchDataOrUrl === 'object') {
    researchLib.setData(researchDataOrUrl);
  } else {
    const localUrl =
      typeof researchDataOrUrl === 'string'
        ? researchDataOrUrl
        : typeof satUrl === 'string' &&
          !satUrl.startsWith('blob:') &&
          !satUrl.startsWith('data:') &&
          !satUrl.includes('/api/assets/')
          ? satUrl.replace(/[^/]+(\?.*)?$/, 'research_library.json')
          : null;
    if (localUrl) {
      fetch(localUrl, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) researchLib.setData(d); })
        .catch(() => {});
    }
  }

  const researchOpenBtn = document.getElementById('researchOpenBtn');
  if (researchOpenBtn) researchOpenBtn.addEventListener('click', () => {
    dismissWelcomeToast(false);
    researchLib.open();
  });
  const closeResearchBtn = document.getElementById('closeResearchBtn');
  if (closeResearchBtn) closeResearchBtn.addEventListener('click', () => researchLib.close());
  if (researchModal) {
    researchModal.addEventListener('click', (e) => {
      if (e.target === researchModal) researchLib.close();
    });
  }

  // Global Keyboard Navigation (WASD / Arrows / Q-E free roam + Escape overlays + Tour stepping)
  const ROAM_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', '=', '+', '-', '_']);
  document.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const famModal = document.getElementById('familyModal');
    const anyModalOpen =
      researchLib.isOpen() ||
      (glossaryModal && !glossaryModal.classList.contains('hidden')) ||
      (famModal && !famModal.classList.contains('hidden'));
    if (e.key === 'Escape') {
      if (researchLib.isOpen()) {
        researchLib.close();
      } else if (glossaryModal && !glossaryModal.classList.contains('hidden')) {
        glossaryModal.classList.add('hidden');
      } else if (famModal && !famModal.classList.contains('hidden')) {
        famModal.classList.add('hidden');
      } else if (activePinId) {
        closeInspector();
      } else if (tourActive) {
        closeTour();
      } else if (welcomeToast && !welcomeToast.classList.contains('hidden')) {
        dismissWelcomeToast(true);
      }
      return;
    }
    if (anyModalOpen) return;
    if (tourActive && e.key === 'ArrowRight') {
      if (tourIdx < TOUR_STEPS.length - 1) applyTourStep(tourIdx + 1);
      return;
    }
    if (tourActive && e.key === 'ArrowLeft') {
      if (tourIdx > 0) applyTourStep(tourIdx - 1);
      return;
    }
    const k = e.key.toLowerCase();
    if (!e.ctrlKey && !e.metaKey && !e.altKey && ROAM_KEYS.has(k)) {
      keysDown.add(k);
      if (k.startsWith('arrow')) e.preventDefault();
    }
  });
  document.addEventListener('keyup', (e) => {
    keysDown.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => keysDown.clear());

  // =========================================================================
  // 12. Async Boot: Decode 256x256 DEM+HBAO, Compute Calibrated Wind Field
  // =========================================================================
  const demImg = new Image();
  let demLoaded = false;

  function tryBoot() {
    if (!demLoaded || !satReady || !rodalesReady || dataReady) return;
    uploadDemTexture(demImg);
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const ctx = c.getContext('2d');
    ctx.drawImage(demImg, 0, 0, N, N);
    const px = ctx.getImageData(0, 0, N, N).data;
    const span = DEM_MAX - DEM_MIN;
    for (let i = 0; i < N * N; i++) {
      DEM[i] = DEM_MIN + ((px[i * 4] * 256 + px[i * 4 + 1]) / 65535.0) * span;
      AO[i] = Math.max(0.35, px[i * 4 + 2] / 255.0);
    }

    // Compute slope, concavity, TPI_450, and calibrated 140 m ERA5 orographic wind field (~4.1–7.2 m/s)
    const dxM = PAYLOAD.width_m / (N - 1), dzM = PAYLOAD.depth_m / (N - 1);
    const wDirX = -0.3746, wDirZ = -0.9272; // SSE -> NNW (158 -> 338 deg)
    const wPerpX = -wDirZ, wPerpZ = wDirX;
    const V140_MEAN = 5.91; // ERA5 5.41 m/s * (140/100)^0.261

    for (let r = 0; r < N; r++) {
      for (let col = 0; col < N; col++) {
        const idx = r * N + col;
        const r0 = Math.max(0, r - 1), r1 = Math.min(N - 1, r + 1);
        const c0 = Math.max(0, col - 1), c1 = Math.min(N - 1, col + 1);
        const gx = (DEM[r * N + c1] - DEM[r * N + c0]) / ((c1 - c0) * dxM);
        const gz = (DEM[r1 * N + col] - DEM[r0 * N + col]) / ((r1 - r0) * dzM);
        SLOPE_DEG[idx] = (Math.atan(Math.hypot(gx, gz)) * 180) / Math.PI;

        let s4 = 0, n4 = 0;
        for (let dr = -4; dr <= 4; dr += 2) {
          for (let dc = -4; dc <= 4; dc += 2) {
            const rr = r + dr, cc = col + dc;
            if (rr >= 0 && rr < N && cc >= 0 && cc < N) { s4 += DEM[rr * N + cc]; n4++; }
          }
        }
        CONCAVITY[idx] = s4 / n4 - DEM[idx];

        let s15 = 0, n15 = 0;
        for (let dr = -15; dr <= 15; dr += 5) {
          for (let dc = -15; dc <= 15; dc += 5) {
            const rr = r + dr, cc = col + dc;
            if (rr >= 0 && rr < N && cc >= 0 && cc < N) { s15 += DEM[rr * N + cc]; n15++; }
          }
        }
        const tpi = DEM[idx] - s15 / n15;
        TPI_450[idx] = tpi;

        // Calibrated Jackson-Hunt speed-up (avoids double-counting coastal elevation & ridge gain)
        const fElev = Math.max(0.84, Math.min(1.12, 1.0 + 0.10 * ((DEM[idx] - 345.0) / 250.0)));
        const fTpi = tpi >= 0 ? Math.min(1.12, 1.0 + 0.0022 * tpi) : Math.max(0.68, 1.0 + 0.0040 * tpi);
        const aspectDot = Math.max(-1, Math.min(1, gx * wDirX + gz * wDirZ));
        const fAsp = 1.0 + 0.06 * aspectDot;
        const gain = Math.max(0.70, Math.min(1.22, fElev * fTpi * fAsp));
        const spd = V140_MEAN * gain;
        WIND_SPD[idx] = spd;

        // Subtle topographic flow deflection around steep ridges
        const crossSlope = gx * wPerpX + gz * wPerpZ;
        let dvx = wDirX - 0.32 * crossSlope * wPerpX;
        let dvz = wDirZ - 0.32 * crossSlope * wPerpZ;
        const dl = Math.hypot(dvx, dvz) || 1;
        WIND_VX[idx] = (dvx / dl) * spd;
        WIND_VZ[idx] = (dvz / dl) * spd;
      }
    }

    rebuildTerrainAndSkirt();
    rebuildOverlayRibbons();
    initWindParticles();
    applyLanguage(currentLang);
    selectSurface('satellite');
    dataReady = true;

    const badge = document.getElementById('loadingBadge');
    badge.style.opacity = '0';
    setTimeout(() => (badge.style.display = 'none'), 300);

    // Non-intrusive opt-in welcome invite on first visit (never hijacks camera)
    try {
      if (!localStorage.getItem('pantanillos_tour_seen') && welcomeToast) {
        welcomeToast.classList.remove('hidden');
      }
    } catch (_e) {}

    renderOnce(performance.now());
  }

  demImg.onload = () => { demLoaded = true; tryBoot(); };
  satImg.onload = () => { satReady = true; tryBoot(); };
  if (rodalesUrl) {
    rodalesImg.onload = () => { rodalesReady = true; tryBoot(); };
    rodalesImg.onerror = () => { rodalesReady = true; tryBoot(); };
    rodalesImg.src = rodalesUrl;
  }
  demImg.src = demAoUrl;
  satImg.src = satUrl;

  window.__PANTANILLOS_QA__ = {
    isReady: () => dataReady,
    getCam: () => ({ ...cam }),
    setDragMode: (m) => setDragMode(m),
    panBy: (x0, y0, x1, y1) => { panPlaneY = cam.ty; panByScreenDelta(x0, y0, x1, y1); renderOnce(performance.now()); },
    setCamera: (name) => { selectCamera(name, true); renderOnce(performance.now()); },
    setCustomCam: (cfg) => { cam = { ...cam, ...cfg }; camTarget = null; renderOnce(performance.now()); },
    setSurface: (mode) => { selectSurface(mode); renderOnce(performance.now()); },
    setLighting: (preset) => { selectLighting(preset); renderOnce(performance.now()); },
    setLang: (lang) => { applyLanguage(lang); renderOnce(performance.now()); },
    setContours: (v) => { showContours = v; if (contourChk) contourChk.checked = v; renderOnce(performance.now()); },
    startTour: (idx = 0) => {
      dismissWelcomeToast(false);
      closeInspector();
      tourActive = true;
      tourCard.classList.remove('hidden');
      if (stageEl) stageEl.classList.add('tour-open');
      applyTourStep(idx, true);
      syncLegendAndHud();
      renderOnce(performance.now());
    },
    closeTour: () => { closeTour(); renderOnce(performance.now()); },
    dismissWelcome: () => { dismissWelcomeToast(true); },
    openGlossary: () => glossaryModal.classList.remove('hidden'),
    closeGlossary: () => glossaryModal.classList.add('hidden'),
    openResearch: (tab) => researchLib.open(tab),
    closeResearch: () => researchLib.close(),
    setResearchData: (d) => researchLib.setData(d),
    setLayer: (k, v) => {
      layers[k] = v;
      const el = document.querySelector(`.layer-chk[data-layer="${k}"]`);
      if (el) el.checked = v;
      renderOnce(performance.now());
    },
    setSidebar: (open) => { sideOpen = open; syncSidebar(); },
    openPin: (id) => { const p = PAYLOAD.pins.find((x) => x.id === id); if (p) openInspector(p); },
    closeInspector: () => { closeInspector(); },
  };

  requestAnimationFrame(loop);
}
